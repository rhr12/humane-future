"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  /** Words for the count, such as "brand" and "found". */
  noun: string; suffix?: string;
  /** Rows per page. 0 shows them all. */
  size?: number;
  empty: string; children?: ReactNode;
  /** Alternatives: a search also finds other products of the same type. */
  related?: boolean;
};
const count = (n: number, noun: string) => `${n.toLocaleString("en-US")} ${noun}${n === 1 ? "" : "s"}`;

/** Does in the browser what the server does elsewhere: reads the address, then filters, counts and pages the rows. */
export function StaticList({ noun, suffix = "found", size = 0, empty, children, related }: Props) {
  const here = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ total: -1, page: 1, pages: 1, query: "" });
  useEffect(() => {
    const root = here.current!.parentElement!;
    const params = new URLSearchParams(location.search);
    const form = root.querySelector<HTMLFormElement>('form[role="search"]');
    const q = (params.get("q") ?? "").trim().slice(0, 120);
    const wanted: [string, string][] = [];
    for (const field of form?.querySelectorAll("select") ?? []) {
      const v = params.get(field.name) ?? "";
      if (v && [...field.options].some((o) => o.value === v)) { field.value = v; wanted.push([field.name, v]); }
    }
    const input = form?.querySelector<HTMLInputElement>('input[name="q"]');
    if (input) input.value = q;
    const clear = form?.querySelector<HTMLElement>("[data-clear]");
    if (clear) clear.hidden = !q && !wanted.length;

    const words = q.toLowerCase();
    const has = (el: HTMLElement) => el.dataset.q!.includes(words);
    const typeOf = (el: HTMLElement) => (JSON.parse(el.dataset.f!) as Record<string, string[]>).type?.[0] ?? "";
    const rows = [...root.querySelectorAll<HTMLElement>("[data-q]:not([data-other])")];
    const others = [...root.querySelectorAll<HTMLElement>("[data-other]")];
    const types = new Set(related && words ? [...rows, ...others].filter(has).map(typeOf) : []);
    let shown = 0;
    for (const el of others) { const yes = !!words && has(el) && shown < 12; el.hidden = !yes; if (yes) shown++; }
    const box = root.querySelector<HTMLElement>("[data-others]");
    if (box) box.hidden = !shown;

    const kept = rows.filter((el) => {
      const f = JSON.parse(el.dataset.f!) as Record<string, string[]>;
      return (!words || has(el) || types.has(typeOf(el))) && wanted.every(([k, v]) => f[k]?.includes(v));
    });
    const pages = size ? Math.max(1, Math.ceil(kept.length / size)) : 1;
    const page = Math.min(pages, Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1));
    const visible = new Set(size ? kept.slice((page - 1) * size, page * size) : kept);
    for (const el of rows) el.hidden = !visible.has(el);
    for (const g of root.querySelectorAll<HTMLElement>("[data-group]")) g.hidden = !g.querySelector("[data-q]:not([hidden])");
    for (const el of root.querySelectorAll<HTMLElement>("[data-when-any]")) el.hidden = !kept.length;
    const status = root.querySelector("[data-count]");
    if (status) status.textContent = `${count(kept.length, noun)} ${suffix}`;
    params.delete("page");
    // The address is known only in the browser, after the page has loaded.
    setView({ total: kept.length, page, pages, query: params.toString() });
    delete document.documentElement.dataset.filtering;
  }, [noun, suffix, size, related]);

  const href = (n: number) => `?${[view.query, n > 1 && `page=${n}`].filter(Boolean).join("&")}`;
  return (
    <div ref={here}>
      {view.total === 0 && <div className="border-y border-line py-10"><p className="font-serif text-xl">{empty}</p>{children && <div className="mt-2 max-w-[60ch] text-muted">{children}</div>}</div>}
      {view.pages > 1 && (
        <nav aria-label="Pages" className="mt-8 flex items-center gap-5">
          {view.page > 1 && <a className="btn btn-quiet btn-sm" href={href(view.page - 1)}>Previous</a>}
          <span className="text-muted">Page {view.page} of {view.pages}</span>
          {view.page < view.pages && <a className="btn btn-quiet btn-sm" href={href(view.page + 1)}>Next</a>}
        </nav>
      )}
    </div>
  );
}
