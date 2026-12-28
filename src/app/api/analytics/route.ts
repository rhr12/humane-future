import { intakeDb } from "@/lib/db";
import { allow, callerKey } from "@/lib/rate-limit";

const KNOWN = /^\/(?:$|(?:brands|companies|alternatives|accountability|evidence|action|petitions|dissection|reach-out|news|about|contact|search|newsletter)(?:\/[a-z0-9-]{1,120}){0,2}$)/;
const done = () => new Response(null, { status: 204 });

/** Adds one to today's total for a page. No query string, address or identifier is kept. */
export async function POST(request: Request) {
  if (request.headers.get("sec-gpc") === "1" || request.headers.get("dnt") === "1") return done();
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return done();
  const raw = await request.text();
  if (raw.length > 300) return done();
  let path: unknown;
  try {
    path = JSON.parse(raw).path;
  } catch {
    return done();
  }
  if (typeof path !== "string" || !KNOWN.test(path)) return done();
  const db = intakeDb();
  if (!(await allow(db, `view:${await callerKey()}`, 600, 3600))) return done();
  await db.$executeRaw`INSERT INTO internal."PageView" AS v (day, path, views) VALUES (current_date, ${path}, 1) ON CONFLICT (day, path) DO UPDATE SET views = v.views + 1`;
  return done();
}
