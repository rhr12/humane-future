import type { Metadata } from "next";
import { Checked, DateText, DemoTag, Empty, External, Filters, hostOf, PageHeader, Status, ThirdPartyNote } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { publicDb } from "@/lib/db";
import { formatNumber, one, oneOf, plural, type Params } from "@/lib/format";
import { CAMPAIGN_STATUS, labelsOf } from "@/lib/labels";
import { facets, STATIC } from "@/lib/static-site";
import { StaticList } from "@/static/list";

export const metadata: Metadata = { title: "Petition directory", description: "Petitions and action alerts from established animal protection organizations, with links to the official pages." };

export default async function Petitions({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const q = one(p, "q"), status = oneOf(p, "status", CAMPAIGN_STATUS);
  const contains = { contains: q, mode: "insensitive" as const };
  const where: Prisma.PetitionWhereInput = { campaignStatus: status, ...(q && { OR: [{ title: contains }, { organizer: contains }, { description: contains }, { eligibility: contains }] }) };
  const rows = await publicDb().petition.findMany({ where, orderBy: [{ campaignStatus: "asc" }, { featured: "desc" }, { title: "asc" }] });
  return (
    <>
      <PageHeader title="Petition directory" image={{ src: "/images/fox-sleeping.jpg", alt: "A red fox asleep, curled up with its tail around it", position: "60% 50%" }}><p>We link to the organizer’s own page. You sign there, once, for yourself. We never sign or submit anything for you.</p></PageHeader>
      <div className="wrap py-10">
        <div className="mb-8"><ThirdPartyNote what="These petitions" /></div>
        <Filters action="/petitions" q={q} searchLabel="Topic, organizer or place" filters={[{ name: "status", label: "Status", options: labelsOf(CAMPAIGN_STATUS), value: status }]} />
        <p className="py-5 text-muted" role="status" data-count="">{plural(rows.length, "petition")} found</p>
        {rows.length ? (
          <ul className="rule-list">
            {rows.map((x) => (
              <li key={x.id} id={x.slug} {...facets([x.title, x.organizer, x.description, x.eligibility], { status: x.campaignStatus })} className="grid gap-x-12 gap-y-5 py-8 lg:grid-cols-[1.600fr_1fr]">
                <div>
                  <Status tone={CAMPAIGN_STATUS[x.campaignStatus].tone}>{CAMPAIGN_STATUS[x.campaignStatus].label}</Status>
                  <h2 className="mt-1.5 text-[1.650rem]">{x.title} <DemoTag show={x.isDemo} /></h2>
                  <p className="mt-1 text-muted">Organized by {x.organizer}</p>
                  <p className="mt-3 max-w-[64ch]">{x.description}</p>
                  {x.campaignStatus === "ACTIVE" && <External href={x.petitionUrl} className="btn mt-5">Open the official page</External>}
                  {x.campaignStatus === "ACTIVE" && hostOf(x.petitionUrl) && <p className="hint mt-2">Leaves this site and opens {hostOf(x.petitionUrl)}</p>}
                </div>
                <div className="space-y-4">
                  <dl className="grid gap-x-6 gap-y-3 text-[.9688rem] sm:grid-cols-2">
                    <div><dt className="font-semibold">Signatures</dt><dd>{x.signatureCount !== null ? <>{formatNumber(x.signatureCount)}<span className="hint block">counted <DateText date={x.signatureCheckedAt} style="medium" /></span></> : "Not published by the organizer"}</dd></div>
                    <div><dt className="font-semibold">Goal</dt><dd>{x.signatureGoal ? formatNumber(x.signatureGoal) : "Not stated"}</dd></div>
                    <div><dt className="font-semibold">Deadline</dt><dd>{x.deadline ? <DateText date={x.deadline} /> : "Not stated"}</dd></div>
                    <div><dt className="font-semibold">Who can take part</dt><dd>{x.eligibility}</dd></div>
                  </dl>
                  {x.signatureCount !== null && !!x.signatureGoal && <div><progress className="h-2 w-full accent-[var(--brand)]" value={x.signatureCount} max={x.signatureGoal} aria-label={`${formatNumber(x.signatureCount)} of ${formatNumber(x.signatureGoal)} signatures`} /></div>}
                  <div><Checked date={x.verifiedAt} ai={x.aiCheckedOn} /></div>
                </div>
              </li>
            ))}
          </ul>
        ) : <Empty title={q || status ? "No petitions match those filters." : "No petitions are listed right now."} />}
        {STATIC && rows.length > 0 && <StaticList noun="petition" empty="No petitions match those filters." />}
      </div>
    </>
  );
}
