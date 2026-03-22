import { ENV } from './env';

export const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

export function getOpenRouterHeaders(): Record<string, string> {
  return {
    Authorization: `Bearer ${ENV.OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': 'http://localhost:3000',
    'X-Title': 'Meal Planner',
  };
}
