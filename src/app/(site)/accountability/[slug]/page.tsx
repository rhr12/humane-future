import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Markdown } from "@/components/markdown";
import { ClassificationMark, Crumbs, DateText, DemoTag, Facts, Section, Status } from "@/components/ui";
import { publicDb } from "@/lib/db";
import { plural } from "@/lib/format";
import { CORRECTION_KIND, MESSAGE_KIND, NATURE, QUESTION, RESPONSE, STAGE } from "@/lib/labels";
import { fileHref } from "@/lib/static-site";

type Props = { params: Promise<{ slug: string }> };
const load = cache((slug: string) =>
  publicDb().investigation.findUnique({
    where: { slug },
    include: {
      company: { include: { policyChanges: { orderBy: { occurredAt: "desc" } } } }, brands: true,
      questions: { orderBy: { position: "asc" } }, events: { orderBy: { occurredAt: "asc" } },
      scores: { include: { criterion: true } }, publicMessages: { orderBy: { occurredAt: "asc" } },
      evidence: { include: { file: true } }, articles: true, corrections: true,
    },
  }),
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = await load((await params).slug);
  return i ? { title: i.title, description: i.summary.slice(0, 155) } : {};
}

export default async function InvestigationPage({ params }: Props) {
  const i = await load((await params).slug);
  if (!i) notFound();
  const open = i.questions.filter((q) => q.state !== "ANSWERED").length;
  const scores = [...i.scores].sort((a, b) => a.criterion.position - b.criterion.position);
  const points = scores.reduce((n, s) => n + s.points, 0), max = scores.reduce((n, s) => n + s.criterion.maxPoints, 0);
  return (
    <>
      <Crumbs items={[["Accountability tracker", "/accountability"]]} />
      <div className="wrap grid gap-x-16 gap-y-8 pb-10 pt-6 lg:grid-cols-[1.600fr_1fr]">
        <div>
          <h1 className="title max-w-[22ch]">{i.title} <DemoTag show={i.isDemo} /></h1>
          <p className="lede mt-5 max-w-[52ch] text-muted">{i.summary}</p>
          {i.background && <Markdown className="mt-7 max-w-[66ch]">{i.background}</Markdown>}
        </div>
        <Facts items={[
          ["Company", i.company && <Link key="c" className="link" href={`/companies/${i.company.slug}`}>{i.company.name}</Link>],
          ["Status", STAGE[i.stage]],
          ["Response", <Status key="r" tone={RESPONSE[i.responseStatus].tone}>{RESPONSE[i.responseStatus].label}</Status>],
          ["First contacted", i.firstContactAt ? <DateText key="f" date={i.firstContactAt} /> : "Not yet contacted"],
          ["Inquiries sent", i.inquiryCount],
          ["Automatic replies", i.automaticReplies],
          ["Substantive replies", i.substantiveReplies],
          ["Response time", i.responseDays === null ? "No substantive reply yet" : plural(i.responseDays, "day")],
          ["Next follow-up", i.nextFollowUpAt ? <DateText key="n" date={i.nextFollowUpAt} /> : "None scheduled"],
          ["Closed", i.closedAt && <DateText key="x" date={i.closedAt} />],
        ]} />
      </div>
      <div className="wrap divide-y divide-line border-t border-line">
        {i.findings && <Section title="Findings" id="findings"><Markdown className="max-w-[66ch]">{i.findings}</Markdown></Section>}
        <Section title="Questions we asked" id="questions" intro={i.questions.length ? `${i.questions.length - open} of ${i.questions.length} answered in full.` : undefined}>
          {i.questions.length ? (
            <ol className="rule-list">
              {i.questions.map((q) => <li key={q.id} className="grid gap-x-8 gap-y-2 py-5 md:grid-cols-[1fr_11rem]"><div><p className="font-semibold">{q.question}</p>{q.answer && <p className="mt-1.5 max-w-[66ch] text-muted">{q.answer}</p>}</div><Status tone={QUESTION[q.state].tone} className="self-start md:justify-self-end">{QUESTION[q.state].label}</Status></li>)}
            </ol>
          ) : <p className="text-muted">Questions will be published once the inquiry has been sent.</p>}
        </Section>
        <Section title="Timeline" id="timeline">
          {i.events.length ? (
            <ol className="ml-2 border-l border-control">
              {i.events.map((e) => <li key={e.id} className="relative pb-7 pl-7 last:pb-0 before:absolute before:-left-[5px] before:top-2 before:h-[9px] before:w-[9px] before:rounded-full before:bg-brand"><p className="hint"><DateText date={e.occurredAt} /></p><p className="font-semibold">{e.title}</p>{e.description && <p className="max-w-[62ch] text-muted">{e.description}</p>}</li>)}
            </ol>
          ) : <p className="text-muted">No events recorded yet.</p>}
          {i.followUpPlan && <p className="mt-7 max-w-[62ch]"><strong>What happens next.</strong> {i.followUpPlan}</p>}
        </Section>
        <Section title="Transparency assessment" id="transparency" intro="How openly the company communicated with us, measured against published criteria. This is not a measure of animal testing." action={<Link href="/accountability/criteria" className="link">See the criteria</Link>}>
          {scores.length ? (
            <>
              <p className="font-serif text-[2.5rem] leading-none">{points}<span className="text-xl text-muted"> of {max} points</span></p>
              <div className="scroll-x mt-6" tabIndex={0} role="region" aria-label="Scores"><table className="table min-w-[36rem]"><thead><tr><th className="w-64">Criterion</th><th className="w-24">Points</th><th>Reason</th></tr></thead><tbody>
                {scores.map((s) => <tr key={s.id}><th scope="row">{s.criterion.label}</th><td className="tabular-nums">{s.points} of {s.criterion.maxPoints}</td><td>{s.rationale}</td></tr>)}
              </tbody></table></div>
            </>
          ) : <p className="text-muted">Not assessed. We publish a score only after the company has had at least 30 days to respond.</p>}
        </Section>
        <Section title="Correspondence" id="correspondence" intro="Names, addresses and contact details are redacted before publication.">
          {i.publicMessages.length ? (
            <div className="rule-list">
              {i.publicMessages.map((m) => (
                <details key={m.id} className="py-4"><summary className="font-semibold"><DateText date={m.occurredAt} />: {m.direction === "OUTBOUND" ? "From Humane Future" : "From the company"} <span className="font-normal text-muted">({MESSAGE_KIND[m.kind].toLowerCase()}) {m.subject}</span></summary><div className="mt-4 max-w-[68ch] whitespace-pre-wrap border-l-2 border-sage pl-5">{m.body}</div></details>
              ))}
            </div>
          ) : <p className="text-muted">No correspondence has been approved for publication.</p>}
        </Section>
        <Section title="Supporting documents" id="documents">
          {i.evidence.length ? (
            <ul className="rule-list">{i.evidence.map((e) => <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-4"><span><Link className="link" href={`/evidence/${e.slug}`}>{e.title}</Link>{e.file && <> (<a className="link" href={fileHref(e.file)}>download</a>)</>}</span><Status tone={NATURE[e.nature].tone}>{NATURE[e.nature].label}</Status></li>)}</ul>
          ) : <p className="text-muted">No documents are linked yet.</p>}
        </Section>
        {i.brands.length > 0 && <Section title="Brands involved"><ul className="rule-list">{i.brands.map((b) => <li key={b.id} className="flex flex-wrap justify-between gap-3 py-4"><Link className="link" href={`/brands/${b.slug}`}>{b.name}</Link><ClassificationMark value={b.classification} /></li>)}</ul></Section>}
        {i.company && i.company.policyChanges.length > 0 && <Section title="Historical policy changes"><ol className="rule-list">{i.company.policyChanges.map((c) => <li key={c.id} className="grid gap-x-8 py-4 sm:grid-cols-[11rem_1fr]"><DateText date={c.occurredAt} /><div><strong>{c.title}</strong><p className="text-muted">{c.description}</p></div></li>)}</ol></Section>}
        {(i.articles.length > 0 || i.corrections.length > 0) && <Section title="Related coverage and corrections"><ul className="rule-list">{i.articles.map((a) => <li key={a.id} className="py-4"><Link className="link" href={`/news/${a.slug}`}>{a.title}</Link></li>)}{i.corrections.map((c) => <li key={c.id} className="py-4"><strong>{CORRECTION_KIND[c.kind]}, <DateText date={c.issuedAt} />.</strong> {c.description}</li>)}</ul></Section>}
        <p className="py-8 text-muted">This company can respond at any time, and we will publish its answer. <Link className="link" href="/contact?topic=company-response">Submit a company response</Link>.</p>
      </div>
    </>
  );
}
