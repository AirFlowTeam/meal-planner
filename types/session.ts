export type SessionStatus =
  | 'created'
  | 'plan_generated'
  | 'plan_rejected'
  | 'plan_confirmed'
  | 'ingredients_extracted'
  | 'shopping_ready';

export interface UserParams {
  caloriesPerDay: number;
  proteinPerDay: number;
  fatPerDay: number;
  carbsPerDay: number;
  numberOfDays: number;
  maxCookingTime: number;
  hasAllergies?: boolean;
  allergies?: string;
  foodPreferences?: string;
}

export interface Session {
  id: string;
  createdAt: Date;
  status: SessionStatus;
  userParams: UserParams;
  feedbackHistory: string[];
}
