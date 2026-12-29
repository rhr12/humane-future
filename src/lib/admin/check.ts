import type { PublicationStatus } from "@/generated/prisma/client";
import { audit } from "@/lib/audit";
import { can } from "@/lib/auth/permissions";
import { Forbidden, type StaffUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { today } from "@/lib/format";
import { RESOURCES, type Resource } from "./resources";
import { delegate, transition, type Row, type SaveResult } from "./service";

/** Kinds that rest on something a person can open and compare. */
const KINDS = ["evidence", "certifications", "companies", "brands", "contacts", "petitions", "campaigns", "resources", "state-policies"];
export type Item = { resource: Resource; row: Row };

/**
 * Records waiting for a person to open their sources, one brand at a time: its sources first, then its
 * certification program and company, then the brand. Brands and companies wait until what they rest on is live.
 */
export async function toCheck(): Promise<{ items: Item[]; waiting: number }> {
  const open = { status: "IN_REVIEW", isDemo: false };
  const lists = await Promise.all(KINDS.map((key) => delegate(RESOURCES[key]!).findMany({ where: open, orderBy: { [RESOURCES[key]!.title]: "asc" } })));
  const items = lists.flatMap((rows, i) => rows.filter((row) => !row.aiCheckedOn).map((row) => ({ resource: RESOURCES[KINDS[i]!]!, row })));

  const link = { select: { id: true, status: true } };
  const brands = await db().brand.findMany({
    where: { status: "IN_REVIEW", isDemo: false }, orderBy: { name: "asc" },
    include: { evidence: link, company: link, findings: { select: { evidence: link } }, certifications: { select: { certification: link } } },
  });
  const rank = new Map<string, number>();
  const held = new Set<string>();
  const certified = (b: (typeof brands)[number]) => (b.classification === "VERIFIED_CRUELTY_FREE" ? 0 : 1);
  for (const b of brands.sort((x, y) => certified(x) - certified(y))) {
    const needs: { id: string; status: PublicationStatus }[] = [...b.evidence, ...b.findings.map((x) => x.evidence), ...b.certifications.map((x) => x.certification), b.company].filter((x) => x !== null);
    for (const id of [...needs.map((x) => x.id), b.id]) if (!rank.has(id)) rank.set(id, rank.size);
    if (needs.some((x) => x.status !== "PUBLISHED")) held.add(b.id);
  }
  const place = (x: Item) => rank.get(x.row.id) ?? Infinity;
  const ready = items.filter((x) => !held.has(x.row.id));
  // Equal places keep the order of KINDS, because the sort is stable.
  return { items: ready.sort((a, b) => (place(a) === place(b) ? 0 : place(a) - place(b))), waiting: items.length - ready.length };
}

const LINKS = ["sourceUrl", "petitionUrl", "url", "listingUrl", "actionUrl"];
const isWeb = (v: unknown): v is string => typeof v === "string" && /^https?:\/\//.test(v);

/** Everything a person needs to compare one record with its sources. */
export async function checkSheet({ resource, row }: Item) {
  const childField = (child: Resource) => (resource.key === "companies" ? "companyId" : child.parent!.field);
  const children = await Promise.all((resource.children ?? []).map((k) => RESOURCES[k]!).filter((c) => !c.publishable).map(async (child) => ({ resource: child, rows: await delegate(child).findMany({ where: { [childField(child)]: row.id }, orderBy: child.orderBy ?? { id: "asc" } }) })));
  const links = new Map<string, string>();
  const add = (url: unknown, label: string) => { if (isWeb(url) && !links.has(url)) links.set(url, label); };
  if (resource.key === "brands") for (const e of await db().evidence.findMany({ where: { OR: [{ brands: { some: { id: row.id } } }, { findings: { some: { brandId: row.id } } }] }, orderBy: { title: "asc" } })) add(e.sourceUrl, e.title);
  for (const name of LINKS) add(row[name], String(row[resource.title]));
  for (const c of children) for (const r of c.rows) for (const name of LINKS) add(r[name], c.resource.one);
  if (!links.size) add(row.websiteUrl, String(row[resource.title]));
  if (!links.size && resource.key === "companies") for (const b of await db().brand.findMany({ where: { companyId: row.id }, orderBy: { name: "asc" } })) add(b.websiteUrl, `${b.name} website`);
  const notes = await db().internalNote.findMany({ where: { entityType: resource.key, entityId: row.id }, orderBy: { createdAt: "asc" }, select: { id: true, body: true } });
  return { links: [...links].map(([url, label]) => ({ url, label })), children: children.filter((c) => c.rows.length), notes };
}

/** A person says they opened the sources and they match: dates the record under their name, then approves it by the usual route. */
export async function approveOpened(user: StaffUser, key: string, id: string, seen: string): Promise<SaveResult> {
  if (!can(user.role, "content.publish")) throw new Forbidden();
  const resource = KINDS.includes(key) ? RESOURCES[key]! : null;
  const row = resource && (await delegate(resource).findUnique({ where: { id } }));
  if (!resource || !row) return { message: "This record no longer exists." };
  if (row.status !== "IN_REVIEW") return { message: "The status has already changed. Reload the page." };
  if ((row.updatedAt as Date).toISOString() !== seen) return { message: "This record changed after you opened the page. Reload it and compare again." };
  const date = today();
  const field = resource.fields.find((f) => f.name === "verifiedAt" || f.name === "lastVerifiedAt")?.name;
  if (field) await delegate(resource).update({ where: { id }, data: { [field]: date } });
  if (key === "brands") await db().brandCertification.updateMany({ where: { brandId: id }, data: { verifiedAt: date } });
  if (key === "brands" || key === "companies") await db().corporateStatement.updateMany({ where: key === "brands" ? { brandId: id } : { companyId: id }, data: { accessedAt: date } });
  await audit(user, "record.sources_opened", { type: key, id }, String(row[resource.title]).slice(0, 120));
  return transition(user, key, id, "approve");
}
