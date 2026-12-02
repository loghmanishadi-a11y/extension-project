import { fetchJson, toNumber } from "./http";
import type { Product, StoreAdapter } from "./types";

// Canac's Angular storefront talks to a standard SAP Commerce Cloud OCC API (base site "canac").
// The API sits behind Cloudflare; from datacenter IPs it answers with a challenge page,
// which fetchJson reports as BlockedError so the UI falls back to a search link.
const OCC = "https://apisapcc.canac.ca/occ/v2/canac";
const SITE = "https://www.canac.ca";

interface OccProduct {
  code: string;
  name: string;
  manufacturer?: string;
  url?: string;
  price?: { value?: number };
  images?: { url: string; format?: string }[];
  averageRating?: number;
  numberOfReviews?: number;
}

export const canac: StoreAdapter = {
  id: "canac",
  name: "Canac",
  homepage: SITE,
  providesRatings: true,
  searchUrl: (q) => `${SITE}/fr/recherche?q=${encodeURIComponent(q)}`,
  async search(query, limit) {
    const params = new URLSearchParams({ query, pageSize: String(limit), fields: "FULL", lang: "fr", curr: "CAD" });
    const data = await fetchJson<{ products?: OccProduct[] }>(`${OCC}/products/search?${params}`, {
      Origin: SITE,
      Referer: `${SITE}/`,
    });
    return (data.products ?? []).map((p): Product => {
      const img = p.images?.find((i) => i.format === "product") ?? p.images?.[0];
      return {
        store: "canac",
        productId: p.code,
        title: p.name.replace(/<[^>]+>/g, ""),
        brand: p.manufacturer,
        price: toNumber(p.price?.value),
        currency: "CAD",
        url: p.url ? `${SITE}/fr${p.url}` : `${SITE}/fr/recherche?q=${encodeURIComponent(p.code)}`,
        imageUrl: img ? new URL(img.url, "https://apisapcc.canac.ca").toString() : undefined,
        rating: p.numberOfReviews ? toNumber(p.averageRating) : undefined,
        reviewCount: toNumber(p.numberOfReviews),
      };
    });
  },
};
