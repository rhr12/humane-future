"use client";

/**
 * Takes the place of components/forms.tsx in the static site. Static hosting cannot receive
 * a form, so nothing here pretends to: messages open in the visitor's own email app.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { CopyButton } from "@/components/client";
import { TOPICS } from "@/lib/topics";

export function NewsletterForm() {
  return (
    <div className="space-y-4">
      <p>Email news is not available yet. We will not collect addresses until we can protect them properly.</p>
      <p className="flex flex-wrap gap-3"><a className="btn" href="/feed.xml">Follow by RSS</a><Link className="btn btn-quiet" href="/news">Read the latest</Link></p>
      <p className="hint">An RSS reader shows new articles without giving anyone your email address.</p>
    </div>
  );
}
export const SubscriptionForm: (p: { token: string }) => React.ReactNode = () => <NewsletterForm />;

export function ContactForm({ email }: { topic?: string; email?: string | null }) {
  const [topic, setTopic] = useState("general");
  const [message, setMessage] = useState("");
  useEffect(() => {
    const asked = new URLSearchParams(location.search).get("topic") ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is known only in the browser
    if (Object.hasOwn(TOPICS, asked)) setTopic(asked);
  }, []);
  if (!email) return <div className="border-y border-line py-8"><p className="font-serif text-xl">Our public mailbox is being set up.</p><p className="mt-2 max-w-[60ch] text-muted">Please check back soon. We would rather wait than lose your message.</p></div>;
  const subject = TOPICS[topic as keyof typeof TOPICS];
  return (
    <div className="max-w-[42rem] space-y-6">
      <p>Write to <a className="link font-semibold" href={`mailto:${email}`}>{email}</a>, or start your message here and finish it in your own email app.</p>
      <div>
        <label className="label" htmlFor="c-topic">What is this about?</label>
        <select id="c-topic" className="field" value={topic} onChange={(e) => setTopic(e.target.value)}>{Object.entries(TOPICS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
      <div>
        <label className="label" htmlFor="c-message">Message</label>
        <textarea id="c-message" rows={8} maxLength={5000} className="field" value={message} onChange={(e) => setMessage(e.target.value)} />
        <p className="hint mt-1.5">Nothing you type here is sent to us until you send the email yourself. Please leave out personal details we do not need.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <a className="btn" href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`}>Open in my email app</a>
        <CopyButton className="btn btn-quiet" label="Copy message" text={`To: ${email}\nSubject: ${subject}\n\n${message}`} />
      </div>
    </div>
  );
}
