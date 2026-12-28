import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { User } from "@/generated/prisma/client";
import { randomToken, sha256 } from "@/lib/crypto";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { can, type Permission } from "./permissions";

export const IDLE_MINUTES = 60;
export const ABSOLUTE_HOURS = 12;

export type StaffUser = Pick<User, "id" | "username" | "displayName" | "role" | "totpEnabled">;

const cookieName = () => (env.secureCookies ? "__Host-hf_session" : "hf_session");

export async function startSession(userId: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + ABSOLUTE_HOURS * 3_600_000);
  const userAgent = (await headers()).get("user-agent")?.slice(0, 200);
  await db().session.create({ data: { tokenHash: sha256(token), userId, expiresAt, userAgent } });
  (await cookies()).set(cookieName(), token, {
    httpOnly: true,
    secure: env.secureCookies,
    sameSite: "strict",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName())?.value;
  if (token) await db().session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete({ name: cookieName(), path: "/", secure: env.secureCookies });
}

export const currentUser = cache(async (): Promise<(StaffUser & { sessionId: string }) | null> => {
  if (!env.adminEnabled) return null;
  const token = (await cookies()).get(cookieName())?.value;
  if (!token) return null;
  const session = await db().session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!session) return null;
  const idleLimit = Date.now() - IDLE_MINUTES * 60_000;
  if (session.expiresAt < new Date() || session.lastSeenAt.getTime() < idleLimit || !session.user.active) {
    await db().session.deleteMany({ where: { id: session.id } });
    return null;
  }
  if (session.lastSeenAt.getTime() < Date.now() - 60_000) {
    await db().session.updateMany({ where: { id: session.id }, data: { lastSeenAt: new Date() } });
  }
  const { id, username, displayName, role, totpEnabled } = session.user;
  return { id, username, displayName, role, totpEnabled, sessionId: session.id };
});

export class Forbidden extends Error {
  constructor(message = "You do not have permission to do that.") {
    super(message);
  }
}

/** For pages: sends signed-out visitors to the login page. */
export async function requirePage(permission?: Permission) {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (permission && !can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}

/** For server actions and route handlers: every mutation calls this first. */
export async function authorize(permission: Permission) {
  const user = await currentUser();
  if (!user) throw new Forbidden("Your session has ended. Please sign in again.");
  if (!can(user.role, permission)) throw new Forbidden();
  return user;
}
