import React, { useState } from 'react';
import {
  UtensilsCrossed,
  Sparkles,
  Loader2,
  RotateCcw,
  Cpu,
  AlertCircle,
  Scale,
} from 'lucide-react';
import { scaleFoodNutrients, roundTotals } from '../utils/mealPlanner';

const QUICK_OUTSIDE_PICKS = [
  'Biryani',
  'Paneer Roll',
  'Masala Dosa',
  'Momos',
  'Chole Bhature',
  'Paneer Tikka',
];

export default function ReplaceMealPanel({
  meal,
  dietMode,
  isOverridden,
  overrideMeta,
  isAnalyzing,
  onAnalyzeOutsideMeal,
  onSelectProportion,
  onRestoreMeal,
  onOpenApiModal,
}) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [localError, setLocalError] = useState('');

  const handleAnalyzeSubmit = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setLocalError('');
    try {
      await onAnalyzeOutsideMeal(meal, trimmed);
      setComposerOpen(false);
      setQuery('');
    } catch (err) {
      setLocalError(err?.message || 'Could not analyze that dish.');
    }
  };

  const handleQuickAnalyze = async (dish) => {
    setLocalError('');
    try {
      await onAnalyzeOutsideMeal(meal, dish);
      setComposerOpen(false);
      setQuery('');
    } catch (err) {
      setLocalError(err?.message || 'Could not analyze that dish.');
    }
  };

  const activeMacros =
    isOverridden && overrideMeta?.per100g
      ? roundTotals(scaleFoodNutrients({ per100g: overrideMeta.per100g }, overrideMeta.grams))
      : null;

  const dietMismatch =
    isOverridden &&
    dietMode === 'veg' &&
    overrideMeta?.dietType === 'nonveg';

  return (
    <div className="no-print mt-3.5 space-y-3">
      {/* Trigger Row when NOT currently editing */}
      {!composerOpen && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            <UtensilsCrossed className="h-3.5 w-3.5" />
            {isOverridden ? 'Change Outside Meal' : 'Missed Mess / Ate Outside?'}
          </button>

          {isOverridden && (
            <button
              type="button"
              onClick={() => onRestoreMeal(meal.id)}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Restore Original Meal
            </button>
          )}
        </div>
      )}

      {/* Search / Type Anything Composer */}
      {composerOpen && (
        <form
          onSubmit={handleAnalyzeSubmit}
          className="rounded-xl border border-amber-300 bg-amber-50/60 p-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`outside-input-${meal.id}`}
              className="text-xs font-bold text-amber-950"
            >
              What did you eat or order instead of {meal.label}?
            </label>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="text-[11px] font-semibold text-stone-500 hover:text-stone-800 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={`outside-input-${meal.id}`}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (localError) setLocalError('');
              }}
              placeholder="e.g. Chicken Biryani, Paneer Roll, Masala Dosa, Momos..."
              className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!query.trim() || isAnalyzing}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Analyze Macros &amp; Portions
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-stone-500">Quick examples:</span>
            {QUICK_OUTSIDE_PICKS.map((item) => (
              <button
                key={item}
                type="button"
                disabled={isAnalyzing}
                onClick={() => handleQuickAnalyze(item)}
                className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-stone-700 hover:border-amber-400 hover:bg-amber-50 disabled:opacity-50 cursor-pointer"
              >
                {item}
              </button>
            ))}
          </div>

          {localError && (
            <p className="text-xs font-medium text-rose-700">{localError}</p>
          )}
        </form>
      )}

      {/* Active Replaced Meal Proportion & Exact Micro/Macro Panel */}
      {isOverridden && overrideMeta && activeMacros && (
        <div className="rounded-xl border border-amber-200 bg-[#faf9f5] p-3.5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                  Ate Outside
                </span>
                <h4 className="font-display text-sm font-bold text-stone-900">
                  {overrideMeta.dishName}
                </h4>
              </div>
              <p className="mt-0.5 text-[11px] text-stone-500">
                Select your exact portion size below — daily calories, protein, and micronutrients
                update automatically:
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                overrideMeta.source === 'gemini'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-stone-200/80 text-stone-700'
              }`}
            >
              {overrideMeta.source === 'gemini' ? (
                <>
                  <Sparkles className="h-3 w-3" />
                  {overrideMeta.via === 'server-proxy' ? 'Gemini AI · /api/chat' : 'Gemini AI'}
                </>
              ) : (
                <>
                  <Cpu className="h-3 w-3" />
                  Offline Est.
                </>
              )}
            </span>
          </div>

          {overrideMeta.notice && (
            <div className="flex items-start justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-900">
              <div className="flex items-start gap-1.5">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                <span>{overrideMeta.notice}</span>
              </div>
              {overrideMeta.noticeCode === 'NO_API_KEY' && onOpenApiModal && (
                <button
                  type="button"
                  onClick={onOpenApiModal}
                  className="shrink-0 font-semibold underline cursor-pointer"
                >
                  API Settings
                </button>
              )}
            </div>
          )}

          {dietMismatch && (
            <div className="flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] text-rose-900">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-700" />
              <span>
                Note: This dish is classified as non-vegetarian while Vegetarian mode is active.
              </span>
            </div>
          )}

          {/* Portion Choice Pills */}
          <div className="grid gap-2 sm:grid-cols-3">
            {overrideMeta.portionOptions.map((opt) => {
              const selected =
                overrideMeta.selectedPortionId === opt.id &&
                Number(overrideMeta.grams) === Number(opt.grams);
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    onSelectProportion(meal.id, {
                      selectedPortionId: opt.id,
                      grams: opt.grams,
                      portionLabel: `${opt.label} (${opt.grams}g)`,
                    })
                  }
                  className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600/30'
                      : 'border-stone-200 bg-white hover:border-emerald-300'
                  }`}
                >
                  <p className="text-xs font-bold text-stone-900">{opt.label}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
                    {opt.grams}g ·{' '}
                    {Math.round((overrideMeta.per100g.calories * opt.grams) / 100)} kcal
                  </p>
                  {opt.description && (
                    <p className="mt-0.5 text-[10px] text-stone-500">{opt.description}</p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Custom Exact Weight Fine-Tuner */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2">
            <label
              htmlFor={`custom-grams-${meal.id}`}
              className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-700"
            >
              <Scale className="h-3.5 w-3.5 text-emerald-700" />
              Exact Quantity Consumed (g):
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id={`custom-grams-${meal.id}`}
                type="number"
                min="25"
                max="1500"
                step="10"
                value={overrideMeta.grams}
                onChange={(e) => {
                  const g = Math.max(25, Math.min(1500, Number(e.target.value) || 25));
                  onSelectProportion(meal.id, {
                    selectedPortionId: 'custom',
                    grams: g,
                    portionLabel: `Custom portion (${g}g)`,
                  });
                }}
                className="w-20 rounded-lg border border-stone-300 bg-stone-50 px-2 py-1 text-center text-xs font-bold text-stone-900 tabular-nums focus:border-emerald-600 focus:outline-none"
              />
              <span className="text-[11px] text-stone-500">grams</span>
            </div>
          </div>

          {/* Full Macro + Micronutrient Breakdown for Chosen Portion */}
          <div className="rounded-xl border border-stone-200 bg-white p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
              Exact Nutrition for {overrideMeta.grams}g Selected
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-stone-800 tabular-nums">
              <span className="rounded-md bg-stone-100 px-2 py-1 font-bold">
                {activeMacros.calories} kcal
              </span>
              <span className="rounded-md bg-emerald-50 px-2 py-1 font-bold text-emerald-800">
                Protein: {activeMacros.protein}g
              </span>
              <span className="rounded-md bg-stone-50 px-2 py-1 border border-stone-200">
                Carbs: {activeMacros.carbs}g
              </span>
              <span className="rounded-md bg-stone-50 px-2 py-1 border border-stone-200">
                Fats: {activeMacros.fats}g
              </span>
              <span className="rounded-md bg-stone-50 px-2 py-1 border border-stone-200">
                Fiber: {activeMacros.fiber}g
              </span>
              <span className="rounded-md bg-stone-50 px-2 py-1 border border-stone-200">
                Iron: {activeMacros.iron}mg
              </span>
              <span className="rounded-md bg-stone-50 px-2 py-1 border border-stone-200">
                Calcium: {activeMacros.calcium}mg
              </span>
              <span className="rounded-md bg-stone-50 px-2 py-1 border border-stone-200">
                B12: {activeMacros.b12}mcg
              </span>
              <span className="rounded-md bg-stone-50 px-2 py-1 border border-stone-200">
                Omega-3: {activeMacros.omega3}g
              </span>
            </div>
            {overrideMeta.nutritionNotes && (
              <p className="mt-2 text-[11px] leading-relaxed text-stone-600">
                <strong className="text-stone-800">Nutritionist Note:</strong>{' '}
                {overrideMeta.nutritionNotes}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
