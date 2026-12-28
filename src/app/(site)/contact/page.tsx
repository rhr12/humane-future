import type { Metadata } from "next";
import { ContactForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { one, type Params } from "@/lib/format";
import { env } from "@/lib/env";
import { STATIC } from "@/lib/static-site";
export const metadata: Metadata = { title: "Contact", description: "Send a question, correction, company response or research suggestion." };
export default async function Contact({ searchParams }: { searchParams: Promise<Params> }) {
  return (<><PageHeader title="Contact us"><p>Send a correction, respond on behalf of a company, or suggest a brand to research.</p></PageHeader><div className="wrap grid gap-x-16 gap-y-10 py-10 lg:grid-cols-[1.500fr_1fr]"><ContactForm topic={one(await searchParams, "topic")} email={env.publicContactEmail} /><div className="prose"><h2 className="!mt-0">What happens next</h2><p>{STATIC ? "Your email reaches our project mailbox and is read only by authorized staff." : "Your message is encrypted when it is stored and is read only by authorized staff."} We never publish it without your permission.</p><p>If you are writing for a company, tell us which statement you are responding to and link to your public policy. We will add your response to the record.</p><p>If an animal is in immediate danger, contact your local police or animal control. We cannot respond to emergencies.</p></div></div></>);
}
