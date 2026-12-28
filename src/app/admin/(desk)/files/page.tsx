import type { Metadata } from "next";
import Link from "next/link";
import { UploadForm } from "@/components/admin/client";
import { Panel, Top } from "@/components/admin/ui";
import { DateText, Empty, Status } from "@/components/ui";
import { can } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/session";
import { db } from "@/lib/db";
export const metadata: Metadata = { title: "Files and redaction" };
const STATE = { PRIVATE: ["neutral", "Private"], REDACTION_DRAFTED: ["caution", "Redaction drafted"], APPROVED: ["ok", "Public copy approved"] } as const;

export default async function Files() {
  const user = await requirePage("correspondence.read");
  const files = await db().storedFile.findMany({ orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <>
      <Top title="Files and redaction">Originals stay private. The public copy is rebuilt from flat page images, so hidden text, comments and metadata cannot come along.</Top>
      {can(user.role, "files.write") && <div className="max-w-xl"><UploadForm /></div>}
      <Panel title="Stored files" id="stored">
        {files.length ? <div className="scroll-x"><table className="table min-w-[40rem]"><thead><tr><th>File</th><th>Pages</th><th>Uploaded</th><th>Status</th></tr></thead>
          <tbody>{files.map((f) => <tr key={f.id}><td><Link className="link" href={`/admin/files/${f.id}`}>{f.description || f.originalName}</Link></td><td className="tabular-nums">{f.pageCount}</td><td><DateText date={f.createdAt} style="medium" /></td><td><Status tone={STATE[f.redactionState][0]}>{STATE[f.redactionState][1]}</Status></td></tr>)}</tbody></table></div> : <Empty title="No files yet.">Upload a letter, record or photograph to start.</Empty>}
      </Panel>
    </>
  );
}
