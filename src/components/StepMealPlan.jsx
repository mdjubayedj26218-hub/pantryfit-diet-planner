import React, { useState } from 'react';
import {
  ShoppingBag,
  Copy,
  Check,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  PlusCircle,
  Leaf,
  Wand2,
  ShoppingBasket,
} from 'lucide-react';
import MealCard from './MealCard';

function ProgressBar({ actual, target, colorClass = 'bg-emerald-600' }) {
  const pct = target > 0 ? Math.min(100, Math.round((actual / target) * 100)) : 0;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
      <div
        className={`h-full rounded-full transition-all duration-300 ${colorClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function StepMealPlan({
  plan,
  targets,
  dietMode,
  includeEggs,
  includeAddOns,
  onToggleAddOns,
  onAdoptAddOnsToPantry,
  recipesByMeal,
  loadingMeals,
  onGenerateRecipe,
  onGenerateAllRecipes,
  onOpenApiModal,
  onGoToKitchen,
  messEnabled,
  messDayLabel,
  messAutoToday,
  messAutoUpgradeNotice,
  onDismissAutoUpgradeNotice,
  analyzingOutsideMeals,
  onAnalyzeOutsideMeal,
  onSelectOutsideProportion,
  onRestoreMeal,
}) {
  const [copiedGrocery, setCopiedGrocery] = useState(false);

  const coverage = plan.coverage;
  const badgeTone =
    coverage.status === 'complete'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
      : coverage.status === 'partial'
        ? 'border-amber-300 bg-amber-50 text-amber-900'
        : 'border-rose-300 bg-rose-50 text-rose-900';

  const badgePill =
    coverage.status === 'complete'
      ? 'bg-emerald-700 text-white'
      : coverage.status === 'partial'
        ? 'bg-amber-600 text-white'
        : 'bg-rose-600 text-white';

  const macroCards = [
    {
      label: 'Calories',
      actual: plan.totals.calories,
      target: targets.calorieTarget,
      unit: 'kcal',
      barColor:
        plan.totals.calories >= targets.calorieTarget * 0.9
          ? 'bg-emerald-600'
          : 'bg-amber-500',
    },
    {
      label: 'Protein',
      actual: plan.totals.protein,
      target: targets.proteinTarget,
      unit: 'g',
      barColor:
        plan.totals.protein >= targets.proteinTarget * 0.9
          ? 'bg-emerald-600'
          : 'bg-amber-500',
    },
    {
      label: 'Carbs',
      actual: plan.totals.carbs,
      target: targets.carbsTarget,
      unit: 'g',
      barColor: 'bg-sky-600',
    },
    {
      label: 'Fats',
      actual: plan.totals.fats,
      target: targets.fatTarget,
      unit: 'g',
      barColor: 'bg-amber-600',
    },
  ];

  const handleCopyGrocery = async () => {
    if (!plan.recommendations.length) return;
    const dietTitle =
      dietMode === 'nonveg'
        ? 'Non-Vegetarian'
        : includeEggs
          ? 'Vegetarian (Egg-inclusive)'
          : 'Vegetarian';

    const lines = [
      `PantryFit Grocery List (${dietTitle})`,
      `Current Coverage: ${plan.baseCoverage.coveragePct}% -> Target: ${targets.calorieTarget} kcal / ${targets.proteinTarget}g protein`,
      '',
      ...plan.recommendations.map(
        (rec, idx) =>
          `${idx + 1}. ${rec.food.name} (${rec.suggestedDailyNote}) — Closes: ${rec.reasons.join(', ')}`
      ),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedGrocery(true);
      setTimeout(() => setCopiedGrocery(false), 2500);
    } catch {
      // Fallback copy method if clipboard API restricted
      const textarea = document.createElement('textarea');
      textarea.value = lines.join('\n');
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedGrocery(true);
      setTimeout(() => setCopiedGrocery(false), 2500);
    }
  };

  const anyMealLoading = Object.values(loadingMeals).some(Boolean);
  const mealsWithItems = plan.meals.filter((m) => m.items.length > 0);

  return (
    <div className="space-y-6">
      {messEnabled && messAutoUpgradeNotice?.text && (
        <div
          role="status"
          className="no-print flex items-start justify-between gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-950 shadow-2xs"
        >
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <div>
              <p className="font-bold">Live RU Print Menu Change Applied</p>
              <p className="mt-0.5 text-emerald-900">{messAutoUpgradeNotice.text}</p>
            </div>
          </div>
          {onDismissAutoUpgradeNotice && (
            <button
              type="button"
              onClick={onDismissAutoUpgradeNotice}
              className="shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Top Coverage & Daily Macro Dashboard */}
      <section className="print-flat-card rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Prominent Coverage Badge */}
              <div
                data-testid="coverage-badge"
                className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-1.5 shadow-2xs ${badgeTone}`}
              >
                <span className={`rounded-xl px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${badgePill}`}>
                  Coverage: {coverage.coveragePct}%
                </span>
                <span className="text-xs font-semibold tabular-nums">
                  Calories {coverage.calorieCoveragePct}% · Protein {coverage.proteinCoveragePct}%
                </span>
              </div>

              {plan.addOnsApplied && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                  <PlusCircle className="h-3.5 w-3.5" />
                  Add-ons Preview ({plan.baseCoverage.coveragePct}% → {coverage.coveragePct}%)
                </span>
              )}
            </div>

            <h2 className="font-display mt-3 text-lg font-bold text-stone-900 sm:text-xl">
              {messEnabled
                ? `Today's RU Mess Plan (${messDayLabel})`
                : 'Your Daily Pantry Meal Plan'}
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              {plan.isEmptyPantry
                ? 'Your kitchen inventory is empty right now.'
                : messEnabled
                  ? `${messAutoToday ? 'Auto-synced daily with RU Print Portal menu' : `Previewing ${messDayLabel} RU Mess menu`} + your room extras. See "${
                      'What to Keep in Room Next'
                    }" to close deficits.`
                  : coverage.coveragePct >= 95
                    ? 'Great match! Your kitchen staples cover your calorie and protein goals.'
                    : 'Portions stay realistic to what is in your kitchen — see "What to Buy Next" below to close the remaining gap.'}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoToKitchen}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Edit Kitchen ({plan.pantryCount})
            </button>

            {mealsWithItems.length > 0 && (
              <button
                type="button"
                disabled={anyMealLoading}
                onClick={onGenerateAllRecipes}
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
              >
                <Wand2 className="h-3.5 w-3.5" />
                {anyMealLoading ? 'Generating...' : 'Generate All Recipes'}
              </button>
            )}
          </div>
        </div>

        {/* 4 Macro Progress Bars */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {macroCards.map((m) => {
            const pct = m.target > 0 ? Math.round((m.actual / m.target) * 100) : 0;
            return (
              <div
                key={m.label}
                className="rounded-xl border border-stone-100 bg-stone-50/70 p-3.5"
              >
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-stone-600">{m.label}</span>
                  <span className="text-[11px] font-bold text-stone-500 tabular-nums">
                    {pct}%
                  </span>
                </div>
                <p className="mt-1 font-display text-base font-extrabold text-stone-900 tabular-nums">
                  {m.actual}
                  <span className="text-xs font-medium text-stone-500">
                    {' '}
                    / {m.target} {m.unit}
                  </span>
                </p>
                <div className="mt-2">
                  <ProgressBar actual={m.actual} target={m.target} colorClass={m.barColor} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Empty Pantry Fallback Banner */}
      {plan.isEmptyPantry && (
        <section className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
            <ShoppingBasket className="h-6 w-6" />
          </div>
          <h3 className="font-display mt-3 text-base font-bold text-stone-900">
            Your Kitchen Pantry is Empty
          </h3>
          <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-stone-600">
            Add at least a few ingredients in Step 2 so we can assemble meals from what you own—or toggle
            <strong> &ldquo;Recalculate with Add-ons&rdquo;</strong> below to preview a complete plan built from recommended staples.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={onGoToKitchen}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
            >
              Add Foods to My Kitchen
            </button>
            <button
              type="button"
              onClick={() => onToggleAddOns(true)}
              className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              Preview Plan with Recommended Staples
            </button>
          </div>
        </section>
      )}

      {/* 4 Structured Meal Cards */}
      {!plan.isEmptyPantry && (
        <section aria-label="Daily Meals">
          <div className="grid gap-5 lg:grid-cols-2">
            {plan.meals.map((meal) => {
              const mealSig = meal.items.map((i) => `${i.food.id}:${i.grams}`).join(',');
              const cachedEntry = recipesByMeal[meal.id];
              const activeRecipeEntry =
                cachedEntry && cachedEntry.signature === mealSig ? cachedEntry : null;

              return (
                <MealCard
                  key={meal.id}
                  meal={meal}
                  recipeEntry={activeRecipeEntry}
                  isLoading={Boolean(loadingMeals[meal.id])}
                  onGenerateRecipe={(m) => onGenerateRecipe(m, activeRecipeEntry?.recipe?.recipeName)}
                  onOpenApiModal={onOpenApiModal}
                  dietMode={dietMode}
                  isAnalyzingOutside={Boolean(analyzingOutsideMeals?.[meal.id])}
                  onAnalyzeOutsideMeal={onAnalyzeOutsideMeal}
                  onSelectProportion={onSelectOutsideProportion}
                  onRestoreMeal={onRestoreMeal}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Bottom Grid: What to Buy Next + Nutrient Gap Engine */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* What to Buy Next Card */}
        <section className="print-flat-card lg:col-span-6 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <ShoppingBag className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-stone-900">
                  {messEnabled ? 'What to Keep in Room Next' : 'What to Buy Next'}
                </h3>
                <p className="text-xs text-stone-500">
                  {dietMode === 'veg'
                    ? includeEggs
                      ? 'Vegetarian + Egg recommendations'
                      : '100% Vegetarian staple recommendations'
                    : 'Non-Veg & staple recommendations'}{' '}
                  {messEnabled ? 'to boost today’s mess menu' : 'to close deficits'}
                </p>
              </div>
            </div>

            {plan.recommendations.length > 0 && (
              <button
                type="button"
                onClick={handleCopyGrocery}
                className="no-print inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                {copiedGrocery ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Grocery List
                  </>
                )}
              </button>
            )}
          </div>

          {plan.recommendations.length === 0 ? (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <p className="font-bold">Your Pantry Covers Key Targets!</p>
                <p className="mt-1 leading-relaxed text-emerald-900">
                  No urgent add-on groceries needed—your current ingredients hit your calorie,
                  protein, and core micronutrient benchmarks.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {/* Recalculate with Add-ons Toggle */}
              <div className="no-print flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                <div>
                  <p className="text-xs font-bold text-emerald-950">
                    Recalculate with Add-ons
                  </p>
                  <p className="text-[11px] text-emerald-800">
                    Preview your updated meal plan &amp; watch Coverage % rise toward 100%
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeAddOns}
                  aria-label="Recalculate with Add-ons"
                  onClick={() => onToggleAddOns(!includeAddOns)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    includeAddOns ? 'bg-emerald-700' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                      includeAddOns ? 'translate-x-5.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Recommended Staples List */}
              <ul className="space-y-2">
                {plan.recommendations.map((rec) => (
                  <li
                    key={rec.food.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-stone-50/60 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-stone-900">{rec.food.name}</p>
                      <p className="text-[11px] text-stone-500">
                        Suggested: {rec.suggestedDailyNote}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {rec.reasons.map((reason, i) => (
                        <span
                          key={i}
                          className="rounded-full bg-amber-100/90 px-2 py-0.5 text-[11px] font-semibold text-amber-900"
                        >
                          {reason}
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>

              {includeAddOns && (
                <button
                  type="button"
                  onClick={() => onAdoptAddOnsToPantry(plan.recommendations.map((r) => r.food.id))}
                  className="no-print w-full rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                >
                  {messEnabled
                    ? 'Bought These? Save to My Hostel Room Extras'
                    : 'Bought These? Add All to My Kitchen Pantry'}
                </button>
              )}
            </div>
          )}
        </section>

        {/* Nutrient Gap Engine Card */}
        <section className="print-flat-card lg:col-span-6 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-4">
            <div>
              <h3 className="font-display text-base font-bold text-stone-900">
                Nutrient Gap Engine
              </h3>
              <p className="text-xs text-stone-500">
                Daily coverage across macros &amp; critical micronutrients
              </p>
            </div>
            {dietMode === 'veg' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 border border-emerald-200">
                <Leaf className="h-3 w-3" />
                Veg Watch: B12 &amp; Omega-3
              </span>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {plan.gaps.map((gap) => {
              const barColor =
                gap.status === 'met'
                  ? 'bg-emerald-600'
                  : gap.status === 'moderate'
                    ? 'bg-amber-500'
                    : 'bg-rose-500';
              const pillStyle =
                gap.status === 'met'
                  ? 'bg-emerald-100 text-emerald-800'
                  : gap.status === 'moderate'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-rose-100 text-rose-800';
              const statusLabel =
                gap.status === 'met'
                  ? 'On Track'
                  : gap.status === 'moderate'
                    ? 'Moderate Gap'
                    : 'Low / Missing';

              return (
                <div
                  key={gap.key}
                  className="rounded-xl border border-stone-100 bg-stone-50/50 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-stone-800">{gap.label}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${pillStyle}`}>
                        {statusLabel} ({gap.pct}%)
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-stone-700 tabular-nums">
                      {gap.actual} / {gap.target} {gap.unit}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <ProgressBar actual={gap.actual} target={gap.target} colorClass={barColor} />
                  </div>
                  {gap.status !== 'met' && (
                    <p className="mt-1.5 flex items-start gap-1 text-[11px] text-stone-600">
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
                      <span>{gap.tip}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
