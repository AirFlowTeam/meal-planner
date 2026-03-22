import type { MealPlan, Ingredient } from '../../../types/mealPlan';

/**
 * Flattens all ingredients from a MealPlan into a single list.
 */
export function extractAllIngredients(plan: MealPlan): Ingredient[] {
  const all: Ingredient[] = [];

  for (const day of plan.days) {
    const meals = [day.breakfast, day.lunch, day.dinner, ...day.snacks];
    for (const meal of meals) {
      all.push(...meal.ingredients);
    }
  }

  return all;
}
