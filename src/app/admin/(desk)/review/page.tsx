import type { Metadata } from "next";
import Link from "next/link";
import { approveChecked } from "@/app/admin/actions";
import { ActionButton } from "@/components/admin/client";
import { Top } from "@/components/admin/ui";
import { DateText, DemoTag, Empty } from "@/components/ui";
import { toCheck } from "@/lib/admin/check";
import { reviewQueue } from "@/lib/admin/desk";
import { aiChecked } from "@/lib/admin/service";
import { can } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/session";
import { env } from "@/lib/env";
export const metadata: Metadata = { title: "Review queue" };

export default async function Review() {
  const user = await requirePage();
  const publisher = can(user.role, "content.publish");
  const [queue, checked, sources] = await Promise.all([reviewQueue(), publisher ? aiChecked() : [], publisher ? toCheck() : null]);
  const kinds = [...new Set(checked.map((x) => x.resource))];
  return (
    <>
      <Top title="Review queue">Nothing is published until a person approves it here.{env.requireSecondReviewer && " The approver must be someone other than the person who submitted it."}</Top>
      {checked.length > 0 && (
        <section aria-labelledby="ai-checked" className="mb-10 max-w-[68ch] border-b border-line pb-8">
          <h2 id="ai-checked" className="text-xl">Checked with AI, ready to approve together</h2>
          <p className="mt-2">AI compared these with their sources. The public site will say “Checked against its source with AI”, not “Verified”. Sources, companies and brands are not included, because they make claims about companies.</p>
          <ul className="mt-3 list-disc pl-6">{kinds.map((r) => <li key={r.key}>{r.many}: {checked.filter((x) => x.resource === r).length}</li>)}</ul>
          <details className="my-4"><summary className="link w-fit">See every record</summary><ul className="mt-2 list-disc pl-6">{checked.map(({ resource, row }) => <li key={row.id}><Link className="link" href={`/admin/content/${resource.key}/${row.id}`}>{String(row[resource.title])}</Link></li>)}</ul></details>
          <ActionButton action={approveChecked} label={`Approve all ${checked.length}`} tone="" confirm={`Approve all ${checked.length} records for the next release?`} />
        </section>
      )}
      {!!sources?.items.length && (
        <section aria-labelledby="to-check" className="mb-10 max-w-[68ch] border-b border-line pb-8">
          <h2 id="to-check" className="text-xl">Waiting for you to open the source</h2>
          <p className="mt-2 mb-4">See one record at a time, with its links and what to look for. One button dates and approves it.</p>
          <Link className="btn" href="/admin/check">Check {sources.items.length + sources.waiting}, one at a time</Link>
        </section>
      )}
      {queue.length ? (
        <div className="scroll-x"><table className="table min-w-[36rem]"><thead><tr><th>Record</th><th>Type</th><th>Last edited</th></tr></thead>
          <tbody>{queue.map(({ resource, row }) => <tr key={row.id}><td><Link className="link" href={`/admin/content/${resource.key}/${row.id}`}>{String(row[resource.title])}</Link> <DemoTag show={!!row.isDemo} /></td><td>{resource.one}</td><td><DateText date={row.updatedAt as Date} style="medium" /></td></tr>)}</tbody></table></div>
      ) : <Empty title="The queue is empty.">Records appear here when someone submits a draft for review.</Empty>}
    </>
  );
}
