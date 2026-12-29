import { delegation } from "@/lib/representatives";
import { STATES } from "@/lib/states";
import { STATIC } from "@/lib/static-site";
export const dynamic = "force-dynamic";
/** One file per state, used only while exporting the static site. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const state = /^([A-Z]{2})\.json$/.exec((await params).file)?.[1];
  if (!STATIC || !state || !STATES[state]) return new Response("Not found", { status: 404 });
  return Response.json(await delegation(state));
}
