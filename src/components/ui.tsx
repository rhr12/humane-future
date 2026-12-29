import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Classification } from "@/generated/prisma/enums";
import { formatDate, isStale, isoDate, safeUrl } from "@/lib/format";
import { CLASSIFICATION, type Tone } from "@/lib/labels";
import { STATIC } from "@/lib/static-site";

const TONE: Record<Tone, string> = {
  ok: "text-ok", claim: "text-link", neutral: "text-neutral", caution: "text-caution", alert: "text-alert", info: "text-info",
};

const ICONS: Record<string, ReactNode> = {
  check: <><circle cx="10" cy="10" r="9" fill="currentColor" stroke="none" /><path d="m5.8 10.3 2.9 2.9 5.6-6" stroke="var(--bg)" /></>,
  speech: <path d="M3 4.500h14v9.500H9.500L6 17v-3H3z" />,
  question: <><circle cx="10" cy="10" r="8" /><path d="M7.800 7.800c.2-1.300 1.100-2 2.300-2s2.200.8 2.200 2c0 1.500-2.200 1.700-2.200 3.300M10.100 13.900v.1" /></>,
  exception: <><path d="M10 2.500 18 17H2z" /><path d="M10 8v4M10 14.300v.1" /></>,
  confirmed: <><path d="M6.700 2h6.600L18 6.700v6.600L13.300 18H6.700L2 13.300V6.700z" /><path d="M10 6v5M10 13.600v.1" /></>,
  conflict: <path d="M2.500 7h13l-3.500-3.500M17.500 13h-13L8 16.500" />,
  search: <><circle cx="8.700" cy="8.700" r="5.700" /><path d="m13 13 4.500 4.500" /></>,
  dot: <circle cx="10" cy="10" r="4" fill="currentColor" />,
};

export function Icon({ name, className = "h-4 w-4" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

/** Status is always icon + words, so it never depends on colour alone. */
export function Status({ tone, icon = "dot", children, className = "" }: { tone: Tone; icon?: string; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[.9375rem] font-semibold ${TONE[tone]} ${className}`}>
      <Icon name={icon} />
      {children}
    </span>
  );
}

export function ClassificationMark({ value, className }: { value: Classification; className?: string }) {
  const c = CLASSIFICATION[value];
  return <Status tone={c.tone} icon={c.icon} className={className}>{c.label}</Status>;
}

export function DemoTag({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="inline-block whitespace-nowrap rounded-[2px] border border-dashed border-control px-1.5 py-px align-middle font-sans text-[.8125rem] font-medium tracking-normal text-muted">
      Fictional demo
    </span>
  );
}

export function PageHeader({ title, children, image, aside }: { title: ReactNode; children?: ReactNode; image?: { src: string; alt: string; position?: string }; aside?: ReactNode }) {
  return (
    <div className="border-b border-line">
      <div className={`wrap grid gap-x-14 gap-y-8 py-12 md:py-16 ${image ? "lg:grid-cols-[1.25fr_1fr] lg:items-end" : ""}`}>
        <div>
          <h1 className="title max-w-[20ch]">{title}</h1>
          {children && <div className="lede mt-5 max-w-[46ch] text-muted">{children}</div>}
          {aside && <div className="mt-7">{aside}</div>}
        </div>
        {image && (
          <div className="relative aspect-[16/10] overflow-hidden rounded-[3px]">
            <Image src={image.src} alt={image.alt} fill priority sizes="(min-width: 64rem) 34rem, 100vw" className="object-cover" style={{ objectPosition: image.position }} />
          </div>
        )}
      </div>
    </div>
  );
}

export function Section({ title, id, children, intro, action, className = "" }: { title?: ReactNode; id?: string; children: ReactNode; intro?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={title && id ? `${id}-heading` : undefined} className={`py-10 md:py-14 ${className}`}>
      {title && (
        <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <h2 id={id ? `${id}-heading` : undefined} className="heading">{title}</h2>
            {intro && <p className="mt-2 max-w-[62ch] text-muted">{intro}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-y border-line py-10">
      <p className="font-serif text-xl">{title}</p>
      {children && <div className="mt-2 max-w-[60ch] text-muted">{children}</div>}
    </div>
  );
}

export function DateText({ date, style }: { date: Date | null | undefined; style?: "long" | "medium" }) {
  return date ? <time dateTime={isoDate(date)}>{formatDate(date, style)}</time> : <>Not recorded</>;
}

/** A person's check is "Verified". A check by software alone always says so. */
export function Checked({ date, ai, due, label = "Verified" }: { date: Date | null | undefined; ai?: Date | null; due?: Date | null; label?: string }) {
  if (!date && ai) return <Checked date={ai} due={due} label="Checked against its source with AI" />;
  if (!date) return <span className="hint">Not yet verified</span>;
  return (
    <span className="hint">
      {label} <DateText date={date} style="medium" />
      {isStale(date, due) && <span className="ml-2 font-semibold text-caution">Due for review</span>}
    </span>
  );
}

/** Shown wherever visitors are about to act on somebody else's website. */
export function ThirdPartyNote({ what }: { what: string }) {
  return <p className="max-w-[68ch] border-l-[3px] border-sage pl-5 text-[.9688rem] text-muted">{what} belong to other organizations and may collect your name, email address or location. Their privacy practices may differ from <Link className="link" href="/about/privacy">ours</Link>, so read their policy before you share anything. Under 18? Check with a parent or guardian first.</p>;
}
export const hostOf = (href: string | null | undefined) => { const u = safeUrl(href); return u?.startsWith("http") ? new URL(u).hostname.replace(/^www\./, "") : null; };

export function External({ href, children, className = "link" }: { href: string | null | undefined; children: ReactNode; className?: string }) {
  const url = safeUrl(href);
  if (!url) return <>{children}</>;
  if (url.startsWith("/")) return <Link href={url} className={className}>{children}</Link>;
  return <a href={url} className={className} rel="noopener noreferrer external">{children}</a>;
}

export function Crumbs({ items }: { items: [string, string][] }) {
  return (
    <nav aria-label="Breadcrumb" className="wrap pt-6 text-[.9375rem]">
      <ol className="flex flex-wrap gap-x-2">
        {items.map(([label, href]) => (
          <li key={href} className="after:ml-2 after:text-muted after:content-['/'] last:after:content-none">
            <Link href={href} className="link">{label}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Pagination({ page, pages, params }: { page: number; pages: number; params: Record<string, string | undefined> }) {
  if (STATIC || pages <= 1) return null; // StaticList does this in the browser
  const href = (n: number) => {
    const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
    if (n > 1) q.set("page", String(n));
    return `?${q}`;
  };
  return (
    <nav aria-label="Pages" className="mt-8 flex items-center gap-5">
      {page > 1 && <Link className="btn btn-quiet btn-sm" href={href(page - 1)}>Previous</Link>}
      <span className="text-muted">Page {page} of {pages}</span>
      {page < pages && <Link className="btn btn-quiet btn-sm" href={href(page + 1)}>Next</Link>}
    </nav>
  );
}

type Filter = { name: string; label: string; options: [string, string][]; value?: string; all?: string };
/** A plain GET form: works without JavaScript, and every result set has a shareable address. */
export function Filters({ q, placeholder, filters, action, searchLabel = "Search" }: { q?: string; placeholder?: string; filters: Filter[]; action: string; searchLabel?: string }) {
  const active = !!q || filters.some((f) => f.value);
  return (
    <form action={action} method="get" role="search" className="grid items-end gap-4 border-b border-line pb-8 sm:grid-cols-2 lg:flex lg:flex-wrap">
      <div className="sm:col-span-2 lg:min-w-64 lg:flex-1">
        <label className="label" htmlFor="q">{searchLabel}</label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder={placeholder} className="field" maxLength={120} />
      </div>
      {filters.map((f) => (
        <div key={f.name} className="lg:w-52">
          <label className="label" htmlFor={`f-${f.name}`}>{f.label}</label>
          <select id={`f-${f.name}`} name={f.name} defaultValue={f.value ?? ""} className="field">
            <option value="">{f.all ?? "Any"}</option>
            {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      ))}
      <div className="flex items-center gap-4">
        <button className="btn">Search</button>
        {(active || STATIC) && <Link href={action} className="link" hidden={STATIC} data-clear="">Clear</Link>}
      </div>
    </form>
  );
}

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="rule-list">
      {items.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => (
        <div key={k} className="grid gap-1 py-3 sm:grid-cols-[11rem_1fr] sm:gap-6">
          <dt className="font-semibold">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

