/**
 * The only code that runs at the web host. It takes brand requests from the public form and
 * holds them until the project's own computer collects them. Nothing connects to that computer.
 *   POST /requests    a visitor sends a brand and an optional note
 *   GET, DELETE       the collector reads and removes them, with a key
 * No address, browser or other detail of the visitor is stored. Uncollected requests expire.
 */
const KEEP_SECONDS = 30 * 86400, PAGE = 50;
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
const tidy = (v, max, line) => (typeof v === "string" ? v.replace(line ? /[\p{C}\s]+/gu : /[^\P{C}\n]+/gu, " ").trim().slice(0, max) : "");
const digest = (s) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));

/** Compares digests, so the time taken says nothing about the key. */
async function holdsKey(request, key) {
  const given = /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "")?.[1] ?? "";
  const [a, b] = (await Promise.all([digest(given), digest(key)])).map((x) => new Uint8Array(x));
  let different = 0;
  for (let i = 0; i < a.length; i++) different |= a[i] ^ b[i];
  return different === 0;
}

async function receive(request, env) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply({ error: "origin" }, 403);
  if (!/^application\/json\b/.test(request.headers.get("content-type") ?? "") || Number(request.headers.get("content-length") ?? Infinity) > 4000) return reply({ error: "size" }, 413);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return reply({ error: "form" }, 400);
  if (body.website) return reply({ ok: true }); // a hidden field that only programs fill in
  const brand = tidy(body.brand, 100, true), note = tidy(body.note, 500, false);
  if (brand.length < 2) return reply({ error: "brand" }, 400);
  await env.REQUESTS.put(`r:${crypto.randomUUID()}`, JSON.stringify({ brand, note, at: new Date().toISOString() }), { expirationTtl: KEEP_SECONDS });
  return reply({ ok: true });
}

const worker = {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== "/requests") return env.ASSETS.fetch(request);
    // Previews and local copies have no store, so they say so instead of losing a request.
    if (!env.REQUESTS || !env.COLLECT_KEY || env.COLLECT_KEY.length < 32) return reply({ error: "closed" }, 503);
    try {
      if (request.method === "POST") return await receive(request, env);
      if (request.method !== "GET" && request.method !== "DELETE") return reply({ error: "method" }, 405);
      if (!(await holdsKey(request, env.COLLECT_KEY))) return reply({ error: "not found" }, 404);
      if (request.method === "DELETE") {
        const { ids } = await request.json();
        await Promise.all(ids.filter((id) => /^r:[0-9a-f-]{36}$/.test(id)).slice(0, PAGE).map((id) => env.REQUESTS.delete(id)));
        return reply({ ok: true });
      }
      const { keys } = await env.REQUESTS.list({ prefix: "r:", limit: PAGE });
      const items = await Promise.all(keys.map(async ({ name }) => ({ id: name, ...(await env.REQUESTS.get(name, "json")) })));
      return reply({ items });
    } catch {
      return reply({ error: "busy" }, 503); // for example, the free daily allowance is used up
    }
  },
};
export default worker;
