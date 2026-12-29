import type { Metadata } from "next";
import { DayChart } from "@/components/admin/client";
import { Bars, Panel, Top } from "@/components/admin/ui";
import { Empty } from "@/components/ui";
import { viewsByDay } from "@/lib/admin/desk";
import { requirePage } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatNumber, one, today, type Params } from "@/lib/format";
import Link from "next/link";
export const metadata: Metadata = { title: "Website analytics" };
const RANGES = [7, 30, 90];

export default async function Analytics({ searchParams }: { searchParams: Promise<Params> }) {
  await requirePage("analytics.read");
  const asked = Number(one(await searchParams, "days"));
  const days = RANGES.includes(asked) ? asked : 30;
  const from = new Date(today().getTime() - (days - 1) * 86_400_000);
  const [data, top] = await Promise.all([viewsByDay(days), db().pageView.groupBy({ by: ["path"], where: { day: { gte: from } }, _sum: { views: true }, orderBy: { _sum: { views: "desc" } }, take: 20 })]);
  const total = data.reduce((n, d) => n + d.value, 0);
  return (
    <>
      <Top title="Website analytics">Page views only, added up per day. No cookies, addresses, devices or visitor profiles are recorded, so unique visitors cannot be counted.</Top>
      <nav aria-label="Period" className="mb-8 flex gap-3">{RANGES.map((n) => <Link key={n} href={`?days=${n}`} aria-current={n === days ? "page" : undefined} className={`btn btn-sm ${n === days ? "" : "btn-quiet"}`}>{n} days</Link>)}</nav>
      {total ? (
        <>
          <p className="mb-6"><span className="font-serif text-4xl">{formatNumber(total)}</span> page views in {days} days</p>
          <DayChart data={data} unit="page views" />
          <Panel title="Most viewed pages" id="top"><div className="max-w-3xl"><Bars rows={top.map((t) => ({ label: t.path, value: t._sum.views ?? 0 }))} /></div></Panel>
          <details className="mt-10"><summary className="link w-fit">Show daily totals as a table</summary><table className="table mt-3 max-w-sm"><thead><tr><th>Day</th><th>Page views</th></tr></thead><tbody>{data.map((d) => <tr key={d.day}><td>{d.day}</td><td className="tabular-nums">{d.value}</td></tr>)}</tbody></table></details>
        </>
      ) : <Empty title="No page views in this period.">Visits from browsers that ask not to be tracked are never counted.</Empty>}
    </>
  );
}
