import { Router, Request, Response } from 'express';
import {
  getSession,
  getLatestMealPlan,
  updateSessionStatus,
  saveIngredients,
} from '../services/sessions/sessionService';
import { extractAllIngredients } from '../services/ingredients/ingredientExtractor';
import { aggregateIngredients } from '../services/ingredients/ingredientAggregator';
import { logger } from '../utils/logger';

export const confirmMealPlanRouter = Router();

function pyaterochkaGoogleUrl(name: string): string {
  const query = `${name.toLowerCase().trim()} доставка пятерочка`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

function yandexSearchUrl(name: string): string {
  const query = `${name.toLowerCase().trim()} доставка пятерочка`;
  return `https://yandex.ru/search/?text=${encodeURIComponent(query)}`;
}

confirmMealPlanRouter.post('/', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.body as { sessionId: string };

    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' });
    }

    const session = getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const plan = getLatestMealPlan(sessionId);
    if (!plan) {
      return res.status(404).json({ error: 'No meal plan found' });
    }

    updateSessionStatus(sessionId, 'plan_confirmed');

    const rawIngredients = extractAllIngredients(plan);
    const aggregated = aggregateIngredients(rawIngredients);

    const enriched = aggregated.map((item) => ({
      ...item,
      pyaterochkaUrl: pyaterochkaGoogleUrl(item.name),
      yandexUrl: yandexSearchUrl(item.name),
    }));

    saveIngredients(sessionId, enriched);

    logger.info('Meal plan confirmed', { sessionId, ingredientCount: enriched.length });

    return res.json({ ingredients: enriched });
  } catch (err) {
    logger.error('confirmMealPlan route error', err);
    return res.status(500).json({ error: 'Failed to confirm meal plan' });
  }
});
