export interface Ingredient {
  name: string;
  weightGrams: number;
}

export interface Nutrition {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface Meal {
  name: string;
  ingredients: Ingredient[];
  nutrition: Nutrition;
}

export interface Day {
  day: number;
  breakfast: Meal;
  lunch: Meal;
  dinner: Meal;
  snacks: Meal[];
  dailyNutrition: Nutrition;
}

export interface MealPlan {
  days: Day[];
  totalDays: number;
  averageDailyNutrition: Nutrition;
}

export type DayPlan = Day;
