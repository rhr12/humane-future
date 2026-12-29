import { cache } from "react";
import { db } from "@/lib/db";
import { isStale, today } from "@/lib/format";
import { RESOURCES, type Resource } from "./resources";
import { delegate, type Row } from "./service";

const PUBLISHABLE = Object.values(RESOURCES).filter((r) => r.publishable);
const has = (r: Resource, name: string) => r.fields.some((f) => f.name === name);

export const reviewQueue = cache(async () => {
  const rows = await Promise.all(PUBLISHABLE.map(async (r) => (await delegate(r).findMany({ where: { status: "IN_REVIEW" }, orderBy: { updatedAt: "asc" }, take: 200 })).map((row) => ({ resource: r, row }))));
  return rows.flat();
});

/** Live records whose sources are due to be checked again. */
export async function staleRecords() {
  const out: { resource: Resource; row: Row }[] = [];
  for (const r of PUBLISHABLE.filter((x) => has(x, "verifiedAt") || has(x, "lastVerifiedAt"))) {
    for (const row of await delegate(r).findMany({ where: { status: "PUBLISHED" }, take: 1000 })) {
      if (isStale((row.verifiedAt ?? row.lastVerifiedAt ?? row.aiCheckedOn) as Date | null, row.reviewDueAt as Date | null)) out.push({ resource: r, row });
    }
  }
  return out;
}

const WAIT_DAYS = 14;
/** Open investigations where our last message has had no substantive reply for two weeks. */
export async function unansweredInquiries() {
  return db().investigation.findMany({
    where: { stage: { notIn: ["CLOSED"] }, responseStatus: { in: ["NO_RESPONSE_RECEIVED", "AUTOMATIC_ONLY"] }, lastContactAt: { lt: new Date(today().getTime() - WAIT_DAYS * 86_400_000) } },
    orderBy: { lastContactAt: "asc" }, include: { company: true }, take: 50,
  });
}

export async function viewsByDay(days: number) {
  const from = new Date(today().getTime() - (days - 1) * 86_400_000);
  const rows = await db().pageView.groupBy({ by: ["day"], _sum: { views: true }, where: { day: { gte: from } } });
  const byDay = new Map(rows.map((r) => [r.day.toISOString().slice(0, 10), r._sum.views ?? 0]));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(from.getTime() + i * 86_400_000);
    return { day: d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }), value: byDay.get(d.toISOString().slice(0, 10)) ?? 0 };
  });
}
