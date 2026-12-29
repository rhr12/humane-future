/**
 * The gate between private records and the public web host. It reads every file of a finished
 * static site and compares it with the database, looking for anything that must not be there.
 * It does not trust the exporter: it assumes a mistake was made and tries to find it.
 */
import { createHash } from "node:crypto";
import { lstat, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type pg from "pg";

export type Report = { problems: string[]; notes: string[]; records: string[]; files: number; digest: string };

const TEXT = /\.(html|js|css|json|xml|txt|svg)$|^_headers$/;
const ALLOWED = /\.(html|js|css|json|xml|txt|svg|png|jpg|webp|ico|woff2|pdf)$|^_headers$/;
/** Cloudflare Pages, free plan. */
const MAX_FILES = 20_000, MAX_SIZE = 25 * 1024 * 1024;

const FORBIDDEN: [string, RegExp][] = [
  ["a private key", /BEGIN [A-Z ]*PRIVATE KEY/],
  ["a database address", /postgres(ql)?:\/\//i],
  ["the name of a private setting", /\b(DATABASE_URL|APP_SECRET|FORM_SECRET|SMTP_URL|POSTGRES_PASSWORD|(PUBLIC|INTAKE)_DB_PASSWORD|CLOUDFLARE_API_TOKEN|TunnelSecret)\b/],
  ["an admin or server address", /["'`(=/]\/?(api\/)?admin(\/|["'`?#])|["'`]\/api\//],
  ["a server action", /\$ACTION_|next-action/i],
  ["an address on a private network", /\b[\w-]+\.ts\.net\b|\b100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d+\.\d+\b|\b192\.168\.\d+\.\d+\b|https?:\/\/(localhost|127\.0\.0\.1|host\.docker\.internal)/],
  ["a folder on the server", /\/(Users|home)\/[\w.-]+\/|\/data\/(private|public)\/|\/backups\//],
  ["a source map", /sourceMappingURL/],
  ["a demonstration record", /Fictional demo\s*<|"isDemo":\s*true/],
  ["an unpublished status", /"status":\s*"(DRAFT|IN_REVIEW|ARCHIVED)"/],
];
const CODE = /\.js$/;
/** Words that program code may contain without meaning anything: a label, and part of the framework. */
const FINE_IN_CODE = ["a demonstration record", "a server action"];

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#x27": "'", "#39": "'" };
const plain = (s: string) => s.replace(/&(amp|lt|gt|quot|#x27|#39);/g, (_, k: string) => ENTITIES[k]!).replace(/\\[nrt]/g, " ").replace(/\\u([0-9a-f]{4})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
/** Letters and digits only, so line breaks, punctuation and escaping cannot hide a match. */
const squash = (s: string) => plain(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const MIN = 28;
/** Pieces of a text long enough to be recognizably that text. */
export const pieces = (s: string) => s.split(/[\n.!?;]+/).map(squash).filter((x) => x.length >= MIN);

async function walk(dir: string, rel = ""): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(path.join(dir, rel), { withFileTypes: true })) {
    const r = path.posix.join(rel, e.name);
    if (e.isDirectory()) out.push(...(await walk(dir, r)));
    else out.push(r);
  }
  return out.sort();
}

export type Private = { emails: string[]; texts: string[] };
type Options = {
  dir: string;
  /** Full access, to know what must stay private. */
  owner: pg.Client;
  /** The public login, to know what may be shown. */
  site: pg.Client;
  /** Values that must not appear in any form, such as passwords and keys. */
  secrets: string[];
  /** What visitors and correspondents sent, already decrypted. */
  received: Private;
  /** The project mailbox. */
  /** The project's own public mailboxes. */
  ownEmails?: string[];
};

/** Record types with their own page, and the folder that page is saved in. */
const PAGES: Record<string, { table: string; fixed: string[] }> = {
  brands: { table: "Brand", fixed: ["request"] }, companies: { table: "Company", fixed: [] }, accountability: { table: "Investigation", fixed: ["criteria"] },
  evidence: { table: "Evidence", fixed: [] }, news: { table: "Article", fixed: ["corrections"] }, action: { table: "Campaign", fixed: ["checklist"] },
};
/** Written by the project itself and loaded with the software, so no person approves them in the desk. */
const BUILT_IN = ["MessageTemplate", "Resource", "Correction"];

export async function inspectBuild({ dir, owner, site, secrets, received, ownEmails = [] }: Options): Promise<Report> {
  const problems = new Set<string>(), notes = new Set<string>();
  const names = await walk(dir);
  const digest = createHash("sha256");
  const documents: { name: string; text: string }[] = [];
  const hashes = new Map<string, string>();

  if (!names.includes("index.html") || !names.includes("404.html") || !names.includes("_headers")) problems.add("The build is incomplete: index.html, 404.html or _headers is missing.");
  if (names.length > MAX_FILES) problems.add(`There are ${names.length} files. The free plan allows ${MAX_FILES}.`);
  const needles = secrets.filter((s) => s.length >= 8).flatMap((s) => [...new Set([s, encodeURIComponent(s), Buffer.from(s).toString("base64").replace(/=+$/, "")])].map((v) => Buffer.from(v)));

  for (const name of names) {
    const info = await lstat(path.join(dir, name));
    if (!info.isFile()) { problems.add(`${name} is a link or a special file.`); continue; }
    if (name !== ".well-known/security.txt" && (!ALLOWED.test(name) || name.split("/").some((p) => p.startsWith(".")))) problems.add(`${name} is not a kind of file a public page needs.`);
    if (/^(admin|api|backups|private)(\/|\.|$)/i.test(name)) problems.add(`${name} looks like part of the private system.`);
    if (info.size > MAX_SIZE) problems.add(`${name} is larger than 25 MB.`);
    const data = await readFile(path.join(dir, name));
    const hash = createHash("sha256").update(data).digest("hex");
    hashes.set(name, hash);
    digest.update(`${name}\0${hash}\n`);
    if (needles.some((n) => data.includes(n))) problems.add(`${name} contains a password or key from this server.`);
    if (!TEXT.test(name)) continue;
    const text = data.toString("utf8");
    for (const [what, pattern] of FORBIDDEN) if (pattern.test(text) && !(CODE.test(name) && FINE_IN_CODE.includes(what))) problems.add(`${name} contains ${what}.`);
    if (name.endsWith(".html")) {
      if (!/<meta http-equiv="Content-Security-Policy"/.test(text)) problems.add(`${name} has no security policy.`);
      if (/<form\b[^>]*method="post"/i.test(text)) problems.add(`${name} has a form that needs a server.`);
    }
    if (!CODE.test(name) && !name.endsWith(".css")) documents.push({ name, text });
  }

  // Everything the public login can see may be shown. Everything else may not.
  const tables = (await owner.query<{ t: string; c: string }>("SELECT table_name t, column_name c FROM information_schema.columns WHERE table_schema = 'content' AND column_name = 'id' ORDER BY 1")).rows.map((r) => r.t);
  const allowedIds = new Set<string>(), publicPieces = new Set<string>(), hidden: { table: string; label: string; texts: string[] }[] = [];
  const visible = new Map<string, Record<string, unknown>[]>();
  await site.query("SELECT set_config('hf.show_demo', 'off', false)");
  for (const t of tables) {
    const seen = (await site.query<Record<string, unknown>>(`SELECT * FROM content."${t}"`)).rows;
    visible.set(t, seen);
    const ids = new Set(seen.map((r) => String(r.id)));
    for (const r of seen) { allowedIds.add(String(r.id)); for (const v of Object.values(r)) if (typeof v === "string") for (const p of pieces(v)) publicPieces.add(p); }
    for (const r of (await owner.query<Record<string, unknown>>(`SELECT * FROM content."${t}"`)).rows) {
      if (ids.has(String(r.id))) continue;
      hidden.push({ table: t, label: String(r.name ?? r.title ?? r.organization ?? ""), texts: Object.values(r).filter((v): v is string => typeof v === "string") });
    }
  }
  for (const t of ["Correspondence", "InternalNote", "FollowUp", "ReviewDecision", "StoredFile"]) {
    for (const r of (await owner.query<Record<string, unknown>>(`SELECT * FROM internal."${t}"`)).rows) hidden.push({ table: t, label: "", texts: Object.values(r).filter((v): v is string => typeof v === "string") });
  }

  // Only for comparing words. The result is never shown or saved.
  const textBetweenTags = (s: string) => s.split(/<[^>]*>/).join("");
  const allText = documents.map((d) => ({
    name: d.name,
    // Once as written, for data inside scripts, and once without tags, which would otherwise split sentences.
    squashed: `${squash(d.text)} ${/\.(html|xml|svg)$/.test(d.name) ? squash(textBetweenTags(d.text)) : ""}`,
  }));
  const holds = (needle: string) => allText.find((d) => d.squashed.includes(needle))?.name;
  // The source code is public, so a phrase or link that also stands there is not a secret.
  const source = (await Promise.all((await walk("src")).filter((f) => /\.tsx?$/.test(f) && !f.startsWith("generated")).map(async (f) => squash(await readFile(path.join("src", f), "utf8"))))).join(" ");
  const secretPieces = new Map<string, string>();
  for (const h of hidden) for (const s of h.texts) for (const p of pieces(s)) if (!publicPieces.has(p)) secretPieces.set(p, h.table);
  for (const s of received.texts) for (const p of pieces(s)) if (!publicPieces.has(p)) secretPieces.set(p, "message from a visitor");
  for (const [p, table] of secretPieces) {
    const where = source.includes(p) ? undefined : holds(p);
    if (where) problems.add(`${where} contains text from a private or unpublished ${table}.`);
  }
  for (const h of hidden) {
    const label = squash(h.label);
    if (label.length >= 8 && label.length < MIN && holds(label)) notes.add(`The name “${h.label}” appears on a public page, although its own ${h.table.toLowerCase()} record is not published. That is fine if a published record mentions it.`);
  }

  // Identifiers and email addresses are checked the other way round: only known public ones may appear.
  const emails = new Set([...ownEmails, ...(visible.get("Contact") ?? []).map((c) => String(c.email ?? "").toLowerCase())]);
  for (const text of [...visible.values()].flat().flatMap((r) => Object.values(r)).filter((v): v is string => typeof v === "string")) for (const m of text.matchAll(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g)) emails.add(m[0].toLowerCase());
  for (const d of documents) {
    for (const m of d.text.matchAll(/\bc[a-z0-9]{24}\b/g)) if (!allowedIds.has(m[0])) problems.add(`${d.name} refers to a record that is not public (${m[0].slice(0, 6)}…).`);
    for (const m of plain(d.text).matchAll(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g)) if (!emails.has(m[0].toLowerCase()) && !/@example\.(org|com)$/.test(m[0])) problems.add(`${d.name} contains an email address that no published record lists.`);
    const lower = d.text.toLowerCase();
    if (received.emails.some((e) => e && !emails.has(e.toLowerCase()) && lower.includes(e.toLowerCase()))) problems.add(`${d.name} contains a visitor's or correspondent's email address.`);
  }

  // Every record page must belong to a published record, and every document must be the approved copy.
  const records: string[] = [];
  for (const [folder, { table, fixed }] of Object.entries(PAGES)) {
    const rows = new Map((visible.get(table) ?? []).map((r) => [String(r.slug), r]));
    for (const n of names) {
      const slug = new RegExp(`^${folder}/([^/]+)\\.html$`).exec(n)?.[1];
      if (!slug || fixed.includes(slug)) continue;
      if (!rows.has(slug)) problems.add(`${n} belongs to no published record.`);
    }
  }
  const approved = new Set((await owner.query<{ e: string }>("SELECT \"entityId\" e FROM internal.\"ReviewDecision\" WHERE action = 'APPROVED' AND \"userId\" IS NOT NULL")).rows.map((r) => r.e));
  for (const [t, rows] of visible) for (const r of rows) {
    if (!("status" in r)) continue;
    if (r.status !== "PUBLISHED" || r.isDemo) problems.add(`The public login can see a ${t} that is not published.`);
    records.push(`${t}: ${String(r.name ?? r.title ?? r.organization ?? r.jurisdiction ?? r.slug)}`);
    if (!BUILT_IN.includes(t) && !approved.has(String(r.id))) problems.add(`${t} “${String(r.name ?? r.title ?? r.organization ?? r.jurisdiction)}” was never approved by a named person.`);
  }
  const files = new Map((visible.get("PublicFile") ?? []).map((f) => [String(f.id), f]));
  for (const n of names.filter((x) => x.startsWith("files/"))) {
    const f = files.get(/^files\/([^/.]+)/.exec(n)?.[1] ?? "");
    if (!f || f.sha256 !== hashes.get(n)) problems.add(`${n} is not an approved public document.`);
  }
  return { problems: [...problems], notes: [...notes], records: records.sort(), files: names.length, digest: digest.digest("hex") };
}
