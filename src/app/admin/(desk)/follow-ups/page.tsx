import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/client";
import { Panel, Top } from "@/components/admin/ui";
import { DateText, Empty } from "@/components/ui";
import { can } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { today } from "@/lib/format";
import { completeFollowUp } from "../../actions";
export const metadata: Metadata = { title: "Follow-ups" };

export default async function FollowUps() {
  const user = await requirePage("correspondence.read");
  const include = { investigation: { select: { id: true, title: true } } };
  const [open, done] = await Promise.all([
    db().followUp.findMany({ where: { completedAt: null }, orderBy: { dueAt: "asc" }, include }),
    db().followUp.findMany({ where: { completedAt: { not: null } }, orderBy: { completedAt: "desc" }, include, take: 15 }),
  ]);
  const write = can(user.role, "correspondence.write");
  return (
    <>
      <Top title="Follow-ups" action={write && <Link href="/admin/content/follow-ups/new" className="btn">Schedule a reminder</Link>}>Reminders for you and your colleagues. The system never contacts a company by itself.</Top>
      {open.length ? <ul className="rule-list">{open.map((f) => (
        <li key={f.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
          <div><Link href={`/admin/content/follow-ups/${f.id}`} className="link font-semibold">{f.title}</Link><p className="text-muted">{f.dueAt <= today() ? <strong className="text-alert">Due </strong> : "Due "}<DateText date={f.dueAt} />{f.investigation && <>, <Link className="link" href={`/admin/content/investigations/${f.investigation.id}`}>{f.investigation.title}</Link></>}</p></div>
          {write && <ActionButton action={completeFollowUp.bind(null, f.id)} label="Mark complete" />}
        </li>))}</ul> : <Empty title="No reminders are scheduled." />}
      {done.length > 0 && <Panel title="Recently completed" id="done"><ul className="rule-list">{done.map((f) => <li key={f.id} className="py-3">{f.title} <span className="text-muted"><DateText date={f.completedAt} style="medium" /></span></li>)}</ul></Panel>}
    </>
  );
}
