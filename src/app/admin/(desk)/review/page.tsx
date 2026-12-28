import type { Metadata } from "next";
import Link from "next/link";
import { Top } from "@/components/admin/ui";
import { DateText, DemoTag, Empty } from "@/components/ui";
import { reviewQueue } from "@/lib/admin/desk";
import { requirePage } from "@/lib/auth/session";
import { env } from "@/lib/env";
export const metadata: Metadata = { title: "Review queue" };

export default async function Review() {
  await requirePage();
  const queue = await reviewQueue();
  return (
    <>
      <Top title="Review queue">Nothing is published until a person approves it here.{env.requireSecondReviewer && " The approver must be someone other than the person who submitted it."}</Top>
      {queue.length ? (
        <div className="scroll-x"><table className="table min-w-[36rem]"><thead><tr><th>Record</th><th>Type</th><th>Last edited</th></tr></thead>
          <tbody>{queue.map(({ resource, row }) => <tr key={row.id}><td><Link className="link" href={`/admin/content/${resource.key}/${row.id}`}>{String(row[resource.title])}</Link> <DemoTag show={!!row.isDemo} /></td><td>{resource.one}</td><td><DateText date={row.updatedAt as Date} style="medium" /></td></tr>)}</tbody></table></div>
      ) : <Empty title="The queue is empty.">Records appear here when someone submits a draft for review.</Empty>}
    </>
  );
}
