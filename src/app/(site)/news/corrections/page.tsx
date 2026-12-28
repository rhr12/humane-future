import type { Metadata } from "next";
import Link from "next/link";
import { Crumbs, DateText, DemoTag, Empty, PageHeader } from "@/components/ui";
import { publicDb } from "@/lib/db";
import { CORRECTION_KIND } from "@/lib/labels";
export const metadata: Metadata = { title: "Corrections and retractions", description: "Every correction, clarification and retraction we have made." };
export default async function Corrections() {
  const rows = await publicDb().correction.findMany({ orderBy: { issuedAt: "desc" }, include: { article: true, brand: true, investigation: true } });
  return (
    <>
      <Crumbs items={[["News", "/news"]]} />
      <PageHeader title="Corrections and retractions" aside={<Link className="link" href="/about/corrections">Our corrections policy</Link>}><p>When we get something wrong, we fix it and say so here.</p></PageHeader>
      <div className="wrap py-10">{rows.length ? <ol className="rule-list">{rows.map((c) => { const links: [string, string][] = [...(c.article ? [[c.article.title, `/news/${c.article.slug}`] as [string, string]] : []), ...(c.brand ? [[c.brand.name, `/brands/${c.brand.slug}`] as [string, string]] : []), ...(c.investigation ? [[c.investigation.title, `/accountability/${c.investigation.slug}`] as [string, string]] : [])]; return <li key={c.id} className="grid gap-x-10 gap-y-1 py-6 sm:grid-cols-[12rem_1fr]"><div><DateText date={c.issuedAt} /><p className="text-muted">{CORRECTION_KIND[c.kind]}</p></div><div><h2 className="text-[1.350rem]">{c.title} <DemoTag show={c.isDemo} /></h2><p className="mt-1.5 max-w-[66ch]">{c.description}</p>{links.map(([l, h]) => <Link key={h} className="link mr-5" href={h}>{l}</Link>)}</div></li>; })}</ol> : <Empty title="No corrections have been issued.">If you see something wrong, <Link className="link" href="/contact?topic=correction">please tell us</Link>.</Empty>}</div>
    </>
  );
}
