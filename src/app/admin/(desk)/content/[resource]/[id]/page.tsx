import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton, ActionForm } from "@/components/admin/client";
import { cell, Fields, Panel, PubStatus, Top } from "@/components/admin/ui";
import { Markdown } from "@/components/markdown";
import { DateText, DemoTag } from "@/components/ui";
import { getResource, permissionsFor, RESOURCES, type Resource } from "@/lib/admin/resources";
import { publicationProblems } from "@/lib/admin/rules";
import { delegate, options } from "@/lib/admin/service";
import { can } from "@/lib/auth/permissions";
import { requirePage, type StaffUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { addNote, deleteNote, deleteRecord, moveRecord, saveRecord } from "../../../../actions";

type Props = { params: Promise<{ resource: string; id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: getResource((await params).resource)?.one };
}

export default async function Edit({ params }: Props) {
  const { resource, id } = await params;
  const r = getResource(resource);
  if (!r) notFound();
  const allowed = permissionsFor(r);
  const user = await requirePage(allowed.read);
  const relations = r.fields.filter((f) => f.type === "relations").map((f) => f.name);
  const row = await delegate(r).findUnique({ where: { id }, ...(relations.length && { include: Object.fromEntries(relations.map((n) => [n, { select: { id: true } }])) }) });
  if (!row) notFound();

  const status = String(row.status ?? "");
  const publisher = can(user.role, "content.publish");
  const problems = r.publishable && status !== "PUBLISHED" ? await publicationProblems(r.model, id) : [];
  const editable = can(user.role, allowed.write) && (status !== "PUBLISHED" || publisher);
  const priv = can(user.role, "correspondence.read");
  const [notes, history] = await Promise.all([
    priv ? db().internalNote.findMany({ where: { entityType: r.key, entityId: id }, orderBy: { createdAt: "desc" }, include: { author: true } }) : [],
    r.publishable ? db().reviewDecision.findMany({ where: { entityType: r.key, entityId: id }, orderBy: { createdAt: "desc" }, take: 20, include: { user: true } }) : [],
  ]);
  const inCompany = !!r.parent && !row[r.parent.field] && !!row.companyId;
  const parentKey = r.parent && !r.publishable ? (inCompany ? "companies" : r.parent.resource) : null;
  const parentId = parentKey ? String((inCompany ? row.companyId : row[r.parent!.field]) ?? "") : "";
  const parentRow = parentKey && parentId ? await delegate(RESOURCES[parentKey]!).findUnique({ where: { id: parentId } }) : null;
  const backTo = parentRow ? `/admin/content/${parentKey}/${parentId}` : null;
  const step = (s: string, label: string, tone = "btn-quiet", confirm?: string) => <ActionButton key={s} action={moveRecord.bind(null, r.key, id, s, {}, new FormData())} label={label} tone={tone} confirm={confirm} />;
  const markdown = r.fields.filter((f) => f.type === "markdown" && row[f.name]);

  return (
    <>
      <Top title={<>{cell(r, r.title, row[r.title])} <DemoTag show={!!row.isDemo} /></>}>
        {r.one}{parentRow && <> in <Link className="link" href={`${backTo}#${r.key}`}>{String(parentRow[RESOURCES[parentKey!]!.title])}</Link></>}
        {r.key === "correspondence" && <>. <Link className="link" href={`/admin/redact/${id}`}>Prepare or manage the public version</Link></>}
      </Top>

      {r.publishable && (
        <section aria-label="Publication" className="mb-10 border-b border-line pb-8">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <PubStatus status={status} />
            {status === "PUBLISHED" && r.publicPath && <Link className="link" href={r.publicPath(row)}>View public page</Link>}
          </div>
          {problems.length > 0 && status !== "ARCHIVED" && (
            <div className="mt-4"><p className="font-semibold">Before this can be published:</p><ul className="mt-1 list-disc pl-6">{problems.map((p) => <li key={p}>{p}</li>)}</ul></div>
          )}
          <div className="mt-5 flex flex-wrap items-start gap-3">
            {status === "DRAFT" && can(user.role, "content.write") && step("submit", "Submit for review")}
            {status === "PUBLISHED" && publisher && step("unpublish", "Return to draft", "btn-quiet", "Take this off the public site?")}
            {status !== "ARCHIVED" && publisher && step("archive", "Archive", "btn-quiet", "Archive this record? It will no longer be public.")}
            {status === "ARCHIVED" && publisher && step("restore", "Restore as draft")}
          </div>
          {(status === "IN_REVIEW" || status === "DRAFT") && publisher && (
            <div className="mt-6">
              <ActionForm action={moveRecord.bind(null, r.key, id, "approve")} submit="Approve and publish" confirm="Publish this record?">
                <div data-wrap><label className="flex gap-3"><input type="checkbox" name="checked" className="mt-1.5 h-4 w-4 shrink-0 accent-[var(--brand)]" /><span>I opened every source for this record myself, and each one supports what the record says.</span></label></div>
              </ActionForm>
            </div>
          )}
          {status === "IN_REVIEW" && publisher && (
            <details className="mt-4"><summary className="link w-fit">Return to the author with a comment</summary>
              <div className="mt-3 max-w-xl"><ActionForm action={moveRecord.bind(null, r.key, id, "return")} submit="Return to draft" tone="btn-quiet"><label className="label" htmlFor="comment">What needs to change</label><textarea id="comment" name="comment" rows={3} className="field" /></ActionForm></div>
            </details>
          )}
        </section>
      )}

      {!editable && <p className="mb-6 font-semibold">{can(user.role, allowed.write) ? "This record is live, so only an editor can change it." : "You can view this record but not change it."}</p>}
      <ActionForm action={saveRecord.bind(null, r.key, id)} submit={status === "PUBLISHED" ? "Save and update the live page" : "Save"} dirty>
        <fieldset disabled={!editable} className="contents">
          {row.updatedAt instanceof Date && <input type="hidden" name="updatedAt" value={row.updatedAt.toISOString()} />}
          <Fields key={row.updatedAt instanceof Date ? row.updatedAt.toISOString() : id} resource={r} row={row} />
        </fieldset>
      </ActionForm>
      {markdown.length > 0 && <details className="mt-8 border-y border-line py-4"><summary className="font-semibold">Preview the saved text</summary>{markdown.map((f) => <div key={f.name} className="mt-6 max-w-[68ch]"><h3 className="mb-3 text-xl">{f.label}</h3><Markdown>{String(row[f.name])}</Markdown></div>)}</details>}

      {r.children?.map((k) => <Children key={k} child={RESOURCES[k]!} parent={r} id={id} user={user} live={status === "PUBLISHED"} />)}

      {priv && (
        <Panel title="Internal notes" id="notes">
          <p className="mb-4 text-muted">Only staff see these. They are never exported or published.</p>
          <ul className="rule-list">{notes.map((n) => <li key={n.id} className="py-4"><p className="hint">{n.author?.displayName ?? "Former member"}, <DateText date={n.createdAt} style="medium" /></p><p className="mt-1 max-w-[70ch] whitespace-pre-wrap">{n.body}</p>{(n.authorId === user.id || user.role === "ADMIN") && <div className="mt-2"><ActionButton action={deleteNote.bind(null, n.id)} label="Delete note" confirm="Delete this note?" /></div>}</li>)}</ul>
          <div className="mt-4 max-w-2xl"><ActionForm key={notes.length} action={addNote.bind(null, r.key, id)} submit="Add note" tone="btn-quiet"><div data-wrap><label className="label" htmlFor="note">New note</label><textarea id="note" name="body" rows={3} className="field" /></div></ActionForm></div>
        </Panel>
      )}
      {history.length > 0 && (
        <Panel title="Review history" id="history"><ul className="rule-list">{history.map((h) => <li key={h.id} className="py-3"><span className="font-semibold">{h.action.charAt(0) + h.action.slice(1).toLowerCase()}</span> by {h.user?.displayName ?? (h.comment?.startsWith("Imported") ? "the research import" : "a former member")}, <DateText date={h.createdAt} style="medium" />{h.comment && <p className="mt-1 max-w-[70ch] text-muted">{h.comment}</p>}</li>)}</ul></Panel>
      )}
      {can(user.role, allowed.remove) && editable && (
        <div className="mt-14 border-t border-line pt-6">
          <ActionForm action={deleteRecord.bind(null, r.key, id)} submit={`Delete ${r.one.toLowerCase()}`} tone="btn-danger" inline confirm="Delete this permanently? Records linked only to it are deleted too. Archiving keeps the history.">
            {backTo && <input type="hidden" name="back" value={`${backTo}#${r.key}`} />}
          </ActionForm>
        </div>
      )}
    </>
  );
}

async function Children({ child, parent, id, user, live }: { child: Resource; parent: Resource; id: string; user: StaffUser; live: boolean }) {
  const allowed = permissionsFor(child);
  if (!can(user.role, allowed.read)) return null;
  const inCompany = parent.key === "companies";
  const rows = await delegate(child).findMany({ where: { [inCompany ? "companyId" : child.parent!.field]: id }, orderBy: child.orderBy ?? { id: "asc" }, take: 300 });
  const lookups: Record<string, Map<string, string>> = {};
  for (const f of child.fields) if (f.type === "relation" && child.columns.includes(f.name)) lookups[f.name] = new Map(await options(f.to));
  const write = can(user.role, allowed.write) && (!live || !!child.read || child.publishable || can(user.role, "content.publish"));
  return (
    <Panel title={child.many} id={child.key}>
      {rows.length > 0 && (
        <ul className="rule-list">{rows.map((row) => (
          <li key={row.id} className="grid gap-x-6 py-3 md:grid-cols-[1.3fr_1fr]">
            <Link className="link" href={`/admin/content/${child.key}/${row.id}`}>{cell(child, child.title, row[child.title])}</Link>
            <span className="text-muted">{child.columns.filter((c) => c !== child.title).map((c) => cell(child, c, row[c], lookups)).filter((x) => x !== "—").join(". ")}</span>
          </li>))}</ul>
      )}
      {rows.length === 0 && <p className="text-muted">None recorded.</p>}
      {write && <Link className="btn btn-quiet btn-sm mt-4" href={`/admin/content/${child.key}/new?parent=${id}${inCompany ? "&in=companies" : ""}`}>Add {child.one.toLowerCase()}</Link>}
    </Panel>
  );
}
