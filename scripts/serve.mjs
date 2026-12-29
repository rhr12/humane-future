/** Runs the production build locally: node scripts/serve.mjs [port] */
import { cpSync, existsSync } from "node:fs";
const root = ".next/standalone";
if (!existsSync(`${root}/server.js`)) { console.error("Run “npm run build” first."); process.exit(1); }
cpSync(".next/static", `${root}/.next/static`, { recursive: true });
cpSync("public", `${root}/public`, { recursive: true });
// The server changes directory, so make relative storage paths absolute first.
const { resolve } = await import("node:path");
for (const [name, fallback] of [["DATA_DIR", "data"], ["BACKUP_DIR", "backups"]]) process.env[name] = resolve(process.env[name] ?? fallback);
process.env.PORT = process.argv[2] ?? process.env.PORT ?? "3480";
process.env.HOSTNAME = "127.0.0.1";
process.env.NODE_ENV = "production";
await import(resolve(root, "server.js"));
