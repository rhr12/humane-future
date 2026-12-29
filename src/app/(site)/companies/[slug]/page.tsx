import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ClassificationMark, Crumbs, DateText, DemoTag, External, Facts, Section } from "@/components/ui";
import { publicDb } from "@/lib/db";

type Props = { params: Promise<{ slug: string }> };
const load = cache((slug: string) => publicDb().company.findUnique({ where: { slug }, include: { brands: { orderBy: { name: "asc" } }, investigations: true, statements: true, policyChanges: { orderBy: { occurredAt: "desc" } } } }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await load((await params).slug);
  return c ? { title: c.name, description: c.description?.slice(0, 155) } : {};
}

export default async function CompanyPage({ params }: Props) {
  const c = await load((await params).slug);
  if (!c) notFound();
  return (
    <>
      <Crumbs items={[["Brand database", "/brands"]]} />
      <div className="wrap grid gap-x-16 gap-y-8 pb-10 pt-6 lg:grid-cols-[1.600fr_1fr]">
        <div><h1 className="title">{c.name} <DemoTag show={c.isDemo} /></h1><p className="lede mt-4 max-w-[52ch] text-muted">{c.description}</p></div>
        <Facts items={[["Country", c.country ?? "Not documented"], ["Website", c.websiteUrl && <External key="w" href={c.websiteUrl}>Official site</External>]]} />
      </div>
      <div className="wrap divide-y divide-line border-t border-line">
        <Section title="Brands in our database">
          {c.brands.length ? <ul className="rule-list">{c.brands.map((b) => <li key={b.id} className="flex flex-wrap justify-between gap-3 py-4"><Link className="link" href={`/brands/${b.slug}`}>{b.name}</Link><ClassificationMark value={b.classification} /></li>)}</ul> : <p className="text-muted">None published yet.</p>}
        </Section>
        {c.statements.length > 0 && <Section title="Company statements" intro="What the company says about itself."><ul className="space-y-7">{c.statements.map((s) => <li key={s.id} className="max-w-[68ch]">{s.isVerbatim ? <blockquote className="font-serif text-[1.3rem] leading-snug">“{s.text}”</blockquote> : <p>{s.text}</p>}<p className="hint mt-2"><External href={s.sourceUrl}>Source</External>{s.accessedAt && <> · Read <DateText date={s.accessedAt} /></>}</p></li>)}</ul></Section>}
        {c.policyChanges.length > 0 && <Section title="Policy and ownership changes"><ol className="rule-list">{c.policyChanges.map((x) => <li key={x.id} className="grid gap-x-8 py-4 sm:grid-cols-[11rem_1fr]"><DateText date={x.occurredAt} /><div><strong>{x.title}</strong><p className="text-muted">{x.description} {x.sourceUrl && <External href={x.sourceUrl}>Source</External>}</p></div></li>)}</ol></Section>}
        {c.investigations.length > 0 && <Section title="Investigations"><ul className="rule-list">{c.investigations.map((i) => <li key={i.id} className="py-4"><Link className="link" href={`/accountability/${i.slug}`}>{i.title}</Link></li>)}</ul></Section>}
      </div>
    </>
  );
}
