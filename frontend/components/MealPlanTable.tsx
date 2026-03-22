import type { MealPlan, DayPlan, Meal } from '../../types/mealPlan';

interface Props {
  plan: MealPlan;
}

const MEAL_ICONS: Record<string, string> = {
  Завтрак: '🌅',
  Обед: '🍽️',
  Ужин: '🌙',
};

export default function MealPlanTable({ plan }: Props) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">План питания</h2>
        <span className="text-sm text-gray-400 bg-gray-100 px-3 py-1 rounded-full">{plan.totalDays} дней</span>
      </div>

      {/* Average daily nutrition */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Ккал/день', value: plan.averageDailyNutrition.calories },
          { label: 'Белки', value: `${plan.averageDailyNutrition.protein} г` },
          { label: 'Жиры', value: `${plan.averageDailyNutrition.fat} г` },
          { label: 'Углеводы', value: `${plan.averageDailyNutrition.carbs} г` },
        ].map((stat) => (
          <div key={stat.label} className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
            <p className="text-xs text-gray-500 mb-0.5">{stat.label}</p>
            <p className="text-lg font-bold text-primary">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Days */}
      {plan.days.map((day) => (
        <DayCard key={day.day} day={day} />
      ))}
    </div>
  );
}

function DayCard({ day }: { day: DayPlan }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="bg-primary px-5 py-3 flex justify-between items-center">
        <h3 className="font-bold text-white">День {day.day}</h3>
        <span className="text-xs text-green-100">
          {day.dailyNutrition.calories} ккал · Б{day.dailyNutrition.protein}г · Ж{day.dailyNutrition.fat}г · У{day.dailyNutrition.carbs}г
        </span>
      </div>

      <div className="divide-y divide-gray-50">
        <MealRow label="Завтрак" meal={day.breakfast} />
        <MealRow label="Обед" meal={day.lunch} />
        <MealRow label="Ужин" meal={day.dinner} />
        {day.snacks.map((snack, i) => (
          <MealRow key={i} label={day.snacks.length > 1 ? `Перекус ${i + 1}` : 'Перекус'} meal={snack} />
        ))}
      </div>
    </div>
  );
}

function MealRow({ label, meal }: { label: string; meal: Meal }) {
  const icon = MEAL_ICONS[label] ?? '🍎';
  return (
    <div className="px-5 py-4">
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-sm">{icon}</span>
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">{label}</span>
        <span className="ml-auto text-xs text-gray-400">
          {meal.nutrition.calories} ккал · Б{meal.nutrition.protein}г · Ж{meal.nutrition.fat}г · У{meal.nutrition.carbs}г
        </span>
      </div>
      <p className="font-semibold text-gray-800 mb-1">{meal.name}</p>
      <p className="text-sm text-gray-400 leading-relaxed">
        {meal.ingredients.map((ing) => `${ing.name} ${ing.weightGrams}г`).join(' · ')}
      </p>
    </div>
  );
}
