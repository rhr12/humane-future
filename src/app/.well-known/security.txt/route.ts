import { MAILBOX } from "@/content/contacts";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
/** RFC 9116. The date moves forward each time the site is built. */
export function GET() {
  const expires = new Date(Date.now() + 300 * 86_400_000).toISOString().replace(/\.\d+Z$/, "Z");
  return new Response(`Contact: mailto:${MAILBOX.security.email}\nExpires: ${expires}\nPreferred-Languages: en\nCanonical: ${env.siteUrl}/.well-known/security.txt\nPolicy: ${env.siteUrl}/about/security\n`, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
