import type { UserParams } from '../../types/session';
import type { MealPlan } from '../../types/mealPlan';
import type { AggregatedIngredient } from '../../types/ingredients';

const BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export async function generatePlan(
  params: UserParams
): Promise<{ sessionId: string; plan: MealPlan }> {
  return request('/generate', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function regeneratePlan(
  sessionId: string,
  feedback: string
): Promise<{ plan: MealPlan }> {
  return request('/regenerate', {
    method: 'POST',
    body: JSON.stringify({ sessionId, feedback }),
  });
}

export async function confirmPlan(
  sessionId: string
): Promise<{ ingredients: AggregatedIngredient[] }> {
  return request('/confirm', {
    method: 'POST',
    body: JSON.stringify({ sessionId }),
  });
}

export async function searchProducts(
  sessionId: string
): Promise<{ ingredients: AggregatedIngredient[] }> {
  return request(`/search/${sessionId}`, { method: 'POST' });
}

export async function getItems(
  sessionId: string
): Promise<{ ingredients: AggregatedIngredient[]; done: boolean }> {
  return request(`/items/${sessionId}`);
}

