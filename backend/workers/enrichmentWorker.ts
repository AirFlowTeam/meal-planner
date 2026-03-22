import { chromium, Browser } from 'playwright';
import path from 'path';
import os from 'os';
import { InMemoryQueue } from '../lib/jobQueue';
import { logger } from '../utils/logger';
import {
  getAggregatedIngredients,
  saveIngredients,
} from '../services/sessions/sessionService';
import { normalizeProductName } from '../services/productService';
import type { AggregatedIngredient } from '../../types/ingredients';

// ── Queue ──────────────────────────────────────────────────────────────────

export interface EnrichmentJob {
  sessionId: string;
}

export const enrichmentQueue = new InMemoryQueue<EnrichmentJob>('product-enrichment');

// ── In-memory progress state ───────────────────────────────────────────────
//
// Stores the working ingredient list while enrichment is running.
// Keeps `pyaterochkaUrl: undefined` for items not yet processed — this
// distinction is lost when serialising to DB (undefined → null in JSON),
// so we expose this map to the polling route instead of reading from DB.

interface ProgressEntry {
  items: AggregatedIngredient[];
  done: boolean;
}

const progress = new Map<string, ProgressEntry>();

export function getProgress(sessionId: string): ProgressEntry | undefined {
  return progress.get(sessionId);
}

/**
 * Called by confirmMealPlan BEFORE adding to the queue so the progress map
 * is populated before the first poll can arrive.
 */
export function initProgress(sessionId: string, items: AggregatedIngredient[]): void {
  progress.set(sessionId, {
    items: items.map((i) => ({ ...i })), // pyaterochkaUrl: undefined preserved
    done: false,
  });
}

// ── Browser singleton ──────────────────────────────────────────────────────

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36';

let browser: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (!browser || !browser.isConnected()) {
    logger.info('[worker] launching Chromium');
    browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-blink-features=AutomationControlled',
      ],
    });
    logger.info('[worker] Chromium ready');
  }
  return browser;
}

// ── Per-item scraping ──────────────────────────────────────────────────────

const PAGE_TIMEOUT_MS = 10_000;

interface ScrapeResult {
  price: number | null;
  pyaterochkaUrl: string | null;
}

// Whether the shared browser context has visited the homepage yet
// (warm-up visit helps pass Cloudflare's first-party cookie challenge)
let homepageVisited = false;

async function scrapeOne(query: string): Promise<ScrapeResult> {
  const b = await getBrowser();
  const normalized = normalizeProductName(query);

  const ctx = await b.newContext({
    userAgent: USER_AGENT,
    locale: 'ru-RU',
    timezoneId: 'Europe/Moscow',
    viewport: { width: 1366, height: 768 },
  });

  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    // @ts-expect-error
    delete window.__playwright;
    // @ts-expect-error
    delete window.__pw_manual;
  });

  const page = await ctx.newPage();

  try {
    // First request in a fresh context: visit the homepage to get Cloudflare cookies
    if (!homepageVisited) {
      logger.info('[worker] warming up — visiting homepage');
      await page.goto('https://5ka.ru/', {
        waitUntil: 'domcontentloaded',
        timeout: PAGE_TIMEOUT_MS,
      });
      await page.waitForTimeout(1_200);
      homepageVisited = true;
    }

    const encoded = encodeURIComponent(normalized);
    const searchUrl = `https://5ka.ru/search/?query=${encoded}`;

    await page.goto(searchUrl, {
      waitUntil: 'domcontentloaded',
      timeout: PAGE_TIMEOUT_MS,
    });

    // Give React time to hydrate
    await page.waitForTimeout(1_500 + Math.floor(Math.random() * 600));

    // ── Debug screenshot (first item only) ─────────────────────────────
    if (query === query) { // always — remove condition to disable
      const screenshotFile = path.join(os.tmpdir(), `5ka-${normalized.slice(0, 20).replace(/\s/g, '_')}.png`);
      await page.screenshot({ path: screenshotFile, fullPage: false }).catch(() => undefined);
      logger.info('[worker] screenshot saved', { path: screenshotFile });
    }

    // ── Debug: log page state ───────────────────────────────────────────
    const pageDebug = await page.evaluate(() => ({
      title: document.title,
      bodySnippet: (document.body?.innerText ?? '').slice(0, 200).replace(/\n/g, ' '),
      allHrefs: Array.from(document.querySelectorAll('a'))
        .map((a) => a.getAttribute('href'))
        .filter((h): h is string => !!h && h.length > 1)
        .slice(0, 15),
    }));
    logger.info('[worker] page state', {
      query: normalized,
      title: pageDebug.title,
      body: pageDebug.bodySnippet,
      hrefs: pageDebug.allHrefs,
    });

    // ── Extract product link (broad match — any href containing the domain product path)
    const productHref = await page.evaluate((): string | null => {
      for (const a of Array.from(document.querySelectorAll<HTMLAnchorElement>('a'))) {
        const href = a.getAttribute('href') ?? '';
        // 5ka product URLs: /product/some-slug/ or /product/12345/
        if (/\/product\//i.test(href) && !/\/(search|catalog|category)\//i.test(href)) {
          return href;
        }
      }
      return null;
    });

    if (!productHref) {
      logger.info('[worker] no product link found', { query: normalized });
      return { price: null, pyaterochkaUrl: null };
    }

    const pyaterochkaUrl = productHref.startsWith('http')
      ? productHref
      : `https://5ka.ru${productHref}`;

    // ── Extract price ───────────────────────────────────────────────────

    const price = await page.evaluate((): number | null => {
      const candidates = [
        '[class*="price"]',
        '[class*="Price"]',
        '[data-test*="price"]',
        '[class*="cost"]',
        '[class*="Cost"]',
      ];
      for (const sel of candidates) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const text = el.textContent ?? '';
        const m = text.match(/(\d[\d\s]*(?:[.,]\d+)?)/);
        if (m) {
          const n = parseFloat(m[1].replace(/\s/g, '').replace(',', '.'));
          if (isFinite(n) && n > 0) return n;
        }
      }
      return null;
    });

    return { price, pyaterochkaUrl };
  } finally {
    // Always close context — releases page memory
    await ctx.close().catch(() => undefined);
  }
}

// ── Retry wrapper ──────────────────────────────────────────────────────────

async function scrapeWithRetry(name: string): Promise<ScrapeResult> {
  for (let attempt = 0; attempt <= 1; attempt++) {
    try {
      return await scrapeOne(name);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.warn(`[worker] scrape attempt ${attempt + 1} failed`, { name, error: msg });
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 1_500));
      }
    }
  }
  return { price: null, pyaterochkaUrl: null };
}

// ── Concurrency helper ─────────────────────────────────────────────────────

const CONCURRENCY = 2; // keep low — 5ka.ru is bot-sensitive

async function withConcurrency<T>(
  items: T[],
  limit: number,
  handler: (item: T, index: number) => Promise<void>,
): Promise<void> {
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      await handler(items[i], i);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker()),
  );
}

// ── Job handler ────────────────────────────────────────────────────────────

enrichmentQueue.process(async ({ sessionId }) => {
  logger.info('[worker] job started', { sessionId });

  const stored = getAggregatedIngredients(sessionId);
  if (!stored || stored.length === 0) {
    logger.warn('[worker] no ingredients found, skipping', { sessionId });
    return;
  }

  // Initialise progress entry with undefined pyaterochkaUrl (= not yet searched)
  const working: AggregatedIngredient[] = stored.map((i) => ({ ...i }));
  progress.set(sessionId, { items: working, done: false });

  await withConcurrency(stored, CONCURRENCY, async (item, index) => {
    logger.info('[worker] item processing', { name: item.name, index });

    const result = await scrapeWithRetry(item.name);

    // Update working copy in-place (JS is single-threaded — safe)
    working[index] = {
      ...item,
      price: result.price ?? null,
      pyaterochkaUrl: result.pyaterochkaUrl ?? null,
    };

    if (result.pyaterochkaUrl) {
      logger.info('[worker] success', {
        name: item.name,
        price: result.price,
        url: result.pyaterochkaUrl,
      });
    } else {
      logger.info('[worker] failed (not found)', { name: item.name });
    }

    // Persist after each item so the PDF route always has up-to-date data
    saveIngredients(sessionId, working);
  });

  // Mark done
  progress.set(sessionId, { items: working, done: true });
  saveIngredients(sessionId, working); // final authoritative save

  const found = working.filter((i) => i.pyaterochkaUrl).length;
  logger.info('[worker] job completed', {
    sessionId,
    total: working.length,
    found,
    notFound: working.length - found,
  });

  // Clean up in-memory state after 5 minutes
  setTimeout(() => progress.delete(sessionId), 5 * 60 * 1_000);
});
