import { beforeAll, afterAll, describe, expect, it } from "vitest";
import type { Role } from "@/generated/prisma/enums";
import { approveOpened, checkSheet, toCheck } from "@/lib/admin/check";
import { importPack } from "@/lib/admin/import";
import { collectRequests } from "@/lib/collect";
import { decrypt } from "@/lib/crypto";
import { publicationProblems } from "@/lib/admin/rules";
import { approveAiChecked, remove, save, transition } from "@/lib/admin/service";
import type { StaffUser } from "@/lib/auth/session";
import { createBackup, listBackups, restoreBackup, verifyBackup } from "@/lib/backup";
import { db, intakeDb, publicDb, resetConnections } from "@/lib/db";
import { today } from "@/lib/format";
import { tidy } from "@/lib/maintenance";
import { allow } from "@/lib/rate-limit";
import { execFile, execFileSync } from "node:child_process";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { appendFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import pg from "pg";
import { inspectBuild } from "@/lib/public-build";
import { backupPath } from "@/lib/backup";

const staff = {} as Record<Role, StaffUser>;
const form = (o: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) for (const x of [v].flat()) f.append(k, x);
  return f;
};
const stamp = async (model: "brand" | "evidence" | "investigation", id: string) => ((await (db()[model] as unknown as { findUnique(a: object): Promise<{ updatedAt: Date }> }).findUnique({ where: { id } })).updatedAt).toISOString();

beforeAll(async () => {
  for (const role of ["ADMIN", "EDITOR", "RESEARCHER", "VIEWER"] as const) {
    const u = await db().user.create({ data: { username: role.toLowerCase(), displayName: role, passwordHash: "x", role } });
    staff[role] = { id: u.id, username: u.username, displayName: u.displayName, role, totpEnabled: false };
  }
});
afterAll(resetConnections);

describe("what the public database role can reach", () => {
  it("sees published records only, even without a filter", async () => {
    await db().company.createMany({ data: [{ slug: "live", name: "Live", status: "PUBLISHED" }, { slug: "draft", name: "Draft" }, { slug: "review", name: "Review", status: "IN_REVIEW" }, { slug: "old", name: "Old", status: "ARCHIVED" }] });
    expect((await publicDb().company.findMany()).map((c) => c.slug)).toEqual(["live"]);
  });
  it("cannot read private tables or change anything", async () => {
    for (const q of [publicDb().user.findMany(), publicDb().correspondence.findMany(), publicDb().storedFile.findMany(), publicDb().subscriber.findMany(), publicDb().internalNote.findMany(), publicDb().company.deleteMany(), publicDb().company.updateMany({ data: { name: "x" } })]) await expect(q).rejects.toThrow(/denied/i);
  });
  it("cannot switch itself to demonstration data from another setting", async () => {
    await db().company.create({ data: { slug: "demo", name: "Demo", status: "PUBLISHED", isDemo: true } });
    expect(await publicDb().company.count({ where: { slug: "demo" } })).toBe(1); // APP_ENV=test shows demos
    process.env.APP_ENV = "production";
    await resetConnections();
    expect(await publicDb().company.count({ where: { slug: "demo" } })).toBe(0);
    process.env.APP_ENV = "test";
    await resetConnections();
  });
});

describe("production", () => {
  const roles = (APP_ENV: string) => execFileSync("node_modules/.bin/tsx", ["scripts/db-roles.ts"], { env: { ...process.env, APP_ENV }, stdio: "pipe" });
  it("refuses demonstration records in the database itself, even when the site asks for them", async () => {
    expect(await publicDb().company.count({ where: { slug: "demo" } })).toBe(1);
    roles("production");
    try { expect(await publicDb().company.count({ where: { slug: "demo" } })).toBe(0); } finally { roles("test"); }
  });
  it("cannot publish a demonstration record, or turn one into a real record", async () => {
    const c = await db().company.create({ data: { slug: "demo-2", name: "Demo 2", isDemo: true } });
    process.env.APP_ENV = "production";
    try { expect((await transition(staff.ADMIN, "companies", c.id, "approve")).message).toMatch(/never be published/); } finally { process.env.APP_ENV = "test"; }
    const r = await save(staff.ADMIN, "companies", c.id, form({ name: "Demo 2", updatedAt: c.updatedAt.toISOString() }));
    expect(r.errors?.isDemo).toMatch(/never become/);
  });
  it("hides links to unpublished records", async () => {
    await db().brand.create({ data: { slug: "linked", name: "Linked", status: "PUBLISHED", classification: "UNVERIFIED", investigations: { create: { slug: "secret", title: "Secret", summary: "s" } } } });
    expect(await publicDb().$queryRaw`SELECT count(*)::int n FROM content."_BrandInvestigations"`).toEqual([{ n: 0 }]);
    await db().investigation.update({ where: { slug: "secret" }, data: { status: "PUBLISHED" } });
    expect(await publicDb().$queryRaw`SELECT count(*)::int n FROM content."_BrandInvestigations"`).toEqual([{ n: 1 }]);
  });
});

describe("what the form role can reach", () => {
  it("can add messages but not read them back", async () => {
    await intakeDb().inboundMessage.createMany({ data: [{ topic: "General", contentEncrypted: "sealed" }] });
    await expect(intakeDb().inboundMessage.findMany()).rejects.toThrow(/denied/i);
    await expect(intakeDb().subscriber.findMany()).rejects.toThrow(/denied/i);
    await expect(intakeDb().user.findMany()).rejects.toThrow(/denied/i);
  });
  it("counts attempts atomically", async () => {
    const results = await Promise.all(Array.from({ length: 12 }, () => allow(intakeDb(), "t:burst", 5, 60)));
    expect(results.filter(Boolean)).toHaveLength(5);
  });
});

describe("audit log", () => {
  it("cannot be edited or erased, even by the owner role", async () => {
    await db().auditLog.create({ data: { actorName: "t", action: "test" } });
    await expect(db().auditLog.deleteMany()).rejects.toThrow();
    await expect(db().auditLog.updateMany({ data: { action: "x" } })).rejects.toThrow();
    await expect(db().$executeRaw`TRUNCATE internal."AuditLog"`).rejects.toThrow();
  });
});

describe("publishing", () => {
  let brand: string;
  it("enforces roles on the server", async () => {
    await expect(save(staff.VIEWER, "brands", null, form({ name: "X" }))).rejects.toThrow(/permission/);
    const r = await save(staff.RESEARCHER, "brands", null, form({ name: "Test Brand", categories: "SKINCARE", classification: "UNVERIFIED", veganStatus: "UNKNOWN" }));
    brand = r.id!;
    expect(await db().brand.findUnique({ where: { id: brand } })).toMatchObject({ slug: "test-brand", status: "DRAFT" });
    await expect(transition(staff.RESEARCHER, "brands", brand, "approve")).rejects.toThrow(/permission/);
  });
  it("refuses a brand without a justification and a verification date", async () => {
    expect((await transition(staff.EDITOR, "brands", brand, "approve")).message).toMatch(/justification.*verified/s);
    expect((await db().brand.findUnique({ where: { id: brand } }))!.status).toBe("DRAFT");
  });
  it("needs primary evidence for “confirmed animal testing” and a certification for “verified”", async () => {
    const ready = { classificationJustification: "A justification that is long enough.", lastVerifiedAt: today() };
    await db().brand.update({ where: { id: brand }, data: { ...ready, classification: "CONFIRMED_TESTING" } });
    expect(await publicationProblems("brand", brand)).toHaveLength(3);
    await db().brand.update({ where: { id: brand }, data: { classification: "CONFLICTING_EVIDENCE" } });
    expect((await publicationProblems("brand", brand)).join()).toMatch(/at least two published sources/);
    await db().brand.update({ where: { id: brand }, data: { classification: "VERIFIED_CRUELTY_FREE" } });
    expect((await publicationProblems("brand", brand)).join()).toMatch(/certification/);
    await db().brand.update({ where: { id: brand }, data: { classification: "UNVERIFIED" } });
    expect(await publicationProblems("brand", brand)).toEqual([]);
  });
  it("records the decision, and stops researchers from editing live records or their parts", async () => {
    expect((await transition(staff.EDITOR, "brands", brand, "approve")).id).toBe(brand);
    expect(await publicDb().brand.count({ where: { id: brand } })).toBe(1);
    expect(await db().reviewDecision.count({ where: { entityId: brand, action: "APPROVED", userId: staff.EDITOR.id } })).toBe(1);
    await expect(save(staff.RESEARCHER, "brands", brand, form({ name: "X" , categories: "SKINCARE", classification: "UNVERIFIED", veganStatus: "UNKNOWN" }))).rejects.toThrow(/live/);
    await expect(save(staff.RESEARCHER, "findings", null, form({ parentId: brand, dimension: "INGREDIENT", finding: "UNDOCUMENTED", summary: "x" }))).rejects.toThrow(/live/);
  });
  it("detects two people editing at once", async () => {
    const r = await save(staff.EDITOR, "brands", brand, form({ updatedAt: "2020-01-01T00:00:00.000Z", name: "Test Brand", categories: "SKINCARE", classification: "UNVERIFIED", veganStatus: "UNKNOWN" }));
    expect(r.message).toMatch(/Someone else/);
  });
  it("logs a public update when a live classification changes, and takes down records that break the rules", async () => {
    const base = { name: "Test Brand", categories: "SKINCARE", veganStatus: "UNKNOWN", classificationJustification: "A justification that is long enough.", lastVerifiedAt: "2026-12-01" };
    await db().corporateStatement.create({ data: { brandId: brand, text: "We never test.", sourceUrl: "https://example.org" } });
    expect((await save(staff.EDITOR, "brands", brand, form({ ...base, classification: "CLAIMS_CRUELTY_FREE", updatedAt: await stamp("brand", brand) }))).message).toBeUndefined();
    expect(await publicDb().correction.count({ where: { brandId: brand, kind: "UPDATE" } })).toBe(1);
    const broken = await save(staff.EDITOR, "brands", brand, form({ ...base, classification: "VERIFIED_CRUELTY_FREE", updatedAt: await stamp("brand", brand) }));
    expect(broken.message).toMatch(/taken offline/);
    expect(await publicDb().brand.count({ where: { id: brand } })).toBe(0);
  });
  it("takes a page down when the source it depends on is removed", async () => {
    const source = await db().evidence.create({ data: { slug: "s", title: "Filing", author: "Agency", summary: "x", category: "REGULATORY_DOCUMENT", nature: "OFFICIAL_RECORD", sourceUrl: "https://example.org", verifiedAt: today(), status: "PUBLISHED" } });
    const asked = await db().investigation.create({ data: { slug: "asked", title: "Asked", summary: "x", firstContactAt: new Date(Date.now() - 5 * 86_400_000), brands: { connect: { id: brand } } } });
    await db().brand.update({ where: { id: brand }, data: { classification: "CONFIRMED_TESTING", status: "PUBLISHED", evidence: { connect: { id: source.id } }, findings: { create: { dimension: "INGREDIENT", finding: "TESTING_DOCUMENTED", summary: "x", evidenceId: source.id } } } });
    expect((await publicationProblems("brand", brand)).join()).toMatch(/with its date.*chance to reply/);
    await db().evidence.update({ where: { id: source.id }, data: { publishedOn: today() } });
    await db().investigation.update({ where: { id: asked.id }, data: { firstContactAt: new Date(Date.now() - 31 * 86_400_000) } });
    expect(await publicationProblems("brand", brand)).toEqual([]);
    await db().evidence.update({ where: { id: source.id }, data: { status: "IN_REVIEW" } });
    expect((await publicationProblems("brand", brand)).join()).toMatch(/publish the source “Filing” first/);
    await db().evidence.update({ where: { id: source.id }, data: { status: "PUBLISHED" } });
    expect(await remove(staff.EDITOR, "evidence", source.id)).toMatch(/taken offline/);
    expect((await db().brand.findUnique({ where: { id: brand } }))!.status).toBe("IN_REVIEW");
  });
  it("takes a page down when a source cited only by a finding is withdrawn", async () => {
    const source = await db().evidence.create({ data: { slug: "s2", title: "Notice", author: "Agency", summary: "x", category: "REGULATORY_DOCUMENT", nature: "OFFICIAL_RECORD", sourceUrl: "https://example.org", verifiedAt: today(), status: "PUBLISHED" } });
    await db().policyFinding.deleteMany({ where: { brandId: brand } });
    await db().brand.update({ where: { id: brand }, data: { classification: "UNVERIFIED", status: "PUBLISHED", findings: { create: { dimension: "INGREDIENT", finding: "TESTING_DOCUMENTED", summary: "x", evidenceId: source.id } } } });
    expect(await publicationProblems("brand", brand)).toEqual([]);
    expect((await transition(staff.EDITOR, "evidence", source.id, "unpublish")).message).toMatch(/taken offline/);
    expect((await db().brand.findUnique({ where: { id: brand } }))!.status).toBe("IN_REVIEW");
  });
  it("can require a second reviewer", async () => {
    process.env.REQUIRE_SECOND_REVIEWER = "true";
    const c = (await save(staff.EDITOR, "companies", null, form({ name: "Second" }))).id!;
    expect((await transition(staff.EDITOR, "companies", c, "approve")).message).toMatch(/Submit/);
    await transition(staff.EDITOR, "companies", c, "submit");
    expect((await transition(staff.EDITOR, "companies", c, "approve")).message).toMatch(/other than/);
    expect((await transition(staff.ADMIN, "companies", c, "approve")).id).toBe(c);
    delete process.env.REQUIRE_SECOND_REVIEWER;
  });
});

describe("correspondence", () => {
  it("updates the counters and never exposes the original", async () => {
    const inv = (await save(staff.RESEARCHER, "investigations", null, form({ title: "Inquiry", summary: "x", stage: "INQUIRY_SENT" }))).id!;
    const msg = (o: object) => form({ investigationId: inv, channel: "EMAIL", subject: "Hello", body: "Private text", ...o });
    await save(staff.RESEARCHER, "correspondence", null, msg({ direction: "OUTBOUND", kind: "INQUIRY", occurredAt: "2026-01-01" }));
    await save(staff.RESEARCHER, "correspondence", null, msg({ direction: "INBOUND", kind: "SUBSTANTIVE_REPLY", occurredAt: "2026-01-15" }));
    expect(await db().investigation.findUnique({ where: { id: inv } })).toMatchObject({ responseStatus: "SUBSTANTIVE_RESPONSE", inquiryCount: 1, responseDays: 14 });
    await db().investigation.update({ where: { id: inv }, data: { status: "PUBLISHED" } });
    expect(await publicDb().publicCorrespondence.count()).toBe(0);
  });
});

describe("research packs", () => {
  const pack = { companies: [{ slug: "p", name: "P" }], brands: [{ slug: "pb", name: "PB", categories: ["SKINCARE"], companyId: "p", findings: [{ dimension: "INGREDIENT", summary: "x" }] }] };
  it("import for review only, and only once", async () => {
    expect(await importPack(pack)).toMatchObject({ brands: { added: 1 } });
    expect(await importPack(pack)).toMatchObject({ brands: { added: 0, skipped: 1 } });
    expect(await db().brand.findUnique({ where: { slug: "pb" }, include: { findings: true, company: true } })).toMatchObject({ status: "IN_REVIEW", company: { slug: "p" }, findings: [{ finding: "UNDOCUMENTED" }] });
  });
  it("refresh only records that nobody has worked on", async () => {
    const v = (n: number) => ({
      evidence: [{ slug: "r-ev", title: `Source ${n}`, author: "A", nature: "CORPORATE_CLAIM", category: "CORPORATE_POLICY", summary: "s", sourceUrl: "https://example.org/" }],
      companies: [{ slug: "r-co", name: `Company ${n}`, statements: [{ text: `Statement ${n}`, sourceUrl: "https://example.org/" }] }],
      brands: ["r-new", "r-edited", "r-child", "r-live"].map((slug) => ({ slug, name: `${slug} ${n}`, categories: ["SKINCARE"], companyId: "r-co", evidence: n === 1 || slug === "r-edited" ? ["r-ev"] : [], findings: [{ dimension: "INGREDIENT", summary: `v${n}` }] })),
    });
    await importPack(v(1));
    const get = (slug: string) => db().brand.findUniqueOrThrow({ where: { slug }, include: { findings: true, evidence: true } });
    await db().auditLog.create({ data: { actorId: staff.EDITOR.id, actorName: "editor", action: "record.update", entityType: "brands", entityId: (await get("r-edited")).id } });
    await db().auditLog.create({ data: { actorId: staff.EDITOR.id, actorName: "editor", action: "record.update", entityType: "findings", entityId: (await get("r-child")).findings[0]!.id } });
    await db().brand.update({ where: { slug: "r-live" }, data: { status: "PUBLISHED" } });
    expect(await importPack(v(2))).toMatchObject({ brands: { skipped: 4, refreshed: 0 } });
    expect(await get("r-new")).toMatchObject({ name: "r-new 1" });
    expect(await importPack(v(2), { refresh: true })).toMatchObject({ evidence: { refreshed: 1 }, companies: { refreshed: 1 }, brands: { added: 0, refreshed: 1, kept: ["r-edited 1", "r-child 1", "r-live 1"] } });
    expect(await get("r-new")).toMatchObject({ name: "r-new 2", status: "IN_REVIEW", evidence: [], findings: [{ summary: "v2" }] });
    expect((await get("r-edited")).evidence).toMatchObject([{ title: "Source 2" }]);
    expect(await get("r-live")).toMatchObject({ name: "r-live 1", status: "PUBLISHED", findings: [{ summary: "v1" }] });
    expect((await db().corporateStatement.findMany({ where: { company: { slug: "r-co" } } })).map((s) => s.text)).toEqual(["Statement 2"]);
    expect(await importPack(v(3), { refresh: true })).toMatchObject({ brands: { refreshed: 1 } });
  });
  it("checked with AI can be approved as a group, and never pass as a person's check", async () => {
    const contact = (slug: string, extra = {}) => ({ slug, organization: slug, category: "GOVERNMENT_AGENCY", purpose: "p", phone: "202-555-0100", sourceUrl: "https://example.org/", ...extra });
    const ai = { aiCheckedOn: "2026-12-29" };
    await expect(importPack({ companies: [{ name: "AI", ...ai }] })).rejects.toThrow(/unknown field aiCheckedOn/);
    await expect(importPack({ brands: [{ name: "AI", ...ai }] })).rejects.toThrow(/unknown field aiCheckedOn/);
    await importPack({ contacts: [contact("ai-one", ai), contact("ai-edited", ai), contact("ai-broken", { ...ai, sourceUrl: undefined }), contact("ai-none")] });
    const get = (slug: string) => db().contact.findUniqueOrThrow({ where: { slug } });
    const edited = await get("ai-edited");
    await save(staff.EDITOR, "contacts", edited.id, form({ organization: "ai-edited", slug: "ai-edited", category: "GOVERNMENT_AGENCY", purpose: "changed", phone: "202-555-0100", sourceUrl: "https://example.org/", updatedAt: edited.updatedAt.toISOString() }));
    expect(await get("ai-edited")).toMatchObject({ purpose: "changed", aiCheckedOn: null });
    await expect(approveAiChecked(staff.RESEARCHER)).rejects.toThrow();
    const result = await approveAiChecked(staff.EDITOR);
    expect(result.approved).toBe(1);
    expect(result.problems).toEqual([expect.stringContaining("ai-broken")]);
    expect(await get("ai-one")).toMatchObject({ status: "PUBLISHED", verifiedAt: null });
    for (const slug of ["ai-edited", "ai-broken", "ai-none"]) expect((await get(slug)).status).toBe("IN_REVIEW");
    expect(await db().auditLog.count({ where: { action: "content.approve", entityId: (await get("ai-one")).id, actorId: staff.EDITOR.id } })).toBe(1);
    await db().contact.deleteMany({ where: { slug: { startsWith: "ai-" } } });
  });
  it("are checked one record at a time, sources before the brands that rest on them", async () => {
    const url = "https://example.org/";
    const pack = {
      certifications: [{ slug: "c-cert", name: "C cert", organization: "O", criteria: "x", websiteUrl: url }],
      evidence: [{ slug: "c-ev", title: "C source", author: "A", nature: "CORPORATE_CLAIM", category: "CORPORATE_POLICY", summary: "s", sourceUrl: `${url}policy`, checkNote: "“Never tested”" }],
      companies: [{ slug: "c-co", name: "C company", statements: [{ text: "Never", sourceUrl: `${url}statement` }] }],
      brands: [{ slug: "c-brand", name: "C brand", categories: ["SKINCARE"], companyId: "c-co", classification: "VERIFIED_CRUELTY_FREE", classificationJustification: "Listed in the official directory.", evidence: ["c-ev"], "brand-certifications": [{ certificationId: "c-cert", state: "CERTIFIED", listingUrl: `${url}listing` }] }],
    };
    await importPack(pack);
    const mine = async () => (await toCheck()).items.filter((x) => String(x.row.slug).startsWith("c-"));
    const names = async () => (await mine()).map((x) => x.row.slug);
    const approve = async (user = staff.EDITOR, seen?: string) => { const { resource, row } = (await mine())[0]!; return approveOpened(user, resource.key, row.id, seen ?? (row.updatedAt as Date).toISOString()); };
    expect(await names()).toEqual(["c-ev", "c-cert", "c-co"]);
    expect((await toCheck()).waiting).toBeGreaterThan(0);
    const sheet = await checkSheet((await mine())[0]!);
    expect(sheet.links).toEqual([{ url: `${url}policy`, label: "C source" }]);
    expect(sheet.notes.map((n) => n.body)).toEqual(["From the research file: “Never tested”"]);

    const ev = await db().evidence.findUniqueOrThrow({ where: { slug: "c-ev" } });
    await db().internalNote.create({ data: { entityType: "evidence", entityId: ev.id, body: "Written by a former member" } });
    await importPack({ ...pack, evidence: [{ ...pack.evidence[0]!, checkNote: "“Second”" }] }, { refresh: true });
    expect((await db().internalNote.findMany({ where: { entityId: ev.id } })).map((n) => n.body).sort()).toEqual(["From the research file: “Second”", "Written by a former member"]);

    await expect(approve(staff.RESEARCHER)).rejects.toThrow();
    expect((await approve(staff.EDITOR, new Date(0).toISOString())).message).toMatch(/changed after you opened/);
    expect(await db().evidence.findUnique({ where: { slug: "c-ev" } })).toMatchObject({ status: "IN_REVIEW", verifiedAt: null });
    for (let n = 0; n < 3; n++) expect((await approve()).message).toBeUndefined();
    expect(await names()).toEqual(["c-brand"]);
    expect((await checkSheet((await mine())[0]!)).links.map((l) => l.url)).toEqual([`${url}policy`, `${url}listing`]);
    expect((await approve()).message).toBeUndefined();
    expect(await names()).toEqual([]);
    expect(await db().brand.findUnique({ where: { slug: "c-brand" }, include: { certifications: true } })).toMatchObject({ status: "PUBLISHED", lastVerifiedAt: today(), certifications: [{ verifiedAt: today() }] });
    expect(await db().auditLog.count({ where: { action: "record.sources_opened", actorId: staff.EDITOR.id } })).toBe(4);
    await expect(importPack({ evidence: [{ ...pack.evidence[0]!, slug: "c-long", checkNote: "x".repeat(2001) }] })).rejects.toThrow(/checkNote/);

    const brand = await db().brand.findUniqueOrThrow({ where: { slug: "c-brand" } });
    await db().brand.delete({ where: { id: brand.id } });
    await db().company.delete({ where: { slug: "c-co" } });
    await db().evidence.delete({ where: { slug: "c-ev" } });
    await db().certification.delete({ where: { slug: "c-cert" } });
  });
  it("refuse attempts to publish or set hidden fields", async () => {
    await expect(importPack({ companies: [{ name: "Q", status: "PUBLISHED" }] })).rejects.toThrow(/unknown field status/);
    await expect(importPack({ users: [{ name: "Q" }] })).rejects.toThrow(/Unknown section/);
  });
});

describe("brand requests", () => {
  /** A stand-in for a remote service, open only while the test runs. */
  const serve = async <T>(handler: (q: IncomingMessage, body: string, r: ServerResponse) => void, work: (url: string) => Promise<T>) => {
    const s = createServer((q, r) => { let b = ""; q.on("data", (d) => (b += d)).on("end", () => handler(q, b, r)); });
    await new Promise<void>((ok) => s.listen(0, "127.0.0.1", ok));
    try { return await work(`http://127.0.0.1:${(s.address() as AddressInfo).port}`); } finally { s.close(); }
  };
  const id = (n: number) => `r:00000000-0000-4000-8000-00000000000${n}`;
  it("are filed once, encrypted, and removed from the host", async () => {
    let removed: string[] = [];
    const items = [{ id: id(1), brand: " Quiet\u0000 Balm ", note: "Please\nlook", at: "2026-12-01T00:00:00Z" }, { id: id(2), brand: 5, note: null, at: "x" }, { id: id(3), brand: "Later", at: "2999-01-01T00:00:00Z" }];
    await serve((q, body, r) => {
      if (q.headers.authorization !== "Bearer key") { r.statusCode = 404; return r.end("{}"); }
      if (q.method === "DELETE") removed = (JSON.parse(body) as { ids: string[] }).ids;
      r.end(JSON.stringify(q.method === "GET" ? { items } : { ok: true }));
    }, async (url) => {
      expect(await collectRequests(url, "key")).toBe(2);
      expect(removed).toEqual([id(1), id(2), id(3)]);
      expect(await collectRequests(url, "key")).toBe(0);
      await expect(collectRequests(url, "wrong")).rejects.toThrow(/404/);
    });
    const row = await db().inboundMessage.findUniqueOrThrow({ where: { id: id(1) } });
    expect(row).toMatchObject({ topic: "Brand request", handledAt: null, createdAt: new Date("2026-12-01") });
    expect(row.contentEncrypted).not.toContain("Balm");
    expect(JSON.parse(decrypt(row.contentEncrypted))).toEqual({ message: "Brand: Quiet Balm\n\nPlease\nlook" });
    expect((await db().inboundMessage.findUniqueOrThrow({ where: { id: id(3) } })).createdAt.getTime()).toBeLessThanOrEqual(Date.now());
    await db().inboundMessage.deleteMany({ where: { topic: "Brand request" } });
  });
  it("never send the key on to another address, and refuse odd answers", async () => {
    let leaked = 0;
    await serve((_q, _b, r) => { leaked++; r.end("{}"); }, (other) => serve((_q, _b, r) => { r.writeHead(302, { location: other }); r.end(); }, (url) => expect(collectRequests(url, "key")).rejects.toThrow()));
    expect(leaked).toBe(0);
    await serve((_q, _b, r) => r.end(JSON.stringify({ items: [{ id: "../users" }] })), (url) => expect(collectRequests(url, "key")).rejects.toThrow());
  });
  it("are set up at Cloudflare for the released site only, with a clear message if the token may not", async () => {
    const run = (api: string) => new Promise<{ code: number; out: string }>((ok) => execFile("node", ["deploy/pages/requests.mjs"], { env: { PATH: process.env.PATH, CLOUDFLARE_API: api, CLOUDFLARE_API_TOKEN: "t", CLOUDFLARE_ACCOUNT_ID: "acc", PAGES_PROJECT: "site", COLLECT_KEY: "ab".repeat(32) } } as never, (e, out, err) => ok({ code: e ? 1 : 0, out: `${String(out)}${String(err)}` })));
    const stores: { id: string; title: string }[] = [];
    let config: Record<string, unknown> = {};
    const cloudflare = (q: IncomingMessage, body: string, r: ServerResponse) => {
      const answer = (result: unknown) => r.end(JSON.stringify({ success: true, result }));
      if (q.url!.startsWith("/accounts/acc/storage/kv/namespaces")) { if (q.method === "POST") stores.push({ id: "ns1", ...(JSON.parse(body) as { title: string }) }); return answer(q.method === "POST" ? stores[0] : stores); }
      if (q.method === "PATCH") config = JSON.parse(body) as Record<string, unknown>;
      answer(config);
    };
    await serve(cloudflare, async (url) => { for (let n = 0; n < 2; n++) expect(await run(url)).toMatchObject({ code: 0 }); });
    expect(stores).toHaveLength(1);
    expect(config).toEqual({ deployment_configs: { production: { kv_namespaces: { REQUESTS: { namespace_id: "ns1" } }, env_vars: { COLLECT_KEY: { type: "secret_text", value: "ab".repeat(32) } } } } });
    const refused = await serve((_q, _b, r) => { r.statusCode = 403; r.end(JSON.stringify({ success: false, errors: [{ code: 10000, message: "Authentication error" }] })); }, run);
    expect(refused).toMatchObject({ code: 1, out: expect.stringContaining("Workers KV Storage, Edit") });
  });
});

describe("retention", () => {
  it("deletes what the privacy page promises, and nothing else", async () => {
    const ago = (d: number) => new Date(Date.now() - d * 86_400_000);
    const sub = (n: number, state: "PENDING" | "CONFIRMED", createdAt: Date) => ({ emailHash: `h${n}`, emailEncrypted: "x", tokenHash: `t${n}`, state, createdAt });
    await db().subscriber.createMany({ data: [sub(1, "PENDING", ago(31)), sub(2, "PENDING", ago(3)), sub(3, "CONFIRMED", ago(400))] });
    await db().inboundMessage.createMany({ data: [{ topic: "old", contentEncrypted: "x", handledAt: ago(366) }, { topic: "open", contentEncrypted: "x", createdAt: ago(800) }] });
    await tidy();
    expect((await db().subscriber.findMany({ orderBy: { emailHash: "asc" } })).map((s) => s.emailHash)).toEqual(["h2", "h3"]);
    expect(await db().inboundMessage.count({ where: { topic: "old" } })).toBe(0);
    expect(await db().inboundMessage.count({ where: { topic: "open" } })).toBe(1);
  });
});

describe("backups", () => {
  it("restore the earlier state, keep the protections, and save what was there", async () => {
    await db().company.create({ data: { slug: "keep", name: "Keep", status: "PUBLISHED" } });
    const name = await createBackup("manual");
    await db().company.delete({ where: { slug: "keep" } });
    await db().company.create({ data: { slug: "later", name: "Later" } });
    const safety = await restoreBackup(name);
    expect(await db().company.count({ where: { slug: "keep" } })).toBe(1);
    expect(await db().company.count({ where: { slug: "later" } })).toBe(0);
    expect((await listBackups()).map((b) => b.name)).toContain(safety);
    expect(await publicDb().company.count({ where: { slug: "draft" } })).toBe(0);
    await expect(publicDb().user.findMany()).rejects.toThrow(/denied/i);
    await expect(db().auditLog.deleteMany()).rejects.toThrow();
  });
  it("refuse damaged files and odd names", async () => {
    const [b] = await listBackups();
    await appendFile(backupPath(b!.name), "x");
    await expect(verifyBackup(b!.name)).rejects.toThrow(/damaged/);
    expect(() => backupPath("../../etc/passwd")).toThrow();
  });
});

describe("file archives", () => {
  it("bring back uploaded files that were lost", async () => {
    const { archiveFiles, restoreFiles, verifyFiles } = await import("@/lib/backup");
    const { readStored, removeStored, writeStored } = await import("@/lib/storage");
    await writeStored("private", "original.pdf", Buffer.from("one"));
    const name = await createBackup("manual");
    expect(await verifyFiles(name)).toBe(false);
    await archiveFiles(name);
    await removeStored("private", "original.pdf");
    expect(await verifyFiles(name)).toBe(true);
    await restoreFiles(name);
    expect((await readStored("private", "original.pdf")).toString()).toBe("one");
  });
});

describe("the check before the public site is uploaded", () => {
  const page = (body: string) => `<!DOCTYPE html><html><head><meta http-equiv="Content-Security-Policy" content="x"/></head><body>${body}</body></html>`;
  let dir: string, owner: pg.Client, site: pg.Client;
  const look = async (files: Record<string, string> = {}, received = { emails: [] as string[], texts: [] as string[] }) => {
    await rm(dir, { recursive: true, force: true });
    for (const [name, text] of Object.entries({ "index.html": page("Home"), "404.html": page("Lost"), _headers: "/*", ...files })) { await mkdir(path.dirname(path.join(dir, name)), { recursive: true }); await writeFile(path.join(dir, name), text); }
    return inspectBuild({ dir, owner, site, secrets: ["correct-horse-battery"], received });
  };
  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "hf-site-"));
    owner = new pg.Client({ connectionString: process.env.DATABASE_URL }); site = new pg.Client({ connectionString: process.env.PUBLIC_DATABASE_URL });
    await Promise.all([owner.connect(), site.connect()]);
    // Leave one approved brand, and nothing else live.
    for (const t of ["Brand", "Company", "Investigation", "Evidence", "Correction"]) await owner.query(`UPDATE content."${t}" SET status = 'DRAFT'`);
    const b = await db().brand.create({ data: { slug: "open", name: "Open Brand", overview: "This overview has been approved for everyone to read.", classification: "UNVERIFIED", status: "PUBLISHED" } });
    await db().reviewDecision.create({ data: { entityType: "brands", entityId: b.id, action: "APPROVED", userId: staff.EDITOR.id } });
  });
  afterAll(async () => { await Promise.all([owner.end(), site.end()]); await rm(dir, { recursive: true, force: true }); });

  it("passes a clean build, and lists what it publishes", async () => {
    const r = await look({ "brands/open.html": page("This overview has been approved for everyone to read.") });
    expect(r.problems).toEqual([]);
    expect(r.records).toEqual(["Brand: Open Brand"]);
  });
  it("finds unpublished text and records, however they got there", async () => {
    const d = await db().brand.create({ data: { slug: "hidden", name: "Hidden Brand", overview: "Nobody outside the team’s office & lab may read this yet.", classification: "UNVERIFIED", status: "IN_REVIEW" } });
    expect((await look({ "news.html": page("Nobody outside the <b></b>team’s office &amp; lab may read this yet") })).problems.join()).toMatch(/private or unpublished Brand/);
    expect((await look({ "search-index.json": JSON.stringify([d.id]) })).problems.join()).toMatch(/not public/);
    expect((await look({ "brands/hidden.html": page("") })).problems.join()).toMatch(/no published record/);
  });
  it("finds private correspondence, notes and what visitors sent", async () => {
    const inv = await db().investigation.create({ data: { slug: "inv-x", title: "X", summary: "x" } });
    await db().correspondence.create({ data: { investigationId: inv.id, direction: "INBOUND", kind: "SUBSTANTIVE_REPLY", occurredAt: today(), subject: "Re", body: "Hello. Our supplier contract forbids us from naming the laboratory." } });
    await db().internalNote.create({ data: { entityType: "brands", entityId: "x", body: "Call the source back on Thursday about the leaked memo" } });
    expect((await look({ "a.html": page("our supplier contract forbids us from naming the laboratory") })).problems.join()).toMatch(/Correspondence/);
    expect((await look({ "a.html": page("call the source back on thursday about the leaked memo") })).problems.join()).toMatch(/InternalNote/);
    const received = { emails: ["reader@mail.test"], texts: ["I work at the factory and I saw something there"] };
    expect((await look({ "a.html": page("reader@mail.test") }, received)).problems.join()).toMatch(/visitor's/);
    expect((await look({ "a.html": page("I work at the factory, and I saw something there!") }, received)).problems.join()).toMatch(/message from a visitor/);
  });
  it("finds credentials, admin addresses, forms and files that do not belong", async () => {
    for (const [name, text, expected] of [
      ["a.js", 'x="correct-horse-battery"', /password or key/], ["a.js", `x="${Buffer.from("correct-horse-battery").toString("base64")}"`, /password or key/],
      ["a.html", page('<a href="/admin/login">x</a>'), /admin or server address/], ["a.js", 'fetch("/api/analytics")', /admin or server address/],
      ["admin/login.html", page(""), /private system/], ["a.html", page('<form method="post"></form>'), /needs a server/], ["a.html", "<html></html>", /no security policy/],
      ["a.js", "//# sourceMappingURL=a.js.map", /source map/], ["a.js.map", "{}", /not a kind of file/], [".env", "x", /not a kind of file/],
      ["a.txt", "postgresql://x", /database address/], ["a.html", page("Fictional demo</span>"), /demonstration/], ["a.json", '{"status":"DRAFT"}', /unpublished status/],
      ["files/cabc.pdf", "x", /approved public document/], ["a.html", page("someone@company.test"), /email address/],
    ] as [string, string, RegExp][]) expect((await look({ [name]: text })).problems.join(), name + text).toMatch(expected);
  });
  it("finds a live record that nobody approved, and notices when a build becomes outdated", async () => {
    const files = { "brands/open.html": page("This overview has been approved for everyone to read.") };
    await db().company.create({ data: { slug: "slipped", name: "Slipped In", status: "PUBLISHED" } });
    expect((await look(files)).problems.join()).toMatch(/never approved/);
    await db().company.deleteMany({ where: { slug: "slipped" } });
    await db().brand.update({ where: { slug: "open" }, data: { status: "DRAFT" } });
    expect((await look(files)).problems.join()).toMatch(/no published record.*|private or unpublished Brand/);
  });
});
