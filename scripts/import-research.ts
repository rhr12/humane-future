/** npm run import:research -- private-data/research.json [--refresh] */
import "dotenv/config";
import { readFile } from "node:fs/promises";
import { importPack, type Pack } from "../src/lib/admin/import";
import { audit } from "../src/lib/audit";
import { db } from "../src/lib/db";

const refresh = process.argv.includes("--refresh");
const file = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!file) {
  console.error("Usage: npm run import:research -- <file.json> [--refresh]");
  process.exit(1);
}
try {
  const counts = await importPack(JSON.parse(await readFile(file, "utf8")) as Pack, { refresh });
  for (const [key, n] of Object.entries(counts)) {
    console.log(`${key.padEnd(16)} ${n.added} added, ${refresh ? `${n.refreshed} refreshed, ${n.kept.length} left as you have them` : `${n.skipped} already present`}`);
    for (const name of n.kept) console.log(`${"".padEnd(18)}left alone: ${name}`);
  }
  await audit(null, "research.import", { type: "research" }, `${Object.values(counts).reduce((n, c) => n + c.added, 0)} records added for review, ${Object.values(counts).reduce((n, c) => n + c.refreshed, 0)} refreshed`);
  console.log("\nEverything added or refreshed is waiting in the review queue. Nothing has been published.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
await db().$disconnect();
