import { headers } from "next/headers";
import type { PrismaClient } from "@/generated/prisma/client";
import { keyedHash } from "./crypto";
import { env } from "./env";

/**
 * A short-lived, keyed fingerprint of the caller. The address itself is never
 * stored, and the key rotates daily so entries cannot be linked across days.
 */
export async function callerKey() {
  const h = await headers();
  const address = env.trustProxy === "cloudflare" ? h.get("cf-connecting-ip") : env.trustProxy ? h.get("x-forwarded-for")?.split(",").at(-1)?.trim() : null;
  // One home usually holds a whole IPv6 /64, so count it as one caller.
  const forwarded = address?.includes(":") ? address.split(":").slice(0, 4).join(":") : address;
  const day = new Date().toISOString().slice(0, 10);
  return keyedHash(`${day}:${forwarded ?? "direct"}`, "caller").slice(0, 24);
}

/** Fixed-window limiter, atomic in PostgreSQL so it holds across containers. */
export async function allow(client: PrismaClient, key: string, limit: number, windowSeconds: number) {
  const rows = await client.$queryRaw<{ count: number }[]>`
    INSERT INTO internal."RateLimit" AS r (key, count, "expiresAt")
    VALUES (${key}, 1, now() AT TIME ZONE 'utc' + make_interval(secs => ${windowSeconds}::int))
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN r."expiresAt" < now() AT TIME ZONE 'utc' THEN 1 ELSE r.count + 1 END,
      "expiresAt" = CASE WHEN r."expiresAt" < now() AT TIME ZONE 'utc'
        THEN excluded."expiresAt" ELSE r."expiresAt" END
    RETURNING count`;
  if (Math.random() < 0.02) {
    await client.$executeRaw`DELETE FROM internal."RateLimit" WHERE "expiresAt" < now() AT TIME ZONE 'utc'`;
  }
  return (rows[0]?.count ?? 1) <= limit;
}
