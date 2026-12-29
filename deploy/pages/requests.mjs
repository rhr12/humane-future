/**
 * Prepares Cloudflare to hold brand requests: one key-value store, connected to the released site
 * only, and the key that lets the project's own computer collect them. Run by "./hf site requests".
 */
const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, PAGES_PROJECT: project, COLLECT_KEY: key } = process.env;
const TITLE = `${project}-requests`;
const stop = (message) => { console.error(message); process.exit(1); };
if (!token || !account || !project || !/^[a-f0-9]{64}$/.test(key ?? "")) stop("Something is missing. Run this as ./hf site requests.");

async function api(path, init = {}) {
  const r = await fetch(`${process.env.CLOUDFLARE_API ?? "https://api.cloudflare.com/client/v4"}/accounts/${account}${path}`, { ...init, headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, signal: AbortSignal.timeout(30_000) });
  const body = await r.json().catch(() => ({}));
  if (r.ok && body.success) return body.result;
  const why = (body.errors ?? []).map((e) => `${e.code}: ${e.message}`).join("; ") || `status ${r.status}`;
  if (path.startsWith("/storage") && (r.status === 401 || r.status === 403)) stop(`Cloudflare refused (${why}).\nThe API token needs one more permission: Account, Workers KV Storage, Edit. Add it to the token, then run this again.`);
  stop(`Cloudflare refused (${why}).`);
}

let store;
for (let page = 1; !store; page++) {
  const found = await api(`/storage/kv/namespaces?per_page=100&page=${page}`);
  store = found.find((n) => n.title === TITLE);
  if (found.length < 100) break;
}
store ??= await api("/storage/kv/namespaces", { method: "POST", body: JSON.stringify({ title: TITLE }) });
await api(`/pages/projects/${project}`, { method: "PATCH", body: JSON.stringify({ deployment_configs: { production: { kv_namespaces: { REQUESTS: { namespace_id: store.id } }, env_vars: { COLLECT_KEY: { type: "secret_text", value: key } } } } }) });
const after = await api(`/pages/projects/${project}`);
if (after.deployment_configs?.production?.kv_namespaces?.REQUESTS?.namespace_id !== store.id) stop("Cloudflare did not keep the setting. Nothing was switched on.");
console.log("Cloudflare is ready to hold brand requests.");
