import React from 'react';
import {
  Sparkles,
  RefreshCw,
  Clock,
  ChefHat,
  Lightbulb,
  AlertCircle,
  Cpu,
  PlusCircle,
} from 'lucide-react';

import ReplaceMealPanel from './ReplaceMealPanel';

export default function MealCard({
  meal,
  recipeEntry,
  isLoading,
  onGenerateRecipe,
  onOpenApiModal,
  dietMode,
  isAnalyzingOutside,
  onAnalyzeOutsideMeal,
  onSelectProportion,
  onRestoreMeal,
}) {
  const hasItems = meal.items && meal.items.length > 0;
  const recipe = recipeEntry?.recipe;
  const source = recipeEntry?.source;
  const notice = recipeEntry?.notice;
  const noticeCode = recipeEntry?.noticeCode;

  return (
    <article className="print-break-inside-avoid print-flat-card flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
      <div>
        {/* Card Header */}
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-100 pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-base font-bold text-stone-900">
                {meal.label}
              </h3>
              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-600">
                Target ~{meal.targetCalories} kcal
              </span>
            </div>
            <p className="mt-0.5 text-xs text-stone-500">{meal.subtitle}</p>
          </div>

          <div className="text-right tabular-nums">
            <p className="text-sm font-bold text-stone-900">
              {meal.totals.calories} <span className="text-xs font-medium text-stone-500">kcal</span>
            </p>
            <p className="text-xs font-semibold text-emerald-700">
              {meal.totals.protein}g protein
            </p>
          </div>
        </div>

        {/* Portion List */}
        {!hasItems ? (
          <div className="my-4 rounded-xl border border-dashed border-stone-200 bg-stone-50 p-4 text-center text-xs text-stone-500">
            No matching ingredients available in your kitchen for {meal.label.toLowerCase()}.
          </div>
        ) : (
          <div className="mt-3.5 space-y-2">
            {meal.items.map((item) => (
              <div
                key={item.food.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-stone-50/80 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-stone-800">{item.food.name}</span>
                    {item.isOutsideOverride && (
                      <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                        Replaced · Outside
                      </span>
                    )}
                    {item.food.isMessItem && (
                      <span className="rounded-full bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-800">
                        Mess
                      </span>
                    )}
                    {item.isAddOn && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                        <PlusCircle className="h-2.5 w-2.5" />
                        Add-on
                      </span>
                    )}
                    {item.food.isEstimated && (
                      <span className="rounded-full bg-stone-200/80 px-1.5 py-0.5 text-[10px] font-medium text-stone-600">
                        Custom
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500">{item.portionText}</p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <span className="font-semibold text-stone-700">
                    {Math.round(item.nutrients.calories)} kcal
                  </span>
                  <span className="block text-[11px] text-stone-500">
                    {item.nutrients.protein.toFixed(1)}g P · {item.nutrients.carbs.toFixed(0)}g C ·{' '}
                    {item.nutrients.fats.toFixed(0)}g F
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Missed Mess / Ate Outside Replacement & Proportion Selector */}
        <ReplaceMealPanel
          meal={meal}
          dietMode={dietMode}
          isOverridden={Boolean(meal.isOverridden)}
          overrideMeta={meal.overrideMeta}
          isAnalyzing={isAnalyzingOutside}
          onAnalyzeOutsideMeal={onAnalyzeOutsideMeal}
          onSelectProportion={onSelectProportion}
          onRestoreMeal={onRestoreMeal}
          onOpenApiModal={onOpenApiModal}
        />

        {/* Loading Skeleton while Gemini generates */}
        {isLoading && (
          <div
            className="mt-4 space-y-3 rounded-xl border border-emerald-200/70 bg-emerald-50/30 p-4"
            aria-label="Generating recipe"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
              <Sparkles className="h-4 w-4 animate-pulse" />
              <span>Crafting your personalized recipe with Gemini Helium...</span>
            </div>
            <div className="animate-pulse space-y-2.5">
              <div className="h-4 w-2/3 rounded-md bg-emerald-200/60" />
              <div className="flex gap-2">
                <div className="h-3 w-20 rounded-md bg-stone-200/80" />
                <div className="h-3 w-20 rounded-md bg-stone-200/80" />
              </div>
              <div className="space-y-1.5 pt-1">
                <div className="h-2.5 w-full rounded bg-stone-200/80" />
                <div className="h-2.5 w-5/6 rounded bg-stone-200/80" />
                <div className="h-2.5 w-4/6 rounded bg-stone-200/80" />
              </div>
            </div>
          </div>
        )}

        {/* Generated Recipe Content */}
        {!isLoading && recipe && (
          <div className="mt-4 space-y-3 rounded-xl border border-stone-200 bg-[#faf9f5] p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <ChefHat className="h-4 w-4 text-emerald-700" />
                  <h4 className="font-display text-sm font-bold text-stone-900">
                    {recipe.recipeName}
                  </h4>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-stone-600">
                  <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 border border-stone-200">
                    <Clock className="h-3 w-3 text-stone-400" />
                    Prep: {recipe.prepTime}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 border border-stone-200">
                    <Clock className="h-3 w-3 text-stone-400" />
                    Cook: {recipe.cookTime}
                  </span>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  source === 'gemini'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-stone-200/80 text-stone-700'
                }`}
              >
                {source === 'gemini' ? (
                  <>
                    <Sparkles className="h-3 w-3" />
                    {recipeEntry?.via === 'server-proxy' ? 'Gemini AI · /api/chat' : 'Gemini AI'}
                  </>
                ) : (
                  <>
                    <Cpu className="h-3 w-3" />
                    Offline Chef
                  </>
                )}
              </span>
            </div>

            {notice && (
              <div className="no-print flex items-start justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                <div className="flex items-start gap-1.5">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span>{notice}</span>
                </div>
                {(noticeCode === 'NO_API_KEY' || noticeCode === 'INVALID_KEY' || noticeCode === 'VERTEX_API_DISABLED') && (
                  <button
                    type="button"
                    onClick={onOpenApiModal}
                    className="shrink-0 font-semibold text-amber-900 underline hover:text-amber-950 cursor-pointer"
                  >
                    API Settings
                  </button>
                )}
              </div>
            )}

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Ingredients & Measurements
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-stone-700">
                {recipe.ingredientsWithMeasurements.map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Step-by-Step Instructions
              </p>
              <ol className="mt-1.5 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-stone-700">
                {recipe.stepByStepInstructions.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-2.5 text-xs text-emerald-950">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <p>
                <span className="font-semibold">Tip: </span>
                {recipe.healthyCookingTip}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Footer / Action Button */}
      <div className="no-print mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
        <div className="text-[11px] text-stone-500 tabular-nums">
          C: {meal.totals.carbs}g · F: {meal.totals.fats}g · Fiber: {meal.totals.fiber}g
        </div>
        <button
          type="button"
          disabled={!hasItems || isLoading || meal.isOverridden}
          onClick={() => onGenerateRecipe(meal)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
            recipe
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              : 'bg-emerald-700 text-white shadow-xs hover:bg-emerald-800'
          }`}
          title={meal.isOverridden ? 'Outside ordered meal selected' : 'Generate recipe'}
        >
          {recipe ? (
            <>
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Regenerate
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              Generate Recipe
            </>
          )}
        </button>
      </div>
    </article>
  );
}
