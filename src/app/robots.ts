import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  return env.allowIndexing
    ? { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/search", "/newsletter"] }, sitemap: `${env.siteUrl}/sitemap.xml` }
    : { rules: { userAgent: "*", disallow: "/" } };
}
