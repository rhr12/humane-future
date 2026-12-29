import type { Metadata } from "next";
import Link from "next/link";
import { DateText, DemoTag, Empty, Filters, PageHeader, Pagination, Status } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { publicDb } from "@/lib/db";
import { one, oneOf, pageOf, plural, type Params } from "@/lib/format";
import { labelsOf, RESPONSE, STAGE } from "@/lib/labels";
import { facets, listSize, STATIC } from "@/lib/static-site";
import { StaticList } from "@/static/list";

export const metadata: Metadata = { title: "Corporate accountability tracker", description: "Which companies we have contacted about animal testing, what they answered, and what remains open." };
const SIZE = listSize(20);

export default async function Tracker({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const q = one(p, "q"), stage = oneOf(p, "stage", STAGE), response = oneOf(p, "response", RESPONSE), page = pageOf(p);
  const contains = { contains: q, mode: "insensitive" as const };
  const where: Prisma.InvestigationWhereInput = { stage, responseStatus: response, ...(q && { OR: [{ title: contains }, { summary: contains }, { company: { name: contains } }, { brands: { some: { name: contains } } }] }) };
  const [total, rows] = await Promise.all([
    publicDb().investigation.count({ where }),
    publicDb().investigation.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { company: true, questions: true, brands: true } }),
  ]);
  return (
    <>
      <PageHeader title="Corporate accountability tracker" aside={<Link href="/accountability/criteria" className="link">How we assess transparency</Link>}>
        <p>Who we have written to, when, and what they told us. An unanswered email tells us only that an email went unanswered.</p>
      </PageHeader>
      <div className="wrap py-10">
        <Filters action="/accountability" q={q} searchLabel="Company, brand or topic" filters={[
          { name: "stage", label: "Investigation status", options: labelsOf(STAGE), value: stage },
          { name: "response", label: "Company response", options: labelsOf(RESPONSE), value: response },
        ]} />
        <p className="py-5 text-muted" role="status" data-count="">{plural(total, "investigation")} found</p>
        {rows.length ? (
          <div className="scroll-x" data-when-any="" tabIndex={0} role="region" aria-label="Investigations">
            <table className="table min-w-[58rem]">
              <thead><tr><th>Investigation</th><th>Status</th><th>Response</th><th>First contact</th><th>Inquiries</th><th>Response time</th><th>Answered</th></tr></thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id} {...facets([i.title, i.summary, i.company?.name, ...i.brands.map((b) => b.name)], { stage: i.stage, response: i.responseStatus })}>
                    <th scope="row" className="max-w-[24rem]"><Link className="link font-serif text-[1.250rem] font-normal leading-tight" href={`/accountability/${i.slug}`}>{i.title}</Link> <DemoTag show={i.isDemo} /><span className="hint block font-normal">{i.company?.name}</span></th>
                    <td>{STAGE[i.stage]}</td>
                    <td><Status tone={RESPONSE[i.responseStatus].tone}>{RESPONSE[i.responseStatus].label}</Status></td>
                    <td className="whitespace-nowrap">{i.firstContactAt ? <DateText date={i.firstContactAt} style="medium" /> : "Not yet"}</td>
                    <td className="tabular-nums">{i.inquiryCount}</td>
                    <td>{i.responseDays === null ? "None yet" : plural(i.responseDays, "day")}</td>
                    <td className="whitespace-nowrap tabular-nums">{i.questions.filter((x) => x.state === "ANSWERED").length} of {i.questions.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty title={q || stage || response ? "No investigations match those filters." : "No investigations have been published yet."} />}
        {STATIC && rows.length > 0 && <StaticList noun="investigation" size={20} empty="No investigations match those filters." />}
        <Pagination page={page} pages={Math.ceil(total / SIZE)} params={{ q, stage, response }} />
      </div>
    </>
  );
}
