import { z } from "zod";
import { cleanRequest, REQUEST_TOPIC, requestText } from "./brand-request";
import { encrypt } from "./crypto";
import { db } from "./db";

const Items = z.object({ items: z.array(z.object({ id: z.string().regex(/^r:[0-9a-f-]{36}$/), brand: z.unknown().optional(), note: z.unknown().optional(), at: z.unknown().optional() })).max(100) });

/**
 * Fetches brand requests that visitors left at the web host, files them in the admin inbox and removes
 * them there. This computer calls out; nothing calls in. Whatever arrives is treated as untrusted text.
 */
export async function collectRequests(siteUrl: string, key: string) {
  // A redirect could carry the key to another address, so it counts as an error.
  const call = async (init: RequestInit) => {
    const r = await fetch(`${siteUrl}/requests`, { ...init, redirect: "error", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, signal: AbortSignal.timeout(20_000) });
    if (!r.ok) throw new Error(`Brand requests could not be collected (${r.status}).`);
    return r.json() as Promise<unknown>;
  };
  const { items } = Items.parse(await call({ method: "GET" }));
  if (!items.length) return 0;
  const rows = items.flatMap((x) => {
    const clean = cleanRequest(x);
    const at = typeof x.at === "string" ? new Date(x.at) : new Date(NaN);
    return clean ? [{ id: x.id, topic: REQUEST_TOPIC, contentEncrypted: encrypt(JSON.stringify({ message: requestText(clean) })), createdAt: at.getTime() <= Date.now() ? at : new Date() }] : [];
  });
  // The id comes from the host, so collecting the same request twice files it once.
  const { count } = await db().inboundMessage.createMany({ data: rows, skipDuplicates: true });
  await call({ method: "DELETE", body: JSON.stringify({ ids: items.map((x) => x.id) }) });
  return count;
}
