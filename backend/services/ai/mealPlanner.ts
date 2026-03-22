import axios, { AxiosError } from 'axios';
import { OPENROUTER_BASE_URL, getOpenRouterHeaders } from '../../../config/openrouter';
import { ENV } from '../../../config/env';
import type { UserParams } from '../../../types/session';
import type { MealPlan, Meal, Day } from '../../../types/mealPlan';
import { extractJson } from '../../utils/textCleaner';
import { logger } from '../../utils/logger';
import { buildSystemPrompt, buildGenerateUserPrompt } from '../../prompts/mealPlanPrompts';

/**
 * Scales every ingredient weight and nutrition value in a meal by `factor`.
 * Used to correct calorie drift from the AI output.
 */
function scaleMeal(meal: Meal, factor: number): Meal {
  return {
    ...meal,
    ingredients: meal.ingredients.map((ing) => ({
      ...ing,
      weightGrams: Math.round(ing.weightGrams * factor),
    })),
    nutrition: {
      calories: Math.round(meal.nutrition.calories * factor),
      protein:  Math.round(meal.nutrition.protein  * factor),
      fat:      Math.round(meal.nutrition.fat       * factor),
      carbs:    Math.round(meal.nutrition.carbs     * factor),
    },
  };
}

/**
 * Post-processes the AI plan so each day hits the user's calorie target.
 *
 * gpt-4o-mini reliably gets food ratios right but undershoots calorie counts
 * (defaults to "typical" ~2000-2300 kcal portions). Scaling ingredient weights
 * proportionally corrects this without changing meal composition.
 *
 * Only applies if the deviation is >5% to avoid floating-point noise.
 */
function scalePlanToTargets(plan: MealPlan, params: UserParams): MealPlan {
  const scaledDays: Day[] = plan.days.map((day) => {
    const meals = [day.breakfast, day.lunch, day.dinner, ...day.snacks];
    const actualCal = meals.reduce((sum, m) => sum + m.nutrition.calories, 0);

    if (actualCal === 0) return day; // guard against zero-nutrition day

    const factor = params.caloriesPerDay / actualCal;
    if (Math.abs(factor - 1) <= 0.05) return day; // already within ±5%

    logger.info(`Scaling day ${day.day}: ${actualCal} → ${params.caloriesPerDay} kcal (×${factor.toFixed(3)})`);

    return {
      ...day,
      breakfast:      scaleMeal(day.breakfast, factor),
      lunch:          scaleMeal(day.lunch,      factor),
      dinner:         scaleMeal(day.dinner,     factor),
      snacks:         day.snacks.map((s) => scaleMeal(s, factor)),
      dailyNutrition: {
        calories: params.caloriesPerDay,
        protein:  Math.round(day.dailyNutrition.protein  * factor),
        fat:      Math.round(day.dailyNutrition.fat       * factor),
        carbs:    Math.round(day.dailyNutrition.carbs     * factor),
      },
    };
  });

  return {
    ...plan,
    days: scaledDays,
    averageDailyNutrition: {
      calories: params.caloriesPerDay,
      protein:  params.proteinPerDay,
      fat:      params.fatPerDay,
      carbs:    params.carbsPerDay,
    },
  };
}

export async function generateMealPlan(params: UserParams): Promise<MealPlan> {
  logger.info('Generating meal plan', { days: params.numberOfDays, calories: params.caloriesPerDay });

  let raw: string;
  try {
    const response = await axios.post(
      `${OPENROUTER_BASE_URL}/chat/completions`,
      {
        model: ENV.OPENROUTER_MODEL,
        messages: [
          { role: 'system', content: buildSystemPrompt(params) },
          { role: 'user', content: buildGenerateUserPrompt(params) },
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
    logger.error('OpenRouter API error', { detail });
    throw new Error(`OpenRouter API error: ${detail}`);
  }

  const cleaned = extractJson(raw);
  let plan: MealPlan;
  try {
    plan = JSON.parse(cleaned);
  } catch {
    logger.error('Failed to parse meal plan JSON', { raw: cleaned.slice(0, 300) });
    throw new Error('AI returned invalid JSON for meal plan');
  }

  const scaled = scalePlanToTargets(plan, params);
  logger.info('Meal plan generated and scaled successfully');
  return scaled;
}
