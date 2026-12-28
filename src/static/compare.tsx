"use client";

import { useEffect, useState } from "react";
import { CompareTable, type ComparedProduct } from "@/components/compare-table";

/** Shows the two to four products named in the address. */
export function StaticCompare({ all }: { all: ComparedProduct[] }) {
  const [items, setItems] = useState<ComparedProduct[]>([]);
  useEffect(() => {
    const slugs = [...new Set(new URLSearchParams(location.search).getAll("p"))].slice(0, 4);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is known only in the browser
    setItems(slugs.flatMap((s) => all.find((x) => x.slug === s) ?? []));
  }, [all]);
  return <CompareTable items={items} />;
}
