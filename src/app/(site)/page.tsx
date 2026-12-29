import Image from "next/image";
import Link from "next/link";
import { DateText, DemoTag, Empty, Status } from "@/components/ui";
import { NewsletterForm } from "@/components/forms";
import { Mark } from "@/components/logo";
import { publicDb } from "@/lib/db";
import { formatNumber } from "@/lib/format";
import { ARTICLE_TYPE, CATEGORY, RESPONSE } from "@/lib/labels";
import { STATIC } from "@/lib/static-site";

export default async function Home() {
  const db = publicDb();
  const [brandCount, verifiedCount, evidenceCount, investigationCount, inquiries, investigations, articles, petitions, brands] = await Promise.all([
    db.brand.count(),
    db.brand.count({ where: { classification: "VERIFIED_CRUELTY_FREE" } }),
    db.evidence.count(),
    db.investigation.count(),
    db.investigation.aggregate({ _sum: { inquiryCount: true } }),
    db.investigation.findMany({ orderBy: [{ featured: "desc" }, { updatedAt: "desc" }], take: 3, include: { company: true } }),
    db.article.findMany({ orderBy: [{ publishedAt: "desc" }], take: 4 }),
    db.petition.findMany({ where: { campaignStatus: "ACTIVE" }, orderBy: [{ featured: "desc" }, { updatedAt: "desc" }], take: 3 }),
    db.brand.findMany({ where: { classification: "VERIFIED_CRUELTY_FREE" }, orderBy: [{ featured: "desc" }, { name: "asc" }], take: 6 }),
  ]);
  const stats: [number, string, string][] = [
    [brandCount, "brand profiles published", "/brands"],
    [verifiedCount, "brands independently certified cruelty-free", "/brands?classification=VERIFIED_CRUELTY_FREE"],
    [evidenceCount, "sources in the evidence library", "/evidence"],
    [investigationCount, "investigations open to the public", "/accountability"],
    [inquiries._sum.inquiryCount ?? 0, "inquiries sent to companies", "/accountability"],
  ];

  return (
    <>
      <section className="on-photo relative isolate flex min-h-[max(34rem,calc(100svh-5rem))] items-end overflow-hidden bg-[#1c2f20] text-white">
        <Image src="/images/hero-rabbit.jpg" alt="A wild cottontail rabbit resting in long grass at the edge of shade" fill priority quality={78} sizes="100vw" className="hero-photo -z-20 origin-[0%_60%] scale-[1.1] object-cover object-[43%_42%] md:object-[60%_42%]" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#0d1c12e6_0%,#0d1c12b8_38%,#0d1c1226_72%,transparent),linear-gradient(0deg,#0d1c12cc,transparent_55%)]" />
        <div className="wrap hero-copy pb-14 pt-28 md:pb-20">
          <Mark className="h-20 w-20 md:h-24 md:w-24" id="mark-hero" />
          <h1 className="display mt-3">Humane Future</h1>
          <p className="mt-4 font-serif text-[clamp(1.4rem,1.1rem+1.200vw,2.1rem)] italic">A kinder world for everyone.</p>
          <p className="mt-5 max-w-[46ch] text-[1.125rem] text-[#eef2e8]">
            We document how companies treat animals, publish the evidence, and help people ask for better.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/brands" className="btn btn-light">Look up a brand</Link>
            <Link href="/action" className="btn btn-ghost">Take action</Link>
          </div>
        </div>
      </section>

      <section aria-label="Our mission" className="wrap grid gap-10 py-16 md:py-24 lg:grid-cols-[1.700fr_1fr] lg:gap-20">
        <p className="font-serif text-[clamp(1.6rem,1.2rem+1.500vw,2.5rem)] leading-[1.28] tracking-[-0.012em]">
          Humane Future is an independent animal rights advocacy project dedicated to ending unnecessary animal suffering through education, corporate accountability, transparency, and compassionate action.
        </p>
        <div className="self-end text-muted">
          <p>Every classification we publish comes with a written justification and a link to its source. When we do not know something, we say so.</p>
          <p className="mt-4"><Link href="/about/methodology" className="link">How we do our research</Link></p>
        </div>
      </section>

      <section aria-labelledby="numbers" className="border-y border-line bg-surface">
        <div className="wrap py-10">
          <h2 id="numbers" className="sr-only">Our published record</h2>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-5">
            {stats.map(([n, label, href]) => (
              <div key={label} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-[.9688rem] leading-snug text-muted"><Link href={href} className="underline-offset-4 hover:underline">{label}</Link></dt>
                <dd className="font-serif text-[2.6rem] leading-none tabular-nums text-link">{formatNumber(n)}</dd>
              </div>
            ))}
          </dl>
          <p className="hint mt-7">Counted from our database when this page loaded.</p>
        </div>
      </section>

      <section aria-labelledby="investigations" className="wrap py-16 md:py-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.900fr] lg:gap-16">
          <div>
            <h2 id="investigations" className="title">Investigations</h2>
            <p className="mt-4 max-w-[40ch] text-muted">We write to companies, record what they say, and publish the exchange. Every company is invited to respond, and silence is never treated as proof of wrongdoing.</p>
            <p className="mt-5"><Link href="/accountability" className="link">Open the accountability tracker</Link></p>
          </div>
          {investigations.length ? (
            <ul className="rule-list">
              {investigations.map((i) => (
                <li key={i.id} className="py-6">
                  <h3 className="text-[1.6rem]">
                    <Link href={`/accountability/${i.slug}`} className="decoration-1 underline-offset-4 hover:underline">{i.title}</Link> <DemoTag show={i.isDemo} />
                  </h3>
                  <p className="mt-2 max-w-[62ch] text-muted">{i.summary}</p>
                  <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
                    <Status tone={RESPONSE[i.responseStatus].tone}>{RESPONSE[i.responseStatus].label}</Status>
                    {i.company && <span className="text-[.9375rem] text-muted">{i.company.name}</span>}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No investigations have been published yet.">Our first inquiries will appear here once they have been reviewed.</Empty>
          )}
        </div>
      </section>

      <section aria-labelledby="brands" className="bg-sunken">
        <div className="wrap grid gap-12 py-16 md:py-24 lg:grid-cols-[1.150fr_1fr] lg:gap-20">
          <div>
            <h2 id="brands" className="title">Independently certified cruelty-free</h2>
            <p className="mt-4 max-w-[52ch] text-muted">These brands hold a current independent certification that we checked at its source.</p>
            {brands.length ? (
              <ul className="rule-list mt-8">
                {brands.map((b) => (
                  <li key={b.id}>
                    <Link href={`/brands/${b.slug}`} className="group flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
                      <span className="font-serif text-[1.5rem] leading-tight decoration-1 underline-offset-4 group-hover:underline">{b.name} <DemoTag show={b.isDemo} /></span>
                      <span className="text-[.9375rem] text-muted">{b.categories.map((c) => CATEGORY[c]).join(", ")}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-8"><Empty title="No brand has completed verification yet.">We list a brand here only after confirming its certification at the source.</Empty></div>
            )}
            <p className="mt-6"><Link href="/alternatives" className="link">Find a cruelty-free alternative</Link></p>
          </div>
          <figure className="relative min-h-80 overflow-hidden rounded-[3px] lg:min-h-full">
            <Image src="/images/vole-moss.jpg" alt="A bank vole eating on a bed of moss" fill sizes="(min-width: 64rem) 34rem, 100vw" className="object-cover" />
          </figure>
        </div>
      </section>

      <section className="wrap grid gap-14 py-16 md:py-24 lg:grid-cols-[1.500fr_1fr] lg:gap-20">
        <div aria-labelledby="news">
          <div className="flex flex-wrap items-baseline justify-between gap-4"><h2 id="news" className="title">Latest news and research</h2><Link href="/news" className="link">All articles</Link></div>
          {articles.length ? (
            <ul className="rule-list mt-7">
              {articles.map((a) => (
                <li key={a.id} className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[9rem_1fr]">
                  <p className="text-[.9375rem] text-muted"><DateText date={a.publishedAt} style="medium" /><br />{ARTICLE_TYPE[a.type]}</p>
                  <div>
                    <h3 className="text-[1.350rem]"><Link href={`/news/${a.slug}`} className="decoration-1 underline-offset-4 hover:underline">{a.title}</Link> <DemoTag show={a.isDemo} /></h3>
                    <p className="mt-1.5 text-muted">{a.summary}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : <div className="mt-7"><Empty title="Our first articles are being prepared." /></div>}
        </div>
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-4"><h2 id="petitions" className="title">Petitions</h2><Link href="/petitions" className="link">All petitions</Link></div>
          {petitions.length ? (
            <ul className="rule-list mt-7">
              {petitions.map((p) => (
                <li key={p.id} className="py-5">
                  <h3 className="text-[1.350rem]"><Link href={`/petitions#${p.slug}`} className="decoration-1 underline-offset-4 hover:underline">{p.title}</Link> <DemoTag show={p.isDemo} /></h3>
                  <p className="mt-1.5 text-[.9688rem] text-muted">Organized by {p.organizer}. {p.eligibility}</p>
                </li>
              ))}
            </ul>
          ) : <div className="mt-7"><Empty title="No active petitions are listed right now." /></div>}
        </div>
      </section>

      <section aria-label="Our vision" className="on-photo relative isolate overflow-hidden text-white">
        <Image src="/images/sheep-hills.jpg" alt="A white sheep standing on a hillside above a green valley" fill sizes="100vw" className="-z-20 origin-right scale-[1.18] object-cover object-[50%_38%]" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(270deg,#122016ee,#122016cc_36%,#12201600_66%)]" />
        <div className="wrap flex justify-end py-24 md:py-36">
          <div className="max-w-[30rem]">
            <p className="font-serif text-[clamp(1.6rem,1.2rem+1.400vw,2.4rem)] leading-[1.28]">Our vision is a world where every living being is treated with dignity, respect, and kindness.</p>
            <p className="mt-7"><Link href="/about" className="btn btn-ghost">About Humane Future</Link></p>
          </div>
        </div>
      </section>

      <section aria-labelledby="newsletter" className="wrap grid gap-8 pt-16 md:pt-20 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 id="newsletter" className="title">News, only when there is some</h2>
          <p className="mt-4 max-w-[50ch] text-muted">{STATIC ? "New investigations and corrections, as we publish them." : "An occasional email about new investigations and corrections. Your address is encrypted, never shared, and deleted when you unsubscribe. Our emails contain no tracking pixels."}</p>
        </div>
        <NewsletterForm />
      </section>
    </>
  );
}
