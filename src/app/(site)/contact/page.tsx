import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { MAILBOX } from "@/content/contacts";
import { one, type Params } from "@/lib/format";
import { STATIC } from "@/lib/static-site";

export const metadata: Metadata = { title: "Contact", description: "Send a question, correction, company response or research suggestion." };

export default async function Contact({ searchParams }: { searchParams: Promise<Params> }) {
  return (
    <>
      <PageHeader title="Contact us"><p>Send a correction, respond on behalf of a company, or suggest a brand to research.</p></PageHeader>
      <div className="wrap grid gap-x-16 gap-y-12 py-10 lg:grid-cols-[1.500fr_1fr]">
        <div className="space-y-14">
          <ContactForm topic={one(await searchParams, "topic")} />
          <section aria-labelledby="addresses">
            <h2 id="addresses" className="heading">Our email addresses</h2>
            <dl className="rule-list mt-5">
              {Object.values(MAILBOX).map((m) => (
                <div key={m.email} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[13rem_1fr]">
                  <dt className="font-semibold">{m.label}</dt>
                  <dd><a className="link break-words" href={`mailto:${m.email}`}>{m.email}</a><p className="text-muted">{m.use}</p></dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <div className="prose">
          <h2 className="!mt-0">What happens next</h2>
          <p>{STATIC ? "Your email reaches our project mailbox and is read only by people working on the project." : "Your message is encrypted when it is stored and is read only by authorized staff."} We never publish it without your permission.</p>
          <p>If you are writing for a company, tell us which statement you are responding to and link to your public policy. See how <Link href="/about/corrections">corrections and appeals</Link> work.</p>
          <h2>Under 18?</h2>
          <p>If you are under 13, please ask a parent, guardian or teacher to write for you. If you are 13 to 17, check with one first. You never need to tell us your age, school or address. More in <Link href="/about/childrens-privacy">children’s privacy</Link>.</p>
          <h2>Emergencies</h2>
          <p>If an animal is in immediate danger, contact your local police or animal control. We cannot respond to emergencies.</p>
        </div>
      </div>
    </>
  );
}
