import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ShareButton } from "@/components/client";
import { Markdown } from "@/components/markdown";
import { Checked, Crumbs, DateText, DemoTag, External, Facts, Status } from "@/components/ui";
import { publicDb } from "@/lib/db";
import { CAMPAIGN_STATUS, CAMPAIGN_TYPE } from "@/lib/labels";

type Props = { params: Promise<{ slug: string }> };
const load = cache((slug: string) => publicDb().campaign.findUnique({ where: { slug } }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await load((await params).slug);
  return c ? { title: c.title, description: c.summary.slice(0, 155) } : {};
}
export default async function CampaignPage({ params }: Props) {
  const c = await load((await params).slug);
  if (!c) notFound();
  return (
    <>
      <Crumbs items={[["Action center", "/action"]]} />
      <article className="wrap grid gap-x-16 gap-y-10 py-8 lg:grid-cols-[1.600fr_1fr]">
        <div>
          <h1 className="title">{c.title} <DemoTag show={c.isDemo} /></h1>
          <p className="lede mt-5 text-muted">{c.summary}</p>
          {c.body && <Markdown className="mt-8 max-w-[66ch]">{c.body}</Markdown>}
          <div className="mt-8 flex flex-wrap gap-3">{c.actionUrl && <External href={c.actionUrl} className="btn">{c.actionLabel ?? "Take action"}</External>}<ShareButton title={c.title} /></div>
        </div>
        <Facts items={[["Type", CAMPAIGN_TYPE[c.type]], ["Status", <Status key="s" tone={CAMPAIGN_STATUS[c.campaignStatus].tone}>{CAMPAIGN_STATUS[c.campaignStatus].label}</Status>], ["Organizer", c.organizer], ["Goal", c.goal], ["Where", c.jurisdiction], ["Started", c.startedAt && <DateText key="d" date={c.startedAt} />], ["Verified", <Checked key="v" date={c.verifiedAt} label="" />], ["Source", c.sourceUrl && <External key="u" href={c.sourceUrl}>Original source</External>]]} />
      </article>
    </>
  );
}
