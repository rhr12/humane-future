"use client";

/**
 * Takes the place of components/forms.tsx in the static site. Static hosting cannot receive
 * a form, so nothing here pretends to: messages open in the visitor's own email app.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { CopyButton } from "@/components/client";
import { MAILBOX } from "@/content/contacts";
import { TOPIC_MAILBOX, TOPICS, type Topic } from "@/lib/topics";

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

export function ContactForm({}: { topic?: string }) {
  const [topic, setTopic] = useState<Topic>("general");
  const [message, setMessage] = useState("");
  useEffect(() => {
    const asked = new URLSearchParams(location.search).get("topic") ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is known only in the browser
    if (Object.hasOwn(TOPICS, asked)) setTopic(asked as Topic);
  }, []);
  const { email } = MAILBOX[TOPIC_MAILBOX[topic]], subject = TOPICS[topic];
  return (
    <div className="max-w-[42rem] space-y-6">
      <p>Choose a topic to find the right address. You can start your message here and finish it in your own email app.</p>
      <div>
        <label className="label" htmlFor="c-topic">What is this about?</label>
        <select id="c-topic" className="field" value={topic} onChange={(e) => setTopic(e.target.value as Topic)}>{Object.entries(TOPICS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <p className="mt-2" role="status">Goes to <a className="link font-semibold" href={`mailto:${email}`}>{email}</a></p>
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
