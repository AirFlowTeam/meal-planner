'use client';

import { useState } from 'react';
import MealForm from '@/components/MealForm';
import MealPlanTable from '@/components/MealPlanTable';
import ConfirmButtons from '@/components/ConfirmButtons';
import ShoppingLinksTable from '@/components/ShoppingLinksTable';
import LoadingSpinner from '@/components/LoadingSpinner';
import { generatePlan, regeneratePlan, confirmPlan } from '@/lib/api';
import type { MealPlan } from '../../types/mealPlan';
import type { AggregatedIngredient } from '../../types/ingredients';
import type { UserParams } from '../../types/session';

type Step = 'form' | 'review' | 'shopping';

export default function HomePage() {
  const [step, setStep] = useState<Step>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null);
  const [ingredients, setIngredients] = useState<AggregatedIngredient[] | null>(null);
  const [rejectMode, setRejectMode] = useState(false);

  async function handleGenerate(params: UserParams) {
    setLoading(true);
    setError(null);
    try {
      const { sessionId: sid, plan } = await generatePlan(params);
      setSessionId(sid);
      setMealPlan(plan);
      setStep('review');
    } catch {
      setError('Не удалось сгенерировать план питания. Проверьте подключение и попробуйте снова.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReject(feedback: string) {
    if (!sessionId) return;
    setLoading(true);
    setError(null);
    setRejectMode(false);
    try {
      const { plan } = await regeneratePlan(sessionId, feedback);
      setMealPlan(plan);
    } catch {
      setError('Не удалось перегенерировать план. Попробуйте ещё раз.');
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!sessionId) return;
    setLoading(true);
    setError(null);
    try {
      const { ingredients: ing } = await confirmPlan(sessionId);
      setIngredients(ing);
      setStep('shopping');
    } catch {
      setError('Не удалось подтвердить план питания. Попробуйте ещё раз.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary rounded-2xl mb-4 shadow-md">
            <span className="text-2xl">🥗</span>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Meal Planner</h1>
          <p className="text-gray-500 text-lg">
            Персональный план питания и список покупок
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {loading && <LoadingSpinner />}

        {!loading && step === 'form' && (
          <MealForm onSubmit={handleGenerate} />
        )}

        {!loading && step === 'review' && mealPlan && (
          <>
            <MealPlanTable plan={mealPlan} />
            <ConfirmButtons
              onConfirm={handleConfirm}
              onReject={handleReject}
              rejectMode={rejectMode}
              onToggleReject={() => setRejectMode((v) => !v)}
            />
          </>
        )}

        {!loading && step === 'shopping' && ingredients && sessionId && (
          <div className="-mx-4 sm:mx-0">
            <ShoppingLinksTable ingredients={ingredients} sessionId={sessionId} mealPlan={mealPlan} />
          </div>
        )}
      </div>
    </main>
  );
}
