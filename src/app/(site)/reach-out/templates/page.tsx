import type { Metadata } from "next";
import { TemplateComposer } from "@/components/composer";
import { Crumbs, Empty, PageHeader } from "@/components/ui";
import { publicDb } from "@/lib/db";
import { one, type Params } from "@/lib/format";
import { TEMPLATE_KIND } from "@/lib/labels";

export const metadata: Metadata = { title: "Letters and phone scripts", description: "Customizable letters, emails and respectful telephone scripts for companies, legislators, teachers and parents." };

export default async function Templates({ searchParams }: { searchParams: Promise<Params> }) {
  const rows = await publicDb().messageTemplate.findMany({ orderBy: { position: "asc" } });
  return (
    <>
      <Crumbs items={[["Reach out", "/reach-out"]]} />
      <PageHeader title="Letters and phone scripts"><p>Start here, then make it yours. A message in your own words is more persuasive than a form letter.</p></PageHeader>
      <div className="wrap py-10">
        {rows.length ? <TemplateComposer initial={one(await searchParams, "template")} templates={rows.map((t) => ({ slug: t.slug, title: t.title, description: t.description, audience: t.audience, kindLabel: TEMPLATE_KIND[t.kind], spoken: t.kind === "PHONE_SCRIPT", subject: t.subject, body: t.body }))} /> : <Empty title="Templates have not been loaded yet." />}
        <div className="prose mt-14 max-w-[66ch] border-t border-line pt-8"><h2>Before you send</h2><ul><li>Ask questions and state facts. Avoid accusations you cannot source.</li><li>The person who answers did not write the policy. Be kind to them.</li><li>Send one message and give the organization time to reply. Repeated messages can count as harassment.</li><li>Leave out your home address, school and age unless they are truly needed. Members of Congress usually ask for a postal address to confirm you are a constituent.</li><li>If you are under 18, talk to a parent or guardian before you call or share contact details.</li></ul></div>
      </div>
    </>
  );
}
