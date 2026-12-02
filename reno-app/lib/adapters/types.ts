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
  /** Average customer rating out of 5, when the retailer exposes it. */
  rating?: number;
  reviewCount?: number;
}

export type SearchStatus = "ok" | "blocked" | "error";

export interface StoreSearchResult {
  store: string;
  storeName: string;
  status: SearchStatus;
  message?: string;
  searchUrl: string;
  products: Product[];
  providesRatings: boolean;
}

export interface StoreAdapter {
  id: string;
  name: string;
  homepage: string;
  /** Whether this retailer's data source includes customer ratings. */
  providesRatings: boolean;
  searchUrl(query: string): string;
  search(query: string, limit: number): Promise<Product[]>;
}

export class BlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BlockedError";
  }
}
