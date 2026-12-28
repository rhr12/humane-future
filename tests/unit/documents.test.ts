import { execFileSync } from "node:child_process";
import { PDFDocument, StandardFonts } from "pdf-lib";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { publicCopy, sniff, toPages } from "@/lib/documents";

async function secretPdf() {
  const pdf = await PDFDocument.create();
  pdf.setAuthor("Private Person");
  pdf.setTitle("SECRET-TITLE");
  const page = pdf.addPage([612, 792]);
  page.drawText("SECRET-BODY", { x: 60, y: 700, size: 30, font: await pdf.embedFont(StandardFonts.Helvetica) });
  pdf.addPage([612, 792]);
  return Buffer.from(await pdf.save({ useObjectStreams: false }));
}
const poppler = (() => { try { execFileSync("pdftoppm", ["-v"], { stdio: "ignore" }); return true; } catch { return false; } })();

describe("public copies of documents", () => {
  it("identifies files by content, not name", () => {
    expect(sniff(Buffer.from("%PDF-1.7"))?.ext).toBe("pdf");
    expect(sniff(Buffer.from("<html><script>"))).toBeNull();
    expect(sniff(Buffer.from("MZ"))).toBeNull();
  });

  it.runIf(poppler)("keeps no text, title or author from the original PDF, and burns boxes in", async () => {
    const original = await secretPdf();
    const pages = await toPages(original, "application/pdf");
    expect(pages).toHaveLength(2);
    const copy = await publicCopy(pages, [{ page: 1, x: 0, y: 0, w: 1, h: 0.2 }], true);
    const out = await PDFDocument.load(copy.data, { updateMetadata: false });
    expect(out.getPageCount()).toBe(2);
    expect(out.getAuthor()).toBeUndefined();
    expect(out.getTitle()).toBeUndefined();
    expect(copy.data.toString("latin1")).not.toMatch(/SECRET|Private Person/);
    // Render the public copy and look at the covered strip: it must be solid black.
    const [first] = await toPages(copy.data, "application/pdf");
    const { width, height } = await sharp(first!).metadata();
    // stats() reads the original input, so the crop has to be written out first.
    const strip = await sharp(await sharp(first!).extract({ left: 0, top: 0, width, height: Math.floor(height * 0.19) }).png().toBuffer()).stats();
    expect(Math.max(...strip.channels.slice(0, 3).map((c) => c.max))).toBeLessThan(12);
  });

  it("removes camera and location data from photographs", async () => {
    const photo = await sharp({ create: { width: 300, height: 200, channels: 3, background: "#88aa77" } }).withExif({ IFD0: { Artist: "Private Person" }, IFD3: { GPSLatitude: "51/1 30/1 0/1" } }).jpeg().toBuffer();
    expect(photo.includes("Private Person")).toBe(true);
    const copy = await publicCopy(await toPages(photo, "image/jpeg"), [{ page: 1, x: 0.5, y: 0.5, w: 0.9, h: 0.9 }], false);
    expect((await sharp(copy.data).metadata()).exif).toBeUndefined();
    expect(copy.data.includes("Private Person")).toBe(false);
  });
});
