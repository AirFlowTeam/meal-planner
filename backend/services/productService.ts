import axios from 'axios';
import { logger } from '../utils/logger';

// ── Constants ────────────────────────────────────────────────────────────────

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
    '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'application/json',
  'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
  'Referer': 'https://5ka.ru/',
};

const TIMEOUT_MS = 5_000; // reduced — fail fast if API is unavailable

// ── Normalization ─────────────────────────────────────────────────────────────

/**
 * Strip weight/volume suffixes and numbers from a product name.
 * "Куриная грудка 250 г" → "куриная грудка"
 */
export function normalizeProductName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\d+[\s]*(?:г|гр|g|мл|ml|кг|kg|л|l)\b/gi, '') // "250 г", "500мл"
    .replace(/\b\d+\b/g, '')                                  // standalone numbers
    .replace(/\s+/g, ' ')
    .trim();
}

// ── Raw product shape ─────────────────────────────────────────────────────────

interface RawProduct {
  id?: number | string;
  plu?: number | string;
  slug?: string;
  name?: string;
  title?: string;
  price?: number | string;
}

// ── Result shape ──────────────────────────────────────────────────────────────

export interface ProductSearchResult {
  name: string;
  price: number | null;
  pyaterochkaUrl: string | null;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Pull the first product out of the various response shapes 5ka.ru may return.
 */
export function extractProduct(data: unknown): RawProduct | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;

  const items =
    (d['results'] as RawProduct[] | undefined) ??
    (d['products'] as RawProduct[] | undefined) ??
    ((d['data'] as Record<string, unknown> | undefined)?.['results'] as RawProduct[] | undefined) ??
    (Array.isArray(data) ? (data as RawProduct[]) : undefined) ??
    [];

  return items.length > 0 ? items[0] : null;
}

/**
 * Build a direct product page URL from a raw product object.
 * Returns null if no usable identifier is available.
 */
export function buildProductUrl(product: RawProduct): string | null {
  // Prefer slug, then PLU, then numeric id
  const identifier = product.slug ?? product.plu ?? product.id;
  if (!identifier) return null;
  const url = `https://5ka.ru/product/${identifier}/`;
  // Sanity-check: must not look like a search or category page
  if (/\/(search|catalog|category)/i.test(url)) return null;
  return url;
}

function parsePrice(raw: number | string | undefined): number | null {
  if (raw === undefined || raw === null) return null;
  const n = typeof raw === 'string' ? parseFloat(raw.replace(',', '.')) : raw;
  return isFinite(n) ? Math.round(n * 100) / 100 : null;
}

// ── Retry helper ─────────────────────────────────────────────────────────────

async function withRetry<T>(fn: () => Promise<T>, retries = 1, delayMs = 1_000): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (retries > 0) {
      logger.info('[productService] retrying', { retriesLeft: retries, delayMs });
      await new Promise((r) => setTimeout(r, delayMs));
      return withRetry(fn, retries - 1, delayMs);
    }
    throw err;
  }
}

// ── Main search ───────────────────────────────────────────────────────────────

const ENDPOINTS = [
  (q: string) =>
    `https://5ka.ru/api/v2/products/search?text=${encodeURIComponent(q)}`,
  (q: string) =>
    `https://5ka.ru/api/v2/search?text=${encodeURIComponent(q)}`,
];

/**
 * Search Pyaterochka for a product by name.
 * Returns a direct product URL or null — never returns a fake/search URL.
 */
export async function searchPyaterochka(query: string): Promise<ProductSearchResult> {
  const normalizedQuery = normalizeProductName(query);
  logger.info('[productService] searching', { original: query, normalized: normalizedQuery });

  for (const buildUrl of ENDPOINTS) {
    const url = buildUrl(normalizedQuery);
    try {
      const { data } = await withRetry(() =>
        axios.get(url, { headers: HEADERS, timeout: TIMEOUT_MS }),
      );

      logger.info('[productService] API response', {
        url,
        keys: typeof data === 'object' && data ? Object.keys(data) : String(data),
        resultCount: (data?.results ?? data?.products ?? []).length,
      });

      const product = extractProduct(data);
      if (!product) {
        logger.info('[productService] no product extracted from response', { url });
        continue;
      }

      logger.info('[productService] selected product', {
        id: product.id,
        plu: product.plu,
        slug: product.slug,
        name: product.name ?? product.title,
        price: product.price,
      });

      const result: ProductSearchResult = {
        name: (product.name ?? product.title ?? query) as string,
        price: parsePrice(product.price),
        pyaterochkaUrl: buildProductUrl(product),
      };

      logger.info('[productService] result', { query, ...result });
      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.info('[productService] endpoint failed', { url, error: msg });
      // Try next endpoint
    }
  }

  logger.info('[productService] all endpoints failed, returning null', { query });
  return { name: query, price: null, pyaterochkaUrl: null };
}
