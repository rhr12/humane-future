import type { Metadata } from "next";
import Link from "next/link";
import { TemplateComposer } from "@/components/composer";
import { Crumbs, Empty, PageHeader } from "@/components/ui";
import { publicDb } from "@/lib/db";
import { one, type Params } from "@/lib/format";
import { TEMPLATE_KIND } from "@/lib/labels";

export const metadata: Metadata = { title: "Email a company", description: "Choose a company, edit a ready-made letter about animal testing, and send it from your own email." };

export default async function EmailCompany({ searchParams }: { searchParams: Promise<Params> }) {
  const db = publicDb();
  const [templates, companies] = await Promise.all([
    db.messageTemplate.findMany({ where: { kind: "EMAIL" }, orderBy: { position: "asc" } }),
    db.contact.findMany({ where: { category: { in: ["CORPORATE_CUSTOMER_SERVICE", "CORPORATE_SUSTAINABILITY"] }, OR: [{ email: { not: null } }, { formUrl: { not: null } }] }, orderBy: [{ organization: "asc" }, { department: "asc" }] }),
  ]);
  const p = await searchParams;
  return (
    <>
      <Crumbs items={[["Reach out", "/reach-out"]]} />
      <PageHeader title="Email a company"><p>Choose a company, make the letter your own, then send it from your own email. The company replies to you, not to us.</p></PageHeader>
      <div className="wrap py-10">
        {templates.length && companies.length ? (
          <TemplateComposer initial={one(p, "template")} company={one(p, "company")}
            templates={templates.map((t) => ({ slug: t.slug, title: t.title, description: t.description, audience: t.audience, kindLabel: TEMPLATE_KIND[t.kind], spoken: false, subject: t.subject, body: t.body }))}
            companies={companies.map((c) => ({ slug: c.slug, name: [c.organization, c.department].filter(Boolean).join(", ") + (c.isDemo ? " (demonstration)" : ""), email: c.email, formUrl: c.formUrl }))} />
        ) : <Empty title="Company addresses are being verified and will appear here soon."><Link className="link" href="/reach-out/templates">Read the letters</Link> in the meantime.</Empty>}
        <div className="prose mt-14 max-w-[66ch] border-t border-line pt-8">
          <h2>Before you send</h2>
          <ul>
            <li>Ask questions and state facts. Avoid accusations you cannot source.</li>
            <li>The person who answers did not write the policy. Be kind to them.</li>
            <li>Write once and give the company time to reply. Repeated messages can count as harassment.</li>
            <li>The company will see your email address. Leave out your home address, school and age.</li>
            <li>If you are under 18, check with a parent or guardian first. If you are under 13, ask them to write for you.</li>
          </ul>
          <p>Is a company missing? Some publish only a phone number. See the <Link href="/reach-out">contact directory</Link>.</p>
        </div>
      </div>
    </>
  );
}
