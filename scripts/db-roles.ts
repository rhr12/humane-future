/** Give the least-privilege roles their login passwords, taken from the environment. */
import "dotenv/config";
import pg from "pg";
import { visibilityRule } from "../src/lib/demo-guard";

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
for (const [role, variable] of [
  ["hf_public", "PUBLIC_DATABASE_URL"],
  ["hf_intake", "INTAKE_DATABASE_URL"],
] as const) {
  const url = process.env[variable];
  if (!url) throw new Error(`${variable} is not set`);
  const parsed = new URL(url);
  if (parsed.username !== role) throw new Error(`${variable} must use the ${role} role`);
  const password = pg.escapeLiteral(decodeURIComponent(parsed.password));
  await client.query(`ALTER ROLE ${role} LOGIN PASSWORD ${password}`);
  await client.query(`GRANT CONNECT ON DATABASE ${pg.escapeIdentifier(client.database!)} TO ${role}`);
}
await client.query(visibilityRule(process.env.APP_ENV === "production"));
await client.end();
console.log("Database roles are ready.");
