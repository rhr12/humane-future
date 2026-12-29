import { searchIndex } from "@/lib/search-index";
import { STATIC } from "@/lib/static-site";
export const dynamic = "force-dynamic";
/** Used only while exporting the static site. */
export const GET = async () => (STATIC ? Response.json(await searchIndex()) : new Response("Not found", { status: 404 }));
