import { describe, expect, it } from "vitest";
import { slugify, parseForm } from "@/lib/admin/parse";
import { RESOURCES } from "@/lib/admin/resources";
import { can, PERMISSIONS, type Permission } from "@/lib/auth/permissions";
import { totpAt, verifyTotp } from "@/lib/auth/totp";
import { decrypt, encrypt, hashPassword, keyedHash, verifyPassword } from "@/lib/crypto";
import { csvCell, toCsv } from "@/lib/export";
import { congressOn, isStale, pageOf, safeUrl } from "@/lib/format";
import { summarise } from "@/lib/metrics";
import { findSensitive, REDACTED, suggestRedactions } from "@/lib/redaction";

const day = (s: string) => new Date(`${s}T00:00:00Z`);

describe("two-step codes", () => {
  // RFC 6238 test key "12345678901234567890" in base32, last six digits of the published values.
  const key = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  it.each([[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [20000000000, "353130"]])("matches RFC 6238 at %i", (t, code) => {
    expect(totpAt(key, Math.floor(t / 30))).toBe(code);
  });
  it("refuses a code that was already used, or that is too old", () => {
    const now = 1111111109_000, step = Math.floor(now / 30_000);
    expect(verifyTotp(key, "081804", 0, now)).toBe(step);
    expect(verifyTotp(key, "081804", step, now)).toBeNull();
    expect(verifyTotp(key, "081804", 0, now + 120_000)).toBeNull();
    expect(verifyTotp(key, "08180", 0, now)).toBeNull();
  });
});

describe("encryption and passwords", () => {
  it("round-trips, and detects tampering", () => {
    const sealed = encrypt("héllo");
    expect(decrypt(sealed)).toBe("héllo");
    expect(encrypt("héllo")).not.toBe(sealed);
    const bytes = Buffer.from(sealed, "base64");
    bytes[bytes.length - 1]! ^= 1;
    expect(() => decrypt(bytes.toString("base64"))).toThrow();
  });
  it("separates hashes by purpose", () => expect(keyedHash("a", "x")).not.toBe(keyedHash("a", "y")));
  it("checks passwords", async () => {
    const hash = await hashPassword("a long enough password");
    expect(await verifyPassword("a long enough password", hash)).toBe(true);
    expect(await verifyPassword("a long enough passwore", hash)).toBe(false);
    expect(await verifyPassword("x", "nonsense")).toBe(false);
  });
});

describe("permissions", () => {
  const all = Object.keys(PERMISSIONS) as Permission[];
  it("gives viewers no private or write access", () => expect(all.filter((p) => can("VIEWER", p))).toEqual(["content.read", "analytics.read"]));
  it("keeps researchers from publishing", () => {
    for (const p of ["content.publish", "redaction.approve", "outbox.approve", "content.delete", "data.export"] as const) expect(can("RESEARCHER", p)).toBe(false);
  });
  it("reserves accounts, backups and the audit log for administrators", () => {
    for (const p of ["users.manage", "backups.manage", "audit.read"] as const) { expect(can("EDITOR", p)).toBe(false); expect(can("ADMIN", p)).toBe(true); }
  });
});

describe("redaction", () => {
  const text = "Dear Maya Lopez,\n\nCase number: AB-12345. Write to maya.lopez@company.example or call (555) 010-4477.\nSee https://x.example/t?id=9\n\nKind regards,\nJordan Reyes";
  it("finds and removes personal details", () => {
    expect(new Set(findSensitive(text).map((x) => x.label))).toEqual(new Set(["salutation name", "case or ticket number", "email address", "phone number", "link with a query string", "signature name"]));
    const out = suggestRedactions(text);
    for (const secret of ["Maya", "Lopez", "AB-12345", "company.example", "010-4477", "Jordan", "id=9"]) expect(out).not.toContain(secret);
    expect(out).toContain(REDACTED);
    expect(findSensitive(out)).toEqual([]);
  });
  it("leaves ordinary sentences alone", () => expect(findSensitive("We stopped testing in 2019 and sell in 40 countries.")).toEqual([]));
});

describe("investigation counters", () => {
  const m = (direction: "OUTBOUND" | "INBOUND", kind: string, at: string) => ({ direction, kind, occurredAt: day(at) }) as Parameters<typeof summarise>[0][number];
  it("starts as not contacted", () => expect(summarise([], 0, 0).responseStatus).toBe("NOT_YET_CONTACTED"));
  it("does not count an automatic reply as an answer", () => {
    const r = summarise([m("OUTBOUND", "INQUIRY", "2026-01-01"), m("INBOUND", "AUTOMATIC_REPLY", "2026-01-01")], 2, 2);
    expect(r).toMatchObject({ responseStatus: "AUTOMATIC_ONLY", automaticReplies: 1, substantiveReplies: 0, responseDays: null });
  });
  it("measures the time to the first substantive reply", () => {
    const log = [m("INBOUND", "SUBSTANTIVE_REPLY", "2026-01-21"), m("OUTBOUND", "INQUIRY", "2026-01-01"), m("OUTBOUND", "FOLLOW_UP", "2026-01-10")];
    expect(summarise(log, 1, 3)).toMatchObject({ responseStatus: "PARTIAL_RESPONSE", inquiryCount: 2, responseDays: 20 });
    expect(summarise(log, 0, 3).responseStatus).toBe("SUBSTANTIVE_RESPONSE");
  });
});

describe("form parsing", () => {
  const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
  it("ignores fields that are not declared", () => {
    const { data } = parseForm(RESOURCES.companies!, form({ name: "Ünï & Co’s", status: "PUBLISHED", id: "x", publishedAt: "2020-01-01" }));
    expect(data).toMatchObject({ name: "Ünï & Co’s", slug: "uni-and-cos" });
    for (const k of ["status", "id", "publishedAt"]) expect(data).not.toHaveProperty(k);
  });
  it("rejects unsafe links, personal mailboxes and bad options", () => {
    expect(parseForm(RESOURCES.contacts!, form({ organization: "A", purpose: "b", category: "NOPE", websiteUrl: "javascript:alert(1)", email: "someone@gmail.com" /* sensitive-check: allow */ })).errors).toMatchObject({ websiteUrl: expect.any(String), email: expect.stringContaining("personal"), category: "Choose an option." });
    expect(parseForm(RESOURCES.companies!, form({ name: "A", websiteUrl: "//evil.example" })).errors).toHaveProperty("websiteUrl");
  });
  it("stores prices in cents", () => expect(parseForm(RESOURCES.products!, form({ priceCents: "14.5" })).data.priceCents).toBe(1450));
  it("slugs have no stray hyphens", () => expect(slugify("  --L'Oréal: Paris!-- ")).toBe("loreal-paris"));
});

describe("CSV", () => {
  it("quotes, and defuses formulas", () => {
    expect(csvCell('a "b", c')).toBe('"a ""b"", c"');
    for (const s of ["=1+1", "+1", "-1", "@x", "\t=1"]) expect(csvCell(s).replace(/^"/, "")[0]).toBe("'");
    expect(csvCell(-5)).toBe("-5");
    expect(toCsv([{ a: 1 }, { b: null }])).toBe("a,b\r\n1,\r\n,\r\n");
  });
});

describe("small helpers", () => {
  it("knows when a new Congress is seated", () => {
    expect(congressOn(day("2026-12-28"))).toBe(119);
    expect(congressOn(day("2027-01-02"))).toBe(119);
    expect(congressOn(day("2027-01-03"))).toBe(120);
  });
  it("marks records overdue", () => {
    expect(isStale(day("2020-01-01"))).toBe(true);
    expect(isStale(new Date())).toBe(false);
    expect(isStale(new Date(), day("2020-01-01"))).toBe(true);
  });
  it("only allows web links", () => {
    expect(safeUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeUrl("//evil.example")).toBeUndefined();
    expect(safeUrl("/brands")).toBe("/brands");
  });
  it("clamps page numbers", () => expect([pageOf({ page: "-4" }), pageOf({ page: "abc" }), pageOf({ page: "9999" })]).toEqual([1, 1, 500]));
});
