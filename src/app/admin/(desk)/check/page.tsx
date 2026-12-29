import type { Metadata } from "next";
import Link from "next/link";
import { approveSources } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/client";
import { Top } from "@/components/admin/ui";
import { Empty } from "@/components/ui";
import { checkSheet, toCheck } from "@/lib/admin/check";
import type { Resource } from "@/lib/admin/resources";
import type { Row } from "@/lib/admin/service";
import { requirePage } from "@/lib/auth/session";
import { formatDate, one, plural, type Params } from "@/lib/format";
export const metadata: Metadata = { title: "Check sources" };

/** The parts of a record that say something, in full. */
function Says({ resource, row }: { resource: Resource; row: Row }) {
  const lines = resource.fields.flatMap((f): [string, string][] => {
    const v = row[f.name];
    if (v === null || v === undefined || v === "" || ["slug", "relation", "relations", "bool"].includes(f.type) || (Array.isArray(v) && !v.length)) return [];
    if (["accessedAt", "position"].includes(f.name)) return [];
    if (f.type === "select" || f.type === "multiselect") return [[f.label, [v].flat().map((x) => f.options.find(([k]) => k === x)?.[1] ?? String(x)).join(", ")]];
    return [[f.label, v instanceof Date ? formatDate(v, "medium")! : String(v)]];
  });
  return <dl className="space-y-3">{lines.map(([label, value]) => <div key={label}><dt className="font-semibold">{label}</dt><dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value}</dd></div>)}</dl>;
}

export default async function Check({ searchParams }: { searchParams: Promise<Params> }) {
  await requirePage("content.publish");
  const p = await searchParams;
  const after = one(p, "after");
  const { items, waiting } = await toCheck();
  // Skipped records stay in the list, before the one shown now.
  const skipped = items.findIndex((x) => x.row.id === after) + 1;
  const item = items[skipped];
  const later = waiting > 0 && `${plural(waiting, "more brand")} will appear after the records ${waiting === 1 ? "it depends" : "they depend"} on are approved.`;
  if (!item) return (
    <>
      <Top title="Check sources" />
      <Empty title={skipped ? "That was the last one." : "Nothing is waiting for a source check."}>{skipped > 0 && <>You skipped {plural(skipped, "record")}. <Link className="link" href="/admin/check">Go back to the first one</Link>. </>}{later}</Empty>
    </>
  );
  const { resource, row } = item;
  const { links, children, notes } = await checkSheet(item);
  const title = String(row[resource.title]);
  return (
    <>
      <Top title={title}>{resource.one}. {plural(items.length - skipped, "record")} left{skipped > 0 && `, ${skipped} skipped`}. {later}</Top>
      <div className="max-w-[68ch] space-y-10">
        <section aria-labelledby="open"><h2 id="open" className="heading mb-3">1. Open {links.length === 1 ? "this page" : "each of these"}</h2>
          {links.length ? <ul className="space-y-3">{links.map((l) => <li key={l.url}><a className="link font-semibold" href={l.url} target="_blank" rel="noopener noreferrer">{l.label}<span className="sr-only"> (opens in a new tab)</span></a><span className="hint block [overflow-wrap:anywhere]">{l.url}</span></li>)}</ul> : <p>This record has no link. Open the full record to see what it rests on.</p>}
        </section>
        {notes.length > 0 && <section aria-labelledby="look"><h2 id="look" className="heading mb-3">2. Look for this</h2><div className="space-y-3 border-l-4 border-line pl-4">{notes.map((n) => <p key={n.id} className="whitespace-pre-wrap">{n.body}</p>)}</div></section>}
        <section aria-labelledby="says"><h2 id="says" className="heading mb-3">{notes.length ? 3 : 2}. Compare it with what your site will say</h2>
          <Says resource={resource} row={row} />
          {children.map((c) => <div key={c.resource.key} className="mt-6"><h3 className="mb-2 text-xl">{c.resource.many}</h3><ul className="rule-list">{c.rows.map((r) => <li key={r.id} className="py-3"><Says resource={c.resource} row={r} /></li>)}</ul></div>)}
        </section>
        <section aria-labelledby="decide" className="border-t border-line pt-6"><h2 id="decide" className="heading mb-3">{notes.length ? 4 : 3}. Decide</h2>
          <p>The button records that you opened {links.length === 1 ? "the page" : "every page"} above today and that it supports this record. It is then approved for the next release.</p>
          <ActionForm key={row.id} action={approveSources.bind(null, resource.key, row.id, (row.updatedAt as Date).toISOString(), after ?? "")} submit="I opened it and it matches" />
          <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2"><Link className="link" href={`/admin/check?after=${row.id}`}>Skip for now</Link><Link className="link" href={`/admin/content/${resource.key}/${row.id}`}>It does not match: open the full record</Link></p>
        </section>
      </div>
    </>
  );
}
