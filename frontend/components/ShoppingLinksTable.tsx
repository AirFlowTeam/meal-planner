'use client';

import { useState } from 'react';
import type { AggregatedIngredient } from '../../types/ingredients';
import type { MealPlan, Meal } from '../../types/mealPlan';

interface Props {
  ingredients: AggregatedIngredient[];
  sessionId: string;
  mealPlan?: MealPlan | null;
}

const MEAL_ICONS: Record<string, string> = {
  Завтрак: '🌅',
  Обед: '🍽️',
  Ужин: '🌙',
};

function MealAccordion({ mealPlan }: { mealPlan: MealPlan }) {
  const [open, setOpen] = useState(false);
  const [openDay, setOpenDay] = useState<number | null>(null);

  function renderMeal(label: string, meal: Meal) {
    const icon = MEAL_ICONS[label] ?? '🍎';
    return (
      <div key={label} className="py-3 border-b border-gray-50 last:border-0">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-sm">{icon}</span>
          <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">{label}</span>
          <span className="ml-auto text-xs text-gray-400">{meal.nutrition.calories} ккал</span>
        </div>
        <p className="text-sm font-medium text-gray-800 pl-5">{meal.name}</p>
        <p className="text-xs text-gray-400 pl-5 mt-0.5">
          {meal.ingredients.map((ing) => `${ing.name} ${ing.weightGrams}г`).join(' · ')}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-lg">📋</span>
          <span className="font-semibold text-gray-800">План питания</span>
          <span className="text-xs text-gray-400 font-normal">{mealPlan.totalDays} дней</span>
        </div>
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="border-t border-gray-100 divide-y divide-gray-50">
          {mealPlan.days.map((day) => (
            <div key={day.day}>
              <button
                onClick={() => setOpenDay(openDay === day.day ? null : day.day)}
                className="w-full flex items-center justify-between px-5 py-3 text-left hover:bg-gray-50 transition-colors"
              >
                <span className="text-sm font-semibold text-gray-700">День {day.day}</span>
                <span className="text-xs text-gray-400">
                  {day.dailyNutrition.calories} ккал · Б{day.dailyNutrition.protein}г · Ж{day.dailyNutrition.fat}г · У{day.dailyNutrition.carbs}г
                </span>
              </button>
              {openDay === day.day && (
                <div className="px-5 pb-3 bg-gray-50">
                  {renderMeal('Завтрак', day.breakfast)}
                  {renderMeal('Обед', day.lunch)}
                  {renderMeal('Ужин', day.dinner)}
                  {day.snacks.map((snack, i) => renderMeal(`Перекус ${day.snacks.length > 1 ? i + 1 : ''}`.trim(), snack))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ShoppingLinksTable({ ingredients, sessionId, mealPlan }: Props) {
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  async function handleDownloadPdf() {
    setPdfLoading(true);
    setPdfError(null);
    try {
      const res = await fetch(`/api/pdf/${sessionId}`);
      const contentType = res.headers.get('Content-Type') ?? '';

      if (!res.ok || !contentType.includes('application/pdf')) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Ошибка сервера: ${res.status}`);
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'shopping-list.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Не удалось скачать PDF');
    } finally {
      setPdfLoading(false);
    }
  }

  // ── Empty state ───────────────────────────────────────────────────────────

  if (ingredients.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <span className="text-5xl mb-4">😔</span>
        <p className="text-xl font-medium text-gray-700">Ничего не найдено</p>
        <p className="text-gray-400 mt-1 text-sm">Попробуйте сгенерировать план заново</p>
      </div>
    );
  }

  // ── Main layout ───────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">
            🥗 Список покупок
          </h2>
          <p className="text-gray-500 mt-1 text-sm">
            {ingredients.length} продуктов · поиск по Пятёрочке
          </p>
        </div>

        <div className="flex flex-col items-start sm:items-end gap-1">
          <button
            onClick={handleDownloadPdf}
            disabled={pdfLoading}
            className="inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a1 1 0 001 1h16a1 1 0 001-1v-3" />
            </svg>
            {pdfLoading ? 'Генерация...' : 'Скачать PDF'}
          </button>
          {pdfError && <p className="text-xs text-red-500">{pdfError}</p>}
        </div>
      </div>

      {/* ── Meal plan accordion ── */}
      {mealPlan && <MealAccordion mealPlan={mealPlan} />}

      {/* ── Card grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ingredients.map((item, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-3 hover:shadow-md transition-shadow"
          >
            {/* Name */}
            <div>
              <p className="font-semibold text-gray-900 text-base leading-snug">
                {item.name}
              </p>
              <p className="text-sm text-gray-400 mt-0.5">{item.displayQuantity}</p>
            </div>

            {/* Buttons */}
            <div className="mt-auto flex flex-col gap-2">
              {item.pyaterochkaUrl && (
                <a
                  href={item.pyaterochkaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 bg-green-500 hover:bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  Google · Пятёрочка
                </a>
              )}
              {item.yandexUrl && (
                <a
                  href={item.yandexUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 bg-[#f5a623] hover:bg-[#e09515] text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  Яндекс · Пятёрочка
                </a>
              )}
              {!item.pyaterochkaUrl && !item.yandexUrl && (
                <span className="text-xs text-gray-400">Не найдено</span>
              )}
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
