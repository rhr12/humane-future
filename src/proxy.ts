import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { STATIC } from "@/lib/static-site";

/**
 * Cloudflare Web Analytics loads only on ordinary reading pages: never where the address or
 * the form could say something about the visitor, and never for those who ask not to be tracked.
 */
function countsVisit(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  return (
    process.env.SITE_MODE !== "admin" && !!env.cloudflareAnalyticsToken && !search &&
    !/^\/(newsletter|contact|search|reach-out|dissection)(\/|$)/.test(pathname) &&
    request.headers.get("sec-gpc") !== "1" && request.headers.get("dnt") !== "1"
  );
}

/**
 * Runs before every page. Two jobs:
 *   1. In the public container, make the admin area not exist.
 *   2. Attach a strict, per-request Content Security Policy and hardening headers.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdmin = /^\/(admin|api\/admin)(\/|$)/.test(pathname);

  if (isAdmin && process.env.SITE_MODE !== "admin") {
    return new NextResponse("Not found", { status: 404, headers: { "content-type": "text/plain" } });
  }

  const production = process.env.APP_ENV === "production";
  // The admin container is for the private network only. Anything that passed through
  // Cloudflare arrived from the internet by mistake, so it gets nothing at all.
  if (production && process.env.SITE_MODE === "admin" && ["cf-ray", "cf-connecting-ip", "cdn-loop"].some((h) => request.headers.has(h))) {
    return new NextResponse("Not found", { status: 404, headers: { "content-type": "text/plain" } });
  }
  const site = process.env.SITE_URL ?? "";
  if (production && process.env.SITE_MODE !== "admin" && site.startsWith("https://") && request.headers.has("cf-ray")) {
    // One address for the site: https, without www.
    const { host } = new URL(site);
    if (request.headers.get("host") === `www.${host}` || request.headers.get("x-forwarded-proto") === "http") {
      return NextResponse.redirect(`https://${host}${pathname}${request.nextUrl.search}`, 308);
    }
  }
  const analytics = countsVisit(request);

  if (STATIC) {
    // Pages are being saved as files. The exporter writes their security policy itself.
    const headers = new Headers(request.headers);
    headers.set("x-hf-analytics", analytics ? "1" : "0");
    return NextResponse.next({ request: { headers } });
  }

  const nonce = btoa(crypto.randomUUID());
  const insights = analytics ? " https://cloudflareinsights.com" : "";
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${insights}${dev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);
  headers.set("x-hf-analytics", analytics ? "1" : "0"); // always overwritten, so visitors cannot choose it

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), browsing-topics=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  if (process.env.APP_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=31536000");
  }
  if (isAdmin) {
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|images/|downloads/|icon.svg|favicon.ico).*)"],
};
