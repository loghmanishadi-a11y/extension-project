const fmt = new Intl.NumberFormat("fr-CA", { style: "currency", currency: "CAD" });

export function formatPrice(price?: number) {
  return price === undefined || price === null ? "Prix non disponible" : fmt.format(price);
}

export interface Product {
  store: string;
  productId: string;
  title: string;
  brand?: string;
  price?: number;
  regularPrice?: number;
  currency: string;
  url: string;
  imageUrl?: string;
  rating?: number;
  reviewCount?: number;
}

export interface Selection extends Product {
  id: number;
  itemId: number;
  storeName: string;
}

export interface Item {
  id: number;
  name: string;
  searchQuery: string | null;
  quantity: number;
  notes: string | null;
  selectionCount: number;
}

export interface StoreResult {
  store: string;
  storeName: string;
  status: "ok" | "blocked" | "error";
  message?: string;
  searchUrl: string;
  products: Product[];
  providesRatings: boolean;
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Erreur ${res.status}`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}
