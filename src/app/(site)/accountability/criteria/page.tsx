import type { Metadata } from "next";
import { Crumbs, Empty, PageHeader } from "@/components/ui";
import { publicDb } from "@/lib/db";
import { plural } from "@/lib/format";

export const metadata: Metadata = { title: "Transparency criteria", description: "The published criteria we use to assess how openly a company discusses animal testing." };

export default async function Criteria() {
  const rows = await publicDb().transparencyCriterion.findMany({ orderBy: { position: "asc" } });
  const max = rows.reduce((n, r) => n + r.maxPoints, 0);
  return (
    <>
      <Crumbs items={[["Accountability tracker", "/accountability"]]} />
      <PageHeader title="How we assess transparency"><p>The score measures how openly a company communicates. It does not measure whether the company tests on animals.</p></PageHeader>
      <div className="wrap py-10">
        {rows.length ? (
          <ol className="rule-list max-w-[52rem]">
            {rows.map((r) => <li key={r.id} className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[1fr_7rem]"><div><h2 className="text-[1.350rem]">{r.label}</h2><p className="mt-1.5 text-muted">{r.description}</p></div><p className="text-muted sm:text-right">Up to {plural(r.maxPoints, "point")}</p></li>)}
          </ol>
        ) : <Empty title="The criteria have not been loaded yet." />}
        <div className="prose mt-8 max-w-[66ch]">
          <p>The maximum total is {max} points. Every score is published with a written reason. Where a company has not been contacted, or has not had at least 30 days to reply, we do not publish a score.</p>
          <p>A company can ask us to review a score at any time by sending documentation through our contact page.</p>
        </div>
      </div>
    </>
  );
}
