import type { Metadata } from "next";
import Link from "next/link";
import { DemoTag, Empty, Filters, PageHeader } from "@/components/ui";
import { publicDb } from "@/lib/db";
import { one, plural, type Params } from "@/lib/format";
import { CLASSIFICATION } from "@/lib/labels";
import { STATIC } from "@/lib/static-site";
import { StaticSearch } from "@/static/search";
export const metadata: Metadata = { title: "Search", robots: { index: false } };
type Hit = { href: string; title: string; text: string; isDemo: boolean };
export default async function Search({ searchParams }: { searchParams: Promise<Params> }) {
  const q = one(await searchParams, "q");
  const c = { contains: q, mode: "insensitive" as const };
  const db = publicDb();
  const groups: [string, Hit[]][] = !q || STATIC ? [] : await Promise.all([
    db.brand.findMany({ where: { OR: [{ name: c }, { company: { name: c } }] }, take: 10 }).then((r) => ["Brands", r.map((x) => ({ href: `/brands/${x.slug}`, title: x.name, text: CLASSIFICATION[x.classification].label, isDemo: x.isDemo }))] as [string, Hit[]]),
    db.investigation.findMany({ where: { OR: [{ title: c }, { summary: c }] }, take: 10 }).then((r) => ["Investigations", r.map((x) => ({ href: `/accountability/${x.slug}`, title: x.title, text: x.summary, isDemo: x.isDemo }))] as [string, Hit[]]),
    db.article.findMany({ where: { OR: [{ title: c }, { summary: c }, { body: c }] }, take: 10 }).then((r) => ["News", r.map((x) => ({ href: `/news/${x.slug}`, title: x.title, text: x.summary, isDemo: x.isDemo }))] as [string, Hit[]]),
    db.evidence.findMany({ where: { OR: [{ title: c }, { author: c }, { summary: c }] }, take: 10 }).then((r) => ["Evidence", r.map((x) => ({ href: `/evidence/${x.slug}`, title: x.title, text: x.author, isDemo: x.isDemo }))] as [string, Hit[]]),
    db.contact.findMany({ where: { OR: [{ organization: c }, { purpose: c }] }, take: 10 }).then((r) => ["Contacts", r.map((x) => ({ href: `/reach-out#${x.slug}`, title: x.organization, text: x.purpose, isDemo: x.isDemo }))] as [string, Hit[]]),
    db.petition.findMany({ where: { OR: [{ title: c }, { description: c }] }, take: 10 }).then((r) => ["Petitions", r.map((x) => ({ href: `/petitions#${x.slug}`, title: x.title, text: x.organizer, isDemo: x.isDemo }))] as [string, Hit[]]),
  ]);
  const total = groups.reduce((n, [, h]) => n + h.length, 0);
  return (<><PageHeader title="Search" /><div className="wrap py-10"><Filters action="/search" q={q} filters={[]} searchLabel="Search everything we have published" />{STATIC && <StaticSearch />}{q && <p className="py-5 text-muted" role="status">{plural(total, "result")} for “{q}”</p>}{q && !total && <Empty title="Nothing matched.">Try a shorter word, or a brand’s parent company.</Empty>}{groups.filter(([, h]) => h.length).map(([label, hits]) => <section key={label} className="mb-10"><h2 className="mb-2 text-[1.500rem]">{label}</h2><ul className="rule-list">{hits.map((h) => <li key={h.href} className="py-4"><Link className="link font-semibold" href={h.href}>{h.title}</Link> <DemoTag show={h.isDemo} /><p className="line-clamp-2 max-w-[70ch] text-muted">{h.text}</p></li>)}</ul></section>)}</div></>);
}
