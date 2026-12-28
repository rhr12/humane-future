import { publicDb } from "@/lib/db";
import { readStored } from "@/lib/storage";

/** Sanitized public copies only: row-level security hides files not linked to published evidence. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const file = await publicDb().publicFile.findUnique({ where: { id: (await params).id.replace(/\.\w{2,4}$/, "") } });
  if (!file) return new Response("Not found", { status: 404 });
  const data = await readStored("public", file.storageName).catch(() => null);
  if (!data) return new Response("Not found", { status: 404 });
  const inline = file.mimeType.startsWith("image/");
  return new Response(new Uint8Array(data), {
    headers: {
      "content-type": file.mimeType,
      "content-length": String(data.length),
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${file.filename.replace(/[^\w.-]/g, "_")}"`,
      "x-content-type-options": "nosniff",
      // Never cached, so withdrawing a document takes effect at once.
      "cache-control": "private, no-store",
    },
  });
}
