"use client";
import { useEffect, useState } from "react";
import { PrintButton } from "@/components/client";

const KEY = "hf-checklist";
export function Checklist({ groups }: { groups: [string, string[]][] }) {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    // Saved ticks exist only in the browser, so they can be read only after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { setDone(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch {}
  }, []);
  const save = (next: string[]) => { setDone(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {} };
  const total = groups.reduce((n, [, g]) => n + g.length, 0);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <p role="status"><strong>{done.length} of {total}</strong> done</p>
        <div className="flex gap-3"><PrintButton /><button type="button" className="btn btn-quiet btn-sm no-print" onClick={() => save([])} disabled={!done.length}>Start over</button></div>
      </div>
      <div className="grid gap-x-16 md:grid-cols-2">
        {groups.map(([title, items]) => (
          <fieldset key={title} className="mt-9"><legend className="mb-2 font-serif text-[1.400rem]">{title}</legend>
            {items.map((i) => <label key={i} className="flex items-start gap-3 border-t border-line py-3"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[var(--brand)]" checked={done.includes(i)} onChange={(e) => save(e.target.checked ? [...done, i] : done.filter((x) => x !== i))} /><span>{i}</span></label>)}
          </fieldset>
        ))}
      </div>
    </>
  );
}
