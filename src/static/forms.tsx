"use client";

/**
 * Takes the place of components/forms.tsx in the static site. Static hosting cannot receive
 * a form, so messages open in the visitor's own email app. The one exception is a brand request,
 * which a small Worker holds until it is collected: see scripts/static/worker.js.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CopyButton } from "@/components/client";
import { MAILBOX } from "@/content/contacts";
import { BRAND_MAX, NOTE_MAX, THANKS } from "@/lib/brand-request";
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

const SORRY: Record<string, string> = { brand: "Enter the name of a brand.", closed: "This copy of the site cannot receive requests.", busy: "We cannot take more requests right now. Please try again tomorrow." };
export function BrandRequestForm() {
  const [state, setState] = useState<{ ok?: boolean; error?: string; pending?: boolean }>({});
  const note = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (state.ok || state.error) note.current?.focus(); }, [state]);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.pending) return;
    const f = new FormData(e.currentTarget);
    if (String(f.get("brand")).trim().length < 2) return setState({ error: "brand" });
    setState({ pending: true });
    try {
      const r = await fetch("/requests", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(f)) });
      setState(r.ok ? { ok: true } : { error: ((await r.json().catch(() => ({}))) as { error?: string }).error ?? "unknown" });
    } catch { setState({ error: "unknown" }); }
  }
  const said = state.ok ? THANKS : state.error && (SORRY[state.error] ?? "Your request was not sent. Please check your connection and try again.");
  const result = <div aria-live="polite">{said && <p id="br-brand-e" ref={note} tabIndex={-1} className={`border-l-[3px] py-1 pl-4 ${state.ok ? "border-sage" : "border-alert"}`}>{said}</p>}</div>;
  if (state.ok) return result;
  return (
    <form onSubmit={send} noValidate className="relative max-w-[42rem] space-y-6">
      <div aria-hidden="true" className="absolute -left-[9999px]"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div>
        <label className="label" htmlFor="br-brand">Brand</label>
        <input id="br-brand" name="brand" className="field" required maxLength={BRAND_MAX} autoComplete="off" aria-invalid={state.error === "brand"} aria-describedby={state.error === "brand" ? "br-brand-e" : undefined} />
      </div>
      <div>
        <label className="label" htmlFor="br-note">Anything that would help (optional)</label>
        <textarea id="br-note" name="note" rows={4} maxLength={NOTE_MAX} className="field" aria-describedby="br-note-h" />
        <p id="br-note-h" className="hint mt-1.5">For example, a product or a link to the company’s policy. Please leave out names, email addresses and anything about yourself.</p>
      </div>
      {result}
      <button className="btn" disabled={state.pending}>{state.pending ? "Sending" : "Send request"}</button>
    </form>
  );
}
