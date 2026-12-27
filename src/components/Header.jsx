import React from 'react';
import {
  UtensilsCrossed,
  KeyRound,
  Printer,
  Download,
  Target,
  ShoppingBasket,
  Sparkles,
  CheckCircle2,
  Dumbbell,
} from 'lucide-react';

export default function Header({
  activeStep,
  onSelectStep,
  apiKeyInfo,
  onOpenApiModal,
  onPrint,
  onDownloadSummary,
  pantryCount,
  coveragePct,
  dietMode,
  includeEggs,
  calorieTarget,
  messEnabled,
  messDayLabel,
  messAutoToday,
  gymDaysPerWeek,
}) {
  const steps = [
    {
      id: 1,
      label: 'Goal & Diet',
      shortLabel: '1. Goal & Diet',
      icon: Target,
      badge: `${calorieTarget} kcal`,
    },
    {
      id: 2,
      label: "What's in My Kitchen",
      shortLabel: '2. Kitchen / Mess',
      icon: ShoppingBasket,
      badge: `${pantryCount} item${pantryCount === 1 ? '' : 's'}`,
    },
    {
      id: 3,
      label: 'Smart Plan & Recipes',
      shortLabel: '3. Meal Plan',
      icon: Sparkles,
      badge: pantryCount > 0 ? `${coveragePct}% cov` : 'Preview',
    },
    {
      id: 4,
      label: 'Muscle & Gym',
      shortLabel: '4. Muscle & Gym',
      icon: Dumbbell,
      badge: `${gymDaysPerWeek}d split`,
    },
  ];

  const dietBadgeLabel =
    dietMode === 'nonveg'
      ? 'Non-Veg'
      : includeEggs
        ? 'Veg + Eggs'
        : 'Vegetarian';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-stone-200/80 bg-[#faf9f5]/95 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        {/* Top Row: Brand & Global Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-bold tracking-tight text-stone-900 sm:text-xl">
                  PantryFit Diet Planner
                </h1>
                <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 sm:inline-flex">
                  {dietBadgeLabel}
                </span>
                {messEnabled && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
                    RU Mess: {messDayLabel.slice(0, 3)}
                    {messAutoToday ? ' (Auto)' : ''}
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-500">
                Honest pantry nutrition · Gap analysis · Gemini Helium recipes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenApiModal}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                apiKeyInfo.hasKey
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
              title={
                apiKeyInfo.source === 'proxy'
                  ? 'Gemini AI connected safely via /api/chat backend proxy'
                  : 'Configure Google AI Studio Gemini API Key'
              }
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {apiKeyInfo.source === 'proxy'
                  ? 'Gemini AI Proxy'
                  : apiKeyInfo.hasKey
                    ? 'Gemini Ready'
                    : 'API Settings'}
              </span>
              <span className="sm:hidden">API</span>
            </button>

            <button
              type="button"
              onClick={onDownloadSummary}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 shadow-2xs transition-colors hover:bg-stone-50 cursor-pointer"
              title="Download diet plan summary (.txt)"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Export</span>
            </button>

            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-stone-800 cursor-pointer"
              title="Print or Save as PDF"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Print / PDF</span>
            </button>
          </div>
        </div>

        {/* 4-Section Tab Navigation */}
        <nav aria-label="Planner Workflow Steps" className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
          {steps.map((step) => {
            const Icon = step.icon;
            const isActive = activeStep === step.id;
            const isDone = activeStep > step.id && step.id < 4;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onSelectStep(step.id)}
                className={`group flex items-center justify-between gap-1.5 rounded-xl border px-2 py-2 text-left transition-all cursor-pointer sm:px-3 ${
                  isActive
                    ? 'border-emerald-600 bg-emerald-700 text-white shadow-sm'
                    : 'border-stone-200 bg-white text-stone-700 hover:border-emerald-300 hover:bg-emerald-50/40'
                }`}
              >
                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-lg text-xs font-bold sm:h-6 sm:w-6 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : isDone
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {isDone && !isActive ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Icon className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <span className="truncate text-xs font-semibold sm:hidden">
                    {step.shortLabel}
                  </span>
                  <span className="hidden truncate text-xs font-semibold sm:inline">
                    {step.id === 4 ? step.label : `${step.id}. ${step.label}`}
                  </span>
                </div>
                <span
                  className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums lg:inline-flex ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {step.badge}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
