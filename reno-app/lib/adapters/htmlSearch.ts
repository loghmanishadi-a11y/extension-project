import { extractJsonLdProducts, fetchText } from "./http";
import type { StoreAdapter } from "./types";

interface HtmlStoreConfig {
  id: string;
  name: string;
  homepage: string;
  providesRatings: boolean;
  searchUrl: (q: string) => string;
}

/**
 * Adapter for retailers that only expose server-rendered HTML search pages.
 * It reads schema.org Product JSON-LD (which carries price, image and aggregateRating);
 * bot-protection pages are detected and surfaced as "blocked".
 */
export function htmlSearchAdapter(cfg: HtmlStoreConfig): StoreAdapter {
  return {
    ...cfg,
    async search(query, limit) {
      const html = await fetchText(cfg.searchUrl(query));
      const products = extractJsonLdProducts(html, cfg.id, cfg.homepage).slice(0, limit);
      if (products.length === 0) {
        throw new Error("Aucune donnée produit structurée trouvée dans la page de recherche.");
      }
      return products;
    },
  };
}

export const homeDepot = htmlSearchAdapter({
  id: "home-depot",
  name: "Home Depot Canada",
  homepage: "https://www.homedepot.ca",
  providesRatings: true,
  searchUrl: (q) => `https://www.homedepot.ca/search?q=${encodeURIComponent(q)}`,
});

export const rona = htmlSearchAdapter({
  id: "rona",
  name: "Rona",
  homepage: "https://www.rona.ca",
  providesRatings: true,
  searchUrl: (q) => `https://www.rona.ca/fr/recherche?q=${encodeURIComponent(q)}`,
});

export const bmr = htmlSearchAdapter({
  id: "bmr",
  name: "BMR",
  homepage: "https://www.bmr.ca",
  providesRatings: true,
  searchUrl: (q) => `https://www.bmr.ca/fr/catalogsearch/result/?q=${encodeURIComponent(q)}`,
});
