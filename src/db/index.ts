import "server-only";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import { migrate as migratePg } from "drizzle-orm/postgres-js/migrator";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import postgres from "postgres";
import { seedDatabase } from "@/lib/seed";
import * as schema from "./schema";

/**
 * Database connection.
 * - With DATABASE_URL set (production): a real Postgres server, e.g. Neon, Supabase or RDS.
 * - Without it (local development): an embedded Postgres (PGlite) stored in ./data/pglite.
 * Migrations in ./drizzle run automatically on first use, then the demo catalogue is seeded if empty.
 */
function connect() {
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  if (process.env.DATABASE_URL) {
    // Serverless hosts (Vercel) run many small instances, so keep each pool small.
    const client = postgres(process.env.DATABASE_URL, { max: process.env.VERCEL ? 1 : 10, prepare: false });
    const db = drizzlePg(client, { schema }) as unknown as DB;
    return { db, ready: migratePg(db as never, { migrationsFolder }).then(() => seed(db)) };
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set. Add your Postgres connection string in the Vercel project settings.");
  }
  const dataDir = process.env.PGLITE_DIR ?? path.join(process.cwd(), "data", "pglite");
  const client = dataDir === ":memory:" ? new PGlite() : new PGlite(dataDir);
  const db = drizzlePglite(client, { schema }) as unknown as DB;
  return { db, ready: migratePglite(db as never, { migrationsFolder }).then(() => seed(db)) };
}

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

async function seed(db: DB) {
  const existing = await db.select({ id: schema.settings.id }).from(schema.settings).limit(1);
  if (existing.length > 0) return;
  const s = seedDatabase();
  await db.transaction(async (tx) => {
    await tx.insert(schema.stores).values(s.stores);
    await tx.insert(schema.products).values(s.products);
    await tx.insert(schema.settings).values({ id: 1, value: s.settings });
  });
}

const g = globalThis as unknown as { __dsmDb?: ReturnType<typeof connect> };

/** Get the database, waiting for migrations and seeding on first use. */
export async function getDb(): Promise<DB> {
  g.__dsmDb ??= connect();
  await g.__dsmDb.ready;
  return g.__dsmDb.db;
}

export { schema };
