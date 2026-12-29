import { createHash } from "node:crypto";
import { ABOUT, policyText, type Setup } from "@/content/about";
import { env } from "@/lib/env";
import { STATIC } from "@/lib/static-site";

/** How this copy is set up, which decides what the policies have to say. */
export const setup = (): Setup => ({ server: !STATIC, cloudflare: STATIC || env.trustProxy === "cloudflare", analytics: !!env.cloudflareAnalyticsToken, requests: env.brandRequests });

/** Changes whenever a word of any policy changes, or a setting changes what the policies say. */
export const policyVersion = (s: Setup) =>
  createHash("sha256").update(JSON.stringify(Object.entries(ABOUT).map(([slug, p]) => [slug, p.title, p.intro, policyText(slug, s)]))).digest("hex").slice(0, 12);

/** Pages say that they are drafts until exactly this wording has been reviewed. See "./hf site approve-policies". */
export const policiesReviewed = () => process.env.POLICIES_REVIEWED === policyVersion(setup());
