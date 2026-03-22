import { Router, Request, Response } from 'express';
import { getAggregatedIngredients } from '../services/sessions/sessionService';
import { getProgress } from '../workers/enrichmentWorker';

export const getItemsRouter = Router();

/**
 * GET /api/items/:sessionId
 *
 * Polling endpoint used by the frontend to track enrichment progress.
 *
 * Returns the in-memory working copy while enrichment is running (preserves
 * `undefined` pyaterochkaUrl for items not yet searched), and falls back to
 * the DB once enrichment is complete or if the server restarted.
 */
getItemsRouter.get('/:sessionId', (req: Request, res: Response) => {
  const { sessionId } = req.params;

  const entry = getProgress(sessionId);

  if (entry) {
    // Live progress: return in-memory state (may contain undefined pyaterochkaUrl)
    return res.json({ ingredients: entry.items, done: entry.done });
  }

  // Fallback: enrichment complete or server restarted — read from DB.
  // Only mark done if items actually have pyaterochkaUrl set (null or string).
  // If they're all undefined the worker hasn't started yet → keep polling.
  const ingredients = getAggregatedIngredients(sessionId) ?? [];
  const anyProcessed = ingredients.some((i) => i.pyaterochkaUrl !== undefined);
  return res.json({ ingredients, done: anyProcessed });
});
