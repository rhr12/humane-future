/** Creates the first administrator, or resets an existing account if everyone is locked out. */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { audit } from "../src/lib/audit";
import { hashPassword } from "../src/lib/crypto";
import { db } from "../src/lib/db";

const username = (process.argv[2] ?? "").toLowerCase();
if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username)) {
  console.error("Usage: npm run admin:create -- <username>\nUse 3 to 40 letters, numbers, dots or hyphens. Do not use your real name or email address.");
  process.exit(1);
}
const password = randomBytes(15).toString("base64url").replace(/(.{5})(?=.)/g, "$1-");
const data = { passwordHash: await hashPassword(password), role: "ADMIN" as const, active: true, totpEnabled: false, totpSecret: null, totpLastStep: 0, failedLogins: 0, lockedUntil: null };
const user = await db().user.upsert({ where: { username }, create: { username, displayName: username, ...data }, update: data });
await db().session.deleteMany({ where: { userId: user.id } });
await audit(null, "user.admin_created", { type: "users", id: user.id }, `${username}, from the command line`);
console.log(`\nAdministrator: ${username}\nTemporary password (shown once): ${password}\n\nSign in, change it under “My account”, and turn on two-step sign-in.`);
await db().$disconnect();
