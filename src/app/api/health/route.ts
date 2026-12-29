import { publicDb } from "@/lib/db";
export const dynamic = "force-dynamic";
/** For Docker health checks and Uptime Kuma. Reveals nothing beyond up or down. */
export async function GET() {
  try {
    await publicDb().$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
