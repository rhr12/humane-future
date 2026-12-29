import { execFile } from "node:child_process";
import { createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import { chmod, mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { db, resetConnections } from "./db";
import { visibilityRule } from "./demo-guard";
import { env } from "./env";

const run = promisify(execFile);
const NAME = /^hf-\d{8}-\d{6}-(manual|scheduled|before-restore|before-update)\.dump$/;
export type BackupKind = "manual" | "scheduled" | "before-restore" | "before-update";

export function backupPath(name: string) {
  if (!NAME.test(name)) throw new Error("Unknown backup");
  return path.join(/* turbopackIgnore: true */ path.resolve(env.backupDir), name);
}

/** Pass credentials by environment, never on the command line where other processes could see them. */
function pgEnv() {
  const u = new URL(env.databaseUrl);
  return { PATH: process.env.PATH, PGHOST: u.hostname, PGPORT: u.port || "5432", PGUSER: decodeURIComponent(u.username), PGPASSWORD: decodeURIComponent(u.password), PGDATABASE: u.pathname.slice(1) } as unknown as NodeJS.ProcessEnv;
}

async function digest(file: string) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk as Buffer);
  return hash.digest("hex");
}

export async function createBackup(kind: BackupKind) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
  const name = `hf-${stamp}-${kind}.dump`;
  const file = backupPath(name);
  await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  await run("pg_dump", ["--format=custom", "--schema=content", "--schema=internal", "--schema=public", `--file=${file}.part`], { env: pgEnv(), timeout: 300_000 });
  await chmod(`${file}.part`, 0o600);
  await rename(`${file}.part`, file);
  await writeFile(`${file}.sha256`, await digest(file), { mode: 0o600 });
  return name;
}

/** Uploaded originals and approved public copies, saved beside the database backup of the same moment. */
export async function archiveFiles(name: string) {
  const file = `${backupPath(name)}.files.tar.gz`;
  const root = path.resolve(env.dataDir);
  for (const area of ["public", "private"]) await mkdir(path.join(root, area), { recursive: true });
  await run("tar", ["-czf", `${file}.part`, "-C", root, "public", "private"], { timeout: 900_000 });
  await chmod(`${file}.part`, 0o600);
  await rename(`${file}.part`, file);
  await writeFile(`${file}.sha256`, await digest(file), { mode: 0o600 });
}

/** Checks the archive that belongs to a backup. False if the backup has none. */
export async function verifyFiles(name: string) {
  const file = `${backupPath(name)}.files.tar.gz`;
  if (!(await stat(file).catch(() => null))) return false;
  if ((await digest(file)) !== (await readFile(`${file}.sha256`, "utf8")).trim()) throw new Error("The file archive is damaged: its checksum does not match.");
  return true;
}

/** Command line only. Files with the same name are replaced; others are kept. */
export const restoreFiles = (name: string) => run("tar", ["-xzf", `${backupPath(name)}.files.tar.gz`, "-C", path.resolve(env.dataDir)], { timeout: 900_000 });

export async function listBackups() {
  const names = await readdir(path.resolve(env.backupDir)).catch(() => [] as string[]);
  const rows = await Promise.all(names.filter((n) => NAME.test(n)).map(async (name) => ({ name, size: (await stat(backupPath(name))).size, at: (await stat(backupPath(name))).mtime })));
  return rows.sort((a, b) => b.at.getTime() - a.at.getTime());
}

export async function verifyBackup(name: string) {
  const file = backupPath(name);
  const expected = (await readFile(`${file}.sha256`, "utf8")).trim();
  if ((await digest(file)) !== expected) throw new Error("This backup is damaged: its checksum does not match.");
  await run("pg_restore", ["--list", file], { timeout: 60_000, maxBuffer: 20_000_000 });
}

/** Checks the file, saves the current state, then restores in one transaction: all of it, or none. */
export async function restoreBackup(name: string) {
  await verifyBackup(name);
  const safety = await createBackup("before-restore");
  await run("pg_restore", ["--clean", "--if-exists", "--single-transaction", "--exit-on-error", `--dbname=${new URL(env.databaseUrl).pathname.slice(1)}`, backupPath(name)], { env: pgEnv(), timeout: 600_000, maxBuffer: 20_000_000 });
  await resetConnections();
  // The restored rules may come from a development copy.
  await db().$executeRawUnsafe(visibilityRule(env.isProduction));
  return safety;
}

export async function pruneScheduled(keep: number) {
  const old = (await listBackups()).filter((b) => b.name.includes("-scheduled")).slice(keep);
  for (const b of old) {
    await rm(backupPath(b.name));
    for (const end of [".sha256", ".files.tar.gz", ".files.tar.gz.sha256"]) await rm(`${backupPath(b.name)}${end}`, { force: true });
  }
}
