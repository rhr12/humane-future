"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { ActionState } from "@/lib/admin/act";
import { CopyButton } from "@/components/client";

type FormAction = (state: ActionState, form: FormData) => Promise<ActionState>;

function Result({ state }: { state: ActionState }) {
  return (
    <div role="status" aria-live="polite">
      {(state.message || state.errors) && (
        <p className={`mt-3 font-semibold ${state.ok ? "text-ok" : "text-alert"}`}>{state.message ?? "Please check the highlighted fields."}</p>
      )}
      {state.secret && (
        <p className="mt-2 flex flex-wrap items-center gap-3"><code className="rounded-[2px] bg-sunken px-3 py-1.5 text-lg">{state.secret}</code><CopyButton text={state.secret} /></p>
      )}
    </div>
  );
}

/** Submits without React's automatic form reset, so nothing typed is lost when a field needs correcting. */
export function ActionForm({ action, submit, children, tone = "", confirm, inline, dirty }: { action: FormAction; submit: string; children?: ReactNode; tone?: string; confirm?: string; inline?: boolean; dirty?: boolean }) {
  const [state, dispatch, pending] = useActionState(action, {});
  const form = useRef<HTMLFormElement>(null);
  const changed = useRef(false);

  useEffect(() => {
    const el = form.current;
    if (!el) return;
    el.querySelectorAll("[data-error]").forEach((n) => n.remove());
    el.querySelectorAll("[aria-invalid]").forEach((n) => { n.removeAttribute("aria-invalid"); n.removeAttribute("aria-describedby"); });
    const names = Object.entries(state.errors ?? {});
    names.forEach(([name, message], i) => {
      const field = el.querySelector<HTMLElement>(`[name="${CSS.escape(name)}"], [data-field="${CSS.escape(name)}"]`);
      if (!field) return;
      const note = Object.assign(document.createElement("p"), { id: `${name}-error`, className: "mt-1 text-[.9375rem] font-semibold text-alert", textContent: message ?? "" });
      note.dataset.error = "";
      (field.closest("[data-wrap]") ?? field).append(note);
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", note.id);
      if (i === 0) field.focus();
    });
    if (state.ok) changed.current = false;
  }, [state]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => changed.current && e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || (confirm && !window.confirm(confirm))) return;
    const data = new FormData(e.currentTarget);
    startTransition(() => dispatch(data));
  }
  return (
    <form ref={form} onSubmit={onSubmit} onChange={() => { changed.current = true; }} noValidate className={inline ? "inline-block" : ""}>
      {children}
      <button className={`btn ${tone} ${inline ? "btn-sm" : "mt-6"}`} disabled={pending}>{pending ? "Working…" : submit}</button>
      <Result state={state} />
    </form>
  );
}

export const ActionButton = ({ action, label, confirm, tone = "btn-quiet" }: { action: () => Promise<ActionState>; label: string; confirm?: string; tone?: string }) => (
  <ActionForm action={action} submit={label} confirm={confirm} tone={tone} inline />
);

export function LoginForm({ action }: { action: FormAction }) {
  const [state, dispatch, pending] = useActionState(action, {});
  const code = useRef<HTMLInputElement>(null);
  useEffect(() => { if (state.needsCode) code.current?.focus(); }, [state]);
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); startTransition(() => dispatch(d)); }}>
      <div><label className="label" htmlFor="username">Username</label><input id="username" name="username" className="field" autoComplete="username" autoCapitalize="none" spellCheck={false} required /></div>
      <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" className="field" autoComplete="current-password" required /></div>
      {state.needsCode && <div><label className="label" htmlFor="code">Six-digit code</label><input ref={code} id="code" name="code" className="field" inputMode="numeric" autoComplete="one-time-code" maxLength={7} /></div>}
      <button className="btn w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <Result state={state} />
    </form>
  );
}

export function SideNav({ groups }: { groups: [string, [string, string, number?][]][] }) {
  const path = usePathname();
  const list = (
    <div className="space-y-6">
      {groups.map(([title, links]) => (
        <div key={title}>
          <h2 className="px-3 font-sans text-[.9rem] font-semibold tracking-normal text-muted">{title}</h2>
          <ul className="mt-1">
            {links.map(([href, label, count]) => {
              const here = href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link href={href} aria-current={here ? "page" : undefined} className={`flex justify-between gap-3 rounded-[3px] px-3 py-1.5 ${here ? "bg-sage font-semibold text-[#17241b]" : "hover:bg-sunken"}`}>
                    {label}
                    {!!count && <span className="tabular-nums" aria-label={`${count} waiting`}>{count}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
  return (
    <>
      <details key={path} className="border-b border-line lg:hidden">
        <summary className="px-5 py-3 font-semibold">Menu</summary>
        <nav aria-label="Admin" className="px-2 pb-5">{list}</nav>
      </details>
      <nav aria-label="Admin" className="sticky top-0 hidden max-h-dvh overflow-y-auto px-3 py-6 lg:block">{list}</nav>
    </>
  );
}

/** A checkbox list that can be filtered. Selected items stay at the top. */
export function RelationsPicker({ name, label, options, selected }: { name: string; label: string; options: [string, string][]; selected: string[] }) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState(() => new Set(selected));
  const [first] = useState(() => new Set(selected));
  const id = useId();
  const sorted = [...options].sort((a, b) => Number(first.has(b[0])) - Number(first.has(a[0])));
  return (
    <fieldset data-field={name}>
      <legend className="label">{label} <span className="font-normal text-muted">({picked.size} selected)</span></legend>
      {options.length > 8 && (
        <><label className="sr-only" htmlFor={id}>Filter {label.toLowerCase()}</label><input id={id} type="search" value={q} onChange={(e) => { e.stopPropagation(); setQ(e.target.value); }} placeholder="Type to filter" className="field mb-2" /></>
      )}
      {options.length ? (
        <div className="max-h-56 overflow-y-auto rounded-[3px] border border-control bg-surface py-1" tabIndex={0} role="group" aria-label={`${label} options`}>
          {sorted.map(([value, text]) => (
            <label key={value} className={`items-start gap-3 px-3 py-1.5 hover:bg-sunken ${text.toLowerCase().includes(q.toLowerCase()) ? "flex" : "hidden"}`}>
              <input type="checkbox" name={name} value={value} checked={picked.has(value)} className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand)]"
                onChange={(e) => setPicked((old) => { const next = new Set(old); if (e.target.checked) next.add(value); else next.delete(value); return next; })} />
              <span>{text}</span>
            </label>
          ))}
        </div>
      ) : <p className="hint">Nothing to choose from yet.</p>}
    </fieldset>
  );
}

/** Daily totals as thin columns. Hover, tap or arrow keys show one day; a table with the same data follows. */
export function DayChart({ data, unit }: { data: { day: string; value: number }[]; unit: string }) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const top = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000].find((n) => n >= max) ?? max;
  const d = at === null ? null : data[at];
  return (
    <div className="relative" onPointerLeave={() => setAt(null)}>
      <p className="mb-2 min-h-6 text-[.9375rem]" aria-live="polite">{d ? <><strong className="tabular-nums">{d.value.toLocaleString("en-US")}</strong> {unit} on {d.day}</> : <span className="text-muted">Point at a column for its value.</span>}</p>
      <div className="grid grid-cols-[auto_1fr] gap-x-2">
        <div className="flex h-44 flex-col justify-between text-right text-[.8125rem] leading-none text-muted tabular-nums" aria-hidden="true"><span>{top.toLocaleString("en-US")}</span><span>0</span></div>
        <div tabIndex={0} role="group" aria-label={`${unit} per day. Use the left and right arrow keys.`} className="flex h-44 items-end border-b border-t border-b-control border-t-line"
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (step) { e.preventDefault(); setAt((i) => Math.min(data.length - 1, Math.max(0, i === null ? data.length - 1 : i + step))); }
          }}>
          {data.map((x, i) => (
            <div key={x.day} className="flex h-full flex-1 items-end px-px" onPointerEnter={() => setAt(i)}>
              <div className="mx-auto w-full max-w-5 rounded-t-[4px]" style={{ height: `${(x.value / top) * 100}%`, minHeight: x.value ? 2 : 0, background: "var(--chart)", opacity: at === null || at === i ? 1 : 0.45 }} />
            </div>
          ))}
        </div>
        <span />
        <div className="mt-1 flex justify-between text-[.8125rem] text-muted"><span>{data[0]?.day}</span><span>{data.at(-1)?.day}</span></div>
      </div>
    </div>
  );
}

export function UploadForm() {
  const router = useRouter();
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({});
  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      const body = new FormData(e.currentTarget);
      setState({ busy: true });
      try {
        const res = await fetch("/api/admin/files", { method: "POST", body });
        const json = (await res.json()) as { id?: string; error?: string };
        if (json.id) router.push(`/admin/files/${json.id}`);
        else setState({ error: json.error ?? "The upload failed." });
      } catch { setState({ error: "The upload did not finish. Check your connection and try again." }); }
    }}>
      <label className="label" htmlFor="file">PDF, PNG, JPEG or WebP, up to 25 MB</label>
      <input id="file" name="file" type="file" required accept=".pdf,.png,.jpg,.jpeg,.webp" className="field" />
      <button className="btn mt-4" disabled={state.busy}>{state.busy ? "Uploading and preparing pages…" : "Upload"}</button>
      <p role="alert" className="mt-3 font-semibold text-alert">{state.error}</p>
    </form>
  );
}
