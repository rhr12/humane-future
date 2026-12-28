import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";

const run = promisify(execFile);
export const MAX_BYTES = 25 * 1024 * 1024;
export const MAX_PAGES = 60;
const PIXEL_LIMIT = 60_000_000;

export type Box = { page: number; x: number; y: number; w: number; h: number };

/** Trust the bytes, not the file name or the browser. */
export function sniff(b: Buffer) {
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return { mime: "application/pdf", ext: "pdf" };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

/** Render every page to pixels. Hidden text, layers, scripts, attachments and metadata do not survive this. */
export async function toPages(data: Buffer, mime: string): Promise<Buffer[]> {
  if (mime !== "application/pdf") {
    return [await sharp(data, { limitInputPixels: PIXEL_LIMIT }).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).flatten({ background: "#fff" }).png().toBuffer()];
  }
  const dir = await mkdtemp(path.join(os.tmpdir(), "hf-doc-"));
  try {
    const input = path.join(dir, "in.pdf");
    await writeFile(input, data, { mode: 0o600 });
    const { stdout } = await run("pdfinfo", [input], { timeout: 15_000 });
    const count = Number(/^Pages:\s+(\d+)/m.exec(stdout)?.[1] ?? 0);
    if (!count) throw new Error("This PDF could not be read.");
    if (count > MAX_PAGES) throw new Error(`Please split documents longer than ${MAX_PAGES} pages.`);
    await run("pdftoppm", ["-png", "-r", "130", "-scale-to", "1800", input, path.join(dir, "p")], { timeout: 90_000 });
    const names = (await readdir(dir)).filter((n) => n.endsWith(".png")).sort();
    return await Promise.all(names.map((n) => readFile(path.join(dir, n))));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Build the public copy: black boxes are burned into the pixels and nothing from the original file is reused. */
export async function publicCopy(pages: Buffer[], boxes: Box[], asPdf: boolean) {
  const flat = await Promise.all(
    pages.map(async (page, i) => {
      const { width, height } = await sharp(page).metadata();
      const overlay = boxes.filter((b) => b.page === i + 1).map((b) => {
        const left = Math.max(0, Math.floor(b.x * width)), top = Math.max(0, Math.floor(b.y * height));
        return { left, top, input: { create: { width: Math.max(1, Math.min(width - left, Math.ceil(b.w * width))), height: Math.max(1, Math.min(height - top, Math.ceil(b.h * height))), channels: 3 as const, background: "#000" } } };
      });
      const data = await sharp(page).flatten({ background: "#fff" }).composite(overlay).jpeg({ quality: 82 }).toBuffer();
      return { data, width, height };
    }),
  );
  if (!asPdf) return { data: flat[0]!.data, mime: "image/jpeg", ext: "jpg" };
  const pdf = await PDFDocument.create({ updateMetadata: false });
  for (const p of flat) {
    const image = await pdf.embedJpg(p.data);
    const scale = 612 / p.width;
    pdf.addPage([612, p.height * scale]).drawImage(image, { x: 0, y: 0, width: 612, height: p.height * scale });
  }
  return { data: Buffer.from(await pdf.save()), mime: "application/pdf", ext: "pdf" };
}

export const storageName = (ext: string) => `${randomUUID()}.${ext}`;
