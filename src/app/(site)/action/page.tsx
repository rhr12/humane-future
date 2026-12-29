import type { Metadata } from "next";
import Link from "next/link";
import { Checked, DemoTag, Empty, External, PageHeader, Section, Status } from "@/components/ui";
import type { ResourceSection } from "@/generated/prisma/enums";
import { publicDb } from "@/lib/db";
import { CAMPAIGN_STATUS, CAMPAIGN_TYPE } from "@/lib/labels";

export const metadata: Metadata = { title: "Action center", description: "Campaigns, legislation, petitions, letters, downloads and youth resources for helping animals." };

export default async function Action() {
  const db = publicDb();
  const [campaigns, resources] = await Promise.all([
    db.campaign.findMany({ where: { campaignStatus: { in: ["ACTIVE", "UPCOMING", "WON"] } }, orderBy: [{ campaignStatus: "asc" }, { title: "asc" }] }),
    db.resource.findMany({ where: { section: { in: ["SCHOOL_ADVOCACY", "VOLUNTEER", "YOUTH", "CAMPAIGN_MATERIAL", "SOCIAL_MEDIA"] } }, orderBy: [{ position: "asc" }, { title: "asc" }] }),
  ]);
  const list = (s: ResourceSection, empty: string) => {
    const rows = resources.filter((r) => r.section === s);
    return rows.length ? (
      <ul className="rule-list">
        {rows.map((r) => <li key={r.id} className="py-4"><External href={r.url} className="link font-semibold">{r.isDownload ? `Download: ${r.title}` : r.title}</External> <DemoTag show={r.isDemo} /><p className="mt-1 max-w-[64ch] text-muted">{r.description}</p>{!r.url.startsWith("/") && <p className="hint">{r.provider} · <Checked date={r.verifiedAt} ai={r.aiCheckedOn} /></p>}</li>)}
      </ul>
    ) : <p className="text-muted">{empty}</p>;
  };
  const quick: [string, string, string][] = [
    ["Two minutes", "Check a brand you already use", "/brands"],
    ["Five minutes", "Call your members of Congress", "/reach-out#representatives"],
    ["Ten minutes", "Write to a company", "/reach-out/templates"],
    ["This month", "Work through the activism checklist", "/action/checklist"],
  ];
  return (
    <>
      <PageHeader title="Action center" image={{ src: "/images/rabbit-clover.jpg", alt: "A cottontail rabbit among white clover flowers", position: "60% 40%" }}><p>Pick something that fits the time you have. Small, steady actions add up.</p></PageHeader>
      <div className="wrap divide-y divide-line">
        <Section title="Start with the time you have">
          <p className="mb-7 max-w-[66ch] text-muted">Everything here is peaceful, lawful and respectful. Please read our <Link className="link" href="/about/advocacy-code">advocacy code of conduct</Link> first.</p>
          <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-4">
            {quick.map(([time, label, href]) => <li key={href} className="border-t-2 border-sage py-4"><p className="text-muted">{time}</p><Link href={href} className="mt-1 block font-serif text-[1.350rem] leading-snug decoration-1 underline-offset-4 hover:underline">{label}</Link></li>)}
          </ul>
        </Section>
        {(["ADVOCACY", "LEGISLATIVE", "CORPORATE"] as const).map((type) => {
          const rows = campaigns.filter((c) => c.type === type);
          return (
            <Section key={type} id={type.toLowerCase()} title={{ ADVOCACY: "Advocacy campaigns", LEGISLATIVE: "Legislative initiatives", CORPORATE: "Corporate accountability campaigns" }[type]}>
              {rows.length ? (
                <ul className="rule-list">
                  {rows.map((c) => <li key={c.id} className="grid gap-x-10 gap-y-2 py-6 md:grid-cols-[1fr_13rem]"><div><h3 className="text-[1.450rem]"><Link href={`/action/${c.slug}`} className="decoration-1 underline-offset-4 hover:underline">{c.title}</Link> <DemoTag show={c.isDemo} /></h3><p className="mt-1.5 max-w-[64ch] text-muted">{c.summary}</p></div><div><Status tone={CAMPAIGN_STATUS[c.campaignStatus].tone}>{CAMPAIGN_STATUS[c.campaignStatus].label}</Status><p className="hint">{c.organizer}</p>{c.jurisdiction && <p className="hint">{c.jurisdiction}</p>}</div></li>)}
                </ul>
              ) : <Empty title={`No ${CAMPAIGN_TYPE[type].toLowerCase()} is open right now.`} />}
            </Section>
          );
        })}
        <Section title="Petitions and letters"><div className="flex flex-wrap gap-3"><Link className="btn" href="/petitions">Petition directory</Link><Link className="btn btn-quiet" href="/reach-out/templates">Advocacy letters</Link><Link className="btn btn-quiet" href="/reach-out">Contact directory</Link></div></Section>
        <Section id="materials" title="Campaign materials" intro="Free to print, copy and share.">{list("CAMPAIGN_MATERIAL", "Materials are being prepared.")}</Section>
        <Section id="social" title="Social media resources">{list("SOCIAL_MEDIA", "Images are being prepared.")}</Section>
        <Section id="schools" title="School advocacy" action={<Link href="/dissection" className="link">Student dissection center</Link>}>{list("SCHOOL_ADVOCACY", "Resources are being prepared.")}</Section>
        <Section id="youth" title="Youth advocacy">{list("YOUTH", "Opportunities are being verified.")}</Section>
        <Section id="volunteer" title="Volunteering">{list("VOLUNTEER", "Opportunities are being verified.")}</Section>
      </div>
    </>
  );
}
