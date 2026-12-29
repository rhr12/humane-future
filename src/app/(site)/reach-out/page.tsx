import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/client";
import { Checked, DemoTag, Empty, External, Filters, PageHeader, Section, ThirdPartyNote } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import type { ContactCategory } from "@/generated/prisma/enums";
import { publicDb } from "@/lib/db";
import { one, oneOf, plural, type Params } from "@/lib/format";
import { CONTACT_CATEGORY, labelsOf } from "@/lib/labels";
import { Representatives } from "./representatives";
import { facets, STATIC } from "@/lib/static-site";
import { StaticList } from "@/static/list";

export const metadata: Metadata = { title: "Reach out", description: "Find your members of Congress, plus public contact details for companies, certifiers, agencies and animal welfare organizations." };

export default async function ReachOut({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const q = one(p, "q"), category = oneOf(p, "category", CONTACT_CATEGORY);
  const contains = { contains: q, mode: "insensitive" as const };
  const where: Prisma.ContactWhereInput = { category, ...(q && { OR: [{ organization: contains }, { department: contains }, { purpose: contains }] }) };
  const rows = await publicDb().contact.findMany({ where, orderBy: [{ organization: "asc" }, { department: "asc" }] });
  const groups = labelsOf(CONTACT_CATEGORY).map(([k, label]) => ({ k: k as ContactCategory, label, rows: rows.filter((r) => r.category === k) })).filter((g) => g.rows.length);
  return (
    <>
      <PageHeader title="Reach out" image={{ src: "/images/sheep-field.jpg", alt: "A sheep looking toward the camera from a green field", position: "50% 60%" }}
        aside={<div className="flex flex-wrap gap-3"><Link className="btn" href="/reach-out/companies">Email a company</Link><Link className="btn btn-quiet" href="/reach-out/templates">Letters and phone scripts</Link><Link className="btn btn-quiet" href="/petitions">Petition directory</Link></div>}>
        <p>A short, polite message from a real person carries weight. Here is who to contact and what to say.</p>
      </PageHeader>
      <div className="wrap divide-y divide-line">
        <Representatives state={one(p, "state")} county={one(p, "county")} />
        <Section id="directory" title="Contact directory" intro="Public organizational contact details only. We never list personal numbers or private addresses.">
          <Filters action="/reach-out" q={q} searchLabel="Organization or purpose" filters={[{ name: "category", label: "Type of contact", options: labelsOf(CONTACT_CATEGORY), value: category }]} />
          <p className="py-5 text-muted" role="status" data-count="">{plural(rows.length, "contact")} found</p>
          {groups.length ? groups.map((g) => (
            <section key={g.k} data-group="" aria-labelledby={`g-${g.k}`} className="mb-12">
              <h3 id={`g-${g.k}`} className="mb-3 text-[1.500rem]">{g.label}</h3>
              <ul className="rule-list">
                {g.rows.map((c) => (
                  <li key={c.id} id={c.slug} {...facets([c.organization, c.department, c.purpose], { category: c.category })} className="grid gap-x-10 gap-y-4 py-6 lg:grid-cols-[1fr_auto]">
                    <div className="max-w-[60ch]">
                      <h4 className="text-[1.300rem]">{c.organization}{c.department && <span className="text-muted">, {c.department}</span>} <DemoTag show={c.isDemo} /></h4>
                      <p className="mt-1.5">{c.purpose}</p>
                      <p className="mt-2 text-[.9688rem] text-muted">
                        {c.phone && <>{c.phone}{c.phoneNote && ` (${c.phoneNote})`}<br /></>}
                        {c.email && <>{c.email}<br /></>}
                        {c.hours && <>Hours: {c.hours}<br /></>}
                        {c.jurisdiction && <>Covers: {c.jurisdiction}<br /></>}
                      </p>
                      <p className="mt-1"><Checked date={c.verifiedAt} ai={c.aiCheckedOn} />{c.sourceUrl && <span className="hint"> · <External href={c.sourceUrl}>Source</External></span>}</p>
                    </div>
                    <div className="flex flex-wrap content-start gap-2.5 lg:max-w-[22rem] lg:justify-end">
                      {c.phone && <a className="btn btn-sm" href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}>Call<span className="sr-only"> {c.organization}</span></a>}
                      {c.email && <a className="btn btn-sm" href={`mailto:${c.email}`}>Email<span className="sr-only"> {c.organization}</span></a>}
                      {c.formUrl && <External className="btn btn-quiet btn-sm" href={c.formUrl}>Contact form</External>}
                      {c.websiteUrl && <External className="btn btn-quiet btn-sm" href={c.websiteUrl}>Website</External>}
                      <CopyButton label="Copy details" text={[c.organization, c.department, c.phone, c.email, c.formUrl, c.websiteUrl, c.hours].filter(Boolean).join("\n")} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )) : <Empty title={q || category ? "No contacts match those filters." : "The directory is being verified and will appear here soon."} />}
          <div className="mt-4"><ThirdPartyNote what="Contact forms and websites listed here" /><p className="mt-3 max-w-[68ch] text-[.9688rem] text-muted">Please follow our <Link className="link" href="/about/advocacy-code">advocacy code</Link>: write once, in your own words, and be kind to the person who answers.</p></div>
          {STATIC && rows.length > 0 && <StaticList noun="contact" empty="No contacts match those filters." />}
        </Section>
      </div>
    </>
  );
}
