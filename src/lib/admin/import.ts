import { z } from "zod";
import { db } from "@/lib/db";
import { parseForm, slugify } from "./parse";
import { AI_CHECKABLE, RESOURCES, type Resource } from "./resources";
import { delegate } from "./service";

type Entry = Record<string, unknown>;
export type Pack = Record<string, Entry[]>;

/** Parents before the records that refer to them. */
const ORDER = ["certifications", "evidence", "companies", "brands", "products", "contacts", "petitions", "campaigns", "resources", "state-policies", "templates", "investigations", "articles", "corrections"];
/** Marks notes that came with a pack, so a refresh never removes one a person wrote. */
const NOTE = "From the research file: ";
const keyField = (r: Resource) => (r.fields.some((f) => f.type === "slug") ? "slug" : r.key === "state-policies" ? "code" : null);

async function idFor(to: string, slug: string, where: string) {
  const r = RESOURCES[to]!;
  const row = await delegate(r).findUnique({ where: { [keyField(r)!]: slug } });
  if (!row) throw new Error(`${where}: there is no ${r.one.toLowerCase()} called “${slug}”.`);
  return row.id;
}

async function parse(r: Resource, entry: Entry, where: string) {
  const checkable = AI_CHECKABLE.includes(r.key);
  const known = new Set([...r.fields.map((f) => f.name), ...(r.children ?? []), ...(checkable ? ["aiCheckedOn"] : []), ...(r.publishable ? ["checkNote"] : [])]);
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
  const note = entry.checkNote;
  if (note !== undefined && (typeof note !== "string" || note.length > 2000)) throw new Error(`${where}: checkNote must be text of 2,000 characters or fewer.`);
  const ai = entry.aiCheckedOn;
  if (ai && !z.iso.date().safeParse(ai).success) throw new Error(`${where}: aiCheckedOn must be a date.`);
  return { ...out.data, ...(checkable && { aiCheckedOn: ai ? new Date(`${String(ai)}T00:00:00Z`) : null }), ...Object.fromEntries(Object.entries(out.relations).map(([k, v]) => [k, { connect: v }])) };
}

/** True while nobody has edited, approved or added to a record since it was imported. */
async function untouched(r: Resource, row: { id: string; status?: unknown }, childIds: string[]) {
  if (row.status !== "IN_REVIEW") return false;
  if (await db().auditLog.count({ where: { entityId: { in: [row.id, ...childIds] }, actorId: { not: null } } })) return false;
  return (await db().reviewDecision.count({ where: { entityType: r.key, entityId: row.id, action: "SUBMITTED", userId: null } })) > 0;
}

/**
 * Loads a research pack. Records arrive as unreviewed research: nothing here can publish.
 * Existing records are left alone, so it is safe to run twice. With `refresh`, imported records
 * that nobody has worked on yet are replaced by the version in the pack.
 */
export async function importPack(pack: Pack, { refresh = false } = {}) {
  const strange = Object.keys(pack).filter((k) => !ORDER.includes(k) && !k.startsWith("_"));
  if (strange.length) throw new Error(`Unknown section: ${strange.join(", ")}.`);
  type Count = { added: number; refreshed: number; skipped: number; kept: string[] };
  const counts: Record<string, Count> = {};
  for (const key of ORDER.filter((k) => pack[k]?.length)) {
    const r = RESOURCES[key]!;
    const count: Count = { added: 0, refreshed: 0, skipped: 0, kept: [] };
    counts[key] = count;
    for (const entry of pack[key]!) {
      const where = `${r.one} “${String(entry[r.title])}”`;
      const unique = keyField(r);
      const value = unique ? String(entry[unique] ?? slugify(String(entry[r.title]))) : null;
      const parentField = (child: Resource) => (key === "companies" ? "companyId" : child.parent!.field);
      const existing = unique ? await delegate(r).findUnique({ where: { [unique]: value } }) : null;
      const old: [Resource, string][] = [];
      if (existing) {
        if (!refresh) { count.skipped++; continue; }
        for (const k of r.children ?? []) for (const c of await delegate(RESOURCES[k]!).findMany({ where: { [parentField(RESOURCES[k]!)]: existing.id } })) old.push([RESOURCES[k]!, c.id]);
        if (!(await untouched(r, existing, old.map(([, id]) => id)))) { count.kept.push(String(existing[r.title])); continue; }
      }
      const data = await parse(r, entry, where);
      // An update replaces the links this entry names, and leaves any others alone.
      const links = r.fields.map((f) => [f.type, f.name] as [string, string]).filter(([type]) => type === "relations").map(([, name]) => name);
      const relink = Object.fromEntries(links.map((name) => [name, name in entry ? { set: (data as Record<string, { connect: unknown }>)[name]!.connect } : undefined]));
      const children: [Resource, Entry][] = [];
      for (const k of r.children ?? []) for (const c of (entry[k] as Entry[] | undefined) ?? []) children.push([RESOURCES[k]!, await parse(RESOURCES[k]!, c, `${where}, ${k}`)]);
      if (existing) for (const [child, childId] of old) await delegate(child).delete({ where: { id: childId } });
      const row = existing
        ? await delegate(r).update({ where: { id: existing.id }, data: { ...data, ...relink } })
        : await delegate(r).create({ data: { ...data, isDemo: false, status: "IN_REVIEW" } });
      for (const [child, c] of children) await delegate(child).create({ data: { ...c, [parentField(child)]: row.id } });
      // Private help for the person who checks the record. Notes written by staff are kept.
      if (existing) await db().internalNote.deleteMany({ where: { entityType: key, entityId: row.id, authorId: null, body: { startsWith: NOTE } } });
      if (entry.checkNote) await db().internalNote.create({ data: { entityType: key, entityId: row.id, body: NOTE + entry.checkNote } });
      await db().reviewDecision.create({ data: { entityType: key, entityId: row.id, action: "SUBMITTED", comment: `${existing ? "Refreshed" : "Imported"} from a research pack. Open every source before approving.` } });
      if (existing) count.refreshed++;
      else count.added++;
    }
  }
  return counts;
}
