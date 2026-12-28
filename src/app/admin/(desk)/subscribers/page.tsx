import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/client";
import { Top } from "@/components/admin/ui";
import { DateText, Empty } from "@/components/ui";
import { requirePage } from "@/lib/auth/session";
import { decrypt } from "@/lib/crypto";
import { db } from "@/lib/db";
import { plural } from "@/lib/format";
import { deleteSubscriber } from "../../actions";
export const metadata: Metadata = { title: "Subscribers" };
const open = (s: string) => { try { return decrypt(s); } catch { return "(could not be decrypted)"; } };

export default async function Subscribers() {
  await requirePage("inbox.read");
  const [confirmed, pending] = await Promise.all([db().subscriber.findMany({ where: { state: "CONFIRMED" }, orderBy: { confirmedAt: "desc" }, take: 1000 }), db().subscriber.count({ where: { state: "PENDING" } })]);
  return (
    <>
      <Top title="Subscribers">{plural(confirmed.length, "confirmed subscriber")}. {pending} waiting to confirm. Unconfirmed addresses are deleted after 30 days. The platform does not send bulk email.</Top>
      {confirmed.length ? <ul className="rule-list">{confirmed.map((s) => <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span>{open(s.emailEncrypted)} <span className="text-muted">since <DateText date={s.confirmedAt} style="medium" /></span></span><ActionButton action={deleteSubscriber.bind(null, s.id)} label="Delete" tone="btn-danger" confirm="Delete this address?" /></li>)}</ul> : <Empty title="No confirmed subscribers yet." />}
    </>
  );
}
