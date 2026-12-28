import nodemailer from "nodemailer";
import { env } from "./env";

export const mailReady = () => !!(env.smtpUrl && env.mailFrom);

/** Called only from the outbox, after a person approves one specific message. */
export async function sendMail(to: string, subject: string, text: string) {
  const transport = nodemailer.createTransport(env.smtpUrl!);
  try {
    await transport.sendMail({ from: env.mailFrom!, to, subject, text, disableFileAccess: true, disableUrlAccess: true });
  } finally {
    transport.close();
  }
}
