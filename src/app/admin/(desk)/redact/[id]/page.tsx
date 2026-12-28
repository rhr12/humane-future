import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton, ActionForm } from "@/components/admin/client";
import { TextRedactor } from "@/components/admin/redactor";
import { Panel, Top } from "@/components/admin/ui";
import { Status } from "@/components/ui";
import { can } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { approveRedaction, saveRedaction, withdrawRedaction } from "../../../actions";
export const metadata: Metadata = { title: "Redact a message" };

export default async function Redact({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePage("correspondence.read");
  const m = await db().correspondence.findUnique({ where: { id: (await params).id }, include: { investigation: true } });
  if (!m) notFound();
  const approved = m.redactionState === "APPROVED";
  return (
    <>
      <Top title="Prepare a public version">From <Link className="link" href={`/admin/content/investigations/${m.investigationId}#correspondence`}>{m.investigation.title}</Link>. The original is never changed and never published.</Top>
      <div className="mb-8">{approved ? <Status tone="ok" icon="check">Approved for the public page</Status> : <Status tone="neutral">Private</Status>}</div>
      <TextRedactor key={m.updatedAt.toISOString()} action={saveRedaction.bind(null, m.id)} locked={approved || !can(user.role, "correspondence.write")} original={{ subject: m.subject, body: m.body }} draft={{ subject: m.redactedSubject ?? m.subject, body: m.redactedBody ?? m.body }} />
      {can(user.role, "redaction.approve") && (approved ? (
        <Panel title="Withdraw" id="withdraw"><p className="mb-3 text-muted">Removes the public copy at once.</p><ActionButton action={withdrawRedaction.bind(null, m.id)} label="Withdraw from the public site" tone="btn-danger" /></Panel>
      ) : m.redactionState === "REDACTION_DRAFTED" && (
        <Panel title="Approve" id="approve">
          <p className="max-w-[65ch] text-muted">You approve the saved draft below, exactly as written.</p>
          <div className="mt-4 max-w-[75ch] whitespace-pre-wrap border-y border-line py-4"><p className="font-semibold">{m.redactedSubject}</p>{"\n"}{m.redactedBody}</div>
          <div className="mt-5"><ActionForm action={approveRedaction.bind(null, m.id)} submit="Approve public version" confirm="Approve this text for the public site?">
            <input type="hidden" name="version" value={m.updatedAt.toISOString()} />
            <div data-wrap><label className="flex gap-3"><input type="checkbox" name="checked" className="mt-1.5 h-4 w-4 accent-[var(--brand)]" /><span>I read every line. Anything still flagged is safe to publish.</span></label></div>
          </ActionForm></div>
        </Panel>
      ))}
    </>
  );
}
