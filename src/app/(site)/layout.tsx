import Link from "next/link";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { Beacon, MobileMenu, NavLinks, ThemeToggle } from "@/components/client";
import { Mark, Wordmark } from "@/components/logo";
import { inGroup } from "@/components/policy-links";
import { GROUPS } from "@/content/about";
import { env } from "@/lib/env";
import { STATIC } from "@/lib/static-site";

const FOOTER: [string, [string, string][]][] = [
  ["Research", [["/brands", "Brand database"], ["/accountability", "Accountability tracker"], ["/evidence", "Evidence library"], ["/alternatives", "Cruelty-free alternatives"], ["/news", "News and investigations"]]],
  ["Take part", [["/action", "Action center"], ["/petitions", "Petitions"], ["/reach-out", "Contact directory"], ["/reach-out/companies", "Email a company"], ["/reach-out/templates", "Letters and scripts"], ["/dissection", "Dissection alternatives"]]],
  ["Humane Future", [["/about", "About us"], ["/contact", "Contact"], ["/news/corrections", "Corrections log"], ["/accountability/criteria", "Scoring criteria"], ["/about/photo-credits", "Photo credits"]]],
];

function FooterNav({ title, links, level: H = "h2" }: { title: string; links: [string, string][]; level?: "h2" | "h3" }) {
  return (
    <nav aria-label={title}>
      <H className="font-sans text-[1rem] font-semibold tracking-normal">{title}</H>
      <ul className="mt-3 space-y-0.5 text-[.9688rem] text-band-muted">
        {links.map(([href, label]) => <li key={href}><Link href={href} className="inline-block py-1 underline-offset-4 hover:text-band-ink hover:underline">{label}</Link></li>)}
      </ul>
    </nav>
  );
}

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const h = await headers();
  const analytics = h.get("x-hf-analytics") === "1" ? env.cloudflareAnalyticsToken : null;
  return (
    <>
      <a href="#main" className="btn sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50">Skip to main content</a>
      {env.showDemo && (
        <aside aria-label="Demonstration notice" className="bg-sage px-4 py-2 text-center text-[.9375rem] font-medium text-[#17241b]">
          Demonstration mode. Records tagged “Fictional demo” are invented and describe no real company.
        </aside>
      )}
      <header className="sticky top-0 z-40 border-b border-line bg-bg">
        <div className="wrap relative flex min-h-[4.75rem] items-center justify-between gap-3 sm:gap-6">
          <Link href="/" className="flex shrink-0 text-link" aria-label="Humane Future, home"><Wordmark id="mark-header" /></Link>
          <nav aria-label="Main" className="hidden nav:block"><NavLinks className="flex gap-x-6 text-[1rem]" /></nav>
          <div className="flex items-center gap-1.5">
            <Link href="/search" aria-label="Search the site" title="Search" className="grid h-10 w-10 place-items-center rounded-[3px] hover:bg-sunken">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500" /><path d="m15.500 15.500 5 5" /></svg>
            </Link>
            <ThemeToggle />
            <MobileMenu />
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <footer className="on-band mt-16 bg-band text-band-ink">
        <div className="wrap grid gap-12 py-14 lg:grid-cols-[1.1fr_2.4fr]">
          <div>
            <Mark className="h-16 w-16" id="mark-footer" />
            <p className="mt-4 font-serif text-2xl">Humane Future</p>
            <p className="mt-1 text-band-muted">A kinder world for everyone.</p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3">
            {FOOTER.map(([title, links]) => <FooterNav key={title} title={title} links={links} />)}
          </div>
        </div>
        <div className="border-t border-[#ffffff2e]">
          <section aria-labelledby="legal" className="wrap grid gap-x-12 gap-y-8 py-12 lg:grid-cols-[1.1fr_2.4fr]">
            <div>
              <h2 id="legal" className="font-serif text-[1.500rem] leading-tight">Legal and transparency</h2>
              <p className="mt-2 max-w-[34ch] text-[.9688rem] text-band-muted">How we work, what we promise, and how to hold us to it.</p>
            </div>
            <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 md:grid-cols-3">
              {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((g) => <FooterNav key={g} title={GROUPS[g]} level="h3" links={inGroup(g).map((p) => [p.href, p.label])} />)}
            </div>
          </section>
        </div>
        <div className="border-t border-[#ffffff2e]">
          <div className="wrap py-5 text-[.9375rem] text-band-muted">
            <p className="max-w-[80ch]">Humane Future is an independent, noncommercial animal rights advocacy project. It is not a registered charity, nonprofit corporation, government agency or certification program, and it does not solicit donations.</p>
          </div>
        </div>
      </footer>
      {!STATIC && <Beacon />}
      {/* "spa": false keeps it from following later clicks, some of which lead to pages it must not see. */}
      {analytics && STATIC && <script src="/analytics.js" defer data-token={analytics} data-host={new URL(env.siteUrl).hostname} />}
      {/* eslint-disable-next-line @next/next/no-sync-scripts -- module scripts never block the page */}
      {analytics && !STATIC && <script type="module" nonce={h.get("x-nonce") ?? undefined} src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: analytics, spa: false })} />}
    </>
  );
}
