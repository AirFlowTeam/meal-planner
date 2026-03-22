'use client';

import { useState } from 'react';
import type { UserParams } from '../../types/session';

interface Props {
  onSubmit: (params: UserParams) => void;
}

type FormState = Omit<UserParams, 'caloriesPerDay' | 'proteinPerDay' | 'fatPerDay' | 'carbsPerDay'> & {
  caloriesPerDay: number | '';
  proteinPerDay: number | '';
  fatPerDay: number | '';
  carbsPerDay: number | '';
};

export default function MealForm({ onSubmit }: Props) {
  const [form, setForm] = useState<FormState>({
    caloriesPerDay: '',
    proteinPerDay: '',
    fatPerDay: '',
    carbsPerDay: '',
    numberOfDays: 7,
    maxCookingTime: 30,
    foodPreferences: '',
    hasAllergies: false,
    allergies: '',
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox'
        ? (e.target as HTMLInputElement).checked
        : type === 'number'
        ? (value === '' ? '' : Number(value))
        : value,
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(form as UserParams);
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-md overflow-hidden">

      {/* Form header */}
      <div className="bg-primary px-8 py-6">
        <h2 className="text-xl font-bold text-white">Параметры питания</h2>
        <p className="text-green-100 text-sm mt-1">Заполните данные для генерации персонального плана</p>
      </div>

      <div className="p-8 space-y-8">

        {/* Macros */}
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-4">
            Суточные нормы
          </h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <NumberField label="Калории" unit="ккал" name="caloriesPerDay" value={form.caloriesPerDay} onChange={handleChange} min={500} max={10000} placeholder="2000" />
            <NumberField label="Белки" unit="г" name="proteinPerDay" value={form.proteinPerDay} onChange={handleChange} min={10} max={500} placeholder="150" />
            <NumberField label="Жиры" unit="г" name="fatPerDay" value={form.fatPerDay} onChange={handleChange} min={10} max={500} placeholder="70" />
            <NumberField label="Углеводы" unit="г" name="carbsPerDay" value={form.carbsPerDay} onChange={handleChange} min={10} max={1000} placeholder="200" />
          </div>
        </section>

        {/* Plan settings */}
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-4">
            Настройки плана
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <NumberField label="Количество дней" name="numberOfDays" value={form.numberOfDays} onChange={handleChange} min={1} max={30} />
            <NumberField label="Макс. время готовки" unit="мин" name="maxCookingTime" value={form.maxCookingTime} onChange={handleChange} min={5} max={180} />
          </div>
        </section>

        {/* Preferences */}
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-4">
            Предпочтения
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Пищевые предпочтения
              </label>
              <textarea
                name="foodPreferences"
                value={form.foodPreferences}
                onChange={handleChange}
                rows={3}
                placeholder="Например: вегетарианец, не ем свинину, люблю азиатскую кухню..."
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow resize-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-3 cursor-pointer group">
                <div className="relative">
                  <input
                    type="checkbox"
                    name="hasAllergies"
                    checked={form.hasAllergies}
                    onChange={handleChange}
                    className="sr-only"
                  />
                  <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${form.hasAllergies ? 'bg-primary border-primary' : 'border-gray-300 group-hover:border-primary'}`}>
                    {form.hasAllergies && (
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                </div>
                <span className="text-sm font-medium text-gray-700">Есть аллергии или непереносимость</span>
              </label>

              {form.hasAllergies && (
                <textarea
                  name="allergies"
                  value={form.allergies}
                  onChange={handleChange}
                  rows={2}
                  placeholder="Опишите аллергии: глютен, лактоза, орехи..."
                  className="mt-3 w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow resize-none"
                />
              )}
            </div>
          </div>
        </section>

        <button
          type="submit"
          className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3.5 rounded-xl transition-colors text-base shadow-sm"
        >
          Сгенерировать план питания →
        </button>
      </div>
    </form>
  );
}

interface NumberFieldProps {
  label: string;
  unit?: string;
  name: string;
  value: number | '';
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  min?: number;
  max?: number;
  placeholder?: string;
}

function NumberField({ label, unit, name, value, onChange, min, max, placeholder }: NumberFieldProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}{unit && <span className="text-gray-400 font-normal ml-1">({unit})</span>}
      </label>
      <input
        type="number"
        name={name}
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        placeholder={placeholder}
        required
        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow"
      />
    </div>
  );
}
