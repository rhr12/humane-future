"use client";

import { useEffect, useState } from "react";
import type { IndexEntry } from "@/lib/search-index";

const GROUPS = ["Brands", "Investigations", "News", "Evidence", "Contacts", "Petitions"];

/** Searches a list of published records in the browser. What is typed never leaves it, apart from appearing in the page address. */
export function StaticSearch() {
  const [found, setFound] = useState<{ q: string; hits: IndexEntry[] } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const q = (new URLSearchParams(location.search).get("q") ?? "").trim().slice(0, 120);
    const input = document.querySelector<HTMLInputElement>("main #q");
    if (input) input.value = q;
    if (!q) return;
    const words = q.toLowerCase();
    fetch("/search-index.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((all: IndexEntry[]) => {
      // Classification labels are shown but not searched, as elsewhere on the site.
      const match = (x: IndexEntry) => [x[2], x[0] === "Brands" ? "" : x[3], x[4]].join("\n").toLowerCase().includes(words);
      setFound({ q, hits: GROUPS.flatMap((g) => all.filter((x) => x[0] === g && match(x)).slice(0, 10)) });
    }).catch(() => setFailed(true));
  }, []);
  if (failed) return <p className="py-5" role="alert">Search could not be loaded. Please reload the page.</p>;
  if (!found) return null;
  const { q, hits } = found;
  return (
    <>
      <p className="py-5 text-muted" role="status">{hits.length} result{hits.length === 1 ? "" : "s"} for “{q}”</p>
      {!hits.length && <div className="border-y border-line py-10"><p className="font-serif text-xl">Nothing matched.</p><div className="mt-2 max-w-[60ch] text-muted">Try a shorter word, or a brand’s parent company.</div></div>}
      {GROUPS.filter((g) => hits.some((h) => h[0] === g)).map((g) => (
        <section key={g} className="mb-10"><h2 className="mb-2 text-[1.500rem]">{g}</h2><ul className="rule-list">{hits.filter((h) => h[0] === g).map(([, href, title, text, , demo]) => (
          <li key={href} className="py-4"><a className="link font-semibold" href={href}>{title}</a>{demo === 1 && <span className="hint"> Fictional demo</span>}<p className="line-clamp-2 max-w-[70ch] text-muted">{text}</p></li>
        ))}</ul></section>
      ))}
    </>
  );
}
