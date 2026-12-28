import Link from "next/link";
import type { ReactNode } from "react";
import type { Field, Resource } from "@/lib/admin/resources";
import { options, type Row } from "@/lib/admin/service";
import { formatDate, isoDate } from "@/lib/format";
import { PUBLICATION } from "@/lib/labels";
import { Status } from "@/components/ui";
import { RelationsPicker } from "./client";

export function Top({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div><h1 className="title">{title}</h1>{children && <div className="mt-2 max-w-[68ch] text-muted">{children}</div>}</div>
      {action}
    </div>
  );
}

export function Panel({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return <section className="mt-12" aria-labelledby={id ?? undefined}><h2 id={id} className="heading mb-4">{title}</h2>{children}</section>;
}

export const PubStatus = ({ status }: { status: string }) => {
  const s = PUBLICATION[status as keyof typeof PUBLICATION];
  return <Status tone={s.tone}>{s.label}</Status>;
};

/** Counts per category as thin horizontal bars, with every label and value written out. */
export function Bars({ rows, href }: { rows: { label: string; value: number; key?: string }[]; href?: (key: string) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <table className="w-full border-collapse">
      <thead className="sr-only"><tr><th>Category</th><th>Share</th><th>Count</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} title={`${r.label}: ${r.value}`} className="hover:bg-sunken">
            <th scope="row" className="w-[44%] py-1.5 pr-3 text-left text-[.9688rem] font-normal">{href && r.key ? <Link className="link" href={href(r.key)}>{r.label}</Link> : r.label}</th>
            <td className="py-1.5"><div className="h-3 rounded-r-[4px]" style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value ? 3 : 0, background: "var(--chart)" }} /></td>
            <td className="w-12 py-1.5 text-right font-semibold tabular-nums">{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function cell(resource: Resource, name: string, value: unknown, lookups: Record<string, Map<string, string>> = {}): string {
  if (value === null || value === undefined || value === "") return "—";
  if (value instanceof Date) return formatDate(value, "medium")!;
  const field = resource.fields.find((f) => f.name === name);
  if (field?.type === "select") return field.options.find(([k]) => k === value)?.[1] ?? String(value);
  if (field?.type === "relation") return lookups[name]?.get(String(value)) ?? "—";
  if (name === "responseStatus" || name === "redactionState") return String(value).toLowerCase().replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
  return String(value).slice(0, 140);
}

export async function Fields({ resource, row, preset = {} }: { resource: Resource; row?: Row; preset?: Record<string, string> }) {
  const lookups = new Map<string, [string, string][]>();
  await Promise.all([...new Set(resource.fields.flatMap((f) => ("to" in f ? [f.to] : [])))].map(async (to) => lookups.set(to, await options(to))));
  return (
    <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
      {resource.fields.map((f) => (
        <div key={f.name} data-wrap className={f.half ? "" : "sm:col-span-2"}>
          <Input field={f} value={row ? row[f.name] : preset[f.name]} isNew={!row} choices={"to" in f ? lookups.get(f.to)! : []} self={row?.id} />
          {f.help && f.type !== "bool" && <p className="hint mt-1">{f.help}</p>}
        </div>
      ))}
    </div>
  );
}

function Input({ field: f, value, isNew, choices, self }: { field: Field; value: unknown; isNew: boolean; choices: [string, string][]; self?: string }) {
  const id = `f-${f.name}`;
  const label = <label className="label" htmlFor={id}>{f.label}{f.required && <span className="font-normal text-muted"> (required)</span>}</label>;
  switch (f.type) {
    case "bool":
      return <label className="flex items-start gap-3"><input type="checkbox" name={f.name} defaultChecked={!!value} className="mt-1.5 h-4 w-4 shrink-0 accent-[var(--brand)]" /><span><span className="font-semibold">{f.label}</span>{f.help && <span className="hint block">{f.help}</span>}</span></label>;
    case "textarea":
    case "markdown":
      return <>{label}<textarea id={id} name={f.name} rows={f.rows} defaultValue={String(value ?? "")} className="field" /></>;
    case "select":
      return <>{label}<select id={id} name={f.name} defaultValue={String(value ?? f.initial ?? "")} className="field">{!f.initial && isNew && <option value="">Choose…</option>}{f.options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></>;
    case "relation":
      return <>{label}<select id={id} name={f.name} defaultValue={String(value ?? "")} className="field"><option value="">{f.required ? "Choose…" : "None"}</option>{choices.filter(([k]) => k !== self).map(([k, l]) => <option key={k} value={k}>{l.slice(0, 90)}</option>)}</select></>;
    case "relations":
      return <RelationsPicker name={f.name} label={f.label} options={choices} selected={((value as { id: string }[] | undefined) ?? []).map((r) => r.id)} />;
    case "multiselect":
      return (
        <fieldset data-field={f.name} tabIndex={-1}>
          <legend className="label">{f.label}{f.required && <span className="font-normal text-muted"> (required)</span>}</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">{f.options.map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" name={f.name} value={k} defaultChecked={Array.isArray(value) && value.includes(k)} className="h-4 w-4 accent-[var(--brand)]" />{l}</label>)}</div>
        </fieldset>
      );
    default: {
      const type = { text: "text", slug: "text", url: "text", email: "email", date: "date", int: "text", money: "text" }[f.type];
      const text = value instanceof Date ? isoDate(value) : f.type === "money" && typeof value === "number" ? (value / 100).toFixed(2) : String(value ?? "");
      return <>{label}<input id={id} name={f.name} type={type} inputMode={f.type === "int" ? "numeric" : f.type === "money" ? "decimal" : f.type === "url" ? "url" : undefined} defaultValue={text} className="field" autoComplete="off" spellCheck={f.type === "text"} /></>;
    }
  }
}
