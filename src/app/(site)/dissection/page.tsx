import type { Metadata } from "next";
import Link from "next/link";
import { Checked, DemoTag, External, PageHeader, Section, Status, ThirdPartyNote } from "@/components/ui";
import type { ResourceSection } from "@/generated/prisma/enums";
import { publicDb } from "@/lib/db";
import { plural } from "@/lib/format";
import { NATURE } from "@/lib/labels";

export const metadata: Metadata = { title: "Dissection alternatives for students", description: "Virtual frog dissection, synthetic models, state student choice policies, and templates for teachers and parents." };

export default async function Dissection() {
  const db = publicDb();
  const [resources, evidence, states] = await Promise.all([
    db.resource.findMany({ where: { section: { in: ["VIRTUAL_DISSECTION", "ANATOMY_TOOL", "SYNTHETIC_MODEL", "DISSECTION_ALTERNATIVE", "SCHOOL_ADVOCACY"] } }, orderBy: [{ position: "asc" }, { title: "asc" }] }),
    db.evidence.findMany({ where: { OR: [{ title: { contains: "teaching", mode: "insensitive" } }, { summary: { contains: "dissection", mode: "insensitive" } }] }, take: 6 }),
    db.statePolicy.count({ where: { policyType: { not: "NONE_FOUND" } } }),
  ]);
  const list = (s: ResourceSection) => {
    const rows = resources.filter((r) => r.section === s);
    return rows.length ? <ul className="rule-list">{rows.map((r) => <li key={r.id} className="grid gap-x-10 gap-y-1 py-5 md:grid-cols-[1fr_12rem]"><div><External href={r.url} className="link font-semibold">{r.isDownload ? `Download: ${r.title}` : r.title}</External> <DemoTag show={r.isDemo} /><p className="mt-1 max-w-[64ch] text-muted">{r.description}</p></div><div className="hint">{r.provider}<br />{r.cost}{!r.url.startsWith("/") && <><br /><Checked date={r.verifiedAt} ai={r.aiCheckedOn} /></>}</div></li>)}</ul> : <p className="text-muted">We are verifying resources for this section.</p>;
  };
  return (
    <>
      <PageHeader title="You can learn anatomy without dissecting an animal" image={{ src: "/images/frog-pond.jpg", alt: "A pond frog sitting on a wet stone", position: "60% 50%" }}
        aside={<div className="flex flex-wrap gap-3"><Link className="btn" href="/dissection/anatomy">Explore a virtual frog</Link><Link className="btn btn-quiet" href="/dissection/states">Check your state’s policy</Link></div>}>
        <p>Tools, evidence and wording to help students ask for an alternative, and teachers offer one.</p>
      </PageHeader>
      <div className="wrap divide-y divide-line">
        <Section title="How to ask for an alternative">
          <ol className="grid gap-x-12 gap-y-7 md:grid-cols-2">
            {[["Find out early", "Ask what the lesson involves and when it is scheduled. Some state policies set a notice period or require a note from a parent or guardian."], ["Check your policy", <>Read your <Link className="link" href="/dissection/states">state’s policy</Link> and your school’s student handbook. No statewide policy does not mean the answer is no.</>], ["Offer a specific alternative", "It is easier to say yes to a named model or program that covers the same learning goals than to a general objection."], ["Put it in writing", <>Use a <Link className="link" href="/reach-out/templates?template=teacher-email">teacher email</Link> or a <Link className="link" href="/reach-out/templates?template=parent-message">message for a parent</Link>. Keep the reply.</>]].map(([h, b], n) => <li key={n} className="grid grid-cols-[2.250rem_1fr]"><span aria-hidden="true" className="font-serif text-[1.700rem] leading-none text-eucalyptus">{n + 1}</span><div><h3 className="text-[1.300rem]">{h}</h3><p className="mt-1.5 text-muted">{b}</p></div></li>)}
          </ol>
        </Section>
        <Section title="Private by design"><div className="space-y-4"><p className="max-w-[68ch]">Our own frog, quiz, letters and downloads need no account, name or email address. What you type stays on your device.</p><ThirdPartyNote what="Learning tools on other websites" /></div></Section>
        <Section id="virtual" title="Virtual dissection">{list("VIRTUAL_DISSECTION")}</Section>
        <Section id="tools" title="Interactive anatomy tools">{list("ANATOMY_TOOL")}</Section>
        <Section id="models" title="Synthetic models">{list("SYNTHETIC_MODEL")}</Section>
        <Section id="loans" title="Loans, grants and guides">{list("DISSECTION_ALTERNATIVE")}</Section>
        <Section id="rights" title="Your rights" action={<Link href="/dissection/states" className="btn btn-quiet btn-sm">See every state</Link>}><p className="max-w-[66ch] text-muted">Rules differ by state, and some apply only to public schools or require a parent’s note. {states > 0 ? `Our table currently records a law or policy in ${plural(states, "jurisdiction")}, each with its source.` : "Our state table is being verified against official sources."} It is general information, not legal advice.</p></Section>
        <Section id="templates" title="Templates"><div className="flex flex-wrap gap-3"><Link className="btn btn-quiet" href="/reach-out/templates?template=teacher-email">Email to a teacher</Link><Link className="btn btn-quiet" href="/reach-out/templates?template=parent-message">Message for parents</Link><Link className="btn btn-quiet" href="/reach-out/templates?template=school-petition">School petition</Link></div></Section>
        <Section id="science" title="What the research says">{evidence.length ? <ul className="rule-list">{evidence.map((e) => <li key={e.id} className="py-5"><Link className="link font-semibold" href={`/evidence/${e.slug}`}>{e.title}</Link> <DemoTag show={e.isDemo} /><p className="mt-1 max-w-[66ch] text-muted">{e.summary}</p><Status tone={NATURE[e.nature].tone}>{NATURE[e.nature].label}</Status></li>)}</ul> : <p className="text-muted">Studies are being added to the <Link className="link" href="/evidence">evidence library</Link>.</p>}</Section>
        <Section id="downloads" title="Downloads for school">{list("SCHOOL_ADVOCACY")}</Section>
      </div>
    </>
  );
}
