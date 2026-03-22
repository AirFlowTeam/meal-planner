import { Router, Request, Response } from 'express';
import {
  getSession,
  getAggregatedIngredients,
  saveIngredients,
} from '../services/sessions/sessionService';
import { searchPyaterochka } from '../services/productService';
import { logger } from '../utils/logger';
import type { AggregatedIngredient } from '../../types/ingredients';

export const searchProductsRouter = Router();

const CONCURRENCY = 5;       // max parallel requests to 5ka.ru
const BATCH_DELAY_MS = 300;  // pause between each item within a worker to avoid 403

/**
 * Run `tasks` with at most `limit` workers running concurrently.
 * Results are returned in the original task order.
 * Each worker adds BATCH_DELAY_MS after completing an item before picking the next.
 */
async function withConcurrency<T>(
  tasks: Array<() => Promise<T>>,
  limit: number,
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < tasks.length) {
      const i = nextIndex++;
      results[i] = await tasks[i]();
      if (nextIndex < tasks.length) {
        await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
      }
    }
  }

  // Spin up min(limit, tasks.length) workers; all race to drain the queue
  await Promise.all(
    Array.from({ length: Math.min(limit, tasks.length) }, () => worker()),
  );

  return results;
}

/**
 * POST /api/search/:sessionId
 *
 * Enriches the stored ingredient list with Pyaterochka product data.
 * - Max 5 concurrent requests
 * - Per-item errors are isolated: failed items get { price: null, pyaterochkaUrl: null }
 * - Saves the enriched list and returns it
 */
searchProductsRouter.post('/:sessionId', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;

    const session = getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const ingredients = getAggregatedIngredients(sessionId);
    if (!ingredients || ingredients.length === 0) {
      return res.status(404).json({ error: 'No ingredients found for this session' });
    }

    logger.info('[enrichment] started', { sessionId, count: ingredients.length, concurrency: CONCURRENCY });

    const tasks = ingredients.map((item) => async (): Promise<AggregatedIngredient> => {
      try {
        const result = await searchPyaterochka(item.name);
        logger.info('[enrichment] item done', {
          name: item.name,
          price: result.price,
          url: result.pyaterochkaUrl ?? 'null',
        });
        return {
          ...item,
          price: result.price ?? null,
          pyaterochkaUrl: result.pyaterochkaUrl ?? null,
        };
      } catch (err) {
        // searchPyaterochka already has internal fallback — this catches truly unexpected errors
        const msg = err instanceof Error ? err.message : String(err);
        logger.error('[enrichment] item failed', { name: item.name, error: msg });
        return {
          ...item,
          price: null,
          pyaterochkaUrl: null,
        };
      }
    });

    const enriched = await withConcurrency(tasks, CONCURRENCY);

    const found = enriched.filter((i) => i.pyaterochkaUrl).length;
    logger.info('[enrichment] completed', { sessionId, total: enriched.length, found, notFound: enriched.length - found });

    saveIngredients(sessionId, enriched);
    logger.info('[enrichment] saved', { sessionId });

    return res.json({ ingredients: enriched });
  } catch (err) {
    logger.error('[enrichment] route error', err);
    return res.status(500).json({ error: 'Failed to search products' });
  }
});
