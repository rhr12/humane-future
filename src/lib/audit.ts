import { db } from "./db";

type Actor = { id: string; username: string } | null;

/** Summaries must never contain message bodies, email addresses or secrets. */
export async function audit(
  actor: Actor,
  action: string,
  target?: { type: string; id?: string | null },
  summary?: string,
) {
  await db().auditLog.create({
    data: {
      actorId: actor?.id,
      actorName: actor?.username ?? "system",
      action,
      entityType: target?.type,
      entityId: target?.id,
      summary: summary?.slice(0, 500),
    },
  });
}
