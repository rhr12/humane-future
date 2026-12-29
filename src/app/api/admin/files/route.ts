import { audit } from "@/lib/audit";
import { authorize, Forbidden } from "@/lib/auth/session";
import { sha256 } from "@/lib/crypto";
import { db } from "@/lib/db";
import { MAX_BYTES, sniff, storageName, toPages } from "@/lib/documents";
import { removeStored, writeStored } from "@/lib/storage";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // Server actions check the origin themselves; a route handler has to do it here.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return fail("This request did not come from the admin site.", 403);
  let user;
  try { user = await authorize("files.write"); } catch (e) { return fail(e instanceof Forbidden ? e.message : "Not allowed.", 403); }
  if (Number(request.headers.get("content-length") ?? Infinity) > MAX_BYTES + 100_000) return fail("Files can be at most 25 MB.", 413);

  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File) || !file.size) return fail("Choose a file first.");
  if (file.size > MAX_BYTES) return fail("Files can be at most 25 MB.", 413);
  const data = Buffer.from(await file.arrayBuffer());
  const type = sniff(data);
  if (!type) return fail("Only PDF, PNG, JPEG and WebP files are accepted.");

  let pages: Buffer[];
  try { pages = await toPages(data, type.mime); } catch (e) {
    return fail(e instanceof Error && /^(Please|This PDF)/.test(e.message) ? e.message : "This file could not be read. It may be damaged or password-protected.");
  }
  const name = storageName(type.ext);
  const base = name.replace(/\.\w+$/, "");
  const written: string[] = [];
  try {
    for (const [n, d] of [[name, data] as const, ...pages.map((p, i) => [`${base}-p${i + 1}.png`, p] as const)]) { await writeStored("private", n, d); written.push(n); }
    const row = await db().storedFile.create({ data: { storageName: name, originalName: file.name.replace(/[^\p{L}\p{N} ._()-]/gu, "_").slice(0, 160) || "file", mimeType: type.mime, sizeBytes: data.length, sha256: sha256(data), pageCount: pages.length } });
    await audit(user, "file.upload", { type: "files", id: row.id });
    return Response.json({ id: row.id });
  } catch (e) {
    console.error("Upload failed:", e);
    await Promise.all(written.map((n) => removeStored("private", n)));
    return fail("The file could not be stored.", 500);
  }
}
