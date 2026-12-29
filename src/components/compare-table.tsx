import Link from "next/link";
import type { ReactNode } from "react";
import { ClassificationMark, DateText, DemoTag, Empty, External } from "@/components/ui";
import type { Certification, Brand, BrandCertification, Product } from "@/generated/prisma/client";
import { formatPrice } from "@/lib/format";
import { VEGAN } from "@/lib/labels";

export type ComparedProduct = Product & { brand: Brand & { certifications: (BrandCertification & { certification: Certification })[] } };
const list = (s: string | null) => (s ?? "").split(",").map((x) => x.trim()).filter(Boolean);

export function CompareTable({ items }: { items: ComparedProduct[] }) {
  if (items.length < 2) return <Empty title="Choose at least two products to compare."><Link href="/alternatives" className="link">Back to alternatives</Link></Empty>;
  const shared = items.length > 1 ? list(items[0]!.ingredients).filter((i) => items.every((x) => list(x.ingredients).some((y) => y.toLowerCase() === i.toLowerCase()))) : [];
  type Item = ComparedProduct;
  const rows: [string, (x: Item) => ReactNode][] = [
    ["Brand", (x) => <><Link className="link" href={`/brands/${x.brand.slug}`}>{x.brand.name}</Link><br /><ClassificationMark value={x.brand.classification} /></>],
    ["Certifications", (x) => x.brand.certifications.map((c) => c.certification.name).join(", ") || "None recorded"],
    ["Why it qualifies", (x) => x.qualification ?? "Not recorded"],
    ["Vegan status", (x) => VEGAN[x.veganStatus]],
    ["Price", (x) => <>{formatPrice(x.priceCents, x.currency) ?? "Not recorded"}{x.size && ` for ${x.size}`}</>],
    ["Price checked", (x) => <DateText date={x.priceCheckedAt} />],
    ["Policy checked", (x) => <DateText date={x.policyCheckedAt} />],
    ["Ingredients", (x) => { const own = list(x.ingredients); return own.length ? <ul className="space-y-0.5">{own.map((i) => <li key={i}>{i}{shared.some((s) => s.toLowerCase() === i.toLowerCase()) && <span className="hint"> (in all)</span>}</li>)}</ul> : "Not recorded"; }],
    ["Product page", (x) => x.productUrl ? <External href={x.productUrl}>Official page</External> : "Not recorded"],
  ];
  return (
      <div className="scroll-x" tabIndex={0} role="region" aria-label="Product comparison">
        <table className="table min-w-[44rem]">
          <thead><tr><td className="w-40" />{items.map((x) => <th key={x.id} scope="col" className="font-serif text-[1.300rem] font-normal">{x.name} <DemoTag show={x.isDemo} /></th>)}</tr></thead>
          <tbody>{rows.map(([label, cell]) => <tr key={label}><th scope="row">{label}</th>{items.map((x) => <td key={x.id}>{cell(x)}</td>)}</tr>)}</tbody>
        </table>
      </div>
  );
}
