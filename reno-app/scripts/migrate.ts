import { connectionString, getDb } from "../lib/db";

async function main() {
  await getDb();
  console.log(`Schéma à jour (${connectionString ? "Postgres via DATABASE_URL/POSTGRES_URL" : "PGlite local dans .data/"}).`);
  process.exit(0);
}

main();
