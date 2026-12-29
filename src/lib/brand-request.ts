/** Shared by the form, the server and the collector. The Worker in scripts/static/worker.js applies the same limits. */
export const BRAND_MAX = 100, NOTE_MAX = 500;
const tidy = (v: unknown, max: number, line: boolean) => (typeof v === "string" ? v.replace(line ? /[\p{C}\s]+/gu : /[^\P{C}\n]+/gu, " ").trim().slice(0, max) : "");

export function cleanRequest(input: { brand?: unknown; note?: unknown }) {
  const brand = tidy(input.brand, BRAND_MAX, true), note = tidy(input.note, NOTE_MAX, false);
  return brand.length >= 2 ? { brand, note } : null;
}
export const requestText = (r: { brand: string; note: string }) => [`Brand: ${r.brand}`, r.note].filter(Boolean).join("\n\n");
export const REQUEST_TOPIC = "Brand request";
export const THANKS = "Thank you. Your request has been received, and a person will read it. We cannot promise to research every brand.";
