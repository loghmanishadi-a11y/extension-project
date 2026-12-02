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

export const connectionString = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

async function connect(): Promise<Queryable> {
  if (connectionString) {
    const { Pool } = await import("pg");
    const local = /localhost|127\.0\.0\.1/.test(connectionString);
    return new Pool({ connectionString, max: 3, ssl: local ? undefined : { rejectUnauthorized: false } });
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL (ou POSTGRES_URL) manquant : ajoutez une base Postgres dans l'onglet Storage de Vercel.");
  }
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
    throw err;
  });
  return g.__renoDb;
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
