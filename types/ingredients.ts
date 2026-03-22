export interface AggregatedIngredient {
  name: string;
  totalWeightGrams: number;
  unit: string;
  displayQuantity: string;
  price?: number | null;
  pyaterochkaUrl?: string | null;
  yandexUrl?: string | null;
}
