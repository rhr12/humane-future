import type { MessageDirection, MessageKind, ResponseStatus } from "@/generated/prisma/enums";
import { db } from "./db";

type Msg = { direction: MessageDirection; kind: MessageKind; occurredAt: Date };

/** Pure so it can be tested: turns a correspondence log into the published counters. */
export function summarise(messages: Msg[], openQuestions: number, totalQuestions: number) {
  const log = [...messages].sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
  const sent = log.filter((m) => m.direction === "OUTBOUND");
  const inquiries = sent.filter((m) => m.kind === "INQUIRY" || m.kind === "FOLLOW_UP");
  const automatic = log.filter((m) => m.direction === "INBOUND" && m.kind === "AUTOMATIC_REPLY");
  const substantive = log.filter((m) => m.direction === "INBOUND" && m.kind === "SUBSTANTIVE_REPLY");
  const first = inquiries[0]?.occurredAt ?? null;
  const reply = first ? substantive.find((m) => m.occurredAt >= first)?.occurredAt : undefined;

  let responseStatus: ResponseStatus = "NOT_YET_CONTACTED";
  if (substantive.length) {
    responseStatus = totalQuestions > 0 && openQuestions > 0 ? "PARTIAL_RESPONSE" : "SUBSTANTIVE_RESPONSE";
  } else if (automatic.length) responseStatus = "AUTOMATIC_ONLY";
  else if (inquiries.length) responseStatus = "NO_RESPONSE_RECEIVED";

  return {
    responseStatus,
    firstContactAt: first,
    lastContactAt: log.at(-1)?.occurredAt ?? null,
    inquiryCount: inquiries.length,
    automaticReplies: automatic.length,
    substantiveReplies: substantive.length,
    responseDays: first && reply ? Math.round((reply.getTime() - first.getTime()) / 86_400_000) : null,
  };
}

export async function recalculateMetrics(investigationId: string) {
  const [messages, questions, next] = await Promise.all([
    db().correspondence.findMany({ where: { investigationId } }),
    db().investigationQuestion.findMany({ where: { investigationId } }),
    db().followUp.findFirst({ where: { investigationId, completedAt: null }, orderBy: { dueAt: "asc" } }),
  ]);
  const open = questions.filter((q) => q.state !== "ANSWERED").length;
  await db().investigation.update({
    where: { id: investigationId },
    data: { ...summarise(messages, open, questions.length), nextFollowUpAt: next?.dueAt ?? null },
  });
}
