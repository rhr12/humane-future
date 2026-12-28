import type { Metadata } from "next";
import { ActionButton, ActionForm } from "@/components/admin/client";
import { Panel, Top } from "@/components/admin/ui";
import { Empty } from "@/components/ui";
import { RESOURCES, permissionsFor } from "@/lib/admin/resources";
import { can } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/session";
import { listBackups } from "@/lib/backup";
import { checkBackup, makeBackup, restore } from "../../actions";
export const metadata: Metadata = { title: "Export and backups" };

export default async function Data() {
  const user = await requirePage("data.export");
  const backups = can(user.role, "backups.manage") ? await listBackups() : null;
  const list = Object.values(RESOURCES).filter((r) => can(user.role, permissionsFor(r).read));
  return (
    <>
      <Top title="Export and backups" />
      <Panel title="Export records" id="export">
        <p className="mb-5 max-w-[68ch] text-muted">Exports include drafts and, for correspondence, private text. Keep the files somewhere safe. Subscriber addresses, contact messages and staff accounts are never included.</p>
        <p className="mb-6"><a className="btn" download href="/api/admin/export?format=json">Everything as JSON</a></p>
        <div className="scroll-x"><table className="table max-w-2xl"><tbody>{list.map((r) => <tr key={r.key}><th scope="row">{r.many}{r.read && <span className="font-normal text-muted"> (private)</span>}</th><td><a className="link" download href={`/api/admin/export?type=${r.key}&format=csv`} aria-label={`${r.many} as CSV`}>CSV</a></td><td><a className="link" download href={`/api/admin/export?type=${r.key}&format=json`} aria-label={`${r.many} as JSON`}>JSON</a></td></tr>)}</tbody></table></div>
      </Panel>
      {backups && (
        <Panel title="Database backups" id="backups">
          <p className="mb-5 max-w-[68ch] text-muted">Each backup holds the whole database. Uploaded files are backed up separately by the scheduled job. Copy backups to another device regularly: a backup on the same disk does not survive the disk.</p>
          <ActionButton action={makeBackup} label="Create a backup now" tone="" />
          {backups.length ? <ul className="rule-list mt-8">{backups.map((b) => (
            <li key={b.name} className="py-4">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{b.at.toISOString().slice(0, 16).replace("T", " ")} UTC</p><p className="hint">{b.name}, {(b.size / 1024).toLocaleString("en-US", { maximumFractionDigits: 0 })} KB</p></div><ActionButton action={checkBackup.bind(null, b.name)} label="Check integrity" /></div>
              <details className="mt-2"><summary className="link w-fit">Restore this backup</summary>
                <div className="mt-4 max-w-md"><p className="mb-4">This replaces every record with the contents of the backup. The current state is saved first, and everyone is signed out.</p>
                  <ActionForm action={restore.bind(null, b.name)} submit="Restore" tone="btn-danger" confirm="Replace the whole database with this backup?">
                    <div data-wrap><label className="label" htmlFor={`pw-${b.name}`}>Your password</label><input id={`pw-${b.name}`} type="password" name="current" className="field" autoComplete="current-password" /></div>
                    <div data-wrap className="mt-4"><label className="label" htmlFor={`c-${b.name}`}>Type RESTORE to confirm</label><input id={`c-${b.name}`} name="confirm" className="field" autoComplete="off" /></div>
                  </ActionForm></div></details>
            </li>))}</ul> : <div className="mt-6"><Empty title="No backups yet." /></div>}
        </Panel>
      )}
    </>
  );
}
