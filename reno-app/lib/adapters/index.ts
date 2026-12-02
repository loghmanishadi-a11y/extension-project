import { canac } from "./canac";
import { bmr, homeDepot, rona } from "./htmlSearch";
import { patrickMorin } from "./patrickMorin";
import { BlockedError, type StoreAdapter, type StoreSearchResult } from "./types";

export const adapters: StoreAdapter[] = [homeDepot, rona, canac, bmr, patrickMorin];

// Per-instance cache: on serverless it only lives as long as a warm function instance.
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; result: StoreSearchResult }>();

export async function searchStore(adapter: StoreAdapter, query: string, limit = 12): Promise<StoreSearchResult> {
  const key = `${adapter.id}:${query.toLowerCase()}:${limit}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.result;

  const base = {
    store: adapter.id,
    storeName: adapter.name,
    searchUrl: adapter.searchUrl(query),
    providesRatings: adapter.providesRatings,
  };
  let result: StoreSearchResult;
  try {
    const products = await adapter.search(query, limit);
    result = { ...base, status: "ok", products };
  } catch (err) {
    const e = err as Error;
    result = { ...base, status: e instanceof BlockedError ? "blocked" : "error", message: e.message, products: [] };
  }
  if (result.status === "ok") cache.set(key, { at: Date.now(), result });
  return result;
}

export function searchAll(query: string, storeIds?: string[]): Promise<StoreSearchResult[]> {
  const selected = storeIds?.length ? adapters.filter((a) => storeIds.includes(a.id)) : adapters;
  return Promise.all(selected.map((a) => searchStore(a, query)));
}

export type { Product, StoreSearchResult } from "./types";
