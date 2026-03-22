import { Router, Request, Response } from 'express';
import {
  getAggregatedIngredients,
  getLatestMealPlan,
} from '../services/sessions/sessionService';
import { generateShoppingPdf } from '../services/pdf/pdfGenerator';
import { logger } from '../utils/logger';

export const downloadPdfRouter = Router();

downloadPdfRouter.get('/:sessionId', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;

    const ingredients = getAggregatedIngredients(sessionId);
    if (!ingredients || ingredients.length === 0) {
      return res
        .status(404)
        .json({ error: 'Ingredient list not found — confirm the meal plan first' });
    }

    const plan = getLatestMealPlan(sessionId);
    if (!plan) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    const pdfBuffer = await generateShoppingPdf(ingredients, plan);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="shopping-list-${sessionId}.pdf"`
    );
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (err) {
    logger.error('downloadPdf route error', err);
    return res.status(500).json({ error: 'Failed to generate PDF' });
  }
});
