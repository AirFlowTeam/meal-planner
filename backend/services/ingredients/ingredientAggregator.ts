import type { Ingredient } from '../../../types/mealPlan';
import type { AggregatedIngredient } from '../../../types/ingredients';
import { normaliseIngredientName } from '../../utils/textCleaner';

/**
 * Aggregates a flat list of ingredients, summing weights by name.
 */
export function aggregateIngredients(ingredients: Ingredient[]): AggregatedIngredient[] {
  const map = new Map<string, number>();

  for (const ing of ingredients) {
    const key = normaliseIngredientName(ing.name);
    map.set(key, (map.get(key) ?? 0) + ing.weightGrams);
  }

  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, totalWeightGrams]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      totalWeightGrams,
      unit: 'g',
      displayQuantity: formatQuantity(totalWeightGrams),
    }));
}

function formatQuantity(grams: number): string {
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(2).replace(/\.?0+$/, '')} кг`;
  }
  return `${grams} г`;
}
