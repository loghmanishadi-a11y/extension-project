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

export interface Health {
  ok: boolean;
  db: { ok: boolean; driver: "postgres" | "pglite" | "none"; envVar: string | null; vercel: boolean; code?: string; error?: string };
  enabledStores: string[];
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

export const isDbError = (e: unknown) => e instanceof ApiError && !!e.code?.startsWith("DB_");

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new Error("Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.");
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let body: { error?: string; code?: string } = {};
    try {
      body = JSON.parse(text);
    } catch {
      /* non-JSON error page */
    }
    throw new ApiError(
      body.error ?? `Erreur du serveur (HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ""}).`,
      body.code,
    );
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}
