/** npm run import:research -- private-data/research.json */
import "dotenv/config";
import { readFile } from "node:fs/promises";
import { importPack, type Pack } from "../src/lib/admin/import";
import { audit } from "../src/lib/audit";
import { db } from "../src/lib/db";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run import:research -- <file.json>");
  process.exit(1);
}
try {
  const counts = await importPack(JSON.parse(await readFile(file, "utf8")) as Pack);
  for (const [key, n] of Object.entries(counts)) console.log(`${key.padEnd(16)} ${n.added} added, ${n.skipped} already present`);
  await audit(null, "research.import", { type: "research" }, `${Object.values(counts).reduce((n, c) => n + c.added, 0)} records added for review`);
  console.log("\nEverything added is waiting in the review queue. Nothing has been published.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
await db().$disconnect();
