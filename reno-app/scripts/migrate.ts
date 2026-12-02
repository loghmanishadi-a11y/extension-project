import { connection, getDb } from "../lib/db";

async function main() {
  try {
    await getDb();
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
  console.log(`Schéma à jour (${connection ? `Postgres via ${connection.envVar}` : "PGlite local dans .data/"}).`);
  process.exit(0);
}

main();
