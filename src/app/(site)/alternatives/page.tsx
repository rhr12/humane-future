import type { Metadata } from "next";
import Link from "next/link";
import { ClassificationMark, DateText, DemoTag, Empty, Filters, PageHeader, Pagination, Status } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { publicDb } from "@/lib/db";
import { formatPrice, one, oneOf, pageOf, plural, type Params } from "@/lib/format";
import { CATEGORY, labelsOf, VEGAN } from "@/lib/labels";
import { facets, listSize, STATIC } from "@/lib/static-site";
import { StaticList } from "@/static/list";

export const metadata: Metadata = { title: "Cruelty-free alternatives", description: "Search for a product you use and find certified cruelty-free replacements, with ingredients and prices side by side." };
const SIZE = listSize(24);

export default async function Alternatives({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const q = one(p, "q"), category = oneOf(p, "category", CATEGORY), vegan = oneOf(p, "vegan", VEGAN), certification = one(p, "certification"), type = one(p, "type"), page = pageOf(p);
  const db = publicDb();
  const contains = { contains: q, mode: "insensitive" as const };
  // What the visitor already uses, from any brand. We then look for the same product types.
  const matches = q || STATIC ? await db.product.findMany({ where: STATIC ? {} : { OR: [{ name: contains }, { brand: { name: contains } }, { productType: contains }] }, include: { brand: true }, take: listSize(12) }) : [];
  const existing = matches.filter((m) => m.brand.classification !== "VERIFIED_CRUELTY_FREE");
  const types = [...new Set(matches.map((m) => m.productType))];
  const where: Prisma.ProductWhereInput = {
    category, veganStatus: vegan, productType: type,
    brand: { classification: "VERIFIED_CRUELTY_FREE", ...(certification && { certifications: { some: { state: "CERTIFIED", certification: { slug: certification } } } }) },
    ...(q && { OR: [{ productType: { in: types } }, { name: contains }, { brand: { name: contains } }] }),
  };
  const [total, rows, certs] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({ where, orderBy: [{ productType: "asc" }, { priceCents: "asc" }], skip: (page - 1) * SIZE, take: SIZE, include: { brand: { include: { certifications: { where: { state: "CERTIFIED" }, include: { certification: true } } } } } }),
    db.certification.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <PageHeader title="Cruelty-free alternatives"><p>Search for something you already use. We will show replacements from brands whose certification we have verified.</p></PageHeader>
      <div className="wrap py-10">
        <Filters action="/alternatives" q={q} searchLabel="A product, brand or type, such as “gentle cleanser”" filters={[
          { name: "category", label: "Category", options: labelsOf(CATEGORY), value: category },
          { name: "certification", label: "Certification", options: certs.map((c) => [c.slug, c.name]), value: certification },
          { name: "vegan", label: "Vegan status", options: labelsOf(VEGAN), value: vegan },
        ]} />
        {existing.length > 0 && (
          <section aria-labelledby="using" data-others="" hidden={STATIC} className="border-b border-line py-7">
            <h2 id="using" className="text-xl">What you searched for</h2>
            <ul className="mt-3 space-y-2">
              {existing.map((m) => <li key={m.id} {...(STATIC && { "data-other": "", ...facets([m.name, m.brand.name, m.productType], { type: m.productType }) })} className="flex flex-wrap items-baseline gap-x-5 gap-y-1"><span><Link className="link" href={`/brands/${m.brand.slug}`}>{m.brand.name}</Link> {m.name}</span><ClassificationMark value={m.brand.classification} /></li>)}
            </ul>
          </section>
        )}
        <p className="py-5 text-muted" role="status" data-count="">{plural(total, "certified cruelty-free product")} found</p>
        {rows.length ? (
          <form action="/alternatives/compare" method="get" data-when-any="">
            <ul className="rule-list">
              {rows.map((x) => (
                <li key={x.id} {...facets([x.name, x.brand.name, x.productType], { type: x.productType, category: x.category, vegan: x.veganStatus, certification: x.brand.certifications.map((c) => c.certification.slug) })} className="grid gap-x-8 gap-y-3 py-6 md:grid-cols-[1fr_12rem_9rem]">
                  <div>
                    <h2 className="text-[1.350rem]">{x.name} <DemoTag show={x.isDemo} /></h2>
                    <p className="text-[.9375rem] text-muted"><Link className="link" href={`/brands/${x.brand.slug}`}>{x.brand.name}</Link> · {x.productType} · {CATEGORY[x.category]}</p>
                    {x.qualification && <p className="mt-2 max-w-[62ch]"><strong>Why it qualifies.</strong> {x.qualification}</p>}
                    <p className="mt-2 flex flex-wrap gap-x-5">{x.brand.certifications.map((c) => <Status key={c.id} tone="ok">{c.certification.name}</Status>)}{x.veganStatus === "FULLY_VEGAN" && <Status tone="ok">Vegan</Status>}</p>
                  </div>
                  <div><p className="font-serif text-xl">{formatPrice(x.priceCents, x.currency) ?? "Price not recorded"}</p>{x.size && <p className="hint">{x.size}</p>}<p className="hint">Price checked {x.priceCheckedAt ? <DateText date={x.priceCheckedAt} style="medium" /> : "never"}<br />Policy checked {x.policyCheckedAt ? <DateText date={x.policyCheckedAt} style="medium" /> : "never"}</p></div>
                  <label className="flex min-h-11 items-center gap-2.5 self-start"><input type="checkbox" name="p" value={x.slug} className="h-5 w-5 accent-[var(--brand)]" /> Compare<span className="sr-only"> {x.name}</span></label>
                </li>
              ))}
            </ul>
            <div className="sticky bottom-0 border-t border-line bg-bg py-4"><button className="btn">Compare selected products</button><span className="hint ml-4">Choose two to four.</span></div>
          </form>
        ) : <Empty title={q ? "We have no verified replacement for that yet." : "No verified products are listed yet."}><p>We list a product only when its brand holds a certification we have checked. <Link href="/contact" className="link">Tell us what you are looking for</Link>.</p></Empty>}
        {STATIC && rows.length > 0 && <StaticList noun="certified cruelty-free product" size={24} related empty="We have no verified replacement for that yet.">We list a product only when its brand holds a certification we have checked. <Link href="/contact" className="link">Tell us what you are looking for</Link>.</StaticList>}
        <Pagination page={page} pages={Math.ceil(total / SIZE)} params={{ q, category, vegan, certification, type }} />
      </div>
    </>
  );
}
