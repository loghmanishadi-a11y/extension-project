"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { api, isDbError, type Item, type Product, type Selection, type StoreResult } from "@/components/format";

type Draft = { name: string; searchQuery: string; quantity: string; notes: string };
const emptyDraft: Draft = { name: "", searchQuery: "", quantity: "1", notes: "" };

const STATUS_LABEL: Record<StoreResult["status"], string> = {
  ok: "Disponible",
  blocked: "Bloqué",
  error: "Indisponible",
};

export default function WishListPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(emptyDraft);
  const [activeId, setActiveId] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    try {
      setItems(await api<Item[]>("/api/items"));
      setError(undefined);
    } catch (e) {
      // DB failures are already explained by the banner at the top of the page.
      setError(isDbError(e) ? "La liste ne peut pas être chargée (base de données indisponible)." : (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toBody = (d: Draft) =>
    JSON.stringify({ name: d.name, searchQuery: d.searchQuery, quantity: Number(d.quantity) || 1, notes: d.notes });

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.name.trim()) {
      setFormError("Indiquez le nom de l'élément.");
      return;
    }
    setAdding(true);
    setFormError(undefined);
    try {
      const item = await api<Item>("/api/items", { method: "POST", body: toBody(draft) });
      setDraft(emptyDraft);
      await refresh();
      setActiveId(item.id);
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setAdding(false);
    }
  }

  async function saveEdit(id: number) {
    try {
      await api(`/api/items/${id}`, { method: "PUT", body: toBody(editDraft) });
      setEditingId(null);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function removeItem(item: Item) {
    if (!confirm(`Supprimer « ${item.name} » et ses produits choisis ?`)) return;
    try {
      await api(`/api/items/${item.id}`, { method: "DELETE" });
      if (activeId === item.id) setActiveId(null);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const active = items.find((i) => i.id === activeId);

  return (
    <div className="layout">
      <section className="panel">
        <h1>Liste de souhaits</h1>
        <p className="muted">Les éléments dont vous avez besoin pour la salle de bain.</p>

        <form className="item-form" onSubmit={addItem}>
          <input
            placeholder="Ex. : vanité 30 po, toilette, carrelage…"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            required
          />
          <div className="row">
            <input
              placeholder="Mots-clés de recherche (optionnel)"
              value={draft.searchQuery}
              onChange={(e) => setDraft({ ...draft, searchQuery: e.target.value })}
            />
            <input
              type="number"
              min={1}
              className="qty"
              title="Quantité"
              value={draft.quantity}
              onChange={(e) => setDraft({ ...draft, quantity: e.target.value })}
            />
          </div>
          <button className="btn btn--primary" type="submit" disabled={adding}>
            {adding ? "Ajout…" : "+ Ajouter"}
          </button>
          {formError && (
            <p className="alert" role="alert">
              L'élément n'a pas été ajouté : {formError}
            </p>
          )}
        </form>

        {error && <p className="alert">{error}</p>}
        {loading ? (
          <p className="muted">Chargement…</p>
        ) : items.length === 0 ? (
          !error && <p className="empty">Votre liste est vide. Ajoutez un premier élément ci-dessus.</p>
        ) : (
          <ul className="items">
            {items.map((item) =>
              editingId === item.id ? (
                <li key={item.id} className="item item--editing">
                  <input value={editDraft.name} onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })} />
                  <div className="row">
                    <input
                      placeholder="Mots-clés de recherche"
                      value={editDraft.searchQuery}
                      onChange={(e) => setEditDraft({ ...editDraft, searchQuery: e.target.value })}
                    />
                    <input
                      type="number"
                      min={1}
                      className="qty"
                      value={editDraft.quantity}
                      onChange={(e) => setEditDraft({ ...editDraft, quantity: e.target.value })}
                    />
                  </div>
                  <textarea
                    placeholder="Notes"
                    value={editDraft.notes}
                    onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
                  />
                  <div className="row row--end">
                    <button className="btn" onClick={() => setEditingId(null)}>
                      Annuler
                    </button>
                    <button className="btn btn--primary" onClick={() => saveEdit(item.id)}>
                      Enregistrer
                    </button>
                  </div>
                </li>
              ) : (
                <li
                  key={item.id}
                  className={`item${activeId === item.id ? " item--active" : ""}`}
                  onClick={() => setActiveId(item.id)}
                >
                  <div className="item__main">
                    <strong>{item.name}</strong>
                    <span className="muted small">
                      Qté {item.quantity}
                      {item.searchQuery ? ` · recherche « ${item.searchQuery} »` : ""}
                    </span>
                    {item.notes && <span className="small">{item.notes}</span>}
                  </div>
                  <span className={`pill${item.selectionCount ? " pill--ok" : ""}`}>
                    {item.selectionCount} choisi{item.selectionCount > 1 ? "s" : ""}
                  </span>
                  <div className="item__actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      className="icon"
                      title="Modifier"
                      onClick={() => {
                        setEditingId(item.id);
                        setEditDraft({
                          name: item.name,
                          searchQuery: item.searchQuery ?? "",
                          quantity: String(item.quantity),
                          notes: item.notes ?? "",
                        });
                      }}
                    >
                      ✎
                    </button>
                    <button className="icon icon--danger" title="Supprimer" onClick={() => removeItem(item)}>
                      🗑
                    </button>
                  </div>
                </li>
              ),
            )}
          </ul>
        )}
      </section>

      <section className="panel panel--wide">
        {active ? (
          <SearchPanel key={active.id} item={active} onSelectionChange={refresh} />
        ) : (
          <div className="empty empty--big">
            <h2>Sélectionnez un élément</h2>
            <p>Choisissez un élément de la liste pour chercher des produits dans les magasins.</p>
          </div>
        )}
      </section>
    </div>
  );
}

function SearchPanel({ item, onSelectionChange }: { item: Item; onSelectionChange: () => void }) {
  const [query, setQuery] = useState(item.searchQuery || item.name);
  const [results, setResults] = useState<StoreResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [selections, setSelections] = useState<Selection[]>([]);
  const [busyKey, setBusyKey] = useState<string>();

  const [panelError, setPanelError] = useState<string>();

  const loadSelections = useCallback(async () => {
    try {
      setSelections(await api<Selection[]>(`/api/items/${item.id}/selections`));
      setPanelError(undefined);
    } catch (e) {
      setPanelError((e as Error).message);
    }
  }, [item.id]);

  // One request per store so fast stores render while slow or blocked ones are still timing out.
  const search = useCallback(async (q: string) => {
    if (!q.trim()) return;
    setSearching(true);
    try {
      const stores = await api<{ id: string; name: string }[]>("/api/stores");
      setResults(null);
      const order = stores.map((s) => s.id);
      await Promise.all(
        stores.map(async (s) => {
          let r: StoreResult;
          try {
            [r] = await api<StoreResult[]>(`/api/search?q=${encodeURIComponent(q.trim())}&stores=${s.id}`);
          } catch (e) {
            r = { store: s.id, storeName: s.name, status: "error", message: (e as Error).message, searchUrl: "#", products: [], providesRatings: false };
          }
          setResults((prev) =>
            [...(prev ?? []).filter((x) => x.store !== s.id), r].sort((a, b) => order.indexOf(a.store) - order.indexOf(b.store)),
          );
        }),
      );
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    loadSelections();
    search(item.searchQuery || item.name);
  }, [item, loadSelections, search]);

  const selectedByKey = useMemo(
    () => new Map(selections.map((s) => [`${s.store}:${s.productId}`, s])),
    [selections],
  );

  async function toggle(p: Product, storeName: string) {
    const key = `${p.store}:${p.productId}`;
    setBusyKey(key);
    try {
      const existing = selectedByKey.get(key);
      if (existing) {
        await api(`/api/selections/${existing.id}`, { method: "DELETE" });
      } else {
        await api(`/api/items/${item.id}/selections`, { method: "POST", body: JSON.stringify({ ...p, storeName }) });
      }
      await loadSelections();
      onSelectionChange();
    } catch (e) {
      setPanelError((e as Error).message);
    } finally {
      setBusyKey(undefined);
    }
  }

  return (
    <div>
      <div className="search-head">
        <div>
          <h2>{item.name}</h2>
          <p className="muted small">{selections.length} produit(s) choisi(s) pour cet élément</p>
        </div>
        <form
          className="search-bar"
          onSubmit={(e) => {
            e.preventDefault();
            search(query);
          }}
        >
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher…" />
          <button className="btn btn--primary" disabled={searching}>
            {searching ? "Recherche…" : "Rechercher"}
          </button>
        </form>
      </div>

      {results && (
        <div className="store-chips">
          {results.map((r) => (
            <a key={r.store} href={`#store-${r.store}`} className={`chip chip--${r.status}`}>
              {r.storeName} · {r.status === "ok" ? `${r.products.length} résultats` : STATUS_LABEL[r.status]}
            </a>
          ))}
        </div>
      )}

      {panelError && (
        <p className="alert" role="alert">
          {panelError}
        </p>
      )}
      {searching && <p className="muted small">Interrogation des magasins en cours…</p>}

      {results?.map((r) => (
        <section key={r.store} id={`store-${r.store}`} className="store">
          <header className="store__head">
            <h3>{r.storeName}</h3>
            <span className={`badge badge--${r.status}`}>{STATUS_LABEL[r.status]}</span>
            <a className="store__link" href={r.searchUrl} target="_blank" rel="noreferrer">
              Voir sur le site ↗
            </a>
          </header>
          {r.status === "ok" ? (
            r.products.length ? (
              <div className="grid">
                {r.products.map((p) => (
                  <ProductCard
                    key={p.productId}
                    product={p}
                    storeName={r.storeName}
                    liked={selectedByKey.has(`${p.store}:${p.productId}`)}
                    busy={busyKey === `${p.store}:${p.productId}`}
                    onToggle={() => toggle(p, r.storeName)}
                  />
                ))}
              </div>
            ) : (
              <p className="muted">Aucun résultat pour cette recherche.</p>
            )
          ) : (
            <div className="fallback">
              <p>
                La recherche automatique n'est pas possible pour ce magasin : <em>{r.message}</em>
              </p>
              <a className="btn" href={r.searchUrl} target="_blank" rel="noreferrer">
                Rechercher « {query} » sur {r.storeName} ↗
              </a>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
