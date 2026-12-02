import { mkdir } from "node:fs/promises";
import path from "node:path";

type Row = Record<string, any>;
interface Queryable {
  query<T extends Row = Row>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS items (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  search_query TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS selections (
  id SERIAL PRIMARY KEY,
  item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  store TEXT NOT NULL,
  store_name TEXT NOT NULL,
  product_id TEXT NOT NULL,
  title TEXT NOT NULL,
  brand TEXT,
  price NUMERIC,
  regular_price NUMERIC,
  currency TEXT NOT NULL DEFAULT 'CAD',
  url TEXT NOT NULL,
  image_url TEXT,
  rating NUMERIC,
  review_count INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (item_id, store, product_id)
);
`;

/** A database problem whose message is safe and useful to show to the user. */
export class DbError extends Error {
  constructor(
    message: string,
    readonly code: "DB_NOT_CONFIGURED" | "DB_CONNECTION_FAILED",
  ) {
    super(message);
    this.name = "DbError";
  }
}

/**
 * Finds the Postgres connection string. The Vercel Storage (Neon) integration sets
 * DATABASE_URL/POSTGRES_URL, or <PREFIX>_DATABASE_URL when a custom prefix is chosen.
 */
function resolveConnection(): { envVar: string; url: string } | undefined {
  for (const name of ["DATABASE_URL", "POSTGRES_URL"]) {
    if (process.env[name]) return { envVar: name, url: process.env[name]! };
  }
  const prefixed = Object.keys(process.env)
    .filter((k) => /^[A-Z0-9_]+_(DATABASE_URL|POSTGRES_URL)$/.test(k) && process.env[k])
    .sort();
  return prefixed[0] ? { envVar: prefixed[0], url: process.env[prefixed[0]]! } : undefined;
}

export const connection = resolveConnection();
export const isVercel = Boolean(process.env.VERCEL);
export const driver: "postgres" | "pglite" | "none" = connection ? "postgres" : isVercel ? "none" : "pglite";

const NOT_CONFIGURED_MESSAGE =
  "Aucune base de données configurée sur Vercel : ajoutez une base Postgres (onglet Storage → Neon, connectée au projet) " +
  "pour qu'elle définisse DATABASE_URL, puis redéployez.";

async function connect(): Promise<Queryable> {
  if (connection) {
    const { Pool } = await import("pg");
    const local = /localhost|127\.0\.0\.1/.test(connection.url);
    return new Pool({
      connectionString: connection.url,
      max: 3,
      connectionTimeoutMillis: 5000,
      ssl: local ? undefined : { rejectUnauthorized: false },
    });
  }
  // The deployed filesystem is read-only, so the PGlite fallback can't work on Vercel.
  if (isVercel) throw new DbError(NOT_CONFIGURED_MESSAGE, "DB_NOT_CONFIGURED");
  // Local dev fallback: embedded Postgres (WASM) persisted on disk, no server needed.
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  await mkdir(path.dirname(dir), { recursive: true });
  return new PGlite(dir) as unknown as Queryable;
}

const g = globalThis as unknown as { __renoDb?: Promise<Queryable> };

export function getDb(): Promise<Queryable> {
  g.__renoDb ??= (async () => {
    const db = await connect();
    await migrate(db);
    return db;
  })().catch((err) => {
    g.__renoDb = undefined;
    if (err instanceof DbError) throw err;
    console.error("Database connection/migration failed:", err);
    throw new DbError(
      `Connexion à la base impossible (${connection?.envVar ?? driver}) : ${(err as Error).message}`,
      "DB_CONNECTION_FAILED",
    );
  });
  return g.__renoDb;
}

export async function dbStatus() {
  const started = Date.now();
  const base = { driver, envVar: connection?.envVar ?? null, vercel: isVercel };
  try {
    await (await getDb()).query("SELECT 1");
    return { ...base, ok: true as const, latencyMs: Date.now() - started };
  } catch (err) {
    const e = err as Error;
    return { ...base, ok: false as const, code: e instanceof DbError ? e.code : "DB_ERROR", error: e.message };
  }
}

export async function migrate(db: Queryable) {
  for (const stmt of SCHEMA.split(";").map((s) => s.trim()).filter(Boolean)) {
    await db.query(stmt);
  }
}

export async function query<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  const db = await getDb();
  return (await db.query<T>(sql, params)).rows;
}
