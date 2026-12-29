import { db } from "@/lib/db";
import { parseForm, slugify } from "./parse";
import { RESOURCES, type Resource } from "./resources";
import { delegate } from "./service";

type Entry = Record<string, unknown>;
export type Pack = Record<string, Entry[]>;

/** Parents before the records that refer to them. */
const ORDER = ["certifications", "evidence", "companies", "brands", "products", "contacts", "petitions", "campaigns", "resources", "state-policies", "templates", "investigations", "articles", "corrections"];
const keyField = (r: Resource) => (r.fields.some((f) => f.type === "slug") ? "slug" : r.key === "state-policies" ? "code" : null);

async function idFor(to: string, slug: string, where: string) {
  const r = RESOURCES[to]!;
  const row = await delegate(r).findUnique({ where: { [keyField(r)!]: slug } });
  if (!row) throw new Error(`${where}: there is no ${r.one.toLowerCase()} called “${slug}”.`);
  return row.id;
}

async function parse(r: Resource, entry: Entry, where: string) {
  const known = new Set([...r.fields.map((f) => f.name), ...(r.children ?? [])]);
  const unknown = Object.keys(entry).filter((k) => !known.has(k));
  if (unknown.length) throw new Error(`${where}: unknown field ${unknown.join(", ")}.`);
  const form = new FormData();
  for (const f of r.fields) {
    const v = entry[f.name] ?? ("initial" in f ? f.initial : undefined);
    if (v === undefined || v === null) continue;
    if (f.type === "relation") form.set(f.name, await idFor(f.to, String(v), where));
    else if (f.type === "relations") for (const s of v as string[]) form.append(f.name, await idFor(f.to, s, where));
    else if (f.type === "multiselect") for (const s of v as string[]) form.append(f.name, s);
    else if (f.type === "bool") { if (v === true) form.set(f.name, "on"); }
    else form.set(f.name, String(v));
  }
  const out = parseForm(r, form);
  // The parent link is filled in by the importer.
  const errors = Object.entries(out.errors).filter(([k]) => k !== r.parent?.field);
  if (errors.length) throw new Error(`${where}: ${errors.map(([k, m]) => `${k}: ${m}`).join(" ")}`);
  return { ...out.data, ...Object.fromEntries(Object.entries(out.relations).map(([k, v]) => [k, { connect: v }])) };
}

/**
 * Loads a research pack. Records arrive as unreviewed research: nothing here can publish.
 * Existing records are never overwritten, so it is safe to run twice.
 */
export async function importPack(pack: Pack) {
  const strange = Object.keys(pack).filter((k) => !ORDER.includes(k) && !k.startsWith("_"));
  if (strange.length) throw new Error(`Unknown section: ${strange.join(", ")}.`);
  const counts: Record<string, { added: number; skipped: number }> = {};
  for (const key of ORDER.filter((k) => pack[k]?.length)) {
    const r = RESOURCES[key]!;
    const count = (counts[key] = { added: 0, skipped: 0 });
    for (const entry of pack[key]!) {
      const where = `${r.one} “${String(entry[r.title])}”`;
      const unique = keyField(r);
      const value = unique ? String(entry[unique] ?? slugify(String(entry[r.title]))) : null;
      if (unique && (await delegate(r).findUnique({ where: { [unique]: value } }))) { count.skipped++; continue; }
      const data = await parse(r, entry, where);
      const children: [Resource, Entry][] = [];
      for (const k of r.children ?? []) for (const c of (entry[k] as Entry[] | undefined) ?? []) children.push([RESOURCES[k]!, await parse(RESOURCES[k]!, c, `${where}, ${k}`)]);
      const row = await delegate(r).create({ data: { ...data, isDemo: false, status: "IN_REVIEW" } });
      for (const [child, c] of children) await delegate(child).create({ data: { ...c, [key === "companies" ? "companyId" : child.parent!.field]: row.id } });
      await db().reviewDecision.create({ data: { entityType: key, entityId: row.id, action: "SUBMITTED", comment: "Imported from a research pack. Open every source before approving." } });
      count.added++;
    }
  }
  return counts;
}
