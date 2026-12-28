import type { Metadata } from "next";
import Link from "next/link";
import { Checked, DateText, DemoTag, Empty, Filters, PageHeader, Pagination, Status } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { publicDb } from "@/lib/db";
import { one, oneOf, pageOf, plural, type Params } from "@/lib/format";
import { EVIDENCE_CATEGORY, labelsOf, NATURE } from "@/lib/labels";
import { facets, listSize, STATIC } from "@/lib/static-site";
import { StaticList } from "@/static/list";

export const metadata: Metadata = { title: "Evidence library", description: "Studies, regulations, corporate policies and reports behind our work, each labeled by the kind of source it is." };
const SIZE = listSize(20);

export default async function EvidenceLibrary({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const q = one(p, "q"), category = oneOf(p, "category", EVIDENCE_CATEGORY), nature = oneOf(p, "nature", NATURE), page = pageOf(p);
  const contains = { contains: q, mode: "insensitive" as const };
  const where: Prisma.EvidenceWhereInput = { category, nature, ...(q && { OR: [{ title: contains }, { author: contains }, { summary: contains }] }) };
  const [total, rows] = await Promise.all([
    publicDb().evidence.count({ where }),
    publicDb().evidence.findMany({ where, orderBy: [{ publishedOn: { sort: "desc", nulls: "last" } }, { title: "asc" }], skip: (page - 1) * SIZE, take: SIZE }),
  ]);
  return (
    <>
      <PageHeader title="Evidence library" image={{ src: "/images/deer-path.jpg", alt: "A white-tailed deer pausing on a woodland path", position: "50% 35%" }}><p>The sources behind our work. Each is labeled by what kind of statement it makes, because a company’s claim and a peer-reviewed study are different things.</p></PageHeader>
      <div className="wrap py-10">
        <dl className="mb-9 grid gap-x-10 gap-y-4 md:grid-cols-3 lg:grid-cols-5">
          {Object.values(NATURE).map((n) => <div key={n.label}><dt><Status tone={n.tone}>{n.label}</Status></dt><dd className="hint">{n.help}</dd></div>)}
        </dl>
        <Filters action="/evidence" q={q} searchLabel="Title, author or topic" filters={[
          { name: "nature", label: "Kind of source", options: labelsOf(NATURE), value: nature },
          { name: "category", label: "Category", options: labelsOf(EVIDENCE_CATEGORY), value: category },
        ]} />
        <p className="py-5 text-muted" role="status" data-count="">{plural(total, "source")} found</p>
        {rows.length ? (
          <ul className="rule-list">
            {rows.map((e) => (
              <li key={e.id} {...facets([e.title, e.author, e.summary], { category: e.category, nature: e.nature })} className="grid gap-x-10 gap-y-2 py-6 md:grid-cols-[1fr_14rem]">
                <div><h2 className="text-[1.350rem]"><Link href={`/evidence/${e.slug}`} className="decoration-1 underline-offset-4 hover:underline">{e.title}</Link> <DemoTag show={e.isDemo} /></h2><p className="text-[.9375rem] text-muted">{e.author}{e.publishedOn && <>, <DateText date={e.publishedOn} /></>}</p><p className="mt-2 max-w-[66ch]">{e.summary}</p></div>
                <div className="space-y-1"><Status tone={NATURE[e.nature].tone}>{NATURE[e.nature].label}</Status><p className="hint">{EVIDENCE_CATEGORY[e.category]}</p><Checked date={e.verifiedAt} due={e.reviewDueAt} /></div>
              </li>
            ))}
          </ul>
        ) : <Empty title={q || category || nature ? "No sources match those filters." : "No sources have been published yet."} />}
        {STATIC && rows.length > 0 && <StaticList noun="source" size={20} empty="No sources match those filters." />}
        <Pagination page={page} pages={Math.ceil(total / SIZE)} params={{ q, category, nature }} />
      </div>
    </>
  );
}
