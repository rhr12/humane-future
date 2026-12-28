/**
 * npm run backup -- create [manual|before-update]
 * npm run backup -- list | verify <name> | restore <name>
 */
import "dotenv/config";
import { audit } from "../src/lib/audit";
import { archiveFiles, createBackup, listBackups, restoreBackup, restoreFiles, verifyBackup } from "../src/lib/backup";
import { db } from "../src/lib/db";

const [command, arg] = process.argv.slice(2);
try {
  if (command === "create") {
    const name = await createBackup(arg === "before-update" ? "before-update" : "manual");
    await archiveFiles(name);
    await audit(null, "backup.create", { type: "backups", id: name }, "From the command line");
    console.log(name);
  } else if (command === "list") {
    for (const b of await listBackups()) console.log(`${b.name}  ${(b.size / 1024).toFixed(0)} KB`);
  } else if (command === "verify" && arg) {
    await verifyBackup(arg);
    console.log("Intact.");
  } else if (command === "restore" && arg) {
    const safety = await restoreBackup(arg);
    const files = await restoreFiles(arg);
    await db().session.deleteMany({});
    await audit(null, "backup.restored", { type: "backups", id: arg }, `From the command line. Previous state saved as ${safety}`);
    console.log(`Restored ${arg}${files ? " and its files" : " (it has no file archive)"}.\nThe previous state was saved as ${safety}.`);
  } else {
    console.error("Usage: backup create | list | verify <name> | restore <name>");
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
await db().$disconnect();
