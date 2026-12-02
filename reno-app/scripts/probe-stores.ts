import { allAdapters, searchStore } from "../lib/adapters";

// Probes every adapter, including the ones disabled via ENABLED_STORES.
async function main() {
  const q = process.argv[2] ?? "vanité";
  const started = Date.now();
  for (const r of await Promise.all(allAdapters.map((a) => searchStore(a, q)))) {
    const rated = r.products.filter((p) => p.rating !== undefined).length;
    console.log(
      `${r.storeName.padEnd(18)} ${r.status.padEnd(8)} ${String(r.products.length).padStart(3)} produits, ${rated} notés` +
        (r.message ? `  — ${r.message}` : ""),
    );
  }
  console.log(`(${Date.now() - started} ms pour « ${q} »)`);
}

main();
