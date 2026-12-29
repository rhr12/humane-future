"use client";

import { useEffect, useRef, useState } from "react";
import { DelegationView } from "@/components/delegation";
import { PlacePicker } from "@/components/rep-finder";
import type { Delegation } from "@/lib/representatives";
import { STATES } from "@/lib/states";

/** Downloads one file per state. The county is looked up in the browser and never sent anywhere. */
export function StaticRepresentatives() {
  const [state, setState] = useState("");
  const [county, setCounty] = useState<string>();
  const [data, setData] = useState<Delegation | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");
  const latest = useRef("");
  const choose = async (s: string, c?: string) => {
    setCounty(c || undefined);
    if (s === state && data) return;
    latest.current = s;
    setState(s); setData(null);
    if (!s) return setStatus("idle");
    setStatus("loading");
    try {
      const res = await fetch(`/data/representatives/${s}.json`);
      if (!res.ok) throw new Error(String(res.status));
      const raw = (await res.json()) as Delegation;
      if (latest.current !== s) return; // another state was chosen meanwhile
      setData({ ...raw, members: raw.members.map((m) => ({ ...m, termEndsAt: new Date(m.termEndsAt) })) });
      setStatus("idle");
    } catch {
      if (latest.current === s) setStatus("failed");
    }
  };
  useEffect(() => {
    const p = new URLSearchParams(location.search), s = p.get("state") ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is known only in the browser
    if (STATES[s]) void choose(s, p.get("county") ?? undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);
  return (
    <>
      <PlacePicker states={Object.entries(STATES)} state={state} counties={data?.counties.map((c) => [c[0], c[1]]) ?? []} county={county} busy={status === "loading"} onChoose={choose} />
      {status === "failed" && <p className="mt-5" role="alert">The list for {STATES[state]} could not be loaded. Please try again.</p>}
      {data && <DelegationView state={state} county={county} data={data} />}
      <noscript><p className="mt-5">This finder needs JavaScript. You can use the <a className="link" href="https://www.house.gov/representatives/find-your-representative">official House lookup</a> instead.</p></noscript>
    </>
  );
}
