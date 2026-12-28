import { publicDb } from "@/lib/db";
import { env } from "@/lib/env";
export const dynamic = "force-dynamic";
const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);
export async function GET() {
  const rows = await publicDb().article.findMany({ where: { isDemo: false }, orderBy: { publishedAt: "desc" }, take: 30 });
  const items = rows.map((a) => `<item><title>${esc(a.title)}</title><link>${env.siteUrl}/news/${a.slug}</link><guid>${env.siteUrl}/news/${a.slug}</guid><pubDate>${(a.publishedAt ?? a.createdAt).toUTCString()}</pubDate><description>${esc(a.summary)}</description></item>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Humane Future</title><link>${env.siteUrl}</link><description>News and investigations from Humane Future</description>${items}</channel></rss>`, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
