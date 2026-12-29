"use client";

// The static site uses static/forms.tsx in place of this file. Keep the exported names the same.

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { manageSubscription, requestBrand, sendContact, subscribe } from "@/app/(site)/actions";
import { BRAND_MAX, NOTE_MAX } from "@/lib/brand-request";
import { TOPICS } from "@/lib/topics";
import type { FormState } from "@/lib/validation";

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
        <p id="c-email-h" className="hint mt-1.5">Only needed if you would like a reply. Please do not send other personal details. If you are under 13, ask a parent, guardian or teacher to write for you.</p>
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

export function BrandRequestForm() {
  const [state, action, pending] = useActionState(requestBrand, {});
  if (state.ok) return <Result state={state} />;
  const e = state.errors ?? {};
  return (
    <form action={action} noValidate className="relative max-w-[42rem] space-y-6">
      <Honeypot />
      <div>
        <label className="label" htmlFor="br-brand">Brand</label>
        <input id="br-brand" name="brand" className="field" required maxLength={BRAND_MAX} autoComplete="off" defaultValue={state.values?.brand} aria-invalid={!!e.brand} aria-describedby={e.brand ? "br-brand-e" : undefined} />
        <ErrorText id="br-brand-e">{e.brand}</ErrorText>
      </div>
      <div>
        <label className="label" htmlFor="br-note">Anything that would help (optional)</label>
        <textarea id="br-note" name="note" rows={4} maxLength={NOTE_MAX} className="field" defaultValue={state.values?.note} aria-describedby="br-note-h" />
        <p id="br-note-h" className="hint mt-1.5">For example, a product or a link to the company’s policy. Please leave out names, email addresses and anything about yourself.</p>
      </div>
      <Result state={state} />
      <button className="btn" disabled={pending}>{pending ? "Sending" : "Send request"}</button>
    </form>
  );
}
