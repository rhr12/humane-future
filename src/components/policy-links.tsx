import Link from "next/link";
import { ABOUT, GROUPS } from "@/content/about";

type Group = keyof typeof GROUPS;
export const inGroup = (g: Group) => Object.entries(ABOUT).filter(([, p]) => p.group === g).map(([slug, p]) => ({ href: `/about/${slug}`, slug, label: p.short ?? p.title, title: p.title, intro: p.intro }));

/** Every policy, by group. Used beside each policy page. */
export function PolicyLinks({ current }: { current: string }) {
  return (
    <div className="grid gap-7 sm:grid-cols-3 lg:grid-cols-1">
      {(Object.keys(GROUPS) as Group[]).map((g) => (
        <div key={g}>
          <h2 className="font-sans text-[1rem] font-semibold tracking-normal">{GROUPS[g]}</h2>
          <ul className="mt-2">{inGroup(g).map((p) => <li key={p.slug}><Link href={p.href} aria-current={p.slug === current ? "page" : undefined} className="inline-block py-1.5 text-link underline-offset-4 hover:underline aria-[current=page]:font-bold">{p.label}</Link></li>)}</ul>
        </div>
      ))}
    </div>
  );
}
