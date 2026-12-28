"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { ActionState } from "@/lib/admin/act";
import type { Box } from "@/lib/documents";
import { REDACTED, suggestRedactions } from "@/lib/redaction";
import { ActionForm } from "./client";

type FormAction = (state: ActionState, form: FormData) => Promise<ActionState>;

export function TextRedactor({ action, original, draft, locked }: { action: FormAction; original: { subject: string; body: string }; draft: { subject: string; body: string }; locked: boolean }) {
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const area = useRef<HTMLTextAreaElement>(null);
  function redactSelection() {
    const el = area.current;
    if (!el || el.selectionStart === el.selectionEnd) return el?.focus();
    const { selectionStart: a, selectionEnd: b } = el;
    setBody(body.slice(0, a) + REDACTED + body.slice(b));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + REDACTED.length, a + REDACTED.length); });
  }
  return (
    <div className="grid gap-8 xl:grid-cols-2">
      <div>
        <h2 className="heading">Original <span className="text-muted">(private)</span></h2>
        <p className="mt-4 font-semibold">{original.subject}</p>
        <div className="mt-3 whitespace-pre-wrap break-words border-y border-line py-4">{original.body}</div>
      </div>
      <div>
        <h2 className="heading">Public version</h2>
        {locked ? (
          <><p className="mt-4 font-semibold">{subject}</p><div className="mt-3 whitespace-pre-wrap break-words border-y border-line py-4">{body}</div></>
        ) : (
          <ActionForm action={action} submit="Save draft" dirty>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => { setSubject(suggestRedactions(subject)); setBody(suggestRedactions(body)); }}>Suggest redactions</button>
              <button type="button" className="btn btn-quiet btn-sm" onClick={redactSelection}>Redact selected text</button>
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => { setSubject(original.subject); setBody(original.body); }}>Start again</button>
            </div>
            <p className="hint mt-3">Suggestions catch common patterns, not everything. Read every line, and look for names, job titles and reference numbers.</p>
            <label className="label mt-4" htmlFor="r-subject">Subject</label>
            <input id="r-subject" name="subject" className="field" value={subject} onChange={(e) => setSubject(e.target.value)} />
            <label className="label mt-4" htmlFor="r-body">Text</label>
            <textarea id="r-body" ref={area} name="body" rows={18} className="field" value={body} onChange={(e) => setBody(e.target.value)} />
          </ActionForm>
        )}
      </div>
    </div>
  );
}

const pct = (n: number) => Math.round(n * 1000) / 10;

export function FileRedactor({ action, id, pages, initial, description, locked }: { action: FormAction; id: string; pages: number; initial: Box[]; description: string; locked: boolean }) {
  const [boxes, setBoxes] = useState<Box[]>(initial);
  const [draft, setDraft] = useState<(Box & { ox: number; oy: number }) | null>(null);
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };
  const change = (i: number, key: "x" | "y" | "w" | "h", value: number) =>
    setBoxes(boxes.map((b, j) => (j === i ? { ...b, [key]: Math.min(1, Math.max(key === "w" || key === "h" ? 0.005 : 0, value / 100 || 0)) } : b)));

  return (
    <div className="grid gap-8 xl:grid-cols-[1.6fr_1fr]">
      <div className="space-y-8">
        {Array.from({ length: pages }, (_, i) => i + 1).map((page) => (
          <figure key={page}>
            <figcaption className="hint mb-2">Page {page} of {pages}</figcaption>
            <div className={`relative select-none overflow-hidden border border-control ${locked ? "" : "cursor-crosshair touch-none"}`}
              onPointerDown={(e) => { if (locked) return; e.currentTarget.setPointerCapture(e.pointerId); const p = point(e); setDraft({ page, x: p.x, y: p.y, w: 0, h: 0, ox: p.x, oy: p.y }); }}
              onPointerMove={(e) => { if (draft?.page !== page) return; const p = point(e); setDraft({ ...draft, x: Math.min(p.x, draft.ox), y: Math.min(p.y, draft.oy), w: Math.abs(p.x - draft.ox), h: Math.abs(p.y - draft.oy) }); }}
              onPointerUp={() => { if (draft && draft.w > 0.005 && draft.h > 0.003) setBoxes([...boxes, { page, x: draft.x, y: draft.y, w: draft.w, h: draft.h }]); setDraft(null); }}
              onPointerCancel={() => setDraft(null)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- private, authenticated and never optimized */}
              <img src={`/api/admin/files/${id}/${page}`} alt={`Page ${page}`} draggable={false} className="block w-full" />
              {[...boxes.filter((b) => b.page === page), ...(draft?.page === page ? [draft] : [])].map((b, i) => (
                <div key={i} className="absolute border border-white bg-[#000000b8]" style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }} />
              ))}
            </div>
          </figure>
        ))}
      </div>
      <div className="xl:sticky xl:top-6 xl:max-h-[calc(100dvh-3rem)] xl:self-start xl:overflow-y-auto">
        <h2 className="heading">Redactions</h2>
        {locked ? <p className="mt-3 text-muted">{boxes.length} {boxes.length === 1 ? "area is" : "areas are"} blacked out in the public copy. Withdraw the file to change them.</p> : (
          <ActionForm action={action} submit="Save draft" dirty>
            <p className="mt-2 text-muted">Drag across a page to cover text. The box is translucent here so you can check it, and solid black in the public copy.</p>
            <input type="hidden" name="boxes" value={JSON.stringify(boxes)} />
            <ul className="rule-list mt-4">
              {boxes.map((b, i) => (
                <li key={i} className="flex flex-wrap items-end gap-2 py-3">
                  <span className="mr-1 font-semibold">Page {b.page}</span>
                  {(["x", "y", "w", "h"] as const).map((k) => (
                    <label key={k} className="hint">{{ x: "Left", y: "Top", w: "Width", h: "Height" }[k]} %
                      <input type="number" min={0} max={100} step={0.5} value={pct(b[k])} onChange={(e) => change(i, k, Number(e.target.value))} className="field !min-h-9 w-20 !px-2 !py-1" />
                    </label>
                  ))}
                  <button type="button" className="link" onClick={() => setBoxes(boxes.filter((_, j) => j !== i))}>Remove</button>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label htmlFor="add-page">Add a box to page</label>
              <select id="add-page" className="field !w-20" defaultValue="1">{Array.from({ length: pages }, (_, i) => <option key={i}>{i + 1}</option>)}</select>
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => setBoxes([...boxes, { page: Number((document.getElementById("add-page") as HTMLSelectElement).value), x: 0.1, y: 0.1, w: 0.3, h: 0.04 }])}>Add box</button>
            </div>
            <label className="label mt-6" htmlFor="description">Public description</label>
            <input id="description" name="description" className="field" defaultValue={description} maxLength={300} />
            <p className="hint mt-1">Shown publicly and used as the file name.</p>
          </ActionForm>
        )}
      </div>
    </div>
  );
}
