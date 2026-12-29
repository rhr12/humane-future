import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/client";
import { Top } from "@/components/admin/ui";
import { DateText, Empty } from "@/components/ui";
import { requirePage } from "@/lib/auth/session";
import { decrypt } from "@/lib/crypto";
import { db } from "@/lib/db";
import { deleteInbound, toggleHandled } from "../../actions";
export const metadata: Metadata = { title: "Inbox" };

function open(sealed: string) {
  try { return JSON.parse(decrypt(sealed)) as { email?: string; message: string }; } catch { return { message: "This message could not be decrypted. The application secret may have changed since it was received." }; }
}

export default async function Inbox() {
  await requirePage("inbox.read");
  const rows = await db().inboundMessage.findMany({ orderBy: [{ handledAt: { sort: "asc", nulls: "first" } }, { createdAt: "desc" }], take: 200 });
  return (
    <>
      <Top title="Inbox">Brand requests, and messages from the contact form. They are encrypted in the database, and handled messages are deleted after 12 months.</Top>
      {rows.length ? <ul className="rule-list">{rows.map((m) => {
        const { email, message } = open(m.contentEncrypted);
        return (
          <li key={m.id} className={`py-6 ${m.handledAt ? "text-muted" : ""}`}>
            <h2 className="font-sans text-[1.0625rem] font-semibold tracking-normal">{m.topic}</h2>
            <p className="hint"><DateText date={m.createdAt} />{m.handledAt && ", handled"}</p>
            <p className="mt-3 max-w-[70ch] whitespace-pre-wrap break-words">{message}</p>
            <div className="mt-4 flex flex-wrap items-start gap-3">
              {email && <a className="btn btn-quiet btn-sm" href={`mailto:${encodeURIComponent(email)}`}>Reply to {email}</a>}
              <ActionButton action={toggleHandled.bind(null, m.id, !m.handledAt)} label={m.handledAt ? "Reopen" : "Mark handled"} />
              <ActionButton action={deleteInbound.bind(null, m.id)} label="Delete" tone="btn-danger" confirm="Delete this message permanently?" />
            </div>
          </li>);
      })}</ul> : <Empty title="No messages." />}
    </>
  );
}
