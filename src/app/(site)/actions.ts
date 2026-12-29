"use server";

import { cleanRequest, REQUEST_TOPIC, requestText, THANKS } from "@/lib/brand-request";
import { encrypt, keyedHash, randomToken, sha256 } from "@/lib/crypto";
import { intakeDb } from "@/lib/db";
import { env } from "@/lib/env";
import { allow, callerKey } from "@/lib/rate-limit";
import { contactSchema, emailSchema, fieldErrors, type FormState } from "@/lib/validation";
import { TOPICS } from "@/lib/topics";

const BUSY: FormState = { message: "Too many attempts from your connection. Please try again in an hour." };
const SUBSCRIBED: FormState = {
  ok: true,
  message: "Thank you. If that address is not already subscribed, a confirmation email will follow once a person has approved it for sending.",
};

export async function subscribe(_: FormState, form: FormData): Promise<FormState> {
  if (form.get("website")) return SUBSCRIBED; // honeypot
  const email = emailSchema.safeParse(form.get("email"));
  const values = { email: String(form.get("email") ?? "").slice(0, 254) };
  if (!email.success) return { errors: { email: email.error.issues[0]!.message }, values };
  if (form.get("consent") !== "on") return { errors: { consent: "Please confirm before subscribing." }, values };
  const db = intakeDb();
  if (!(await allow(db, `subscribe:${await callerKey()}`, 5, 3600))) return BUSY;

  const emailHash = keyedHash(email.data, "subscriber");
  if (await db.subscriber.findUnique({ where: { emailHash }, select: { id: true } })) return SUBSCRIBED;
  const token = randomToken();
  await db.subscriber.createMany({ data: [{ emailHash, emailEncrypted: encrypt(email.data), tokenHash: sha256(token) }], skipDuplicates: true });
  const link = `${env.siteUrl}/newsletter?token=${token}`;
  await db.outboundMessage.createMany({
    data: [{
      recipientEncrypted: encrypt(email.data),
      purpose: "Newsletter confirmation",
      subject: "Please confirm your Humane Future subscription",
      bodyEncrypted: encrypt(`Hello,\n\nSomeone asked for this address to receive news from Humane Future. If that was you, confirm here:\n\n${link}\n\nIf it was not you, ignore this message and nothing more will be sent. The same link lets you delete your address at any time.\n\nHumane Future\nA kinder world for everyone.`),
    }],
  });
  return SUBSCRIBED;
}

export async function manageSubscription(_: FormState, form: FormData): Promise<FormState> {
  const db = intakeDb();
  if (!(await allow(db, `manage:${await callerKey()}`, 20, 3600))) return BUSY;
  const tokenHash = sha256(String(form.get("token") ?? ""));
  if (form.get("intent") === "remove") {
    const { count } = await db.subscriber.deleteMany({ where: { tokenHash } });
    return count ? { ok: true, message: "Your address has been deleted." } : { message: "This link is no longer valid. The address may already have been deleted." };
  }
  const { count } = await db.subscriber.updateMany({ where: { tokenHash }, data: { state: "CONFIRMED", confirmedAt: new Date() } });
  return count ? { ok: true, message: "Your subscription is confirmed. Keep the email: its link also lets you unsubscribe." } : { message: "This link is no longer valid." };
}

export async function sendContact(_: FormState, form: FormData): Promise<FormState> {
  const done: FormState = { ok: true, message: "Thank you. Your message has been received, and a person will read it." };
  if (form.get("website")) return done;
  const values = { topic: String(form.get("topic") ?? ""), email: String(form.get("email") ?? "").slice(0, 254), message: String(form.get("message") ?? "").slice(0, 5000) };
  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  const db = intakeDb();
  if (!(await allow(db, `contact:${await callerKey()}`, 5, 3600))) return { ...BUSY, values };
  await db.inboundMessage.createMany({ data: [{ topic: TOPICS[parsed.data.topic], contentEncrypted: encrypt(JSON.stringify({ email: parsed.data.email, message: parsed.data.message })) }] });
  return done;
}

export async function requestBrand(_: FormState, form: FormData): Promise<FormState> {
  const done: FormState = { ok: true, message: THANKS };
  if (form.get("website")) return done;
  const values = { brand: String(form.get("brand") ?? "").slice(0, 200), note: String(form.get("note") ?? "").slice(0, 1000) };
  const clean = cleanRequest(values);
  if (!clean) return { errors: { brand: "Enter the name of a brand." }, values };
  const db = intakeDb();
  if (!(await allow(db, `brand-request:${await callerKey()}`, 10, 3600))) return { ...BUSY, values };
  await db.inboundMessage.createMany({ data: [{ topic: REQUEST_TOPIC, contentEncrypted: encrypt(JSON.stringify({ message: requestText(clean) })) }] });
  return done;
}
