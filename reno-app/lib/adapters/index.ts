import { canac } from "./canac";
import { bmr, homeDepot, rona } from "./htmlSearch";
import { patrickMorin } from "./patrickMorin";
import { BlockedError, type StoreAdapter, type StoreSearchResult } from "./types";

export const allAdapters: StoreAdapter[] = [homeDepot, rona, canac, bmr, patrickMorin];

// Home Depot, Rona, Canac and BMR block datacenter IPs (Cloudflare/Akamai), so only
// Patrick Morin is enabled by default. Override with e.g. ENABLED_STORES=patrick-morin,canac
// or ENABLED_STORES=all.
const DEFAULT_ENABLED_STORES = ["patrick-morin"];

function enabledStoreIds(): string[] {
  const raw = process.env.ENABLED_STORES?.trim();
  if (!raw) return DEFAULT_ENABLED_STORES;
  if (raw === "all") return allAdapters.map((a) => a.id);
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

export const adapters: StoreAdapter[] = allAdapters.filter((a) => enabledStoreIds().includes(a.id));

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
