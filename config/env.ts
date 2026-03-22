import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const ENV = {
  PORT: parseInt(process.env.PORT ?? '4000', 10),
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY ?? '',
  OPENROUTER_MODEL: process.env.OPENROUTER_MODEL ?? 'openai/gpt-4o-mini',
  DATABASE_PATH: process.env.DATABASE_PATH ?? './database/meal_planner.db',
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
};

export function validateEnv(): void {
  if (!ENV.OPENROUTER_API_KEY) {
    throw new Error('OPENROUTER_API_KEY is required in .env');
  }
}
