import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cell, PubStatus, Top } from "@/components/admin/ui";
import { DemoTag, Empty, Filters, Pagination } from "@/components/ui";
import { getResource, permissionsFor } from "@/lib/admin/resources";
import { delegate, options } from "@/lib/admin/service";
import { can } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/session";
import { one, oneOf, pageOf, plural, type Params } from "@/lib/format";
import { labelsOf, PUBLICATION } from "@/lib/labels";

type Props = { params: Promise<{ resource: string }>; searchParams: Promise<Params> };
const SIZE = 40;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: getResource((await params).resource)?.many };
}

export default async function List({ params, searchParams }: Props) {
  const r = getResource((await params).resource);
  if (!r) notFound();
  const allowed = permissionsFor(r);
  const user = await requirePage(allowed.read);
  const p = await searchParams;
  const q = one(p, "q"), status = r.publishable ? oneOf(p, "status", PUBLICATION) : undefined, page = pageOf(p);
  const where = { ...(status && { status }), ...(q && { OR: r.search.map((f) => ({ [f]: { contains: q, mode: "insensitive" } })) }) };
  const [rows, count] = await Promise.all([
    delegate(r).findMany({ where, take: SIZE, skip: (page - 1) * SIZE, orderBy: r.orderBy ?? (r.publishable ? { updatedAt: "desc" } : { id: "desc" }) }),
    delegate(r).count({ where }),
  ]);
  const lookups: Record<string, Map<string, string>> = {};
  for (const f of r.fields) if (f.type === "relation" && r.columns.includes(f.name)) lookups[f.name] = new Map(await options(f.to));
  const direct = !r.parent || r.fields.some((f) => f.name === r.parent!.field);
  return (
    <>
      <Top title={r.many} action={can(user.role, allowed.write) && direct && <Link href={`/admin/content/${r.key}/new`} className="btn">Add {r.one.toLowerCase()}</Link>}>{r.hint}</Top>
      <Filters q={q} action={`/admin/content/${r.key}`} filters={r.publishable ? [{ name: "status", label: "Status", options: labelsOf(PUBLICATION), value: status }] : []} />
      <p className="mt-6 text-muted">{plural(count, "record")}</p>
      {rows.length ? (
        <div className="scroll-x mt-3"><table className="table min-w-[44rem]">
          <thead><tr><th>{r.fields.find((f) => f.name === r.title)?.label ?? r.one}</th>{r.columns.map((c) => <th key={c}>{r.fields.find((f) => f.name === c)?.label ?? c.replace(/([A-Z])/g, " $1").toLowerCase().replace(/^./, (x) => x.toUpperCase()).replace(/ at$/, "")}</th>)}{r.publishable && <th>Status</th>}</tr></thead>
          <tbody>{rows.map((row) => (
            <tr key={row.id}>
              <td><Link className="link" href={`/admin/content/${r.key}/${row.id}`}>{cell(r, r.title, row[r.title])}</Link> <DemoTag show={!!row.isDemo} /></td>
              {r.columns.map((c) => <td key={c}>{cell(r, c, row[c], lookups)}</td>)}
              {r.publishable && <td className="whitespace-nowrap"><PubStatus status={String(row.status)} /></td>}
            </tr>))}</tbody>
        </table></div>
      ) : <div className="mt-4"><Empty title={q || status ? "No records match." : `No ${r.many.toLowerCase()} yet.`} /></div>}
      <Pagination page={page} pages={Math.ceil(count / SIZE)} params={{ q, status }} />
    </>
  );
}
