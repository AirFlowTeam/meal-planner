import { Router, Request, Response } from 'express';
import { generateMealPlan } from '../services/ai/mealPlanner';
import { createSession, saveMealPlan } from '../services/sessions/sessionService';
import type { UserParams } from '../../types/session';
import { logger } from '../utils/logger';

export const generateMealPlanRouter = Router();

generateMealPlanRouter.post('/', async (req: Request, res: Response) => {
  try {
    const params: UserParams = req.body;

    // Basic validation
    if (
      !params.caloriesPerDay ||
      !params.proteinPerDay ||
      !params.fatPerDay ||
      !params.carbsPerDay ||
      !params.numberOfDays ||
      !params.maxCookingTime
    ) {
      return res.status(400).json({ error: 'Missing required nutrition parameters' });
    }

    const session = createSession(params);
    const plan = await generateMealPlan(params);
    saveMealPlan(session.id, plan);

    return res.json({ sessionId: session.id, plan });
  } catch (err) {
    logger.error('generateMealPlan route error', err);
    return res.status(500).json({ error: 'Failed to generate meal plan' });
  }
});
