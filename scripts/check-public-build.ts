/**
 * Checks a finished static site before it may leave this computer:
 *   tsx scripts/check-public-build.ts <folder> < production.env
 * Settings arrive on standard input, so their values can be searched for without being stored here.
 */
import { text } from "node:stream/consumers";
import pg from "pg";
import { decrypt } from "../src/lib/crypto";
import { MAILBOX_EMAILS } from "../src/content/contacts";
import { inspectBuild } from "../src/lib/public-build";

const dir = process.argv[2];
if (!dir) throw new Error("Say which folder to check.");
/** Settings that are meant to be public, or that are ordinary words. */
const PUBLIC = /^(SITE_URL|HOSTING|HF_TAG|CF_WEB_ANALYTICS_TOKEN|POLICIES_REVIEWED|PAGES_PROJECT|ALLOW_INDEXING|TRUST_PROXY|REQUIRE_SECOND_REVIEWER|ADMIN_COOKIE_SECURE|BACKUP_\w*(HOUR_UTC|KEEP|PATH)|\w*PORT)$/;
const settings = (await text(process.stdin)).split("\n").map((l) => /^([A-Z_]+)=(.+)$/.exec(l.trim())).filter((m) => m !== null);
const secrets = settings.filter((m) => !PUBLIC.test(m[1]!)).map((m) => m[2]!.replace(/^["']|["']$/g, ""));
if (!secrets.length) throw new Error("No settings were given, so passwords could not be searched for.");

const connect = async (name: string) => { const c = new pg.Client({ connectionString: process.env[name] }); await c.connect(); return c; };
const owner = await connect("DATABASE_URL"), site = await connect("PUBLIC_DATABASE_URL");
const received = { emails: [] as string[], texts: [] as string[] };
const open = (sealed: string) => { try { return decrypt(sealed); } catch { return ""; } };
for (const r of (await owner.query('SELECT "contentEncrypted" s FROM internal."InboundMessage"')).rows) {
  try { const m = JSON.parse(open(r.s)) as { email?: string; message?: string }; if (m.email) received.emails.push(m.email); if (m.message) received.texts.push(m.message); } catch { /* unreadable, so it cannot have been copied either */ }
}
for (const r of (await owner.query('SELECT "emailEncrypted" s FROM internal."Subscriber" UNION ALL SELECT "recipientEncrypted" FROM internal."OutboundMessage"')).rows) received.emails.push(open(r.s));
for (const r of (await owner.query('SELECT counterpart c FROM internal."Correspondence" WHERE counterpart IS NOT NULL')).rows) received.emails.push(...(String(r.c).match(/[\w.+-]+@[\w.-]+/g) ?? []));

const report = await inspectBuild({ dir, owner, site, secrets, received: { ...received, emails: received.emails.filter((e) => e.includes("@")) }, ownEmails: MAILBOX_EMAILS });
await Promise.all([owner.end(), site.end()]);
for (const n of report.notes) console.error(`  note    ${n}`);
for (const p of report.problems.slice(0, 40)) console.error(`  PROBLEM ${p}`);
if (report.problems.length > 40) console.error(`  … and ${report.problems.length - 40} more.`);
if (!report.problems.length) console.error(`  ok      ${report.files} files hold only published records: no credentials, admin pages, drafts or private text`);
// For ./hf: a fingerprint of the exact build, then what it publishes.
console.log(report.problems.length ? "FAILED" : `PASSED ${report.digest}`);
for (const r of report.records) console.log(r);
process.exit(report.problems.length ? 1 : 0);
