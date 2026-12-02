import { fetchJson, toNumber } from "./http";
import type { Product, StoreAdapter } from "./types";

// Patrick Morin's storefront (Magento) renders search client-side from Bloomreach Discovery.
// The account/domain keys below are public: they are embedded in every search page.
// Bloomreach's index for this site carries no review fields, and product pages show no ratings.
const BR_ENDPOINT = "https://core.dxpapi.com/api/v1/core/";
const ACCOUNT_ID = "7570";
const DOMAIN_KEY = "patrickmorin_fr_new";
const SITE = "https://patrickmorin.com";

interface BrDoc {
  pid: string;
  title: string;
  brand?: string;
  price?: number;
  sale_price?: number;
  thumb_image?: string;
  url: string;
}

export const patrickMorin: StoreAdapter = {
  id: "patrick-morin",
  name: "Patrick Morin",
  homepage: SITE,
  providesRatings: false,
  searchUrl: (q) => `${SITE}/fr/catalogsearch/result/?q=${encodeURIComponent(q)}`,
  async search(query, limit) {
    const params = new URLSearchParams({
      account_id: ACCOUNT_ID,
      domain_key: DOMAIN_KEY,
      request_type: "search",
      search_type: "keyword",
      q: query,
      rows: String(limit),
      start: "0",
      fl: "pid,title,brand,price,sale_price,thumb_image,url",
      url: SITE,
      ref_url: SITE,
      _br_uid_2: "uid=reno-app",
    });
    const data = await fetchJson<{ response?: { docs: BrDoc[] } }>(`${BR_ENDPOINT}?${params}`);
    return (data.response?.docs ?? []).map((d): Product => {
      const price = toNumber(d.price);
      const sale = toNumber(d.sale_price);
      return {
        store: "patrick-morin",
        productId: d.pid,
        title: d.title,
        brand: d.brand,
        price: sale && sale > 0 ? sale : price,
        regularPrice: sale && price && sale < price ? price : undefined,
        currency: "CAD",
        url: d.url,
        imageUrl: d.thumb_image
          ? `${SITE}/${d.thumb_image.replace(/^\//, "")}?quality=80&bg-color=255,255,255&fit=bounds&width=400&height=400`
          : undefined,
      };
    });
  },
};
