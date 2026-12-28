import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/client";
import { Panel, Top } from "@/components/admin/ui";
import { CopyButton } from "@/components/client";
import { DateText, Empty } from "@/components/ui";
import { requirePage } from "@/lib/auth/session";
import { decrypt } from "@/lib/crypto";
import { db } from "@/lib/db";
import { mailReady } from "@/lib/mail";
import { decideOutbound } from "../../actions";
export const metadata: Metadata = { title: "Outgoing email" };
const open = (s: string) => { try { return decrypt(s); } catch { return "(could not be decrypted)"; } };

export default async function Outbox() {
  await requirePage("outbox.approve");
  const [waiting, past] = await Promise.all([
    db().outboundMessage.findMany({ where: { state: { in: ["AWAITING_APPROVAL", "FAILED"] } }, orderBy: { createdAt: "asc" }, take: 100 }),
    db().outboundMessage.findMany({ where: { state: { in: ["APPROVED", "SENT", "REJECTED"] } }, orderBy: { createdAt: "desc" }, take: 30 }),
  ]);
  const ready = mailReady();
  return (
    <>
      <Top title="Outgoing email">Nothing is sent until a person approves it, one message at a time. {!ready && "This server has no outgoing mail account, so copy each message into your own mail program and then mark it as sent."}</Top>
      {waiting.length ? <ul className="rule-list">{waiting.map((m) => {
        const to = open(m.recipientEncrypted), body = open(m.bodyEncrypted);
        return (
          <li key={m.id} className="py-6">
            <h2 className="font-sans text-[1.0625rem] font-semibold tracking-normal">{m.subject}</h2>
            <p className="hint">{m.purpose}, to {to}, <DateText date={m.createdAt} style="medium" /></p>
            {m.error && <p className="mt-2 font-semibold text-alert">{m.error}</p>}
            <details className="mt-3"><summary className="link w-fit">Read the message</summary><div className="mt-3 max-w-[70ch] whitespace-pre-wrap break-words border-y border-line py-4">{body}</div></details>
            <div className="mt-4 flex flex-wrap items-start gap-3">
              {ready ? <ActionButton action={decideOutbound.bind(null, m.id, "send")} label="Approve and send" tone="" confirm={`Send this email to ${to}?`} /> : <><CopyButton text={to} label="Copy address" /><CopyButton text={body} label="Copy message" /></>}
              <ActionButton action={decideOutbound.bind(null, m.id, "sent-by-hand")} label="I sent this myself" />
              <ActionButton action={decideOutbound.bind(null, m.id, "reject")} label="Reject" tone="btn-danger" />
            </div>
          </li>);
      })}</ul> : <Empty title="No email is waiting for approval." />}
      {past.length > 0 && <Panel title="Recent decisions" id="past"><ul className="rule-list">{past.map((m) => <li key={m.id} className="py-3">{m.subject} <span className="text-muted">{m.state === "APPROVED" ? "approved, delivery not confirmed" : m.state.toLowerCase()}{m.approvedBy && ` by ${m.approvedBy}`}, <DateText date={m.sentAt ?? m.createdAt} style="medium" /></span></li>)}</ul></Panel>}
    </>
  );
}
