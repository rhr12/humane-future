import type { Metadata } from "next";
import { Checked, Crumbs, DemoTag, Empty, External, Filters, PageHeader, Status } from "@/components/ui";
import { publicDb } from "@/lib/db";
import { one, oneOf, plural, type Params } from "@/lib/format";
import { labelsOf, STATE_POLICY } from "@/lib/labels";
import { facets, STATIC } from "@/lib/static-site";
import { StaticList } from "@/static/list";

export const metadata: Metadata = { title: "Student choice policies by state", description: "Which U.S. states have laws or policies on student choice in dissection, with citations and sources." };

export default async function States({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const q = one(p, "q"), type = oneOf(p, "type", STATE_POLICY);
  const rows = await publicDb().statePolicy.findMany({ where: { policyType: type, ...(q && { OR: [{ jurisdiction: { contains: q, mode: "insensitive" } }, { code: q.toUpperCase() }] }) }, orderBy: { jurisdiction: "asc" } });
  return (
    <>
      <Crumbs items={[["Dissection alternatives", "/dissection"]]} />
      <PageHeader title="Student choice policies by state"><p>General information, not legal advice. Laws change, so read the linked source and ask your school or district to confirm.</p></PageHeader>
      <div className="wrap py-10">
        <Filters action="/dissection/states" q={q} searchLabel="State" filters={[{ name: "type", label: "Type of policy", options: labelsOf(STATE_POLICY), value: type }]} />
        <p className="py-5 text-muted" role="status" data-count="">{plural(rows.length, "jurisdiction")} listed</p>
        {rows.length ? (
          <ul className="rule-list">
            {rows.map((s) => (
              <li key={s.id} id={s.code} {...facets([s.jurisdiction, s.code], { type: s.policyType })} className="grid gap-x-10 gap-y-3 py-7 lg:grid-cols-[14rem_1fr_17rem]">
                <div><h2 className="text-[1.450rem]">{s.jurisdiction} <DemoTag show={s.isDemo} /></h2><Status tone={STATE_POLICY[s.policyType].tone}>{STATE_POLICY[s.policyType].label}</Status></div>
                <div><p className="max-w-[62ch]">{s.summary}</p><p className="mt-3">{s.citation && <>{s.citation}. </>}{s.sourceUrl && <External href={s.sourceUrl}>Read the source</External>}</p></div>
                <div className="space-y-2 text-[.9688rem]"><dl className="space-y-2">{([["Who is covered", s.gradesCovered], ["Parent’s note", s.parentalNote], ["Alternative offered", s.alternativeRequired]] as const).map(([k, v]) => v && <div key={k}><dt className="font-semibold">{k}</dt><dd className="text-muted">{v}</dd></div>)}</dl><Checked date={s.verifiedAt} ai={s.aiCheckedOn} due={s.reviewDueAt} /></div>
              </li>
            ))}
          </ul>
        ) : <Empty title={q || type ? "No jurisdictions match those filters." : "State policies are being verified against official sources."}>A state missing from this list has not been researched yet. That does not mean it has no policy.</Empty>}
        {STATIC && rows.length > 0 && <StaticList noun="jurisdiction" suffix="listed" empty="No jurisdictions match those filters.">A state missing from this list has not been researched yet. That does not mean it has no policy.</StaticList>}
      </div>
    </>
  );
}
