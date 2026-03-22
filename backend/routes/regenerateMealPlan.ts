import { Router, Request, Response } from 'express';
import { regenerateMealPlan } from '../services/ai/regeneratePlan';
import {
  getSession,
  getLatestMealPlan,
  addFeedback,
  saveMealPlan,
} from '../services/sessions/sessionService';
import { logger } from '../utils/logger';

export const regenerateMealPlanRouter = Router();

regenerateMealPlanRouter.post('/', async (req: Request, res: Response) => {
  try {
    const { sessionId, feedback } = req.body as { sessionId: string; feedback: string };

    if (!sessionId || !feedback) {
      return res.status(400).json({ error: 'sessionId and feedback are required' });
    }

    const session = getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const previousPlan = getLatestMealPlan(sessionId);
    if (!previousPlan) {
      return res.status(404).json({ error: 'No meal plan found for this session' });
    }

    addFeedback(sessionId, feedback);
    const updatedFeedbackHistory = [...session.feedbackHistory, feedback];

    const newPlan = await regenerateMealPlan(session.userParams, previousPlan, updatedFeedbackHistory);
    saveMealPlan(sessionId, newPlan);

    return res.json({ plan: newPlan });
  } catch (err) {
    logger.error('regenerateMealPlan route error', err);
    return res.status(500).json({ error: 'Failed to regenerate meal plan' });
  }
});
