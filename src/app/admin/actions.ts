"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Role } from "@/generated/prisma/enums";
import { act, Problem, type ActionState } from "@/lib/admin/act";
import { approveOpened } from "@/lib/admin/check";
import { getResource } from "@/lib/admin/resources";
import { approveAiChecked, recheckEvidence, remove, save, transition } from "@/lib/admin/service";
import { audit } from "@/lib/audit";
import { currentUser, endSession, startSession } from "@/lib/auth/session";
import { newTotpSecret, verifyTotp } from "@/lib/auth/totp";
import { createBackup, restoreBackup, verifyBackup } from "@/lib/backup";
import { decrypt, encrypt, hashPassword, verifyPassword } from "@/lib/crypto";
import { db } from "@/lib/db";
import { publicCopy, storageName, type Box } from "@/lib/documents";
import { env } from "@/lib/env";
import { today } from "@/lib/format";
import { mailReady, sendMail } from "@/lib/mail";
import { recalculateMetrics } from "@/lib/metrics";
import { allow, callerKey } from "@/lib/rate-limit";
import { findSensitive } from "@/lib/redaction";
import { readStored, removeStored, writeStored } from "@/lib/storage";
import { sha256 } from "@/lib/crypto";
import { slugify } from "@/lib/admin/parse";

type S = ActionState;
const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);

/* ── Signing in ─────────────────────────────────────────────────────────── */
const LOCK_AFTER = 8;
const LOCK_MINUTES = 15;
let decoy: Promise<string> | undefined;

export async function login(_: S, form: FormData): Promise<S> {
  if (!env.adminEnabled) return { message: "Not available." };
  const username = str(form, "username", 60).toLowerCase();
  const password = String(form.get("password") ?? "").slice(0, 300);
  const code = str(form, "code", 12).replace(/\s/g, "");
  const wrong: S = { message: "That username, password or code is not right." };
  if (!(await allow(db(), `login:${await callerKey()}`, 30, 900))) return { message: "Too many attempts. Please wait 15 minutes." };

  const user = await db().user.findUnique({ where: { username } });
  // Spend the same time on unknown usernames, so timing does not reveal which exist.
  const passwordOk = await verifyPassword(password, user?.passwordHash ?? (await (decoy ??= hashPassword(randomBytes(16).toString("hex")))));
  if (!user || !user.active) return wrong;
  if (user.lockedUntil && user.lockedUntil > new Date()) return { message: "Too many attempts. Please wait 15 minutes." };

  const fail = async (action: string) => {
    const { failedLogins } = await db().user.update({ where: { id: user.id }, data: { failedLogins: { increment: 1 } } });
    if (failedLogins >= LOCK_AFTER) await db().user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } });
    await audit(user, action);
  };
  if (!passwordOk) {
    await fail("login.failed");
    return wrong;
  }
  if (user.totpEnabled && user.totpSecret) {
    if (!code) return { needsCode: true, message: "Enter the six-digit code from your authenticator app." };
    const step = verifyTotp(decrypt(user.totpSecret, "staff"), code, user.totpLastStep);
    // The conditional update makes each code single-use even if two requests race.
    const used = step !== null && (await db().user.updateMany({ where: { id: user.id, totpLastStep: { lt: step } }, data: { totpLastStep: step } })).count === 1;
    if (!used) {
      await fail("login.code_failed");
      return { ...wrong, needsCode: true };
    }
  }
  await db().user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await startSession(user.id);
  await audit(user, "login.success");
  redirect("/admin");
}

export async function logout() {
  const user = await currentUser();
  await endSession();
  if (user) await audit(user, "logout");
  redirect("/admin/login");
}

/* ── Own account ────────────────────────────────────────────────────────── */
function passwordProblem(password: string, username: string) {
  if (password.length < 14) return "Use at least 14 characters. A few unrelated words work well.";
  if (password.length > 200) return "Use 200 characters or fewer.";
  if (password.toLowerCase().includes(username) || /^(.)\1+$/.test(password)) return "Choose something harder to guess.";
}

async function confirmPassword(userId: string, password: string) {
  if (!(await allow(db(), `reauth:${userId}`, 10, 900))) throw new Problem("Too many attempts. Please wait 15 minutes.");
  const user = await db().user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await verifyPassword(password, user.passwordHash))) throw new Problem("Your current password is not right.");
  return user;
}

export async function changePassword(_: S, form: FormData): Promise<S> {
  return act("content.read", async (me) => {
    const next = String(form.get("next") ?? "");
    const problem = passwordProblem(next, me.username);
    if (problem) return { errors: { next: problem } };
    if (next !== String(form.get("again") ?? "")) return { errors: { again: "The two passwords do not match." } };
    await confirmPassword(me.id, String(form.get("current") ?? ""));
    await db().user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(next) } });
    await db().session.deleteMany({ where: { userId: me.id, NOT: { id: me.sessionId } } });
    await audit(me, "account.password_changed");
    return "Password changed. Your other devices have been signed out.";
  });
}

export async function beginTotp(_: S, form: FormData): Promise<S> {
  return act("content.read", async (me) => {
    const user = await confirmPassword(me.id, String(form.get("current") ?? ""));
    if (user.totpEnabled) throw new Problem("Two-step sign-in is already on.");
    await db().user.update({ where: { id: me.id }, data: { totpSecret: encrypt(newTotpSecret(), "staff"), totpLastStep: 0 } });
  });
}

export async function finishTotp(_: S, form: FormData): Promise<S> {
  return act("content.read", async (me) => {
    if (!(await allow(db(), `totp:${me.id}`, 10, 900))) throw new Problem("Too many attempts. Please wait 15 minutes.");
    const user = await db().user.findUniqueOrThrow({ where: { id: me.id } });
    const step = user.totpSecret && !user.totpEnabled ? verifyTotp(decrypt(user.totpSecret, "staff"), str(form, "code").replace(/\s/g, "")) : null;
    if (step === null) return { errors: { code: "That code did not match. Wait for the next one and try again." } };
    await db().user.update({ where: { id: me.id }, data: { totpEnabled: true, totpLastStep: step } });
    await audit(me, "account.two_step_on");
    return "Two-step sign-in is on.";
  });
}

export async function stopTotp(_: S, form: FormData): Promise<S> {
  return act("content.read", async (me) => {
    await confirmPassword(me.id, String(form.get("current") ?? ""));
    await db().user.update({ where: { id: me.id }, data: { totpEnabled: false, totpSecret: null, totpLastStep: 0 } });
    await audit(me, "account.two_step_off");
    return "Two-step sign-in is off.";
  });
}

export async function endOtherSessions(): Promise<S> {
  return act("content.read", async (me) => {
    const { count } = await db().session.deleteMany({ where: { userId: me.id, NOT: { id: me.sessionId } } });
    await audit(me, "account.sessions_ended");
    return count ? "Your other devices have been signed out." : "No other devices were signed in.";
  });
}

/* ── Records ────────────────────────────────────────────────────────────── */
/** Safe local destination after saving a child record. */
const back = (form: FormData) => {
  const to = str(form, "back", 300);
  return /^\/admin\/[\w/?=&#-]*$/.test(to) ? to : null;
};

export async function saveRecord(key: string, id: string | null, _: S, form: FormData): Promise<S> {
  return act("content.read", async (me) => {
    const result = await save(me, key, id, form);
    if (!result.id || result.errors) return { message: result.message, errors: result.errors };
    if (result.message) return { message: result.message };
    if (!id) redirect(back(form) ?? `/admin/content/${key}/${result.id}`);
    return "Saved.";
  });
}

export async function deleteRecord(key: string, id: string, _: S, form: FormData): Promise<S> {
  return act("content.read", async (me) => {
    const warning = await remove(me, key, id);
    if (warning) return { message: `Deleted. ${warning}` };
    redirect(back(form) ?? `/admin/content/${getResource(key)?.key ?? ""}`);
  });
}

export async function moveRecord(key: string, id: string, step: string, _: S, form: FormData): Promise<S> {
  return act("content.write", async (me) => {
    if (step === "approve" && form.get("checked") !== "on") return { errors: { checked: "Confirm that you checked the sources yourself." } };
    const result = await transition(me, key, id, step, str(form, "comment", 1000));
    return result.message ? { message: result.message } : { ok: true };
  });
}

export async function approveChecked(): Promise<S> {
  return act("content.publish", async (me) => {
    const { approved, problems } = await approveAiChecked(me);
    const done = `${approved} approved. They reach the public site with the next release.`;
    return problems.length ? { message: `${done} Not approved: ${problems.join(" ")}` } : done;
  });
}

export async function approveSources(key: string, id: string, seen: string, after: string): Promise<S> {
  return act("content.publish", async (me) => {
    const result = await approveOpened(me, key, id, seen);
    if (result.message) return { message: result.message };
    revalidatePath("/", "layout");
    // The address changes each time, so the next record opens at the top.
    redirect(`/admin/check?${new URLSearchParams({ ...(after && { after }), done: id })}`);
  });
}

export async function addNote(type: string, id: string, _: S, form: FormData): Promise<S> {
  return act("correspondence.write", async (me) => {
    const body = str(form, "body", 5000);
    if (!body || !(getResource(type) || type === "files")) return { errors: { body: "Write a note first." } };
    await db().internalNote.create({ data: { entityType: type, entityId: id, body, authorId: me.id } });
    return "Note added.";
  });
}

export async function deleteNote(id: string): Promise<S> {
  return act("correspondence.write", async (me) => {
    const { count } = await db().internalNote.deleteMany({ where: { id, ...(me.role !== "ADMIN" && { authorId: me.id }) } });
    if (!count) throw new Problem("Only the author or an administrator can delete a note.");
  });
}

export async function completeFollowUp(id: string): Promise<S> {
  return act("correspondence.write", async (me) => {
    const row = await db().followUp.update({ where: { id }, data: { completedAt: today() } });
    if (row.investigationId) await recalculateMetrics(row.investigationId);
    await audit(me, "followup.complete", { type: "follow-ups", id });
  });
}

/* ── Redacting messages ─────────────────────────────────────────────────── */
export async function saveRedaction(id: string, _: S, form: FormData): Promise<S> {
  return act("correspondence.write", async (me) => {
    const redactedSubject = str(form, "subject", 300);
    const redactedBody = str(form, "body", 20_000).replace(/\r\n/g, "\n");
    if (!redactedSubject || !redactedBody) throw new Problem("The public version needs a subject and text.");
    const { count } = await db().correspondence.updateMany({ where: { id, NOT: { redactionState: "APPROVED" } }, data: { redactedSubject, redactedBody, redactionState: "REDACTION_DRAFTED" } });
    if (!count) throw new Problem("This message is already published. Withdraw it before editing.");
    await audit(me, "redaction.draft", { type: "correspondence", id });
    return "Draft saved. It is still private.";
  });
}

export async function approveRedaction(id: string, _: S, form: FormData): Promise<S> {
  return act("redaction.approve", async (me) => {
    const m = await db().correspondence.findUniqueOrThrow({ where: { id } });
    if (m.redactionState !== "REDACTION_DRAFTED" || !m.redactedBody || !m.redactedSubject) throw new Problem("Save a redacted draft first.");
    // Approve exactly what the reviewer saw, not a draft someone saved a moment later.
    if (str(form, "version") !== m.updatedAt.toISOString()) throw new Problem("The draft changed since you opened it. Reload and read it again.");
    const text = `${m.redactedSubject}\n${m.redactedBody}`;
    const left = findSensitive(text).map((x) => `${x.label} “${x.text}”`);
    for (const word of (m.counterpart ?? "").match(/[\p{L}'’-]{3,}/gu) ?? []) if (new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, "iu").test(text)) left.push(`contact detail “${word}”`);
    if (left.length && form.get("checked") !== "on") return { errors: { checked: `Still in the text: ${[...new Set(left)].slice(0, 8).join("; ")}. Redact these, or tick the box if each is safe to publish.` } };
    await db().$transaction(async (tx) => {
      const pub = await tx.publicCorrespondence.create({ data: { investigationId: m.investigationId, direction: m.direction, kind: m.kind, occurredAt: m.occurredAt, subject: m.redactedSubject!, body: m.redactedBody! } });
      const { count } = await tx.correspondence.updateMany({ where: { id, updatedAt: m.updatedAt }, data: { redactionState: "APPROVED", publicMessageId: pub.id } });
      if (!count) throw new Problem("The draft changed since you opened it. Reload and read it again.");
    });
    await audit(me, "redaction.approve", { type: "correspondence", id }, left.length ? "Approved after confirming flagged text" : undefined);
    return "Approved. The redacted copy appears on the investigation page once the investigation is published.";
  });
}

export async function withdrawRedaction(id: string): Promise<S> {
  return act("redaction.approve", async (me) => {
    const m = await db().correspondence.findUniqueOrThrow({ where: { id } });
    if (m.publicMessageId) await db().publicCorrespondence.deleteMany({ where: { id: m.publicMessageId } });
    await db().correspondence.update({ where: { id }, data: { redactionState: "REDACTION_DRAFTED", publicMessageId: null } });
    await audit(me, "redaction.withdraw", { type: "correspondence", id });
    return "Withdrawn from the public site.";
  });
}

/* ── Files ──────────────────────────────────────────────────────────────── */
const boxesSchema = z.array(z.object({ page: z.int().min(1).max(60), x: z.number().min(0).max(1), y: z.number().min(0).max(1), w: z.number().gt(0).max(1), h: z.number().gt(0).max(1) })).max(500);
const parseBoxes = (form: FormData): Box[] => {
  const raw = String(form.get("boxes") ?? "[]");
  if (raw.length > 100_000) throw new Problem("Too many boxes.");
  const parsed = boxesSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) throw new Problem("The redaction boxes could not be read.");
  return parsed.data;
};

export async function saveFile(id: string, _: S, form: FormData): Promise<S> {
  return act("files.write", async (me) => {
    const { count } = await db().storedFile.updateMany({ where: { id, NOT: { redactionState: "APPROVED" } }, data: { redactions: parseBoxes(form), description: str(form, "description", 300) || null, redactionState: "REDACTION_DRAFTED" } });
    if (!count) throw new Problem("This file is already published. Withdraw it before editing.");
    await audit(me, "file.redaction_draft", { type: "files", id });
    return "Draft saved. The file is still private.";
  });
}

export async function approveFile(id: string, _: S, form: FormData): Promise<S> {
  return act("redaction.approve", async (me) => {
    if (form.get("checked") !== "on") return { errors: { checked: "Confirm that you looked at every page." } };
    const file = await db().storedFile.findUniqueOrThrow({ where: { id } });
    if (file.redactionState !== "REDACTION_DRAFTED") throw new Problem("Save the redactions first.");
    if (str(form, "version") !== file.updatedAt.toISOString()) throw new Problem("The redactions changed since you opened them. Reload and check again.");
    if (!file.description) throw new Problem("Add a public description first.");
    const base = file.storageName.replace(/\.\w+$/, "");
    const pages = await Promise.all(Array.from({ length: file.pageCount }, (_, i) => readStored("private", `${base}-p${i + 1}.png`)));
    const copy = await publicCopy(pages, file.redactions as Box[], file.mimeType === "application/pdf");
    const name = storageName(copy.ext);
    await writeStored("public", name, copy.data);
    try {
      await db().$transaction(async (tx) => {
        const pub = await tx.publicFile.create({ data: { storageName: name, filename: `${slugify(file.description!).slice(0, 60) || "document"}.${copy.ext}`, mimeType: copy.mime, sizeBytes: copy.data.length, sha256: sha256(copy.data), description: file.description! } });
        const { count } = await tx.storedFile.updateMany({ where: { id, updatedAt: file.updatedAt }, data: { redactionState: "APPROVED", publicFileId: pub.id } });
        if (!count) throw new Problem("The redactions changed since you opened them. Reload and check again.");
      });
    } catch (error) {
      await removeStored("public", name);
      throw error;
    }
    await audit(me, "file.approve", { type: "files", id });
    return "Approved. Attach it to a source in the evidence library to publish it.";
  });
}

async function takeDown(me: Parameters<typeof recheckEvidence>[0], publicFileId: string) {
  const pub = await db().publicFile.findUnique({ where: { id: publicFileId }, include: { evidence: { select: { id: true } } } });
  if (!pub) return;
  await db().publicFile.delete({ where: { id: pub.id } });
  await removeStored("public", pub.storageName);
  return recheckEvidence(me, pub.evidence.map((e) => e.id));
}

export async function withdrawFile(id: string): Promise<S> {
  return act("redaction.approve", async (me) => {
    const file = await db().storedFile.findUniqueOrThrow({ where: { id } });
    const warning = file.publicFileId ? await takeDown(me, file.publicFileId) : undefined;
    await db().storedFile.update({ where: { id }, data: { redactionState: "REDACTION_DRAFTED", publicFileId: null } });
    await audit(me, "file.withdraw", { type: "files", id });
    return `The public copy has been deleted. ${warning ?? ""}`.trim();
  });
}

export async function deleteFile(id: string): Promise<S> {
  return act("redaction.approve", async (me) => {
    const file = await db().storedFile.findUniqueOrThrow({ where: { id } });
    if (file.publicFileId) await takeDown(me, file.publicFileId);
    await db().storedFile.delete({ where: { id } });
    const base = file.storageName.replace(/\.\w+$/, "");
    await removeStored("private", file.storageName);
    for (let i = 1; i <= file.pageCount; i++) await removeStored("private", `${base}-p${i}.png`);
    await audit(me, "file.delete", { type: "files", id });
    redirect("/admin/files");
  });
}

/* ── Inbox, outbox, subscribers ─────────────────────────────────────────── */
export async function toggleHandled(id: string, handled: boolean): Promise<S> {
  return act("inbox.read", async (me) => {
    await db().inboundMessage.update({ where: { id }, data: { handledAt: handled ? new Date() : null } });
    await audit(me, handled ? "inbox.handled" : "inbox.reopened", { type: "inbox", id });
  });
}
export async function deleteInbound(id: string): Promise<S> {
  return act("inbox.read", async (me) => {
    await db().inboundMessage.deleteMany({ where: { id } });
    await audit(me, "inbox.delete", { type: "inbox", id });
  });
}

export async function decideOutbound(id: string, decision: "send" | "sent-by-hand" | "reject"): Promise<S> {
  return act("outbox.approve", async (me) => {
    const from = { in: ["AWAITING_APPROVAL" as const, "FAILED" as const] };
    if (decision !== "send") {
      if (decision !== "reject" && decision !== "sent-by-hand") throw new Problem("Unknown decision.");
      const { count } = await db().outboundMessage.updateMany({ where: { id, state: from }, data: decision === "reject" ? { state: "REJECTED", approvedBy: me.username } : { state: "SENT", sentAt: new Date(), approvedBy: me.username } });
      if (!count) throw new Problem("This message was already dealt with.");
      await audit(me, `outbox.${decision}`, { type: "outbox", id });
      return;
    }
    if (!mailReady()) throw new Problem("Outgoing email is not set up on this server.");
    // Claim it first so two approvals cannot send it twice.
    const { count } = await db().outboundMessage.updateMany({ where: { id, state: from }, data: { state: "APPROVED", approvedBy: me.username, error: null } });
    if (!count) throw new Problem("This message was already dealt with.");
    await audit(me, "outbox.approve", { type: "outbox", id });
    const m = await db().outboundMessage.findUniqueOrThrow({ where: { id } });
    try {
      await sendMail(decrypt(m.recipientEncrypted), m.subject, decrypt(m.bodyEncrypted));
      await db().outboundMessage.update({ where: { id }, data: { state: "SENT", sentAt: new Date() } });
      return "Sent.";
    } catch (error) {
      const code = (error as { code?: string }).code ?? "unknown error";
      await db().outboundMessage.update({ where: { id }, data: { state: "FAILED", error: `The mail server refused it (${code}).` } });
      throw new Problem(`The mail server did not accept the message (${code}).`);
    }
  });
}

export async function deleteSubscriber(id: string): Promise<S> {
  return act("inbox.read", async (me) => {
    await db().subscriber.deleteMany({ where: { id } });
    await audit(me, "subscriber.delete", { type: "subscribers", id });
  });
}

/* ── Staff accounts ─────────────────────────────────────────────────────── */
const ROLES: Role[] = ["ADMIN", "EDITOR", "RESEARCHER", "VIEWER"];
const roleOf = (form: FormData) => {
  const role = str(form, "role") as Role;
  if (!ROLES.includes(role)) throw new Problem("Choose a role.");
  return role;
};
const temporaryPassword = () => randomBytes(15).toString("base64url").replace(/(.{5})(?=.)/g, "$1-");

export async function createUser(_: S, form: FormData): Promise<S> {
  return act("users.manage", async (me) => {
    const username = str(form, "username", 40).toLowerCase();
    if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username)) return { errors: { username: "Use 3 to 40 letters, numbers, dots or hyphens. An email address is not needed." } };
    const displayName = str(form, "displayName", 60) || username;
    if (await db().user.findUnique({ where: { username } })) return { errors: { username: "That username is taken." } };
    const secret = temporaryPassword();
    const user = await db().user.create({ data: { username, displayName, role: roleOf(form), passwordHash: await hashPassword(secret) } });
    await audit(me, "user.create", { type: "users", id: user.id }, `${username} as ${user.role}`);
    return { ok: true, message: `Account created for ${username}. Share this temporary password privately. It is shown only once.`, secret };
  });
}

const notSelf = (me: { id: string }, id: string) => {
  if (me.id === id) throw new Problem("Another administrator must make this change to your account.");
};

export async function updateUser(id: string, _: S, form: FormData): Promise<S> {
  return act("users.manage", async (me) => {
    notSelf(me, id);
    const active = form.get("active") === "on";
    const user = await db().user.update({ where: { id }, data: { role: roleOf(form), active } });
    if (!active) await db().session.deleteMany({ where: { userId: id } });
    await audit(me, "user.update", { type: "users", id }, `${user.username}: ${user.role}, ${active ? "active" : "deactivated"}`);
    return "Saved.";
  });
}

export async function resetUser(id: string): Promise<S> {
  return act("users.manage", async (me) => {
    notSelf(me, id);
    const secret = temporaryPassword();
    const user = await db().user.update({ where: { id }, data: { passwordHash: await hashPassword(secret), totpEnabled: false, totpSecret: null, totpLastStep: 0, failedLogins: 0, lockedUntil: null } });
    await db().session.deleteMany({ where: { userId: id } });
    await audit(me, "user.reset", { type: "users", id }, user.username);
    return { ok: true, message: `New temporary password for ${user.username}. Two-step sign-in was turned off.`, secret };
  });
}

/* ── Backups ────────────────────────────────────────────────────────────── */
export async function makeBackup(): Promise<S> {
  return act("backups.manage", async (me) => {
    const name = await createBackup("manual");
    await audit(me, "backup.create", { type: "backups", id: name });
    return `Backup created: ${name}`;
  });
}
export async function checkBackup(name: string): Promise<S> {
  return act("backups.manage", async () => {
    try {
      await verifyBackup(name);
    } catch {
      throw new Problem("This backup is damaged or incomplete. Do not rely on it.");
    }
    return "Intact: the checksum matches and the archive can be read.";
  });
}
export async function restore(name: string, _: S, form: FormData): Promise<S> {
  return act("backups.manage", async (me) => {
    if (str(form, "confirm") !== "RESTORE") return { errors: { confirm: "Type RESTORE in capitals." } };
    await confirmPassword(me.id, String(form.get("current") ?? ""));
    await audit(me, "backup.restore_started", { type: "backups", id: name });
    let safety: string;
    try {
      safety = await restoreBackup(name);
    } catch (error) {
      console.error("Restore failed:", error);
      throw new Problem("The restore failed and nothing was changed. The server log has the details.");
    }
    await db().session.deleteMany({});
    await audit(null, "backup.restored", { type: "backups", id: name }, `By ${me.username}. Previous state saved as ${safety}`);
    redirect("/admin/login?restored=1");
  });
}
