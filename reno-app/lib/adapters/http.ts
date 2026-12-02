import * as cheerio from "cheerio";
import { BlockedError, type Product } from "./types";

export const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  "Accept-Language": "fr-CA,fr;q=0.9,en-CA;q=0.8",
  Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
};

// Stores are queried in parallel, so this bounds the whole search under Vercel Hobby's 10 s limit.
const TIMEOUT_MS = Number(process.env.STORE_TIMEOUT_MS ?? 7000);

export async function fetchText(url: string, headers: Record<string, string> = {}): Promise<string> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { ...BROWSER_HEADERS, ...headers },
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    const e = err as Error;
    if (e.name === "TimeoutError" || e.name === "AbortError") {
      throw new BlockedError("Le site ne répond pas aux requêtes automatisées (connexion bloquée / délai dépassé).");
    }
    throw err;
  }
  const body = await res.text();
  detectBotWall(res, body);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return body;
}

export async function fetchJson<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
  const text = await fetchText(url, { Accept: "application/json", ...headers });
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new BlockedError("Réponse inattendue (non JSON) — probablement une page anti-robot.");
  }
}

function detectBotWall(res: Response, body: string) {
  const head = body.slice(0, 3000);
  if (res.headers.get("cf-mitigated") === "challenge" || /<title>(Just a moment|Un instant)/i.test(head)) {
    throw new BlockedError("Protégé par Cloudflare (défi anti-robot).");
  }
  if (/<title>Access Denied<\/title>/i.test(head)) {
    throw new BlockedError("Accès refusé par la protection Akamai.");
  }
  if (res.status === 403 || res.status === 429) {
    throw new BlockedError(`Accès refusé (HTTP ${res.status}).`);
  }
}

export function toNumber(v: unknown): number | undefined {
  if (v === null || v === undefined || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[^0-9.,-]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
}

/** Best-effort extraction of schema.org Product data embedded as JSON-LD in an HTML page. */
export function extractJsonLdProducts(html: string, store: string, baseUrl: string): Product[] {
  const $ = cheerio.load(html);
  const out: Product[] = [];
  const visit = (node: any): void => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    const type = node["@type"];
    if (type === "Product" || (Array.isArray(type) && type.includes("Product"))) {
      const offer = Array.isArray(node.offers) ? node.offers[0] : node.offers;
      const image = Array.isArray(node.image) ? node.image[0] : node.image;
      const url = node.url ?? offer?.url;
      if (node.name && url) {
        out.push({
          store,
          productId: String(node.sku ?? node.productID ?? url),
          title: String(node.name),
          brand: typeof node.brand === "string" ? node.brand : node.brand?.name,
          price: toNumber(offer?.price ?? offer?.lowPrice),
          currency: offer?.priceCurrency ?? "CAD",
          url: new URL(url, baseUrl).toString(),
          imageUrl: typeof image === "string" ? new URL(image, baseUrl).toString() : image?.url,
          rating: toNumber(node.aggregateRating?.ratingValue),
          reviewCount: toNumber(node.aggregateRating?.reviewCount ?? node.aggregateRating?.ratingCount),
        });
      }
    }
    if (Array.isArray(node.itemListElement)) visit(node.itemListElement.map((e: any) => e.item ?? e));
    if (node["@graph"]) visit(node["@graph"]);
  };
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      visit(JSON.parse($(el).contents().text()));
    } catch {
      /* ignore malformed blocks */
    }
  });
  return out;
}
