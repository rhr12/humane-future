import type { Metadata } from "next";
import { CompareTable } from "@/components/compare-table";
import { Crumbs, PageHeader } from "@/components/ui";
import { publicDb } from "@/lib/db";
import type { Params } from "@/lib/format";
import { STATIC } from "@/lib/static-site";
import { StaticCompare } from "@/static/compare";

export const metadata: Metadata = { title: "Compare products", robots: { index: false } };

export default async function Compare({ searchParams }: { searchParams: Promise<Params> }) {
  const raw = (await searchParams).p;
  const slugs = [...new Set(Array.isArray(raw) ? raw : raw ? [raw] : [])].slice(0, 4);
  const items = slugs.length || STATIC ? await publicDb().product.findMany({ where: STATIC ? { brand: { classification: "VERIFIED_CRUELTY_FREE" } } : { slug: { in: slugs } }, include: { brand: { include: { certifications: { where: { state: "CERTIFIED" }, include: { certification: true } } } } } }) : [];
  return (
    <>
      <Crumbs items={[["Alternatives", "/alternatives"]]} />
      <PageHeader title="Compare products"><p>Prices and formulas change. Check the label if you have an allergy or sensitivity.</p></PageHeader>
      <div className="wrap py-10">
        {STATIC ? <StaticCompare all={items} /> : <CompareTable items={items} />}
      </div>
    </>
  );
}
