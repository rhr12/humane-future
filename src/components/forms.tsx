"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { manageSubscription, sendContact, subscribe } from "@/app/(site)/actions";
import { TOPICS, type FormState } from "@/lib/validation";
import { CopyButton } from "./client";

function Result({ state }: { state: FormState }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.message) ref.current?.focus();
  }, [state]);
  return (
    <div aria-live="polite">
      {state.message && <p ref={ref} tabIndex={-1} className={`border-l-[3px] py-1 pl-4 ${state.ok ? "border-sage" : "border-alert"}`}>{state.message}</p>}
    </div>
  );
}
function ErrorText({ id, children }: { id: string; children?: string }) {
  return children ? <p id={id} className="mt-1.5 text-[.9375rem] font-semibold text-alert">{children}</p> : null;
}
const Honeypot = () => (
  <div aria-hidden="true" className="absolute -left-[9999px]"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
);

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribe, {});
  if (state.ok) return <Result state={state} />;
  return (
    <form action={action} noValidate className="relative space-y-4">
      <Honeypot />
      <div>
        <label className="label" htmlFor="nl-email">Email address</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input id="nl-email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} className="field" aria-invalid={!!state.errors?.email} aria-describedby={state.errors?.email ? "nl-email-e" : undefined} />
          <button className="btn shrink-0" disabled={pending}>{pending ? "Sending" : "Subscribe"}</button>
        </div>
        <ErrorText id="nl-email-e">{state.errors?.email}</ErrorText>
      </div>
      <div>
        <label className="flex items-start gap-3 text-[.9688rem]"><input type="checkbox" name="consent" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--brand)]" aria-invalid={!!state.errors?.consent} aria-describedby={state.errors?.consent ? "nl-c-e" : undefined} />
          <span>I am 13 or older and agree to receive occasional news by email. <Link className="link" href="/about/privacy">Privacy policy</Link></span></label>
        <ErrorText id="nl-c-e">{state.errors?.consent}</ErrorText>
      </div>
      <Result state={state} />
    </form>
  );
}

export function SubscriptionForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(manageSubscription, {});
  if (state.message) return <Result state={state} />;
  return (
    <form action={action} className="flex flex-wrap gap-3">
      <input type="hidden" name="token" value={token} />
      <button name="intent" value="confirm" className="btn" disabled={pending}>Confirm subscription</button>
      <button name="intent" value="remove" className="btn btn-quiet" disabled={pending}>Unsubscribe and delete my address</button>
    </form>
  );
}

export function ContactForm({ topic }: { topic?: string }) {
  const [state, action, pending] = useActionState(sendContact, {});
  if (state.ok) return <Result state={state} />;
  const e = state.errors ?? {};
  return (
    <form action={action} noValidate className="relative max-w-[42rem] space-y-6">
      <Honeypot />
      <div>
        <label className="label" htmlFor="c-topic">What is this about?</label>
        <select id="c-topic" name="topic" className="field" defaultValue={state.values?.topic || (topic && topic in TOPICS ? topic : "general")}>{Object.entries(TOPICS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
      <div>
        <label className="label" htmlFor="c-email">Email address (optional)</label>
        <input id="c-email" name="email" type="email" autoComplete="email" className="field" defaultValue={state.values?.email} aria-invalid={!!e.email} aria-describedby={`c-email-h${e.email ? " c-email-e" : ""}`} />
        <p id="c-email-h" className="hint mt-1.5">Only needed if you would like a reply. Please do not send other personal details.</p>
        <ErrorText id="c-email-e">{e.email}</ErrorText>
      </div>
      <div>
        <label className="label" htmlFor="c-message">Message</label>
        <textarea id="c-message" name="message" rows={8} required maxLength={5000} className="field" defaultValue={state.values?.message} aria-invalid={!!e.message} aria-describedby={e.message ? "c-message-e" : undefined} />
        <ErrorText id="c-message-e">{e.message}</ErrorText>
      </div>
      <Result state={state} />
      <button className="btn" disabled={pending}>{pending ? "Sending" : "Send message"}</button>
    </form>
  );
}

export type Template = { slug: string; title: string; description: string; audience: string; kindLabel: string; spoken: boolean; subject: string | null; body: string };

/** Fill in the blanks, read it over, then copy it or open it in your own email app. Nothing is sent from here. */
export function TemplateComposer({ templates, initial }: { templates: Template[]; initial?: string }) {
  const [slug, setSlug] = useState(templates.find((t) => t.slug === initial)?.slug ?? templates[0]!.slug);
  const [values, setValues] = useState<Record<string, string>>({});
  const template = templates.find((t) => t.slug === slug)!;
  const source = `${template.subject ?? ""}\n${template.body}`;
  const fields = useMemo(() => [...new Set(Array.from(source.matchAll(/\{\{([^}]+)\}\}/g), (m) => m[1]!.trim()))], [source]);
  const fill = (text: string) => text.replace(/\{\{([^}]+)\}\}/g, (_, k: string) => values[k.trim()]?.trim() || `[${k.trim()}]`);
  const [edited, setEdited] = useState<string | null>(null);
  const subject = fill(template.subject ?? "");
  const body = edited ?? fill(template.body);
  return (
    <div className="grid gap-10 lg:grid-cols-[22rem_1fr]">
      <div className="space-y-5">
        <div>
          <label className="label" htmlFor="t-pick">Template</label>
          <select id="t-pick" className="field" value={slug} onChange={(e) => { setSlug(e.target.value); setEdited(null); }}>
            {[...new Set(templates.map((t) => t.kindLabel))].map((k) => <optgroup key={k} label={k}>{templates.filter((t) => t.kindLabel === k).map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}</optgroup>)}
          </select>
          <p className="hint mt-2">{template.description}</p>
        </div>
        {fields.map((f) => (
          <div key={f}><label className="label" htmlFor={`t-${f}`}>{f}</label><input id={`t-${f}`} className="field" autoComplete="off" value={values[f] ?? ""} onChange={(e) => { setValues({ ...values, [f]: e.target.value }); setEdited(null); }} /></div>
        ))}
        <p className="hint">What you type stays in this browser tab. It is not sent to or stored by Humane Future.</p>
      </div>
      <div>
        {template.subject && <p className="mb-4"><span className="label">Subject</span>{subject}</p>}
        <label className="label" htmlFor="t-body">{template.spoken ? "Script" : "Message"} (you can edit this)</label>
        <textarea id="t-body" className="field font-serif text-[1.125rem]" rows={18} value={body} onChange={(e) => setEdited(e.target.value)} />
        <div className="mt-4 flex flex-wrap gap-3">
          <CopyButton className="btn" label={template.spoken ? "Copy script" : "Copy message"} text={template.subject ? `${subject}\n\n${body}` : body} />
          {!template.spoken && <a className="btn btn-quiet" href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}>Open in my email app</a>}
        </div>
      </div>
    </div>
  );
}
