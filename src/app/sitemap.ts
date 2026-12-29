import type { MetadataRoute } from "next";
import { ABOUT } from "@/content/about";
import { publicDb } from "@/lib/db";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = publicDb();
  const q = { select: { slug: true, updatedAt: true }, where: { isDemo: false } };
  const [brands, companies, investigations, evidence, articles, campaigns] = await Promise.all([db.brand.findMany(q), db.company.findMany(q), db.investigation.findMany(q), db.evidence.findMany(q), db.article.findMany(q), db.campaign.findMany(q)]);
  const pages = ["", "/brands", ...(env.brandRequests ? ["/brands/request"] : []), "/accountability", "/accountability/criteria", "/evidence", "/alternatives", "/action", "/action/checklist", "/petitions", "/reach-out", "/reach-out/templates", "/reach-out/companies", "/dissection", "/dissection/anatomy", "/dissection/states", "/news", "/news/corrections", "/about", "/about/photo-credits", "/contact", ...Object.keys(ABOUT).map((s) => `/about/${s}`)];
  const of = (base: string, rows: { slug: string; updatedAt: Date }[]) => rows.map((r) => ({ url: `${env.siteUrl}${base}/${r.slug}`, lastModified: r.updatedAt }));
  return [...pages.map((p) => ({ url: `${env.siteUrl}${p}` })), ...of("/brands", brands), ...of("/companies", companies), ...of("/accountability", investigations), ...of("/evidence", evidence), ...of("/news", articles), ...of("/action", campaigns)];
}
