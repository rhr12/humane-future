const long = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });
const medium = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export const formatDate = (d: Date | null | undefined, style: "long" | "medium" = "long") =>
  d ? (style === "long" ? long : medium).format(d) : null;
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
export const formatNumber = (n: number) => n.toLocaleString("en-US");
export const formatPrice = (cents: number | null, currency: string) =>
  cents === null ? null : new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
export const plural = (n: number, one: string, many = `${one}s`) => `${formatNumber(n)} ${n === 1 ? one : many}`;
export const today = () => new Date(new Date().toISOString().slice(0, 10));

const STALE_DAYS = 365;
/** A record needs review when its due date has passed, or it was last checked over a year ago. */
export function isStale(verifiedAt: Date | null | undefined, reviewDueAt?: Date | null) {
  if (reviewDueAt) return reviewDueAt < today();
  return !!verifiedAt && Date.now() - verifiedAt.getTime() > STALE_DAYS * 86_400_000;
}

export type Params = Record<string, string | string[] | undefined>;
export const one = (p: Params, key: string) => {
  const v = p[key];
  return (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 120) || undefined;
};
/** Accept a query-string value only if it is a member of the given enum. */
export const oneOf = <T extends string>(p: Params, key: string, allowed: Record<T, unknown>) => {
  const v = one(p, key);
  return v && Object.hasOwn(allowed, v) ? (v as T) : undefined;
};
export const pageOf = (p: Params) => Math.min(500, Math.max(1, Number.parseInt(one(p, "page") ?? "1", 10) || 1));
/** Only http(s) links are ever rendered from stored data. */
export const safeUrl = (url: string | null | undefined) =>
  url && (/^https?:\/\//i.test(url) || /^\/(?!\/)/.test(url)) ? url : undefined;

/** Which Congress is sitting on a given date. New ones are seated on 3 January of odd years. */
export function congressOn(date: Date) {
  const beforeSeating = date.getUTCMonth() === 0 && date.getUTCDate() < 3;
  return Math.floor((date.getUTCFullYear() - (beforeSeating ? 1 : 0) - 1789) / 2) + 1;
}
