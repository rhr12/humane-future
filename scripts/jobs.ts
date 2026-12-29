/** Long-running helper: one backup a day, plus the deletions promised on the privacy page. */
import "dotenv/config";
import { writeFile } from "node:fs/promises";
import { archiveFiles, createBackup, listBackups, pruneScheduled } from "../src/lib/backup";
import { collectRequests } from "../src/lib/collect";
import { tidy } from "../src/lib/maintenance";

const HOUR = Number(process.env.BACKUP_HOUR_UTC ?? 9);
const KEEP = Math.max(1, Number(process.env.BACKUP_KEEP ?? 14));
const PING = process.env.BACKUP_PING_URL;
const SITE = process.env.SITE_URL ?? "", KEY = process.env.COLLECT_KEY ?? "";
const say = (message: string) => console.log(`${new Date().toISOString()} ${message}`);

async function round() {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const done = (await listBackups()).some((b) => b.name.startsWith(`hf-${today}`) && b.name.includes("-scheduled"));
  if (!done && new Date().getUTCHours() >= HOUR) {
    const name = await createBackup("scheduled");
    await archiveFiles(name);
    await pruneScheduled(KEEP);
    say(`Backup created: ${name}`);
    say(await tidy());
    // A monitor that expects this ping daily will alert if backups stop.
    if (PING) await fetch(PING, { signal: AbortSignal.timeout(10_000) }).catch(() => say("The backup monitor could not be reached."));
  }
  await writeFile("/tmp/jobs-ok", String(Date.now()));
}

for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => process.exit(0));
say(`Started. Daily backup after ${HOUR}:00 UTC, keeping ${KEEP}.`);
for (;;) {
  await round().catch((error) => say(`Failed, will retry: ${error instanceof Error ? error.message : error}`));
  // Kept apart from backups: the web host being out of reach must not look like a failed backup.
  if (KEY && SITE.startsWith("https://")) await collectRequests(SITE, KEY).then((n) => { if (n) say(`Brand requests collected: ${n}`); }, (error) => say(error instanceof Error ? error.message : String(error)));
  await new Promise((resolve) => setTimeout(resolve, 15 * 60_000));
}
