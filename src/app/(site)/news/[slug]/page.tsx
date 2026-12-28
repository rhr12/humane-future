import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { cache } from "react";
import { ShareButton } from "@/components/client";
import { Markdown } from "@/components/markdown";
import { Crumbs, DateText, DemoTag, Status } from "@/components/ui";
import { publicDb } from "@/lib/db";
import { ARTICLE_TYPE, CORRECTION_KIND, NATURE } from "@/lib/labels";

type Props = { params: Promise<{ slug: string }> };
const load = cache((slug: string) => publicDb().article.findUnique({ where: { slug }, include: { evidence: true, investigation: true, corrections: { orderBy: { issuedAt: "desc" } } } }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await load((await params).slug);
  return a ? { title: a.title, description: a.summary.slice(0, 155), openGraph: { type: "article", publishedTime: a.publishedAt?.toISOString(), images: [a.imagePath ?? "/images/social-card.png"] } } : {};
}
export default async function ArticlePage({ params }: Props) {
  const a = await load((await params).slug);
  if (!a) notFound();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const ld = { "@context": "https://schema.org", "@type": "NewsArticle", headline: a.title, datePublished: a.publishedAt, dateModified: a.updatedAt, author: { "@type": "Organization", name: "Humane Future" } };
  return (
    <>
      <script type="application/ld+json" nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <Crumbs items={[["News", "/news"]]} />
      <article className="wrap pb-8 pt-7">
        <header className="max-w-[52rem]">
          <p className="text-muted">{ARTICLE_TYPE[a.type]}</p>
          <h1 className="title mt-2">{a.title} <DemoTag show={a.isDemo} /></h1>
          <p className="lede mt-5 text-muted">{a.summary}</p>
          <p className="mt-5 text-[.9688rem] text-muted">{a.byline}, <DateText date={a.publishedAt} /></p>
          {a.type === "OPINION" && <p className="mt-3"><Status tone="neutral">Editorial opinion</Status></p>}
        </header>
        {a.retracted && <p className="mt-7 max-w-[66ch] border-l-[3px] border-alert pl-5 font-semibold">This article has been retracted. We keep it online, with the reason below, so the record stays complete.</p>}
        {a.imagePath && <div className="relative mt-9 aspect-[2/1] overflow-hidden rounded-[3px]"><Image src={a.imagePath} alt={a.imageAlt ?? ""} fill sizes="(min-width: 80rem) 74rem, 100vw" className="object-cover" /></div>}
        <div className="mt-10 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,42rem)_1fr]">
          <Markdown className="text-[1.125rem]">{a.body}</Markdown>
          <aside className="space-y-9">
            <ShareButton title={a.title} />
            {a.corrections.length > 0 && <section aria-labelledby="cor"><h2 id="cor" className="text-xl">Corrections</h2><ul className="mt-3 space-y-4">{a.corrections.map((c) => <li key={c.id}><strong>{CORRECTION_KIND[c.kind]}, <DateText date={c.issuedAt} style="medium" /></strong><p className="text-muted">{c.description}</p></li>)}</ul></section>}
            {a.evidence.length > 0 && <section aria-labelledby="src"><h2 id="src" className="text-xl">Sources</h2><ul className="mt-3 space-y-3">{a.evidence.map((e) => <li key={e.id}><Link className="link" href={`/evidence/${e.slug}`}>{e.title}</Link><span className="hint block">{NATURE[e.nature].label}</span></li>)}</ul></section>}
            {a.investigation && <section><h2 className="text-xl">Investigation</h2><p className="mt-3"><Link className="link" href={`/accountability/${a.investigation.slug}`}>{a.investigation.title}</Link></p></section>}
            <p className="hint">Found an error? <Link className="link" href="/contact?topic=correction">Tell us</Link>.</p>
          </aside>
        </div>
      </article>
    </>
  );
}
