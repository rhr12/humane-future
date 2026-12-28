"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function PlacePicker({ states, state, counties, county, onChoose, busy }: { states: [string, string][]; state?: string; counties: [string, string][]; county?: string; onChoose?: (state: string, county?: string) => void; busy?: boolean }) {
  const router = useRouter();
  const [moving, start] = useTransition();
  const pending = busy ?? moving;
  const go = onChoose ?? ((s: string, c?: string) =>
    start(() => router.replace(`/reach-out?${new URLSearchParams({ ...(s && { state: s }), ...(c && { county: c }) })}#representatives`, { scroll: false })));
  return (
    <form action="/reach-out#representatives" method="get" className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]" aria-busy={pending}>
      <div>
        <label className="label" htmlFor="r-state">State or territory</label>
        <select id="r-state" name="state" className="field" value={state ?? ""} onChange={(e) => go(e.target.value)}>
          <option value="">Choose a state</option>
          {states.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="r-county">County or equivalent</label>
        <select id="r-county" name="county" className="field" value={county ?? ""} disabled={!state} onChange={(e) => go(state ?? "", e.target.value)}>
          <option value="">{state ? "Choose a county" : "Choose a state first"}</option>
          {counties.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <noscript><button className="btn">Find</button></noscript>
      <p role="status" className="sr-only">{pending ? "Loading" : county ? "Representatives updated" : ""}</p>
    </form>
  );
}
