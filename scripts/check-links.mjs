#!/usr/bin/env node
/** Follows every internal link and reports broken ones: node scripts/check-links.mjs http://127.0.0.1:3490 [--external] */
const base = new URL(process.argv[2] ?? "http://127.0.0.1:3490").origin;
const alsoExternal = process.argv.includes("--external");
const seen = new Map([["/", "start"]]), queue = ["/"], external = new Map(), broken = [], anchors = [], ids = new Map();
const decode = (s) => s.replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
async function visit(path) {
  const res = await fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(30_000) }).catch((e) => ({ status: String(e.message), headers: new Headers() }));
  if (res.status >= 300 && res.status < 400) return add(res.headers.get("location"), path, path);
  if (res.status !== 200) return broken.push(`${res.status} ${path} (linked from ${seen.get(path)})`);
  if (!res.headers.get("content-type")?.includes("text/html")) return res.body?.cancel();
  const html = (await res.text()).split("<script").map((part, i) => (i ? part.slice(part.indexOf("</script>") + 9) : part)).join("");
  ids.set(path, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1]))));
  for (const m of html.matchAll(/<a\s[^>]*href="([^"]*)"/g)) add(decode(m[1]), path, path);
}
function add(href, from) {
  if (!href || /^(mailto|tel):/.test(href)) return;
  const url = new URL(href, base + from);
  if (url.origin !== base) return external.set(url.href.split("#")[0], from);
  const path = url.pathname + url.search;
  if (url.hash) anchors.push([path, decodeURIComponent(url.hash.slice(1)), from]);
  if (!seen.has(path)) { seen.set(path, from); queue.push(path); }
}
const running = new Set();
while (queue.length || running.size) {
  while (queue.length && running.size < 8 && seen.size < 3000) { const p = visit(queue.shift()).finally(() => running.delete(p)); running.add(p); }
  await Promise.race(running);
}
for (const [path, id, from] of anchors) if (ids.has(path) && !ids.get(path).has(id)) broken.push(`missing #${id} on ${path} (linked from ${from})`);
if (alsoExternal) {
  for (const [url, from] of external) {
    if (/\.example(\/|$)/.test(new URL(url).origin + "/")) continue;
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { "user-agent": "Mozilla/5.0 (link check)" } }).catch(() => ({ status: "no answer" }));
    // 401, 403 and 429 usually mean the site refuses automated checks, so a person has to look.
    if (res.status === 200) continue;
    if ([401, 403, 429].includes(res.status)) console.log(`check by hand: ${res.status} ${url}`);
    else broken.push(`${res.status} ${url} (linked from ${from})`);
  }
}
console.log(`${seen.size} internal addresses and ${external.size} external links found.`);
if (broken.length) { console.error(`\nBroken:\n  ${[...new Set(broken)].join("\n  ")}`); process.exit(1); }
console.log("No broken links.");
