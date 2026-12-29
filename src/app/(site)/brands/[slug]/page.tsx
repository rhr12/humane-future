import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ShareButton } from "@/components/client";
import { Checked, ClassificationMark, Crumbs, DateText, DemoTag, External, Facts, Section, Status } from "@/components/ui";
import type { TestingDimension } from "@/generated/prisma/enums";
import { publicDb } from "@/lib/db";
import { CATEGORY, CERT_STATE, CLASSIFICATION, CORRECTION_KIND, DIMENSION, FINDING, labelsOf, NATURE, RESPONSE, VEGAN } from "@/lib/labels";
import { fileHref } from "@/lib/static-site";

type Props = { params: Promise<{ slug: string }> };

const load = cache((slug: string) =>
  publicDb().brand.findUnique({
    where: { slug },
    include: {
      company: { include: { statements: { orderBy: { accessedAt: "desc" } }, policyChanges: true } },
      logoFile: true,
      findings: { include: { evidence: true } },
      certifications: { include: { certification: true } },
      statements: { orderBy: { accessedAt: "desc" } },
      policyChanges: true,
      evidence: { orderBy: { publishedOn: "desc" } },
      investigations: { orderBy: { openedAt: "desc" } },
      alternatives: { include: { alternative: true } },
      corrections: { orderBy: { issuedAt: "desc" } },
    },
  }),
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await load((await params).slug);
  return b ? { title: `${b.name}: animal-testing policy`, description: `${b.name} is classified “${CLASSIFICATION[b.classification].label}”. ${b.classificationJustification ?? ""}`.slice(0, 155) } : {};
}

export default async function BrandPage({ params }: Props) {
  const b = await load((await params).slug);
  if (!b) notFound();
  const statements = [...b.statements, ...(b.company?.statements ?? [])];
  const changes = [...b.policyChanges, ...(b.company?.policyChanges ?? [])].sort((x, y) => y.occurredAt.getTime() - x.occurredAt.getTime());
  const unknown = "Not documented. We have not found reliable information about this, and draw no conclusion from its absence.";
  return (
    <>
      <Crumbs items={[["Brand database", "/brands"]]} />
      <div className="wrap grid gap-x-16 gap-y-8 pb-10 pt-6 lg:grid-cols-[1.600fr_1fr]">
        <div>
          <div className="flex items-center gap-5">
            {b.logoFile && (
              // eslint-disable-next-line @next/next/no-img-element -- served by our own file route
              <img src={fileHref(b.logoFile)} alt="" className="h-16 w-16 rounded-[3px] bg-white object-contain p-1.5" />
            )}
            <h1 className="title">{b.name} <DemoTag show={b.isDemo} /></h1>
          </div>
          <div className="mt-7 border-l-[3px] border-sage pl-5">
            <ClassificationMark value={b.classification} className="text-[1.150rem]" />
            <p className="mt-2 max-w-[62ch]">{b.classificationJustification}</p>
            <p className="mt-2"><Link href="/about/classifications" className="link text-[.9375rem]">What this classification means</Link></p>
          </div>
          {b.overview && <p className="mt-7 max-w-[66ch] text-muted">{b.overview}</p>}
        </div>
        <div className="lg:pt-3">
          <Facts items={[
            ["Parent company", b.company ? <Link key="c" href={`/companies/${b.company.slug}`} className="link">{b.company.name}</Link> : "Not documented"],
            ["Country of origin", b.countryOfOrigin ?? "Not documented"],
            ["Categories", b.categories.map((c) => CATEGORY[c]).join(", ")],
            ["Vegan status", <span key="v">{VEGAN[b.veganStatus]}{b.veganNotes && <span className="hint block">{b.veganNotes}</span>}</span>],
            ["Last verified", <Checked key="d" date={b.lastVerifiedAt} due={b.reviewDueAt} label="" />],
            ["Website", b.websiteUrl && <External key="w" href={b.websiteUrl}>Official site</External>],
          ]} />
          <div className="mt-4 flex flex-wrap gap-3"><ShareButton title={`${b.name} on Humane Future`} /></div>
        </div>
      </div>

      <div className="wrap divide-y divide-line border-t border-line">
        <Section title="Animal-testing policy" id="policy">
          <p className="max-w-[68ch]">{b.animalTestingPolicy ?? unknown}</p>
          <div className="scroll-x mt-7" tabIndex={0} role="region" aria-label="Testing by stage">
            <table className="table min-w-[42rem]">
              <thead><tr><th className="w-56">Stage</th><th className="w-64">Finding</th><th>What the sources say</th></tr></thead>
              <tbody>
                {labelsOf(DIMENSION).map(([key, label]) => {
                  const f = b.findings.find((x) => x.dimension === (key as TestingDimension));
                  const state = FINDING[f?.finding ?? "UNDOCUMENTED"];
                  return (
                    <tr key={key}>
                      <th scope="row">{label}</th>
                      <td><Status tone={state.tone}>{state.label}</Status></td>
                      <td>{f?.summary ?? unknown}{f?.evidence && <> <Link className="link" href={`/evidence/${f.evidence.slug}`}>Source</Link></>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <div><h3 className="text-xl">Regulatory exceptions</h3><p className="mt-2 text-muted">{b.regulatoryExceptions ?? unknown}</p></div>
            <div><h3 className="text-xl">International market policies</h3><p className="mt-2 text-muted">{b.marketPolicies ?? unknown}</p></div>
          </div>
        </Section>

        <Section title="Independent certifications" id="certifications">
          {b.certifications.length ? (
            <ul className="rule-list">
              {b.certifications.map((c) => (
                <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-4">
                  <span><strong>{c.certification.name}</strong> <span className="text-muted">({c.certification.organization})</span>{c.notes && <span className="hint block max-w-[60ch]">{c.notes}</span>}</span>
                  <span className="flex flex-wrap items-baseline gap-x-6">
                    <Status tone={c.state === "CERTIFIED" ? "ok" : "neutral"}>{CERT_STATE[c.state]}</Status>
                    <Checked date={c.verifiedAt} label="Checked" />
                    {c.listingUrl && <External href={c.listingUrl}>Directory</External>}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted">We have not recorded any certifications. Certification is voluntary, and its absence is not evidence of animal testing.</p>}
        </Section>

        <Section title="Official company statements" id="statements" intro="What the company says about itself. These are claims, not independent findings.">
          {statements.length ? (
            <ul className="space-y-8">
              {statements.map((s) => (
                <li key={s.id} className="max-w-[68ch]">
                  {s.isVerbatim ? <blockquote cite={s.sourceUrl} className="font-serif text-[1.3rem] leading-snug">“{s.text}”</blockquote> : <p>{s.text} <span className="hint">(our summary)</span></p>}
                  <p className="hint mt-2">
                    <External href={s.sourceUrl}>Source</External>
                    {s.statedAt && <> · Dated <DateText date={s.statedAt} /></>}
                    {s.accessedAt && <> · Read <DateText date={s.accessedAt} /></>}
                  </p>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted">No statements recorded.</p>}
        </Section>

        <Section title="Supporting evidence" id="evidence">
          {b.evidence.length ? (
            <ul className="rule-list">
              {b.evidence.map((e) => (
                <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-4">
                  <span><Link className="link" href={`/evidence/${e.slug}`}>{e.title}</Link> <span className="hint block">{e.author}</span></span>
                  <Status tone={NATURE[e.nature].tone}>{NATURE[e.nature].label}</Status>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted">No evidence records are linked yet.</p>}
        </Section>

        <Section title="Investigation history" id="history">
          {b.investigations.length ? (
            <ul className="rule-list">
              {b.investigations.map((i) => (
                <li key={i.id} className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-4">
                  <Link className="link" href={`/accountability/${i.slug}`}>{i.title}</Link>
                  <Status tone={RESPONSE[i.responseStatus].tone}>{RESPONSE[i.responseStatus].label}</Status>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted">We have not opened an investigation involving this brand.</p>}
          {changes.length > 0 && (
            <>
              <h3 className="mt-9 text-xl">Policy and ownership changes</h3>
              <ol className="rule-list mt-4">
                {changes.map((c) => (
                  <li key={c.id} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[11rem_1fr]">
                    <DateText date={c.occurredAt} />
                    <div><strong>{c.title}</strong><p className="text-muted">{c.description} {c.sourceUrl && <External href={c.sourceUrl}>Source</External>}</p></div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </Section>

        {b.classification !== "VERIFIED_CRUELTY_FREE" && (
          <Section title="Recommended alternatives" id="alternatives">
            {b.alternatives.length ? (
              <ul className="rule-list">
                {b.alternatives.map((a) => (
                  <li key={a.id} className="py-4"><Link className="link font-semibold" href={`/brands/${a.alternative.slug}`}>{a.alternative.name}</Link> <ClassificationMark value={a.alternative.classification} className="ml-3" /><p className="mt-1 max-w-[66ch] text-muted">{a.rationale}</p></li>
                ))}
              </ul>
            ) : <p className="text-muted">We have not matched alternatives to this brand yet. <Link href="/alternatives" className="link">Browse certified cruelty-free products</Link>.</p>}
          </Section>
        )}

        {b.corrections.length > 0 && (
          <Section title="Corrections to this profile" id="corrections">
            <ul className="rule-list">{b.corrections.map((c) => <li key={c.id} className="py-4"><strong>{CORRECTION_KIND[c.kind]}, <DateText date={c.issuedAt} /></strong><p className="text-muted">{c.description}</p></li>)}</ul>
          </Section>
        )}
        <p className="py-8 text-muted">Represent {b.name}, or spotted something out of date? <Link href="/contact?topic=correction" className="link">Send a correction</Link> or <Link href="/about/corrections" className="link">appeal this classification</Link>.</p>
      </div>
    </>
  );
}
