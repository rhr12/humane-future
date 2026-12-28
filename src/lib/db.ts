import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "./env";

type Pool = "owner" | "public" | "intake";
const cache = globalThis as unknown as { hfClients?: Partial<Record<Pool, PrismaClient>> };

function client(pool: Pool, make: () => PrismaPg): PrismaClient {
  cache.hfClients ??= {};
  return (cache.hfClients[pool] ??= new PrismaClient({ adapter: make() }));
}

/** Full access. Only the private admin container and maintenance scripts have this credential. */
export function db() {
  return client("owner", () => new PrismaPg({ connectionString: env.databaseUrl, max: 10 }));
}

/**
 * Read-only access for public pages. Row-level security limits it to published
 * records, so a forgotten `where` clause cannot leak a draft.
 */
export function publicDb() {
  return client(
    "public",
    () =>
      new PrismaPg({
        connectionString: env.publicDatabaseUrl,
        max: 10,
        options: `-c hf.show_demo=${env.showDemo ? "on" : "off"}`,
      }),
  );
}

/** Insert-mostly access for public forms and aggregate page counts. */
export function intakeDb() {
  return client("intake", () => new PrismaPg({ connectionString: env.intakeDatabaseUrl, max: 5 }));
}

/** Drop pooled connections, e.g. after a database restore replaces every table. */
export async function resetConnections() {
  const clients = Object.values(cache.hfClients ?? {});
  cache.hfClients = {};
  await Promise.allSettled(clients.map((c) => c.$disconnect()));
}
