import type { Metadata } from "next";
import Link from "next/link";
import { Checked, ClassificationMark, DemoTag, Empty, Filters, PageHeader, Pagination } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { env } from "@/lib/env";
import { publicDb } from "@/lib/db";
import { one, oneOf, pageOf, plural, type Params } from "@/lib/format";
import { CATEGORY, CLASSIFICATION, labelsOf, VEGAN } from "@/lib/labels";
import { facets, listSize, STATIC } from "@/lib/static-site";
import { StaticList } from "@/static/list";

export const metadata: Metadata = { title: "Brand database", description: "Search animal-testing policies, certifications and evidence for skincare, cosmetics, haircare, cleaning and fashion brands." };
const SIZE = listSize(24);

export default async function Brands({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const q = one(p, "q");
  const category = oneOf(p, "category", CATEGORY);
  const classification = oneOf(p, "classification", CLASSIFICATION);
  const vegan = oneOf(p, "vegan", VEGAN);
  const certification = one(p, "certification");
  const page = pageOf(p);
  const contains = { contains: q, mode: "insensitive" as const };
  const where: Prisma.BrandWhereInput = {
    ...(q && { OR: [{ name: contains }, { company: { name: contains } }, { overview: contains }] }),
    ...(category && { categories: { has: category } }),
    classification,
    veganStatus: vegan,
    ...(certification && { certifications: { some: { state: "CERTIFIED", certification: { slug: certification } } } }),
  };
  const [total, brands, certs] = await Promise.all([
    publicDb().brand.count({ where }),
    publicDb().brand.findMany({ where, orderBy: { name: "asc" }, skip: (page - 1) * SIZE, take: SIZE, include: { company: true, certifications: { where: { state: "CERTIFIED" }, include: { certification: true } } } }),
    publicDb().certification.findMany({ orderBy: { name: "asc" } }),
  ]);
  const suggest = env.brandRequests ? "/brands/request" : "/contact?topic=suggest-brand";
  return (
    <>
      <PageHeader title="Brand database" image={{ src: "/images/rabbit-portrait.jpg", alt: "A cottontail rabbit with a blade of grass in its mouth", position: "50% 25%" }}
        aside={<div className="flex flex-wrap items-center gap-x-6 gap-y-3">{env.brandRequests && <Link href="/brands/request" className="btn">Request a brand</Link>}<Link href="/about/classifications" className="link">How we classify brands</Link></div>}>
        <p>What companies say about animal testing, what independent sources confirm, and what is still unknown.</p>
      </PageHeader>
      <div className="wrap py-10">
        <Filters action="/brands" q={q} searchLabel="Brand or parent company" filters={[
          { name: "classification", label: "Classification", options: labelsOf(CLASSIFICATION), value: classification },
          { name: "category", label: "Category", options: labelsOf(CATEGORY), value: category },
          { name: "vegan", label: "Vegan status", options: labelsOf(VEGAN), value: vegan },
          { name: "certification", label: "Certification", options: certs.map((c) => [c.slug, c.name]), value: certification },
        ]} />
        <p className="py-5 text-muted" role="status" data-count="">{plural(total, "brand")} found</p>
        {brands.length ? (
          <ul className="rule-list">
            {brands.map((b) => (
              <li key={b.id} {...facets([b.name, b.company?.name, b.overview], { category: b.categories, classification: b.classification, vegan: b.veganStatus, certification: b.certifications.map((c) => c.certification.slug) })} className="grid gap-x-8 gap-y-2 py-5 md:grid-cols-[1.200fr_1.200fr_auto] md:items-baseline">
                <div>
                  <h2 className="text-[1.5rem]"><Link href={`/brands/${b.slug}`} className="decoration-1 underline-offset-4 hover:underline">{b.name}</Link> <DemoTag show={b.isDemo} /></h2>
                  <p className="text-[.9375rem] text-muted">{[b.company?.name, b.categories.map((c) => CATEGORY[c]).join(", ")].filter(Boolean).join(" · ")}</p>
                </div>
                <div><ClassificationMark value={b.classification} /><p className="hint mt-0.5">{CLASSIFICATION[b.classification].short}</p></div>
                <div className="md:text-right"><Checked date={b.lastVerifiedAt} due={b.reviewDueAt} /></div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title={total === 0 && !q && !category && !classification ? "No brand profiles have been published yet." : "No brands match those filters."}>
            <p>If a brand is missing, that says nothing about its practices. <Link href={suggest} className="link">Suggest a brand for us to research</Link>.</p>
          </Empty>
        )}
        {STATIC && brands.length > 0 && <StaticList noun="brand" size={24} empty="No brands match those filters.">If a brand is missing, that says nothing about its practices. <Link href={suggest} className="link">Suggest a brand for us to research</Link>.</StaticList>}
        <Pagination page={page} pages={Math.ceil(total / SIZE)} params={{ q, category, classification, vegan, certification }} />
      </div>
    </>
  );
}
