import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../../../database/db';
import type { Session, UserParams, SessionStatus } from '../../../types/session';
import type { MealPlan } from '../../../types/mealPlan';
import type { AggregatedIngredient } from '../../../types/ingredients';

export function createSession(userParams: UserParams): Session {
  const db = getDb();
  const id = uuidv4();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO sessions (id, created_at, status, user_params, feedback_history)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, now, 'created', JSON.stringify(userParams), '[]');

  return {
    id,
    createdAt: new Date(now),
    status: 'created',
    userParams,
    feedbackHistory: [],
  };
}

export function getSession(id: string): Session | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as any;
  if (!row) return null;

  return {
    id: row.id,
    createdAt: new Date(row.created_at),
    status: row.status as SessionStatus,
    userParams: JSON.parse(row.user_params),
    feedbackHistory: JSON.parse(row.feedback_history),
  };
}

export function updateSessionStatus(id: string, status: SessionStatus): void {
  getDb().prepare('UPDATE sessions SET status = ? WHERE id = ?').run(status, id);
}

export function saveMealPlan(sessionId: string, plan: MealPlan): void {
  const db = getDb();
  const now = new Date().toISOString();

  const lastVersion = (db
    .prepare('SELECT MAX(version) as v FROM meal_plans WHERE session_id = ?')
    .get(sessionId) as any)?.v ?? 0;

  db.prepare(
    `INSERT INTO meal_plans (session_id, plan_data, version, created_at)
     VALUES (?, ?, ?, ?)`
  ).run(sessionId, JSON.stringify(plan), lastVersion + 1, now);

  updateSessionStatus(sessionId, 'plan_generated');
}

export function getLatestMealPlan(sessionId: string): MealPlan | null {
  const row = getDb()
    .prepare(
      'SELECT plan_data FROM meal_plans WHERE session_id = ? ORDER BY version DESC LIMIT 1'
    )
    .get(sessionId) as any;
  return row ? JSON.parse(row.plan_data) : null;
}

export function addFeedback(sessionId: string, feedback: string): void {
  const db = getDb();
  const row = db.prepare('SELECT feedback_history FROM sessions WHERE id = ?').get(sessionId) as any;
  if (!row) return;
  const history: string[] = JSON.parse(row.feedback_history);
  history.push(feedback);
  db.prepare('UPDATE sessions SET feedback_history = ?, status = ? WHERE id = ?').run(
    JSON.stringify(history),
    'plan_rejected',
    sessionId
  );
}

export function saveIngredients(sessionId: string, items: AggregatedIngredient[]): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO ingredients (session_id, ingredient_data, created_at) VALUES (?, ?, ?)`
  ).run(sessionId, JSON.stringify(items), new Date().toISOString());
  updateSessionStatus(sessionId, 'ingredients_extracted');
}

export function getAggregatedIngredients(sessionId: string): AggregatedIngredient[] | null {
  const row = getDb()
    .prepare(
      'SELECT ingredient_data FROM ingredients WHERE session_id = ? ORDER BY id DESC LIMIT 1'
    )
    .get(sessionId) as any;
  return row ? JSON.parse(row.ingredient_data) : null;
}

