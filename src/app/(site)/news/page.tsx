import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DateText, DemoTag, Empty, Filters, PageHeader, Pagination, Status } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { publicDb } from "@/lib/db";
import { one, oneOf, pageOf, plural, type Params } from "@/lib/format";
import { ARTICLE_TYPE, labelsOf } from "@/lib/labels";
import { facets, listSize, STATIC } from "@/lib/static-site";
import { StaticList } from "@/static/list";

export const metadata: Metadata = { title: "News and investigations", description: "Original reporting, corporate policy changes, legislation, science and campaign updates." };
const SIZE = listSize(15);
export default async function News({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const q = one(p, "q"), type = oneOf(p, "type", ARTICLE_TYPE), page = pageOf(p);
  const contains = { contains: q, mode: "insensitive" as const };
  const where: Prisma.ArticleWhereInput = { type, ...(q && { OR: [{ title: contains }, { summary: contains }, { body: contains }] }) };
  const [total, rows] = await Promise.all([publicDb().article.count({ where }), publicDb().article.findMany({ where, orderBy: { publishedAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE })]);
  return (
    <>
      <PageHeader title="News and investigations" aside={<div className="flex flex-wrap gap-x-7 gap-y-2"><Link className="link" href="/news/corrections">Corrections and retractions</Link><a className="link" href="/feed.xml">RSS feed</a></div>}><p>Our own reporting, with links to the sources so you can check it.</p></PageHeader>
      <div className="wrap py-10">
        <Filters action="/news" q={q} searchLabel="Search the archive" filters={[{ name: "type", label: "Topic", options: labelsOf(ARTICLE_TYPE), value: type }]} />
        <p className="py-5 text-muted" role="status" data-count="">{plural(total, "article")} found</p>
        {rows.length ? <ul className="rule-list">{rows.map((a) => <li key={a.id} {...facets([a.title, a.summary, a.body], { type: a.type })} className="grid gap-x-10 gap-y-3 py-7 md:grid-cols-[1fr_15rem]"><div><p className="text-[.9375rem] text-muted">{ARTICLE_TYPE[a.type]}, <DateText date={a.publishedAt} /></p><h2 className="mt-1 text-[1.700rem]"><Link className="decoration-1 underline-offset-4 hover:underline" href={`/news/${a.slug}`}>{a.title}</Link> <DemoTag show={a.isDemo} /></h2>{a.retracted && <Status tone="alert" icon="confirmed">Retracted</Status>}<p className="mt-2 max-w-[64ch] text-muted">{a.summary}</p></div>{a.imagePath && <div className="relative hidden aspect-[3/2] overflow-hidden rounded-[3px] md:block"><Image src={a.imagePath} alt="" fill sizes="15rem" className="object-cover" /></div>}</li>)}</ul> : <Empty title={q || type ? "No articles match those filters." : "Our first articles are being prepared."} />}
        {STATIC && rows.length > 0 && <StaticList noun="article" size={15} empty="No articles match those filters." />}
        <Pagination page={page} pages={Math.ceil(total / SIZE)} params={{ q, type }} />
      </div>
    </>
  );
}
