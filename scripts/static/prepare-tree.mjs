/**
 * Turns a COPY of the source into the version built for static hosting. It removes everything
 * that needs a server or belongs to the admin area, so none of it can end up in the output.
 * Runs inside the image build. It refuses to run in a Git checkout.
 */
import { copyFileSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

if (existsSync(".git")) { console.error("Stopped: this would delete source files. It is only for a disposable copy."); process.exit(1); }
for (const n of readdirSync("scripts")) if (n !== "static") rmSync(path.join("scripts", n), { recursive: true });
for (const p of ["src/app/admin", "src/app/api", "src/components/admin", "src/lib/admin", "src/lib/auth", "src/app/(site)/actions.ts",
  "src/lib/audit.ts", "src/lib/backup.ts", "src/lib/collect.ts", "src/lib/crypto.ts", "src/lib/documents.ts", "src/lib/export.ts", "src/lib/mail.ts", "src/lib/maintenance.ts", "src/lib/metrics.ts", "src/lib/rate-limit.ts", "src/lib/redaction.ts", "src/lib/validation.ts"]) rmSync(p, { recursive: true, force: true });
copyFileSync("src/static/forms.tsx", "src/components/forms.tsx");
rmSync("src/static/forms.tsx");
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
for (const f of walk("src")) {
  if (!f.endsWith(".tsx") || f.includes("generated")) continue;
  const s = readFileSync(f, "utf8");
  if (s.includes('"next/link"')) writeFileSync(f, s.replaceAll('"next/link"', '"@/static/link"'));
}
