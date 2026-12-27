import React from 'react';
import { formatWeight } from '../utils/nutritionEngine';

/**
 * Print-only sheet rendered cleanly via @media print when the user clicks "Print / PDF".
 */
export default function PrintSummary({
  goalProfile,
  nutrition,
  plan,
  recipesByMeal,
  messEnabled,
  messDayLabel,
}) {
  const unit = goalProfile.weightUnit || 'kg';
  const dietLabel =
    goalProfile.dietMode === 'nonveg'
      ? 'Non-Vegetarian'
      : goalProfile.includeEggs
        ? 'Vegetarian (Egg-inclusive)'
        : 'Strict Vegetarian';

  return (
    <div className="print-only hidden p-6 text-stone-900">
      <div className="border-b border-stone-300 pb-4">
        <h1 className="font-display text-2xl font-bold">
          PantryFit Diet Planner — {messEnabled ? `RU Mess (${messDayLabel})` : 'Daily Summary'}
        </h1>
        <p className="mt-1 text-xs text-stone-600">
          Diet Mode: {dietLabel} · Current: {formatWeight(goalProfile.currentWeightKg, unit)} →
          Target: {formatWeight(goalProfile.desiredWeightKg, unit)} · Realistic Pace:{' '}
          {nutrition.realisticWeeklyKg} kg/wk · Pantry Coverage: {plan.coverage.coveragePct}%
          {plan.addOnsApplied ? ' (with Add-ons)' : ''}
        </p>
        <p className="mt-1 text-xs font-semibold">
          Daily Targets: {nutrition.calorieTarget} kcal · {nutrition.proteinTarget}g Protein ·{' '}
          {nutrition.carbsTarget}g Carbs · {nutrition.fatTarget}g Fats
        </p>
        <p className="mt-0.5 text-xs text-stone-600">
          Planned Totals: {plan.totals.calories} kcal · {plan.totals.protein}g Protein ·{' '}
          {plan.totals.carbs}g Carbs · {plan.totals.fats}g Fats · Fiber {plan.totals.fiber}g ·
          Iron {plan.totals.iron}mg · Calcium {plan.totals.calcium}mg · B12 {plan.totals.b12}mcg ·
          Omega-3 {plan.totals.omega3}g
        </p>
      </div>

      <div className="mt-4 space-y-4">
        {plan.meals.map((meal) => {
          const mealSig = meal.items.map((i) => `${i.food.id}:${i.grams}`).join(',');
          const entry = recipesByMeal[meal.id];
          const recipe = entry && entry.signature === mealSig ? entry.recipe : null;
          return (
            <div
              key={meal.id}
              className="print-break-inside-avoid rounded-xl border border-stone-300 p-4"
            >
              <div className="flex items-baseline justify-between border-b border-stone-200 pb-2">
                <h2 className="font-display text-base font-bold">{meal.label}</h2>
                <span className="text-xs font-semibold">
                  {meal.totals.calories} kcal · {meal.totals.protein}g protein
                </span>
              </div>
              <ul className="mt-2 space-y-1 text-xs">
                {meal.items.map((item) => (
                  <li key={item.food.id}>
                    • {item.food.name}: {item.grams}g ({item.portionText})
                    {item.isAddOn ? ' [Add-on]' : ''}
                  </li>
                ))}
              </ul>
              {recipe && (
                <div className="mt-3 border-t border-stone-200 pt-2 text-xs">
                  <p className="font-bold">
                    Recipe: {recipe.recipeName} ({recipe.prepTime} prep · {recipe.cookTime} cook)
                  </p>
                  <p className="mt-1 font-semibold">Steps:</p>
                  <ol className="list-decimal pl-4">
                    {recipe.stepByStepInstructions.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {plan.recommendations.length > 0 && (
        <div className="print-break-inside-avoid mt-5 rounded-xl border border-stone-300 p-4">
          <h2 className="font-display text-base font-bold">What to Buy Next (Grocery List)</h2>
          <ul className="mt-2 space-y-1 text-xs">
            {plan.recommendations.map((rec) => (
              <li key={rec.food.id}>
                • {rec.food.name} ({rec.suggestedDailyNote}) — {rec.reasons.join(', ')}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-4 text-[10px] text-stone-500">
        Informational tool only — not medical advice. Consult a qualified healthcare provider or
        registered dietitian for personalized medical nutrition guidance.
      </p>
    </div>
  );
}
