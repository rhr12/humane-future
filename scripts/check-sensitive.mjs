#!/usr/bin/env node
/**
 * Blocks commits that contain secrets, personal data or private files.
 *   node scripts/check-sensitive.mjs            every tracked file
 *   node scripts/check-sensitive.mjs --staged   what is about to be committed
 * Add your own private words (names, addresses, host names), one per line, to
 * private-data/denylist.txt. That file is ignored by Git and never leaves your computer.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const git = (...args) => execFileSync("git", args, { maxBuffer: 200_000_000 });
const staged = process.argv.includes("--staged");
const files = git(...(staged ? ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"] : ["ls-files", "-z"])).toString().split("\0").filter(Boolean);

const FORBIDDEN_PATHS = /^(private-data|backups|data|tunnel|site)\/|(^|\/)(production\.env|\.env(\.(?!example$)[^/]+)?|id_(rsa|ed25519)[^/]*|.*\.(pem|key|p12|pfx|dump|sqlite|bak|sql\.gz))$/i;
const RULES = [
  ["private key", /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----/],
  ["cloud or service key", /\b(?:AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{40,}|sk-[A-Za-z0-9_-]{24,}|xox[abprs]-[\w-]{10,}|AIza[\w-]{35}|tskey-[\w-]{10,})\b/],
  ["database address with a password", /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|smtps?):\/\/[^\s:/@$]+:(?!\$|<|change|example|password|dev|test|ci)[^\s@$]{4,}@/i],
  ["assigned secret", /\b(?:APP_SECRET|[A-Z_]*PASSWORD|[A-Z_]*TOKEN|API_KEY)\s*[=:]\s*["']?(?!\$|<|change|replace|example|your|dev|test|ci|process|z\.|decode|string|null|undefined)[A-Za-z0-9+/_-]{12,}/],
  ["personal mailbox", /[\w.+-]+@(?:gmail|googlemail|yahoo|hotmail|outlook|live|icloud|me|aol|proton|protonmail|gmx)\.(?:com|net|me|co\.uk|de)\b/i],
  ["Cloudflare tunnel credential", /"TunnelSecret"\s*:|\beyJhIjoi[\w+\/=-]{40,}|BEGIN ARGO TUNNEL TOKEN/], // sensitive-check: allow
  ["private network address", /\b[\w-]+\.(?!tailnet)[\w-]+\.ts\.net\b|\b100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b/],
  ["home directory path", /(?:\/Users\/|\/home\/)(?!user\/|you\/|node\/|<)[a-z][\w.-]+\//i],
];
const denylist = existsSync("private-data/denylist.txt") ? readFileSync("private-data/denylist.txt", "utf8").split("\n").map((l) => l.trim().toLowerCase()).filter((l) => l && !l.startsWith("#")) : [];

const problems = [];
if (staged) {
  // The name and email address on a commit are public forever, too.
  const who = git("var", "GIT_AUTHOR_IDENT").toString() + git("var", "GIT_COMMITTER_IDENT").toString();
  if (denylist.some((w) => who.toLowerCase().includes(w))) problems.push("your Git name or email address contains a word on your private list. Use a pseudonym and your GitHub noreply address.");
}
for (const file of files) {
  if (FORBIDDEN_PATHS.test(file)) { problems.push(`${file}: this kind of file must never be committed`); continue; }
  const data = staged ? git("show", `:${file}`) : existsSync(file) ? readFileSync(file) : Buffer.alloc(0);
  const text = data.toString(data.includes(0) ? "latin1" : "utf8");
  if (data.includes(0)) {
    const words = denylist.filter((w) => text.toLowerCase().includes(w));
    if (words.length || /GPSLatitude|GPSInfo/.test(text)) problems.push(`${file}: binary file contains location metadata or a private word`);
    continue;
  }
  if (file === "package-lock.json") continue;
  text.split("\n").forEach((line, i) => {
    for (const [label, re] of RULES) if (re.test(line) && !line.includes("sensitive-check: allow")) problems.push(`${file}:${i + 1}: ${label}`);
    if (denylist.some((w) => line.toLowerCase().includes(w))) problems.push(`${file}:${i + 1}: a word on your private list`);
  });
}
if (problems.length) {
  console.error(`Sensitive-information check failed:\n\n  ${problems.join("\n  ")}\n\nRemove these before committing. For a confirmed false alarm, add the comment "sensitive-check: allow" to that line.`);
  process.exit(1);
}
console.log(`Sensitive-information check passed (${files.length} files).`);
