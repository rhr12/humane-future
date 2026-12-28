import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import pg from "pg";
import { testEnv } from "./test-env";

/** Recreates a throwaway database from the real migrations. Refuses any name that is not a test database. */
export async function prepare(name: string, seeds: string[]) {
  if (!name.endsWith("_test")) throw new Error("Refusing to recreate a database whose name does not end in _test.");
  const env = testEnv(name);
  const admin = new URL(env.DATABASE_URL);
  admin.pathname = "/postgres";
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  await client.query(`DROP DATABASE IF EXISTS ${pg.escapeIdentifier(name)} WITH (FORCE)`);
  await client.query(`CREATE DATABASE ${pg.escapeIdentifier(name)}`);
  await client.end();
  const run = (...args: string[]) => execFileSync("npx", args, { env: { ...process.env, ...env }, stdio: ["ignore", "ignore", "inherit"] });
  run("prisma", "migrate", "deploy");
  for (const script of ["scripts/db-roles.ts", ...seeds]) run("tsx", script);
  rmSync(`test-results/${name}`, { recursive: true, force: true });
  Object.assign(process.env, env);
  return env;
}

export default async function setup() {
  await prepare("humane_integration_test", []);
}
