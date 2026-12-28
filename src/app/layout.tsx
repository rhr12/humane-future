import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { env } from "@/lib/env";
import "./globals.css";
import { STATIC } from "@/lib/static-site";

const newsreader = localFont({
  src: [
    { path: "./fonts/newsreader-latin-opsz-normal.woff2", style: "normal", weight: "200 800" },
    { path: "./fonts/newsreader-latin-opsz-italic.woff2", style: "italic", weight: "200 800" },
  ],
  variable: "--font-newsreader",
  display: "swap",
});
const hanken = localFont({ src: "./fonts/hanken-grotesk-latin-wght-normal.woff2", weight: "100 900", variable: "--font-hanken", display: "swap" });

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: "Humane Future: A kinder world for everyone", template: "%s | Humane Future" },
    description:
      "An independent animal rights advocacy project working to end unnecessary animal suffering through education, corporate accountability, transparency and compassionate action.",
    openGraph: { siteName: "Humane Future", type: "website", images: ["/images/social-card.png"] },
    twitter: { card: "summary_large_image" },
    robots: env.allowIndexing ? undefined : { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#121814" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" className={`${newsreader.variable} ${hanken.variable}`} suppressHydrationWarning>
      <head>
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("hf-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}${STATIC ? "if(location.search)document.documentElement.dataset.filtering=1" : ""}` }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
