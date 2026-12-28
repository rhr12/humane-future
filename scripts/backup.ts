/**
 * npm run backup -- create [manual|before-update]
 * npm run backup -- list | verify <name> | restore <name>
 */
import "dotenv/config";
import { audit } from "../src/lib/audit";
import { archiveFiles, createBackup, listBackups, restoreBackup, restoreFiles, verifyBackup, verifyFiles } from "../src/lib/backup";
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
    console.log((await verifyFiles(arg)) ? "Database and files are intact." : "The database backup is intact. It has no file archive.");
  } else if (command === "restore" && arg) {
    const files = await verifyFiles(arg); // before anything is touched
    const safety = await restoreBackup(arg);
    console.log(`The database is restored. Its previous state was saved as ${safety}.`);
    if (files) await restoreFiles(arg);
    await db().session.deleteMany({});
    await audit(null, "backup.restored", { type: "backups", id: arg }, `From the command line. Previous state saved as ${safety}`);
    console.log(files ? "The uploaded files are restored." : "This backup has no file archive, so uploaded files were left as they are.");
  } else {
    console.error("Usage: backup create | list | verify <name> | restore <name>");
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
await db().$disconnect();
