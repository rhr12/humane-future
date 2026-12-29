import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton, ActionForm } from "@/components/admin/client";
import { FileRedactor } from "@/components/admin/redactor";
import { Panel, Top } from "@/components/admin/ui";
import { can } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/session";
import type { Box } from "@/lib/documents";
import { db } from "@/lib/db";
import { approveFile, deleteFile, saveFile, withdrawFile } from "../../../actions";
export const metadata: Metadata = { title: "Redact a file" };

export default async function FilePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePage("correspondence.read");
  const file = await db().storedFile.findUnique({ where: { id: (await params).id } });
  if (!file) notFound();
  const approved = file.redactionState === "APPROVED";
  const approver = can(user.role, "redaction.approve");
  return (
    <>
      <Top title={file.originalName}><Link className="link" href="/admin/files">All files</Link>. The original stays private.</Top>
      <FileRedactor key={file.updatedAt.toISOString()} action={saveFile.bind(null, file.id)} id={file.id} pages={file.pageCount} initial={file.redactions as Box[]} description={file.description ?? ""} locked={approved || !can(user.role, "files.write")} />
      {approver && (
        <Panel title={approved ? "Public copy" : "Approve"} id="approve">
          {approved ? (
            <><p className="mb-3 max-w-[65ch] text-muted">Attach this file to a source in the <Link className="link" href="/admin/content/evidence">evidence library</Link>. Withdrawing deletes the public copy at once.</p><ActionButton action={withdrawFile.bind(null, file.id)} label="Withdraw public copy" tone="btn-danger" confirm="Delete the public copy?" /></>
          ) : file.redactionState === "REDACTION_DRAFTED" ? (
            <ActionForm action={approveFile.bind(null, file.id)} submit="Create public copy" confirm="Create a public copy with these redactions?">
              <input type="hidden" name="version" value={file.updatedAt.toISOString()} />
              <div data-wrap><label className="flex gap-3"><input type="checkbox" name="checked" className="mt-1.5 h-4 w-4 accent-[var(--brand)]" /><span>I looked at every page. No personal or confidential information is left uncovered.</span></label></div>
            </ActionForm>
          ) : <p className="text-muted">Save the redactions first, even if nothing needs covering.</p>}
        </Panel>
      )}
      {approver && <div className="mt-14 border-t border-line pt-6"><ActionButton action={deleteFile.bind(null, file.id)} label="Delete file" tone="btn-danger" confirm="Delete the original and any public copy permanently?" /></div>}
    </>
  );
}
