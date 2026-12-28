import { authorize } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { readStored } from "@/lib/storage";

/** Page images of private originals, for signed-in staff only. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string; page: string }> }) {
  try { await authorize("correspondence.read"); } catch { return new Response("Not found", { status: 404 }); }
  const { id, page } = await params;
  const file = await db().storedFile.findUnique({ where: { id } });
  const n = Number(page);
  if (!file || !Number.isInteger(n) || n < 1 || n > file.pageCount) return new Response("Not found", { status: 404 });
  const data = await readStored("private", `${file.storageName.replace(/\.\w+$/, "")}-p${n}.png`).catch(() => null);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), { headers: { "content-type": "image/png", "cache-control": "private, no-store" } });
}
