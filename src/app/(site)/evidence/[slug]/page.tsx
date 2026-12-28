import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Checked, Crumbs, DateText, DemoTag, External, Facts, Status } from "@/components/ui";
import { publicDb } from "@/lib/db";
import { EVIDENCE_CATEGORY, NATURE } from "@/lib/labels";
import { fileHref } from "@/lib/static-site";

type Props = { params: Promise<{ slug: string }> };
const load = cache((slug: string) => publicDb().evidence.findUnique({ where: { slug }, include: { brands: true, investigations: true, articles: true, file: true } }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await load((await params).slug);
  return e ? { title: e.title, description: e.summary.slice(0, 155) } : {};
}
export default async function EvidencePage({ params }: Props) {
  const e = await load((await params).slug);
  if (!e) notFound();
  const related: [string, string, string][] = [
    ...e.brands.map((b): [string, string, string] => ["Brand", b.name, `/brands/${b.slug}`]),
    ...e.investigations.map((i): [string, string, string] => ["Investigation", i.title, `/accountability/${i.slug}`]),
    ...e.articles.map((a): [string, string, string] => ["Article", a.title, `/news/${a.slug}`]),
  ];
  return (
    <>
      <Crumbs items={[["Evidence library", "/evidence"]]} />
      <article className="wrap grid gap-x-16 gap-y-10 py-8 lg:grid-cols-[1.600fr_1fr]">
        <div>
          <Status tone={NATURE[e.nature].tone}>{NATURE[e.nature].label}</Status>
          <h1 className="title mt-3">{e.title} <DemoTag show={e.isDemo} /></h1>
          <p className="mt-6 max-w-[64ch] text-[1.125rem]">{e.summary}</p>
          <p className="mt-3 hint">{NATURE[e.nature].help}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            {e.sourceUrl && <External href={e.sourceUrl} className="btn">Read the original source</External>}
            {e.file && <a className="btn btn-quiet" href={fileHref(e.file)}>Download document</a>}
          </div>
          {e.file && <p className="hint mt-3">{e.file.description}</p>}
        </div>
        <div>
          <Facts items={[["Author", e.author], ["Published", e.publishedOn ? <DateText key="d" date={e.publishedOn} /> : "Date not stated"], ["Category", EVIDENCE_CATEGORY[e.category]], ["Verified", <Checked key="v" date={e.verifiedAt} due={e.reviewDueAt} label="" />]]} />
          {related.length > 0 && <><h2 className="mt-9 text-xl">Where we cite this</h2><ul className="mt-3 space-y-2">{related.map(([kind, label, href]) => <li key={href}><Link href={href} className="link">{label}</Link> <span className="hint">({kind.toLowerCase()})</span></li>)}</ul></>}
        </div>
      </article>
    </>
  );
}
