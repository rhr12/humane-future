/**
 * True only in the build that becomes static files for the public web host. That build has no
 * server behind it, so filters, search and the representative finder run in the browser.
 */
export const STATIC = process.env.NEXT_PUBLIC_STATIC_SITE === "1";

/** Page size for lists. The static site renders every row once and pages through them in the browser. */
export const listSize = (size: number) => (STATIC ? 100_000 : size);

/** Marks a row with what the browser needs to search and filter it. Only text that is already public. */
export function facets(search: (string | null | undefined)[], filters: Record<string, string | string[] | null | undefined> = {}): Record<string, string> {
  if (!STATIC) return {};
  const f = Object.fromEntries(Object.entries(filters).filter(([, v]) => v).map(([k, v]) => [k, [v].flat()]));
  return { "data-q": search.filter(Boolean).join("\n").toLowerCase(), "data-f": JSON.stringify(f) };
}

/** Static hosting works out the type of a document from its extension. */
export const fileHref = (f: { id: string; filename: string }) => `/files/${f.id}${STATIC ? (/\.\w{2,4}$/.exec(f.filename)?.[0] ?? "") : ""}`;
