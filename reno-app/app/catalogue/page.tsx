"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { api, formatPrice, type Item, type Selection } from "@/components/format";

type CatalogueItem = Item & { selections: Selection[] };

export default function CataloguePage() {
  const [data, setData] = useState<CatalogueItem[] | null>(null);
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    try {
      setData(await api<CatalogueItem[]>("/api/catalogue"));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(id: number) {
    try {
      await api(`/api/selections/${id}`, { method: "DELETE" });
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (error) return <p className="alert">{error}</p>;
  if (!data) return <p className="muted">Chargement…</p>;

  const withSelections = data.filter((i) => i.selections.length);
  const count = withSelections.reduce((n, i) => n + i.selections.length, 0);
  // Estimate = cheapest chosen option per item × quantity.
  const estimate = withSelections.reduce((sum, i) => {
    const prices = i.selections.map((s) => s.price).filter((p): p is number => p !== undefined);
    return prices.length ? sum + Math.min(...prices) * i.quantity : sum;
  }, 0);

  return (
    <div>
      <div className="catalogue-head">
        <div>
          <h1>Catalogue</h1>
          <p className="muted">Les produits que vous avez choisis, regroupés par élément de la liste.</p>
        </div>
        <div className="summary">
          <div>
            <span className="summary__n">{count}</span>
            <span className="muted small">produits choisis</span>
          </div>
          <div>
            <span className="summary__n">{formatPrice(estimate)}</span>
            <span className="muted small">estimation (option la moins chère × qté)</span>
          </div>
        </div>
      </div>

      {withSelections.length === 0 ? (
        <div className="empty empty--big">
          <h2>Aucun produit choisi</h2>
          <p>
            Allez dans la <Link href="/">liste de souhaits</Link>, lancez une recherche et cliquez sur « ♡ Choisir ».
          </p>
        </div>
      ) : (
        withSelections.map((item) => (
          <section key={item.id} className="store">
            <header className="store__head">
              <h3>{item.name}</h3>
              <span className="muted small">Qté {item.quantity}</span>
            </header>
            <div className="grid">
              {item.selections.map((s) => (
                <ProductCard key={s.id} product={s} storeName={s.storeName} liked onToggle={() => remove(s.id)} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
