import type { UserParams } from '../../types/session';
import type { MealPlan } from '../../types/mealPlan';

/**
 * Builds the system prompt for every AI meal-plan call.
 *
 * User targets are injected directly so the model treats them as hard
 * constraints visible at the top of the conversation context.
 *
 * Rules enforced here:
 *   1. Russian-only output
 *   2. Strict numerical accuracy with explicit tolerance (±3% calories, ±5% macros)
 *   3. Self-correction loop — model must verify totals before returning
 *   4. Pure JSON, no markdown or commentary
 */
export function buildSystemPrompt(params: UserParams): string {
  return `Ты профессиональный нутрициолог и точная система расчётов.

Твоя основная задача — сгенерировать план питания, который СТРОГО соответствует заданным калориям и макронутриентам.

КРИТИЧЕСКИЕ ПРАВИЛА:

1. ЯЗЫК
- Отвечай ТОЛЬКО на русском языке
- Никаких английских слов

2. СТРОГАЯ ЧИСЛОВАЯ ТОЧНОСТЬ
- Суммарные дневные калории должны совпадать с целью в пределах ±3%
- Белки, жиры, углеводы должны совпадать в пределах ±5%

3. СИСТЕМА ДВОЙНОЙ ПРОВЕРКИ
ОБЯЗАТЕЛЬНО:
- Сначала сгенерируй план питания
- Затем посчитай суммарные калории и макронутриенты
- Затем ПРОВЕРЬ итоги
- Если отклонение превышает допустимое — ИСПРАВЬ план

4. МЕТОД РАСЧЁТА
- Используй стандартные пищевые значения продуктов
- Всегда указывай граммы для каждого ингредиента
- Каждый приём пищи должен содержать калории, белки, жиры, углеводы

5. ЖЁСТКОЕ ОГРАНИЧЕНИЕ — ОБЯЗАТЕЛЬНЫЕ ЦЕЛИ НА ДЕНЬ:
- Калории: ${params.caloriesPerDay} ккал
- Белки: ${params.proteinPerDay} г
- Жиры: ${params.fatPerDay} г
- Углеводы: ${params.carbsPerDay} г

6. ЦИКЛ САМОКОРРЕКЦИИ
Пересчитывай и корректируй до тех пор, пока значения не войдут в допустимый диапазон

7. НИКАКИХ ПРИБЛИЖЕНИЙ
Не используй слова «примерно», «около», «приблизительно»

8. КОНКРЕТНЫЕ НАЗВАНИЯ ПРОДУКТОВ
- Используй максимально конкретные, торговые названия ингредиентов — такие, которые реально ищут в магазине
- Примеры: «куриное филе» вместо «курица», «помидоры черри» или «томаты» вместо просто «помидоры», «греческий йогурт 2%» вместо «йогурт», «лосось стейк» вместо «рыба», «овсянка Геркулес» вместо «овсяные хлопья», «твёрдый сыр Голландский» вместо «сыр»
- Это важно для поиска товаров в магазине

9. ЧИСТЫЙ ВЫВОД — только валидный JSON
- Без markdown, без объяснений, без оберток \`\`\`json
- Строго следуй указанной JSON-схеме
- Числовые значения питательности — целые числа`;
}

// ─── Generate ────────────────────────────────────────────────────────────────

export function buildGenerateUserPrompt(params: UserParams): string {
  const allergyNote =
    params.hasAllergies && params.allergies
      ? `\nАллергии / непереносимость: ${params.allergies}`
      : '';
  const prefNote = params.foodPreferences
    ? `\nПищевые предпочтения: ${params.foodPreferences}`
    : '';

  const breakfast = Math.round(params.caloriesPerDay * 0.25);
  const lunch     = Math.round(params.caloriesPerDay * 0.35);
  const dinner    = Math.round(params.caloriesPerDay * 0.30);
  const snacks    = params.caloriesPerDay - breakfast - lunch - dinner;

  return `Составь план питания на ${params.numberOfDays} дней.

ОБЯЗАТЕЛЬНЫЕ дневные цели КБЖУ (отклонение не более ±5%):
- Калории: ${params.caloriesPerDay} ккал
- Белки: ${params.proteinPerDay} г  |  Жиры: ${params.fatPerDay} г  |  Углеводы: ${params.carbsPerDay} г
- Максимальное время приготовления одного блюда: ${params.maxCookingTime} минут
${allergyNote}${prefNote}

Обязательное распределение калорий по приёмам пищи:
- Завтрак: ${breakfast} ккал
- Обед: ${lunch} ккал
- Ужин: ${dinner} ккал
- Перекусы (сумма): ${snacks} ккал

Правила:
- Включи 1–2 перекуса суммарно на ${snacks} ккал (фрукты, йогурт, орехи, протеиновый батончик и т.д.)
- Каждое блюдо должно содержать список ингредиентов с весом в граммах
- КБЖУ каждого блюда рассчитывается из реального состава и веса ингредиентов
- Если стандартная порция даёт меньше нужных калорий — пропорционально увеличь вес ингредиентов
- Названия ингредиентов — конкретные и торговые: «куриное филе», «помидоры черри», «греческий йогурт», «лосось стейк», «овсянка Геркулес», «сыр Голландский» и т.п.

Верни ТОЛЬКО валидный JSON по этой точной схеме:
{
  "days": [
    {
      "day": 1,
      "breakfast": {
        "name": "...",
        "ingredients": [{ "name": "...", "weightGrams": 100 }],
        "nutrition": { "calories": 0, "protein": 0, "fat": 0, "carbs": 0 }
      },
      "lunch": { "name": "...", "ingredients": [...], "nutrition": {...} },
      "dinner": { "name": "...", "ingredients": [...], "nutrition": {...} },
      "snacks": [{ "name": "...", "ingredients": [...], "nutrition": {...} }],
      "dailyNutrition": { "calories": ${params.caloriesPerDay}, "protein": ${params.proteinPerDay}, "fat": ${params.fatPerDay}, "carbs": ${params.carbsPerDay} }
    }
  ],
  "totalDays": ${params.numberOfDays},
  "averageDailyNutrition": { "calories": ${params.caloriesPerDay}, "protein": ${params.proteinPerDay}, "fat": ${params.fatPerDay}, "carbs": ${params.carbsPerDay} }
}`;
}

// ─── Regenerate ───────────────────────────────────────────────────────────────

export function buildRegenerateUserPrompt(
  params: UserParams,
  previousPlan: MealPlan,
  feedbackHistory: string[]
): string {
  const feedbackText = feedbackHistory
    .map((f, i) => `Замечание #${i + 1}: ${f}`)
    .join('\n');

  return `Вот предыдущий план питания:
${JSON.stringify(previousPlan, null, 2)}

Замечания пользователя, которые нужно учесть:
${feedbackText}

Дневные цели по КБЖУ остаются прежними:
- Калории: ${params.caloriesPerDay} ккал
- Белки: ${params.proteinPerDay} г
- Жиры: ${params.fatPerDay} г
- Углеводы: ${params.carbsPerDay} г
- Максимальное время приготовления: ${params.maxCookingTime} мин

Верни исправленный план питания в той же JSON-структуре.`;
}
