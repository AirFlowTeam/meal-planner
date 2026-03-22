import axios, { AxiosError } from 'axios';
import { OPENROUTER_BASE_URL, getOpenRouterHeaders } from '../../../config/openrouter';
import { ENV } from '../../../config/env';
import type { UserParams } from '../../../types/session';
import type { MealPlan } from '../../../types/mealPlan';
import { extractJson } from '../../utils/textCleaner';
import { logger } from '../../utils/logger';
import { buildSystemPrompt, buildRegenerateUserPrompt } from '../../prompts/mealPlanPrompts';

export async function regenerateMealPlan(
  params: UserParams,
  previousPlan: MealPlan,
  feedbackHistory: string[]
): Promise<MealPlan> {
  logger.info('Regenerating meal plan with feedback', { feedbackCount: feedbackHistory.length });

  let raw: string;
  try {
    const response = await axios.post(
      `${OPENROUTER_BASE_URL}/chat/completions`,
      {
        model: ENV.OPENROUTER_MODEL,
        messages: [
          { role: 'system', content: buildSystemPrompt(params) },
          { role: 'user', content: buildRegenerateUserPrompt(params, previousPlan, feedbackHistory) },
        ],
        temperature: 0.3,
        max_tokens: 8000,
        response_format: { type: 'json_object' },
      },
      { headers: getOpenRouterHeaders() }
    );
    raw = response.data.choices[0].message.content;
  } catch (err) {
    const axiosErr = err as AxiosError<{ error?: { message?: string } }>;
    const detail = axiosErr.response?.data?.error?.message ?? axiosErr.message;
    logger.error('OpenRouter API error on regenerate', { detail });
    throw new Error(`OpenRouter API error: ${detail}`);
  }

  const cleaned = extractJson(raw);
  try {
    const plan: MealPlan = JSON.parse(cleaned);
    logger.info('Meal plan regenerated successfully');
    return plan;
  } catch {
    logger.error('Failed to parse regenerated plan JSON', { raw: cleaned.slice(0, 300) });
    throw new Error('AI returned invalid JSON for regenerated meal plan');
  }
}
