/**
 * Saves the public site as plain files. Runs in its own container, which holds one credential:
 * the read-only public database login. Row-level security limits that login to published records,
 * so an unpublished record cannot reach this program at all.
 *
 *   node scripts/static/export.mjs <output folder>
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const out = path.resolve(process.argv[2] ?? "");
if (!process.argv[2]) throw new Error("Say where to write the site.");
const root = process.env.EXPORT_APP ?? process.cwd();
const site = new URL(process.env.SITE_URL ?? "");
if (site.protocol !== "https:") throw new Error("SITE_URL must be the public https address before the site can be exported.");
const port = Number(process.env.EXPORT_PORT ?? 3900), base = `http://127.0.0.1:${port}`;
const analytics = /^[a-f0-9]{32}$/.test(process.env.CF_WEB_ANALYTICS_TOKEN ?? "");
const STATES = "AL AK AS AZ AR CA CO CT DE DC FL GA GU HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND MP OH OK OR PA PR RI SC SD TN TX VI UT VT VA WA WV WI WY".split(" ");

const server = spawn(process.execPath, ["server.js"], { cwd: root, env: { ...process.env, PORT: String(port), HOSTNAME: "127.0.0.1", SITE_MODE: "public" }, stdio: ["ignore", "ignore", "inherit"] });
const stop = () => server.kill();
process.on("exit", stop);
const get = (p) => fetch(base + p, { redirect: "manual", signal: AbortSignal.timeout(60_000) });
for (let i = 0; ; i++) {
  if (await get("/robots.txt").then((r) => r.ok, () => false)) break;
  if (i > 120 || server.exitCode !== null) throw new Error("The site did not start.");
  await new Promise((r) => setTimeout(r, 250));
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const save = async (rel, data) => { const f = path.join(out, rel); if (!f.startsWith(out + path.sep)) throw new Error(`Unsafe path ${rel}`); await mkdir(path.dirname(f), { recursive: true }); await writeFile(f, data); };
const decode = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

/** Only these exact inline scripts may run on this page. The web host adds the other rules by header. */
function withPolicy(html) {
  const hashes = new Set();
  for (const m of html.matchAll(/<script\b([^>]*)>([^]*?)<\/script\b[^>]*>/gi)) {
    if (/\ssrc=/.test(m[1]) || /application\/(ld\+)?json/.test(m[1])) continue;
    hashes.add(`'sha256-${createHash("sha256").update(m[2]).digest("base64")}'`);
  }
  const counted = html.includes("/analytics.js"); // pages that never load it may not reach it either
  const policy = ["default-src 'self'", `script-src 'self' ${[...hashes].join(" ")}${counted ? " https://static.cloudflareinsights.com" : ""}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self'", `connect-src 'self'${counted ? " https://cloudflareinsights.com" : ""}`, "object-src 'none'", "base-uri 'none'", "form-action 'self'"].join("; ");
  if (!/<head[^>]*>/.test(html)) throw new Error("A page has no head element.");
  return html.replace(/<head[^>]*>/, (h) => `${h}<meta http-equiv="Content-Security-Policy" content="${policy}"/>`);
}

const pages = new Map([["/", "start"]]), queue = ["/"], images = new Set(), files = new Set();
const add = (href, from) => {
  const u = new URL(decode(href), base + from);
  if (u.origin !== base) return;
  const p = u.pathname;
  if (p.startsWith("/files/")) return files.add(p);
  if (/\.\w{2,5}$/.test(p) || pages.has(p)) return;
  pages.set(p, from); queue.push(p);
};
for (const m of (await (await get("/sitemap.xml")).text()).matchAll(/<loc>([^<]+)<\/loc>/g)) add(new URL(decode(m[1])).pathname, "/");
for (const p of ["/search", "/newsletter", "/alternatives/compare"]) add(p, "/");
const collect = (html, from) => {
  for (const m of html.matchAll(/<a\s[^>]*?href="([^"]*)"/g)) if (!/^(mailto|tel):/.test(m[1])) add(m[1], from);
  for (const m of html.matchAll(/src="(\/files\/[^"]+)"/g)) files.add(m[1]);
  for (const m of html.matchAll(/\/_img(\/[\w/.-]+?)-(\d+)\.webp/g)) images.add(`${m[1]} ${m[2]}`);
};
async function visit(p) {
  const res = await get(p);
  if (res.status !== 200 || !res.headers.get("content-type")?.includes("text/html")) throw new Error(`${p} answered ${res.status}, linked from ${pages.get(p)}. Nothing was exported.`);
  const html = await res.text();
  collect(html, p);
  await save(p === "/" ? "index.html" : `${p.slice(1)}.html`, withPolicy(html));
}
const running = new Set();
while (queue.length || running.size) {
  while (queue.length && running.size < 8) { const v = visit(queue.shift()).finally(() => running.delete(v)); running.add(v); }
  await Promise.race(running);
}

const missing = await get("/search/no-such-page") /* under /search, where analytics is never loaded */;
if (missing.status !== 404) throw new Error("The “not found” page did not answer 404.");
const lost = await missing.text();
collect(lost, "/");
await save("404.html", withPolicy(lost));
for (const p of ["/robots.txt", "/.well-known/security.txt", "/sitemap.xml", "/feed.xml", "/search-index.json", ...STATES.map((s) => `/data/representatives/${s}.json`), ...files]) {
  const res = await get(p);
  if (!res.ok) throw new Error(`${p} answered ${res.status}. Nothing was exported.`);
  await save(p.slice(1), Buffer.from(await res.arrayBuffer()));
}

await cp(path.join(root, ".next/static"), path.join(out, "_next/static"), { recursive: true, filter: (f) => !f.endsWith(".map") });
await cp(path.join(root, "public"), out, { recursive: true });
// The icon is served by the framework, under the address the pages use.
for (const m of new Set([...(await readFile(path.join(out, "index.html"), "utf8")).matchAll(/href="(\/[\w-]+\.(?:svg|ico|png))(?:\?[^"]*)?"/g)].map((x) => x[1]))) await save(m.slice(1), Buffer.from(await (await get(m)).arrayBuffer()));
for (const i of images) {
  const [src, width] = i.split(" ");
  await save(`_img${src}-${width}.webp`, await sharp(path.join(root, "public", src)).resize({ width: Number(width), withoutEnlargement: true }).webp({ quality: 76 }).toBuffer());
}

if (analytics) await save("analytics.js", `/* Loads Cloudflare Web Analytics on ordinary reading pages of the real site, unless the visitor asks not to be tracked. */
(function () {
  var me = document.currentScript, n = navigator;
  if (n.doNotTrack === "1" || n.globalPrivacyControl || location.search || location.hostname !== me.dataset.host) return;
  var s = document.createElement("script");
  s.type = "module"; s.src = "https://static.cloudflareinsights.com/beacon.min.js";
  s.setAttribute("data-cf-beacon", JSON.stringify({ token: me.dataset.token, spa: false }));
  document.body.appendChild(s);
})();
`);

const common = `/*
  ! Access-Control-Allow-Origin
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()
  Cross-Origin-Opener-Policy: same-origin
  Strict-Transport-Security: max-age=31536000
  Content-Security-Policy: frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'

/_next/static/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable

/_img/*
  ! Cache-Control
  Cache-Control: public, max-age=86400

/files/*
  ! Cache-Control
  Cache-Control: no-store
  Content-Disposition: attachment

/feed.xml
  ! Content-Type
  Content-Type: application/rss+xml; charset=utf-8

https://:project.pages.dev/*
  X-Robots-Tag: noindex

https://:version.:project.pages.dev/*
  X-Robots-Tag: noindex
`;
await save("_headers", common);
// One small program at the web host, which runs for this address alone. Every other page is a plain file.
if (process.env.BRAND_REQUESTS === "true") {
  await save("_worker.js", await readFile(new URL("./worker.js", import.meta.url)));
  await save("_routes.json", JSON.stringify({ version: 1, include: ["/requests"], exclude: [] }));
}

const list = async (dir) => (await Promise.all((await readdir(dir, { withFileTypes: true })).map((e) => (e.isDirectory() ? list(path.join(dir, e.name)) : [path.join(dir, e.name)])))).flat();
console.log(`Saved ${pages.size} pages, ${(await list(out)).length} files in all.`);
stop();
process.exit(0);
