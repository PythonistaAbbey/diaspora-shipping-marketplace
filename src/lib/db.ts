import "server-only";
import fs from "node:fs";
import path from "node:path";
import { seedDatabase } from "./seed";
import type { Database } from "./types";

/**
 * Minimal JSON-file data store so the prototype runs with no database server.
 * Swap this module for Postgres (e.g. via Prisma) before going to production:
 * every read/write goes through readDb/updateDb.
 */
const DB_PATH = process.env.DB_PATH ?? path.join(process.cwd(), "data", "db.json");

let cache: Database | null = null;

export function readDb(): Database {
  if (cache) return cache;
  if (fs.existsSync(DB_PATH)) {
    cache = JSON.parse(fs.readFileSync(DB_PATH, "utf8")) as Database;
  } else {
    cache = seedDatabase();
    persist(cache);
  }
  return cache;
}

export function updateDb<T>(mutate: (db: Database) => T): T {
  const db = readDb();
  const result = mutate(db);
  persist(db);
  return result;
}

function persist(db: Database) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_PATH);
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
