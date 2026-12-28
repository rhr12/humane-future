import { audit } from "./audit";
import { db } from "./db";
import { IDLE_MINUTES } from "./auth/session-limits";

const DAY = 86_400_000;
/** Keeps the promises made on the privacy page. */
export async function tidy(now = new Date()) {
  const ago = (days: number) => new Date(now.getTime() - days * DAY);
  const c = db();
  const [subscribers, inbox, outbox, sessions] = await Promise.all([
    c.subscriber.deleteMany({ where: { state: "PENDING", createdAt: { lt: ago(30) } } }),
    c.inboundMessage.deleteMany({ where: { handledAt: { lt: ago(365) } } }),
    c.outboundMessage.deleteMany({ where: { state: { in: ["SENT", "REJECTED", "APPROVED"] }, createdAt: { lt: ago(30) } } }),
    c.session.deleteMany({ where: { OR: [{ expiresAt: { lt: now } }, { lastSeenAt: { lt: new Date(now.getTime() - IDLE_MINUTES * 60_000) } }] } }),
    c.rateLimit.deleteMany({ where: { expiresAt: { lt: now } } }),
  ]);
  const summary = `${subscribers.count} unconfirmed addresses, ${inbox.count} handled messages, ${outbox.count} old emails and ${sessions.count} ended sessions deleted`;
  if (subscribers.count + inbox.count + outbox.count) await audit(null, "maintenance.tidy", undefined, summary);
  return summary;
}
