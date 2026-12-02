import type { Product } from "./adapters";
import { query } from "./db";

export interface Item {
  id: number;
  name: string;
  searchQuery: string | null;
  quantity: number;
  notes: string | null;
  createdAt: string;
  selectionCount: number;
}

export interface Selection extends Product {
  id: number;
  itemId: number;
  storeName: string;
}

const num = (v: unknown) => (v === null || v === undefined ? undefined : Number(v));

function toItem(r: any): Item {
  return {
    id: r.id,
    name: r.name,
    searchQuery: r.search_query,
    quantity: r.quantity,
    notes: r.notes,
    createdAt: new Date(r.created_at).toISOString(),
    selectionCount: Number(r.selection_count ?? 0),
  };
}

function toSelection(r: any): Selection {
  return {
    id: r.id,
    itemId: r.item_id,
    store: r.store,
    storeName: r.store_name,
    productId: r.product_id,
    title: r.title,
    brand: r.brand ?? undefined,
    price: num(r.price),
    regularPrice: num(r.regular_price),
    currency: r.currency,
    url: r.url,
    imageUrl: r.image_url ?? undefined,
    rating: num(r.rating),
    reviewCount: num(r.review_count),
  };
}

export async function listItems(): Promise<Item[]> {
  const rows = await query(
    `SELECT i.*, (SELECT count(*) FROM selections s WHERE s.item_id = i.id) AS selection_count
     FROM items i ORDER BY i.created_at, i.id`,
  );
  return rows.map(toItem);
}

export async function getItem(id: number): Promise<Item | undefined> {
  const rows = await query(
    `SELECT i.*, (SELECT count(*) FROM selections s WHERE s.item_id = i.id) AS selection_count
     FROM items i WHERE i.id = $1`,
    [id],
  );
  return rows[0] ? toItem(rows[0]) : undefined;
}

export interface ItemInput {
  name: string;
  searchQuery?: string | null;
  quantity?: number;
  notes?: string | null;
}

export async function createItem(input: ItemInput): Promise<Item> {
  const [r] = await query(
    `INSERT INTO items (name, search_query, quantity, notes) VALUES ($1, $2, $3, $4) RETURNING *`,
    [input.name, input.searchQuery || null, input.quantity ?? 1, input.notes || null],
  );
  return toItem(r);
}

export async function updateItem(id: number, input: ItemInput): Promise<Item | undefined> {
  const rows = await query(
    `UPDATE items SET name = $2, search_query = $3, quantity = $4, notes = $5 WHERE id = $1 RETURNING *`,
    [id, input.name, input.searchQuery || null, input.quantity ?? 1, input.notes || null],
  );
  return rows[0] ? getItem(id) : undefined;
}

export async function deleteItem(id: number): Promise<boolean> {
  const rows = await query(`DELETE FROM items WHERE id = $1 RETURNING id`, [id]);
  return rows.length > 0;
}

export async function listSelections(itemId?: number): Promise<Selection[]> {
  const rows = itemId
    ? await query(`SELECT * FROM selections WHERE item_id = $1 ORDER BY created_at`, [itemId])
    : await query(`SELECT * FROM selections ORDER BY item_id, created_at`);
  return rows.map(toSelection);
}

export async function addSelection(itemId: number, p: Product & { storeName: string }): Promise<Selection> {
  const [r] = await query(
    `INSERT INTO selections
       (item_id, store, store_name, product_id, title, brand, price, regular_price, currency, url, image_url, rating, review_count)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     ON CONFLICT (item_id, store, product_id) DO UPDATE SET
       title = EXCLUDED.title, price = EXCLUDED.price, regular_price = EXCLUDED.regular_price,
       image_url = EXCLUDED.image_url, rating = EXCLUDED.rating, review_count = EXCLUDED.review_count
     RETURNING *`,
    [
      itemId, p.store, p.storeName, p.productId, p.title, p.brand ?? null, p.price ?? null,
      p.regularPrice ?? null, p.currency || "CAD", p.url, p.imageUrl ?? null, p.rating ?? null, p.reviewCount ?? null,
    ],
  );
  return toSelection(r);
}

export async function deleteSelection(id: number): Promise<boolean> {
  const rows = await query(`DELETE FROM selections WHERE id = $1 RETURNING id`, [id]);
  return rows.length > 0;
}
