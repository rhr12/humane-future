import Link from "next/link";
import type { ReactNode } from "react";
import { SideNav } from "@/components/admin/client";
import { ThemeToggle } from "@/components/client";
import { Mark } from "@/components/logo";
import { can, type Permission } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/session";
import { RESOURCES } from "@/lib/admin/resources";
import { reviewQueue } from "@/lib/admin/desk";
import { db } from "@/lib/db";
import { today } from "@/lib/format";
import { logout } from "../actions";

export default async function Desk({ children }: { children: ReactNode }) {
  const user = await requirePage();
  const c = db();
  const [queue, due, unread, waiting] = await Promise.all([
    reviewQueue(),
    c.followUp.count({ where: { completedAt: null, dueAt: { lte: today() } } }),
    c.inboundMessage.count({ where: { handledAt: null } }),
    c.outboundMessage.count({ where: { state: { in: ["AWAITING_APPROVAL", "FAILED"] } } }),
  ]);
  type L = [string, string, number?];
  const link = (permission: Permission, ...l: L): L[] => (can(user.role, permission) ? [l] : []);
  const res = (...keys: string[]): L[] => keys.map((k) => [`/admin/content/${k}`, RESOURCES[k]!.many]);
  const groups: [string, L[]][] = [
    ["Work", [["/admin", "Dashboard"], ["/admin/review", "Review queue", queue.length], ...link("correspondence.read", "/admin/follow-ups", "Follow-ups", due), ...link("inbox.read", "/admin/inbox", "Inbox", unread), ...link("outbox.approve", "/admin/outbox", "Outgoing email", waiting)]],
    ["Research", [...res("brands", "companies", "products", "certifications", "investigations"), ...link("correspondence.read", "/admin/content/correspondence", "Correspondence"), ...res("evidence"), ...link("correspondence.read", "/admin/files", "Files and redaction"), ...res("criteria")]],
    ["Publishing", res("articles", "corrections", "campaigns", "petitions", "contacts", "templates", "resources", "state-policies")],
    ["System", [...link("analytics.read", "/admin/analytics", "Website analytics"), ...link("inbox.read", "/admin/subscribers", "Subscribers"), ...link("users.manage", "/admin/users", "People and permissions"), ...link("audit.read", "/admin/audit", "Audit log"), ...(can(user.role, "data.export") || can(user.role, "backups.manage") ? [["/admin/data", "Export and backups"] as L] : []), ["/admin/account", "My account"]]],
  ];
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[16.5rem_1fr]">
      <a href="#main" className="btn sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50">Skip to main content</a>
      <div className="lg:border-r lg:border-line">
        <div className="flex items-center gap-2 border-b border-line px-5 py-3 text-link">
          <Mark className="h-9 w-9" id="mark-admin" /><Link href="/admin" className="font-serif text-xl">Admin</Link>
          <span className="ml-auto text-ink"><ThemeToggle /></span>
        </div>
        <SideNav groups={groups} />
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-1 border-b border-line px-5 py-3 text-[.9688rem] md:px-10">
          <Link href="/" className="link mr-auto">View website</Link>
          <span>{user.displayName}, {user.role.toLowerCase()}</span>
          <form action={logout}><button className="link">Sign out</button></form>
        </div>
        <main id="main" tabIndex={-1} className="max-w-[78rem] px-5 py-8 outline-none md:px-10">{children}</main>
      </div>
    </div>
  );
}
