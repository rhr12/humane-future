import type { Metadata } from "next";
import { Top } from "@/components/admin/ui";
import { Filters, Pagination } from "@/components/ui";
import { requirePage } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { one, pageOf, type Params } from "@/lib/format";
export const metadata: Metadata = { title: "Audit log" };
const SIZE = 60;

export default async function Audit({ searchParams }: { searchParams: Promise<Params> }) {
  await requirePage("audit.read");
  const p = await searchParams;
  const q = one(p, "q"), page = pageOf(p);
  const has = { contains: q, mode: "insensitive" as const };
  const where = q ? { OR: [{ actorName: has }, { action: has }, { summary: has }, { entityType: has }] } : {};
  const [rows, count] = await Promise.all([db().auditLog.findMany({ where, orderBy: { id: "desc" }, take: SIZE, skip: (page - 1) * SIZE }), db().auditLog.count({ where })]);
  return (
    <>
      <Top title="Audit log">Who did what, and when. The database refuses edits and deletions, including from this application.</Top>
      <Filters q={q} action="/admin/audit" filters={[]} searchLabel="Search people, actions and records" />
      <div className="scroll-x mt-6"><table className="table min-w-[48rem]"><thead><tr><th>Time (UTC)</th><th>Person</th><th>Action</th><th>Record</th><th>Detail</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={String(r.id)}><td className="whitespace-nowrap tabular-nums">{r.at.toISOString().slice(0, 19).replace("T", " ")}</td><td>{r.actorName}</td><td>{r.action}</td><td>{r.entityType ?? ""}</td><td>{r.summary}</td></tr>)}</tbody></table></div>
      <Pagination page={page} pages={Math.ceil(count / SIZE)} params={{ q }} />
    </>
  );
}
