"use client";

import { useEffect, useMemo, useState } from "react";
import { STATIC } from "@/lib/static-site";
import { CopyButton } from "./client";

export type Template = { slug: string; title: string; description: string; audience: string; kindLabel: string; spoken: boolean; subject: string | null; body: string };
export type Company = { slug: string; name: string; email: string | null; formUrl: string | null };

/** Fill in the blanks, read it over, then copy it or open it in your own email app. Nothing is sent from here. */
export function TemplateComposer({ templates, initial, companies, company }: { templates: Template[]; initial?: string; companies?: Company[]; company?: string }) {
  const [slug, setSlug] = useState(templates.find((t) => t.slug === initial)?.slug ?? templates[0]!.slug);
  const [to, setTo] = useState(companies?.find((c) => c.slug === company)?.slug ?? "");
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!STATIC) return;
    const params = new URLSearchParams(location.search), asked = params.get("template"), who = params.get("company");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is known only in the browser
    if (templates.some((t) => t.slug === asked)) setSlug(asked!);
    if (companies?.some((c) => c.slug === who)) setTo(who!);
  }, [templates, companies]);
  const template = templates.find((t) => t.slug === slug)!;
  const source = `${template.subject ?? ""}\n${template.body}`;
  const fields = useMemo(() => [...new Set(Array.from(source.matchAll(/\{\{([^}]+)\}\}/g), (m) => m[1]!.trim()))], [source]);
  const fill = (text: string) => text.replace(/\{\{([^}]+)\}\}/g, (_, k: string) => values[k.trim()]?.trim() || `[${k.trim()}]`);
  const [edited, setEdited] = useState<string | null>(null);
  const recipient = companies?.find((c) => c.slug === to);
  const subject = fill(template.subject ?? "");
  const body = edited ?? fill(template.body);
  return (
    <div className="grid gap-10 lg:grid-cols-[22rem_1fr]">
      <div className="space-y-5">
        {companies && (
          <div>
            <label className="label" htmlFor="t-company">Company</label>
            <select id="t-company" className="field" value={to} onChange={(e) => setTo(e.target.value)}>
              <option value="">Choose a company</option>
              {companies.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </div>
        )}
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
        {recipient && <p className="mb-4 [overflow-wrap:anywhere]"><span className="label">To</span>{recipient.email ?? `${recipient.name} takes messages through a form on its own website.`}</p>}
        {template.subject && <p className="mb-4"><span className="label">Subject</span>{subject}</p>}
        <label className="label" htmlFor="t-body">{template.spoken ? "Script" : "Message"} (you can edit this)</label>
        <textarea id="t-body" className="field font-serif text-[1.125rem]" rows={18} value={body} onChange={(e) => setEdited(e.target.value)} />
        <div className="mt-4 flex flex-wrap gap-3">
          <CopyButton className="btn" label={template.spoken ? "Copy script" : "Copy message"} text={template.subject ? `${subject}\n\n${body}` : body} />
          {recipient && !recipient.email && recipient.formUrl && <a className="btn btn-quiet" href={recipient.formUrl} target="_blank" rel="noopener noreferrer">Open the company’s form<span className="sr-only"> (opens in a new tab)</span></a>}
          {!template.spoken && (!companies || recipient?.email) && <a className="btn btn-quiet" href={`mailto:${recipient?.email ?? ""}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}>Open in my email app</a>}
        </div>
        {companies && <p className="hint mt-3">{recipient ? recipient.email ? "If nothing opens, copy the message and the address above into your email." : "Copy the message first, then paste it into the form." : "Choose a company to see where to send this."}</p>}
      </div>
    </div>
  );
}
