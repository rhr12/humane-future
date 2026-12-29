import { Prisma, type PublicationStatus } from "@/generated/prisma/client";
import { audit } from "@/lib/audit";
import { can } from "@/lib/auth/permissions";
import { Forbidden, type StaffUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { today } from "@/lib/format";
import { CLASSIFICATION } from "@/lib/labels";
import { recalculateMetrics } from "@/lib/metrics";
import { parseForm } from "./parse";
import { AI_CHECKABLE, getResource, permissionsFor, RESOURCES, type Resource } from "./resources";
import { publicationProblems } from "./rules";

export type Row = Record<string, unknown> & { id: string };
type Delegate = {
  findUnique(a: object): Promise<Row | null>;
  findMany(a: object): Promise<Row[]>;
  create(a: object): Promise<Row>;
  update(a: object): Promise<Row>;
  delete(a: object): Promise<Row>;
  count(a?: object): Promise<number>;
};
/** The one place the generic admin reaches Prisma by name. Names come only from RESOURCES. */
export const delegate = (r: Resource) => (db() as unknown as Record<string, Delegate>)[r.model]!;

export type SaveResult = { id?: string; message?: string; errors?: Record<string, string> };

/** Finds the publishable record a child row belongs to, so its status governs who may edit it. */
async function owner(resource: Resource, row: Record<string, unknown>) {
  if (!resource.parent || resource.publishable) return null;
  const inCompany = !row[resource.parent.field] && row.companyId;
  const parent = RESOURCES[inCompany ? "companies" : resource.parent.resource]!;
  const id = (inCompany ? row.companyId : row[resource.parent.field]) as string | undefined;
  return id ? { resource: parent, row: await delegate(parent).findUnique({ where: { id } }) } : null;
}

function guardLive(user: StaffUser, status: unknown) {
  if (status === "PUBLISHED" && !can(user.role, "content.publish")) {
    throw new Forbidden("This record is live. Ask an editor to change it, or to return it to draft first.");
  }
}

function describe(error: unknown): SaveResult | null {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return { message: "A record with the same name, address or combination already exists." };
    if (error.code === "P2003" || error.code === "P2025") return { message: "A linked record no longer exists. Reload the page and try again." };
  }
  return null;
}

export async function save(user: StaffUser, key: string, id: string | null, form: FormData): Promise<SaveResult> {
  const resource = getResource(key);
  if (!resource) return { message: "Unknown record type." };
  if (!can(user.role, permissionsFor(resource).write)) throw new Forbidden();
  const { data, relations, errors } = parseForm(resource, form);
  if (Object.keys(errors).length) return { errors, message: "Please check the highlighted fields." };

  const table = delegate(resource);
  const before = id ? await table.findUnique({ where: { id } }) : null;
  if (id && !before) return { message: "This record no longer exists." };

  // A child keeps its parent; a new one takes it from the form.
  const values: Record<string, unknown> = { ...data };
  // The AI check covered the old text, so an edited record needs a person's date.
  if (AI_CHECKABLE.includes(key)) values.aiCheckedOn = null;
  if (!before && resource.parent && !(resource.parent.field in values)) {
    const parentField = form.get("parentField") === "companyId" && ["statements", "policy-changes"].includes(resource.key) ? "companyId" : resource.parent.field;
    values[parentField] = String(form.get("parentId") ?? "");
    if (!values[parentField]) return { message: "Open the parent record first, then add this from there." };
  }
  const parent = await owner(resource, before ?? values);
  if (resource.parent && !resource.publishable && values[resource.parent.field] && !parent?.row) return { message: "The parent record no longer exists." };
  if (!resource.read) guardLive(user, before?.status ?? parent?.row?.status);

  if (before && "updatedAt" in before && form.get("updatedAt") !== (before.updatedAt as Date).toISOString()) {
    return { message: "Someone else changed this record while you were editing. Copy your changes, reload the page and try again." };
  }
  if (before?.isDemo && values.isDemo === false) return { errors: { isDemo: "An invented record can never become a real one. Create a new record instead." } };
  if (values.isDemo === true && env.isProduction) return { errors: { isDemo: "Demonstration records are not allowed on the production site." } };
  if (resource.key === "scores") {
    const criterion = await db().transparencyCriterion.findUnique({ where: { id: String(values.criterionId) } });
    if (criterion && Number(values.points) > criterion.maxPoints) return { errors: { points: `The maximum is ${criterion.maxPoints}.` } };
  }
  if (resource.key === "brand-alternatives" && values.alternativeId === (before?.brandId ?? values.brandId)) return { errors: { alternativeId: "Choose a different brand." } };
  if (resource.key === "correspondence" && before && (before.body !== values.body || before.subject !== values.subject)) {
    // The approved redaction no longer matches the original, so take the public copy down.
    if (before.publicMessageId) {
      if (!can(user.role, "redaction.approve")) throw new Forbidden("This message has a published copy. Ask an editor to change it.");
      await db().publicCorrespondence.deleteMany({ where: { id: String(before.publicMessageId) } });
    }
    Object.assign(values, { redactionState: "PRIVATE", redactedBody: null, redactedSubject: null, publicMessageId: null });
  }

  let row: Row;
  try {
    row = before
      ? await table.update({ where: { id: before.id }, data: { ...values, ...Object.fromEntries(Object.entries(relations).map(([k, v]) => [k, { set: v }])) } })
      : await table.create({ data: { ...values, ...Object.fromEntries(Object.entries(relations).map(([k, v]) => [k, { connect: v }])) } });
  } catch (error) {
    const known = describe(error);
    if (known) return known;
    throw error;
  }

  // Edits must not leave a live record in breach of the publication rules.
  if (before?.status === "PUBLISHED") {
    const problems = await publicationProblems(resource.model, row.id);
    if (problems.length) {
      await table.update({ where: { id: row.id }, data: { status: "IN_REVIEW" } });
      await audit(user, "content.withheld", { type: resource.key, id: row.id }, "Edited record no longer met the publication rules");
      return { id: row.id, message: `Saved, but taken offline until this is fixed: ${problems.join(" ")}` };
    }
    if (resource.key === "brands" && before.classification !== row.classification) await recordReclassification(before, row);
  }
  if (["correspondence", "follow-ups", "questions"].includes(resource.key)) {
    for (const inv of new Set([before?.investigationId, row.investigationId])) if (inv) await recalculateMetrics(String(inv));
  }
  await audit(user, before ? "record.update" : "record.create", { type: resource.key, id: row.id }, resource.read ? undefined : String(row[resource.title] ?? "").slice(0, 120));
  const warning = parent?.row ? await recheck(user, parent.resource.key, [parent.row.id]) : resource.key === "evidence" ? await recheckDependents(user, await dependents(row.id)) : undefined;
  return { id: row.id, message: warning };
}

/** Changing a source or a child record can invalidate a live page. If so, take it offline for review. */
async function recheck(user: StaffUser, key: string, ids: string[]) {
  const resource = RESOURCES[key]!;
  const out: string[] = [];
  for (const id of ids) {
    const row = await delegate(resource).findUnique({ where: { id } });
    if (row?.status !== "PUBLISHED") continue;
    const problems = await publicationProblems(resource.model, id);
    if (!problems.length) continue;
    await delegate(resource).update({ where: { id }, data: { status: "IN_REVIEW" } });
    await audit(user, "content.withheld", { type: key, id }, "A linked record changed and the publication rules are no longer met");
    out.push(`“${String(row[resource.title])}” was taken offline: ${problems.join(" ")}`);
  }
  return out.join(" ") || undefined;
}

/** Live records that rely on a source. Read before the source is removed. */
export async function dependents(evidenceId: string) {
  const cites = { evidence: { some: { id: evidenceId } } };
  const [brands, articles] = await Promise.all([
    db().brand.findMany({ where: { OR: [cites, { findings: { some: { evidenceId } } }] }, select: { id: true } }),
    db().article.findMany({ where: cites, select: { id: true } }),
  ]);
  return { brands: brands.map((b) => b.id), articles: articles.map((a) => a.id) };
}
export const recheckDependents = async (user: StaffUser, d: Awaited<ReturnType<typeof dependents>>) =>
  [await recheck(user, "brands", d.brands), await recheck(user, "articles", d.articles)].filter(Boolean).join(" ") || undefined;
export const recheckEvidence = (user: StaffUser, ids: string[]) => recheck(user, "evidence", ids);

async function recordReclassification(before: Row, after: Row) {
  const label = (r: Row) => CLASSIFICATION[r.classification as keyof typeof CLASSIFICATION].label;
  await db().correction.create({
    data: {
      kind: "UPDATE", issuedAt: today(), title: `${after.name} reclassified`, brandId: after.id, isDemo: Boolean(after.isDemo), status: "PUBLISHED", publishedAt: new Date(),
      description: `Classification changed from “${label(before)}” to “${label(after)}”. ${after.classificationJustification ?? ""}`,
    },
  });
}

export async function remove(user: StaffUser, key: string, id: string): Promise<string | undefined> {
  const resource = getResource(key);
  if (!resource || !can(user.role, permissionsFor(resource).remove)) throw new Forbidden();
  const row = await delegate(resource).findUnique({ where: { id } });
  if (!row) return;
  const parent = await owner(resource, row);
  if (!resource.read) guardLive(user, parent?.row?.status);
  const users = key === "evidence" ? await dependents(id) : null;
  if (resource.key === "correspondence" && row.publicMessageId) await db().publicCorrespondence.deleteMany({ where: { id: String(row.publicMessageId) } });
  await delegate(resource).delete({ where: { id } });
  if (row.investigationId && ["correspondence", "follow-ups", "questions"].includes(key)) await recalculateMetrics(String(row.investigationId));
  await audit(user, "record.delete", { type: key, id }, resource.read ? undefined : String(row[resource.title] ?? "").slice(0, 120));
  if (users) return recheckDependents(user, users);
  if (parent?.row) return recheck(user, parent.resource.key, [parent.row.id]);
}

const STEPS = {
  submit: { from: ["DRAFT"], to: "IN_REVIEW", action: "SUBMITTED", permission: "content.write" },
  approve: { from: ["IN_REVIEW", "DRAFT"], to: "PUBLISHED", action: "APPROVED", permission: "content.publish" },
  return: { from: ["IN_REVIEW"], to: "DRAFT", action: "RETURNED", permission: "content.publish" },
  unpublish: { from: ["PUBLISHED"], to: "DRAFT", action: "UNPUBLISHED", permission: "content.publish" },
  archive: { from: ["DRAFT", "IN_REVIEW", "PUBLISHED"], to: "ARCHIVED", action: "ARCHIVED", permission: "content.publish" },
  restore: { from: ["ARCHIVED"], to: "DRAFT", action: "RETURNED", permission: "content.publish" },
} as const satisfies Record<string, { from: PublicationStatus[]; to: PublicationStatus; action: string; permission: string }>;
export type Step = keyof typeof STEPS;

/** The only route to PUBLISHED: a named person approves, and the publication rules must pass. */
export async function transition(user: StaffUser, key: string, id: string, step: string, comment?: string): Promise<SaveResult> {
  const resource = getResource(key);
  if (!resource?.publishable || !Object.hasOwn(STEPS, step)) return { message: "That action is not available." };
  const s = STEPS[step as Step];
  if (!can(user.role, s.permission)) throw new Forbidden();
  const row = await delegate(resource).findUnique({ where: { id } });
  if (!row) return { message: "This record no longer exists." };
  if (!(s.from as readonly string[]).includes(String(row.status))) return { message: "The status has already changed. Reload the page." };

  if (step === "approve" && row.isDemo && env.isProduction) return { message: "Demonstration records can never be published on the production site." };
  if (step === "approve") {
    const problems = await publicationProblems(resource.model, id);
    if (problems.length) return { message: `Not ready to publish. ${problems.join(" ")}` };
    if (env.requireSecondReviewer) {
      const submitted = await db().reviewDecision.findFirst({ where: { entityType: key, entityId: id, action: "SUBMITTED" }, orderBy: { createdAt: "desc" } });
      if (!submitted) return { message: "Submit this for review first. A second person must approve it." };
      if (submitted.userId === user.id) return { message: "Someone other than the person who submitted this must approve it." };
    }
  }
  await delegate(resource).update({ where: { id }, data: { status: s.to, ...(step === "approve" && !row.publishedAt && { publishedAt: new Date() }) } });
  await db().reviewDecision.create({ data: { entityType: key, entityId: id, action: s.action, userId: user.id, comment: comment?.trim().slice(0, 1000) || null } });
  await audit(user, `content.${step}`, { type: key, id }, String(row[resource.title] ?? "").slice(0, 120));
  const warning = key === "evidence" && row.status === "PUBLISHED" ? await recheckDependents(user, await dependents(id)) : undefined;
  return { id, message: warning };
}

/** Imported records that an AI check matched to their source, and that no person has dated yet. */
export async function aiChecked() {
  const found = await Promise.all(AI_CHECKABLE.map(async (key) => {
    const resource = RESOURCES[key]!;
    const rows = await delegate(resource).findMany({ where: { status: "IN_REVIEW", isDemo: false, verifiedAt: null, aiCheckedOn: { not: null } }, orderBy: { [resource.title]: "asc" } });
    return rows.map((row) => ({ resource, row }));
  }));
  return found.flat();
}

/** One person approves the whole group. Each record still has to pass the publication rules, and is logged under their name. */
export async function approveAiChecked(user: StaffUser) {
  if (!can(user.role, "content.publish")) throw new Forbidden();
  let approved = 0;
  const problems: string[] = [];
  for (const { resource, row } of await aiChecked()) {
    const result = await transition(user, resource.key, row.id, "approve", "Approved as a group after an AI check against the source.");
    if (result.id) approved++;
    else problems.push(`${String(row[resource.title])}: ${result.message}`);
  }
  return { approved, problems };
}

export async function options(to: string): Promise<[string, string][]> {
  if (to === "public-files") {
    const rows = await db().publicFile.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
    return rows.map((r) => [r.id, r.description || r.filename]);
  }
  const r = RESOURCES[to]!;
  const rows = await delegate(r).findMany({ orderBy: { [r.title]: "asc" }, take: 1000, select: { id: true, [r.title]: true } });
  return rows.map((x) => [x.id, String(x[r.title])]);
}
