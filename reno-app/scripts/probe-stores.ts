import { searchAll } from "../lib/adapters";

async function main() {
  const q = process.argv[2] ?? "vanité";
  const started = Date.now();
  for (const r of await searchAll(q)) {
    const rated = r.products.filter((p) => p.rating !== undefined).length;
    console.log(
      `${r.storeName.padEnd(18)} ${r.status.padEnd(8)} ${String(r.products.length).padStart(3)} produits, ${rated} notés` +
        (r.message ? `  — ${r.message}` : ""),
    );
  }
  console.log(`(${Date.now() - started} ms pour « ${q} »)`);
}

main();
