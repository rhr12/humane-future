import Link from "next/link";
import type { ReactNode } from "react";
import { DayChart } from "@/components/admin/client";
import { Bars, Panel, PubStatus, Top } from "@/components/admin/ui";
import { DateText, DemoTag, Status } from "@/components/ui";
import { can } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/session";
import { reviewQueue, staleRecords, unansweredInquiries, viewsByDay } from "@/lib/admin/desk";
import { db } from "@/lib/db";
import { formatNumber, one, today, type Params } from "@/lib/format";
import { CLASSIFICATION, RESPONSE, STAGE } from "@/lib/labels";

function Todo({ title, count, href, none, children }: { title: string; count: number; href?: string; none: string; children?: ReactNode }) {
  return (
    <section>
      <h3 className="font-sans text-[1.0625rem] font-semibold tracking-normal">{href ? <Link href={href} className="link">{title}</Link> : title}{count > 0 && <span className="ml-2 tabular-nums text-muted">{count}</span>}</h3>
      {count ? <ul className="rule-list mt-2">{children}</ul> : <p className="mt-1 text-muted">{none}</p>}
    </section>
  );
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await requirePage();
  const denied = one(await searchParams, "denied");
  const c = db();
  const priv = can(user.role, "correspondence.read");
  const published = { status: "PUBLISHED" as const };
  const [brands, classes, investigations, sources, articles, queue, stale, waiting, followUps, inbox, outbox, views, messages] = await Promise.all([
    c.brand.count({ where: published }), c.brand.groupBy({ by: ["classification"], _count: true, where: published }), c.investigation.findMany({ orderBy: { updatedAt: "desc" }, include: { company: true, questions: true } }),
    c.evidence.count({ where: published }), c.article.count({ where: published }), reviewQueue(), staleRecords(), unansweredInquiries(),
    c.followUp.findMany({ where: { completedAt: null }, orderBy: { dueAt: "asc" }, take: 6, include: { investigation: true } }),
    c.inboundMessage.count({ where: { handledAt: null } }), c.outboundMessage.count({ where: { state: { in: ["AWAITING_APPROVAL", "FAILED"] } } }), viewsByDay(30), c.correspondence.groupBy({ by: ["direction"], _count: true }),
  ]);
  const total = views.reduce((n, d) => n + d.value, 0);
  const sent = messages.find((m) => m.direction === "OUTBOUND")?._count ?? 0;
  const got = messages.find((m) => m.direction === "INBOUND")?._count ?? 0;
  const stats: [string, number, string][] = [
    ["Published brands", brands, "/admin/content/brands?status=PUBLISHED"], ["Investigations", investigations.length, "/admin/content/investigations"], ["Published sources", sources, "/admin/content/evidence?status=PUBLISHED"], ["Published articles", articles, "/admin/content/articles?status=PUBLISHED"], ["Page views, 30 days", total, "/admin/analytics"],
  ];
  const byClass = (Object.keys(CLASSIFICATION) as (keyof typeof CLASSIFICATION)[]).map((k) => ({ key: k, label: CLASSIFICATION[k].label, value: classes.find((x) => x.classification === k)?._count ?? 0 }));
  const byResponse = (Object.keys(RESPONSE) as (keyof typeof RESPONSE)[]).map((k) => ({ label: RESPONSE[k].label, value: investigations.filter((i) => i.responseStatus === k).length }));

  return (
    <>
      <Top title="Dashboard" />
      {denied && <p role="alert" className="mb-6 font-semibold text-alert">Your role does not include that page. An administrator can change this.</p>}
      <dl className="grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-5">
        {stats.map(([label, n, href]) => <div key={label} className="flex flex-col-reverse justify-end"><dt><Link href={href} className="link text-[.9688rem]">{label}</Link></dt><dd className="font-serif text-4xl">{formatNumber(n)}</dd></div>)}
      </dl>

      <Panel title="Needs attention" id="attention">
        <div className="grid gap-x-12 gap-y-9 lg:grid-cols-2">
          <Todo title="Awaiting review" count={queue.length} href="/admin/review" none="Nothing is waiting for approval.">
            {queue.slice(0, 5).map(({ resource, row }) => <li key={row.id} className="py-2"><Link className="link" href={`/admin/content/${resource.key}/${row.id}`}>{String(row[resource.title])}</Link> <span className="text-muted">{resource.one}</span></li>)}
          </Todo>
          {priv && <Todo title="Follow-ups" count={followUps.length} href="/admin/follow-ups" none="No reminders are scheduled.">
            {followUps.map((f) => <li key={f.id} className="flex justify-between gap-4 py-2"><span>{f.title}{f.investigation && <span className="text-muted"> {f.investigation.title}</span>}</span><span className={`whitespace-nowrap ${f.dueAt <= today() ? "font-semibold text-alert" : "text-muted"}`}>{f.dueAt <= today() ? "Due " : ""}<DateText date={f.dueAt} style="medium" /></span></li>)}
          </Todo>}
          <Todo title="Unanswered inquiries" count={waiting.length} none="No inquiry has gone two weeks without a reply.">
            {waiting.slice(0, 5).map((i) => <li key={i.id} className="py-2"><Link className="link" href={`/admin/content/investigations/${i.id}`}>{i.title}</Link> <span className="text-muted">last contact <DateText date={i.lastContactAt} style="medium" /></span></li>)}
          </Todo>
          <Todo title="Due to be verified again" count={stale.length} none="Every live record was checked recently.">
            {stale.slice(0, 5).map(({ resource, row }) => <li key={row.id} className="py-2"><Link className="link" href={`/admin/content/${resource.key}/${row.id}`}>{String(row[resource.title])}</Link> <span className="text-muted">{resource.one}</span></li>)}
          </Todo>
          {can(user.role, "inbox.read") && <p><Link className="link" href="/admin/inbox">{inbox ? `${inbox} unread in the inbox` : "Inbox is clear"}</Link></p>}
          {can(user.role, "outbox.approve") && <p><Link className="link" href="/admin/outbox">{outbox ? `${outbox} outgoing ${outbox === 1 ? "email needs" : "emails need"} approval` : "No outgoing email is waiting"}</Link></p>}
        </div>
      </Panel>

      <div className="grid gap-x-12 lg:grid-cols-2">
        <Panel title="Published brands by classification" id="by-class"><Bars rows={byClass} href={(k) => `/brands?classification=${k}`} /></Panel>
        <Panel title="Investigations by company response" id="by-response"><Bars rows={byResponse} />{priv && <p className="mt-4 text-muted">{sent} messages sent and {got} received. An unanswered message is not evidence of wrongdoing.</p>}</Panel>
      </div>
      <Panel title="Page views in the last 30 days" id="views"><DayChart data={views} unit="page views" /></Panel>

      <Panel title="Investigation summaries" id="summaries">
        <div className="scroll-x"><table className="table min-w-[52rem]">
          <thead><tr><th>Investigation</th><th>Stage</th><th>Response</th><th>Questions answered</th><th>Last contact</th><th>Page</th></tr></thead>
          <tbody>{investigations.slice(0, 12).map((i) => (
            <tr key={i.id}>
              <td><Link className="link" href={`/admin/content/investigations/${i.id}`}>{i.title}</Link> <DemoTag show={i.isDemo} /></td>
              <td>{STAGE[i.stage]}</td><td><Status tone={RESPONSE[i.responseStatus].tone}>{RESPONSE[i.responseStatus].label}</Status></td>
              <td className="tabular-nums">{i.questions.filter((q) => q.state === "ANSWERED").length} of {i.questions.length}</td><td><DateText date={i.lastContactAt} style="medium" /></td><td><PubStatus status={i.status} /></td>
            </tr>))}</tbody>
        </table></div>
      </Panel>
    </>
  );
}
