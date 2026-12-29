import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ABOUT, policyText } from "@/content/about";
import { MAILBOX_EMAILS } from "@/content/contacts";
import { decrypt, encrypt } from "@/lib/crypto";
import { proxy } from "@/proxy";

const token = "ab".repeat(16);
function visit(address: string, headers: Record<string, string> = {}, env: Record<string, string> = {}) {
  for (const [k, v] of Object.entries({ APP_ENV: "production", SITE_MODE: "public", SITE_URL: "https://example.org", CF_WEB_ANALYTICS_TOKEN: token, ...env })) vi.stubEnv(k, v);
  return proxy(new NextRequest(address, { headers }));
}
const counted = (r: Response) => [r.headers.get("x-middleware-request-x-hf-analytics"), /cloudflareinsights/.test(r.headers.get("content-security-policy") ?? "")];
afterEach(() => vi.unstubAllEnvs());

describe("behind Cloudflare", () => {
  it("the admin container refuses anything that came through Cloudflare", () => {
    for (const h of ["cf-ray", "cf-connecting-ip", "cdn-loop"]) expect(visit("https://example.org/admin/login", { [h]: "x" }, { SITE_MODE: "admin" }).status).toBe(404);
    expect(visit("https://example.org/admin/login", {}, { SITE_MODE: "admin" }).status).toBe(200);
  });
  it("the public container has no admin area", () => {
    for (const p of ["/admin", "/admin/data", "/api/admin/export"]) expect(visit(`https://example.org${p}`).status).toBe(404);
  });
  it("sends www and plain http to the one address", () => {
    const r = visit("http://web:3000/brands?q=a", { host: "www.example.org", "cf-ray": "x" });
    expect([r.status, r.headers.get("location")]).toEqual([308, "https://example.org/brands?q=a"]);
    expect(visit("http://web:3000/", { host: "example.org", "cf-ray": "x", "x-forwarded-proto": "http" }).status).toBe(308);
    expect(visit("http://web:3000/", { host: "example.org", "cf-ray": "x", "x-forwarded-proto": "https" }).status).toBe(200);
    expect(visit("http://web:3000//evil.example", { host: "www.example.org", "cf-ray": "x" }).headers.get("location")).toMatch(/^https:\/\/example\.org\//);
  });
});

describe("Cloudflare Web Analytics", () => {
  it("counts ordinary pages only, and only with a valid token", () => {
    expect(counted(visit("https://example.org/brands"))).toEqual(["1", true]);
    for (const p of ["/newsletter?token=abc", "/newsletter", "/contact", "/search", "/reach-out", "/reach-out/representatives", "/dissection", "/brands?q=x"]) expect(counted(visit(`https://example.org${p}`)), p).toEqual(["0", false]);
    expect(counted(visit("https://example.org/brands", {}, { CF_WEB_ANALYTICS_TOKEN: "" }))).toEqual(["0", false]);
    expect(counted(visit("https://example.org/brands", {}, { CF_WEB_ANALYTICS_TOKEN: '"><script>' }))).toEqual(["0", false]);
  });
  it("respects privacy signals, and cannot be switched on by a visitor", () => {
    expect(counted(visit("https://example.org/brands", { "sec-gpc": "1" }))).toEqual(["0", false]);
    expect(counted(visit("https://example.org/brands", { dnt: "1", "x-hf-analytics": "1" }))).toEqual(["0", false]);
  });
  it("never runs in the admin area", () => expect(counted(visit("https://example.org/", {}, { SITE_MODE: "admin" }))).toEqual(["0", false]));
  it("changes the privacy page to match", () => {
    const says = (server: boolean, cloudflare: boolean, analytics: boolean, requests = server) => policyText("privacy", { server, cloudflare, analytics, requests });
    expect(says(true, false, false)).toMatch(/load nothing/);
    expect(says(false, true, true)).toMatch(/We use Cloudflare Web Analytics/);
    expect(says(false, true, false)).toMatch(/do not use an analytics service/);
    expect(says(false, true, false)).not.toMatch(/If you subscribe|encrypted when stored/);
    expect(says(true, false, false)).toMatch(/If you subscribe/);
    expect(says(false, true, false)).toMatch(/This site cannot receive forms/);
    expect(says(false, true, false)).not.toMatch(/Brand requests/);
    expect(says(false, true, false, true)).toMatch(/Cloudflare holds the request until[^]*Apart from brand requests/);
  });
});

describe("policies", () => {
  const all = [true, false].flatMap((server) => [true, false].flatMap((on) => Object.keys(ABOUT).map((slug) => [slug, policyText(slug, { server, cloudflare: !server, analytics: on, requests: on })] as const)));
  it("never claim a legal status, an exemption or perfect safety", () => {
    for (const [slug, text] of all) expect(text, slug).not.toMatch(/501\(c\)|we are exempt|(fully|is|are) compliant|unhackable|100% secure|completely secure/i);
  });
  it("show only the project's own mailboxes", () => {
    for (const [slug, text] of all) for (const [m] of text.matchAll(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g)) expect(MAILBOX_EMAILS, slug).toContain(m);
  });
  it("link to each other correctly", () => {
    for (const [slug, text] of all) for (const [, to] of text.matchAll(/\(\/about\/([\w-]+)\)/g)) expect([...Object.keys(ABOUT), "photo-credits"], slug).toContain(to);
  });
});

it("the public site's key cannot open staff two-step keys", () => {
  vi.stubEnv("APP_SECRET", "a".repeat(40));
  vi.stubEnv("FORM_SECRET", "b".repeat(40));
  const sealed = encrypt("totp", "staff");
  expect(decrypt(sealed, "staff")).toBe("totp");
  expect(() => decrypt(sealed)).toThrow();
});

it("the tunnel configuration leads only to the public container", () => {
  const text = readFileSync("deploy/cloudflared.yml.template", "utf8");
  expect([...text.matchAll(/service: (.+)/g)].map((m) => m[1])).toEqual(["http://web:3000", "http://web:3000", "http_status:404"]);
});

it("picks a free Tailscale port, never 443 or 8443, and changes nothing", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "hf-"));
  const status = { TCP: { "443": { HTTPS: true }, "8443": { HTTPS: true }, "9443": { HTTPS: true } }, Web: { "host.tail.example:9443": { Handlers: { "/": { Proxy: "http://127.0.0.1:9444" } } } } };
  writeFileSync(path.join(dir, "status.json"), JSON.stringify(status, null, 2));
  writeFileSync(path.join(dir, "tailscale"), `#!/bin/sh\necho "$*" >> "${dir}/calls"\n[ "$3" = "--json" ] && cat "${dir}/status.json"\nexit 0\n`, { mode: 0o755 });
  const out = execFileSync("bash", ["hf", "tailscale"], { env: { ...process.env, PATH: `${dir}:${process.env.PATH}` } }).toString();
  expect(out).toContain("already serves here: 443 8443 9443");
  expect(out).toContain("--https=9444 ");
  expect(new Set(readFileSync(path.join(dir, "calls"), "utf8").trim().split("\n"))).toEqual(new Set(["serve status --json", "serve status"]));
});
