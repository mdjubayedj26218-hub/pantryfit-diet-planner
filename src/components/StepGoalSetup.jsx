import React, { useState, useEffect } from 'react';
import {
  Scale,
  Flame,
  ShieldAlert,
  Info,
  Leaf,
  Drumstick,
  Egg,
  ArrowRight,
  Clock,
  Activity,
} from 'lucide-react';
import {
  ACTIVITY_LEVELS,
  PACE_PRESETS,
  fromKg,
  toKg,
  formatWeight,
} from '../utils/nutritionEngine';

function formatCmToFeetInches(cm) {
  const num = Number(cm);
  if (!Number.isFinite(num) || num <= 0) return '';
  const totalInches = Math.round(num / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}' ${inches}"`;
}

export default function StepGoalSetup({
  goalProfile,
  onChangeGoalProfile,
  nutrition,
  modeSwitchNotice,
  onDismissModeNotice,
  onNextStep,
}) {
  const unit = goalProfile.weightUnit || 'kg';

  const [currentInput, setCurrentInput] = useState(() =>
    String(fromKg(goalProfile.currentWeightKg, unit, 1))
  );
  const [desiredInput, setDesiredInput] = useState(() =>
    String(fromKg(goalProfile.desiredWeightKg, unit, 1))
  );

  // Sync display inputs whenever the user toggles kg <-> lbs
  useEffect(() => {
    setCurrentInput(String(fromKg(goalProfile.currentWeightKg, unit, 1)));
    setDesiredInput(String(fromKg(goalProfile.desiredWeightKg, unit, 1)));
  }, [unit]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleWeightUnitChange = (nextUnit) => {
    if (nextUnit === unit) return;
    onChangeGoalProfile({ weightUnit: nextUnit });
  };

  const handleCurrentWeightChange = (val) => {
    setCurrentInput(val);
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) {
      onChangeGoalProfile({ currentWeightKg: toKg(num, unit) });
    }
  };

  const handleDesiredWeightChange = (val) => {
    setDesiredInput(val);
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) {
      onChangeGoalProfile({ desiredWeightKg: toKg(num, unit) });
    }
  };

  const handleWeightBlur = (which) => {
    if (which === 'current') {
      setCurrentInput(String(fromKg(goalProfile.currentWeightKg, unit, 1)));
    } else {
      setDesiredInput(String(fromKg(goalProfile.desiredWeightKg, unit, 1)));
    }
  };

  const handleApplyPacePreset = (weeklyKgRate) => {
    const gap = Math.abs(goalProfile.desiredWeightKg - goalProfile.currentWeightKg);
    const weeks = gap < 0.3 ? 12 : Math.max(2, Math.min(104, Math.round(gap / weeklyKgRate)));
    onChangeGoalProfile({ timeframeWeeks: weeks });
  };

  const paceDisplayUnit = unit === 'lbs' ? 'lbs/wk' : 'kg/wk';
  const realisticPaceInUnit =
    unit === 'lbs'
      ? (nutrition.realisticWeeklyKg * 2.20462).toFixed(2)
      : nutrition.realisticWeeklyKg.toFixed(2);

  const gapDirectionLabel =
    nutrition.goalType === 'lose'
      ? `Lose ${formatWeight(nutrition.absGapKg, unit)}`
      : nutrition.goalType === 'gain'
        ? `Gain ${formatWeight(nutrition.absGapKg, unit)}`
        : 'Maintain current weight';

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Column: Inputs */}
      <div className="space-y-5 lg:col-span-7">
        {/* Diet Mode Switch Warning (if non-veg items were auto-removed) */}
        {modeSwitchNotice && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 shadow-2xs"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">Diet filter updated your kitchen pantry</p>
                <p className="mt-0.5 leading-relaxed text-amber-900">{modeSwitchNotice}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissModeNotice}
              className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Card 1: Weight & Body Metrics */}
        <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Scale className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-stone-900">
                  1. Weight Goal & Profile
                </h2>
                <p className="text-xs text-stone-500">
                  Set your starting point, target weight, and optional metrics
                </p>
              </div>
            </div>

            {/* kg / lbs toggle */}
            <div
              className="inline-flex rounded-xl border border-stone-200 bg-stone-100 p-0.5"
              role="group"
              aria-label="Weight unit"
            >
              {['kg', 'lbs'].map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => handleWeightUnitChange(u)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                    unit === u
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="current-weight"
                className="block text-xs font-semibold text-stone-700"
              >
                Current Weight ({unit})
              </label>
              <input
                id="current-weight"
                type="number"
                step="0.5"
                min={unit === 'kg' ? 30 : 66}
                max={unit === 'kg' ? 260 : 570}
                value={currentInput}
                onChange={(e) => handleCurrentWeightChange(e.target.value)}
                onBlur={() => handleWeightBlur('current')}
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm font-semibold text-stone-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="desired-weight"
                className="block text-xs font-semibold text-stone-700"
              >
                Desired Weight ({unit})
              </label>
              <input
                id="desired-weight"
                type="number"
                step="0.5"
                min={unit === 'kg' ? 30 : 66}
                max={unit === 'kg' ? 260 : 570}
                value={desiredInput}
                onChange={(e) => handleDesiredWeightChange(e.target.value)}
                onBlur={() => handleWeightBlur('desired')}
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm font-semibold text-stone-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
            </div>
          </div>

          {/* Optional body metrics */}
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="height-cm" className="block text-xs font-semibold text-stone-700">
                Height (cm) <span className="font-normal text-stone-400">Optional</span>
              </label>
              <input
                id="height-cm"
                type="number"
                min="120"
                max="230"
                placeholder="168"
                value={goalProfile.heightCm}
                onChange={(e) => onChangeGoalProfile({ heightCm: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-stone-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              {goalProfile.heightCm && (
                <p className="mt-1 text-[11px] text-stone-500">
                  ≈ {formatCmToFeetInches(goalProfile.heightCm)}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="age-years" className="block text-xs font-semibold text-stone-700">
                Age (years) <span className="font-normal text-stone-400">Optional</span>
              </label>
              <input
                id="age-years"
                type="number"
                min="14"
                max="95"
                placeholder="30"
                value={goalProfile.age}
                onChange={(e) => onChangeGoalProfile({ age: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-stone-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sex-select" className="block text-xs font-semibold text-stone-700">
                Sex <span className="font-normal text-stone-400">Optional</span>
              </label>
              <select
                id="sex-select"
                value={goalProfile.sex}
                onChange={(e) => onChangeGoalProfile({ sex: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-stone-900 focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              >
                <option value="unspecified">Prefer not to say</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>
          </div>

          {nutrition.usedDefaultMetrics && (
            <p className="mt-2.5 text-[11px] text-stone-500">
              Using balanced baseline defaults (168 cm, age 30) for any blank optional fields.
            </p>
          )}

          {/* Activity Level */}
          <div className="mt-5">
            <label
              htmlFor="activity-level"
              className="flex items-center gap-1.5 text-xs font-semibold text-stone-700"
            >
              <Activity className="h-3.5 w-3.5 text-emerald-700" />
              Daily Activity Level
            </label>
            <select
              id="activity-level"
              value={goalProfile.activityLevel}
              onChange={(e) => onChangeGoalProfile({ activityLevel: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm font-medium text-stone-900 focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
            >
              {ACTIVITY_LEVELS.map((act) => (
                <option key={act.id} value={act.id}>
                  {act.label} — {act.detail}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Card 2: Timeframe & Safe Pace */}
        <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Clock className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-stone-900">
                2. Timeframe & Pace
              </h2>
              <p className="text-xs text-stone-500">
                Choose a timeline or pace preset (safe-rate guardrails stay active)
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="timeframe-weeks" className="text-xs font-semibold text-stone-700">
                Target Timeframe (Weeks)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="timeframe-weeks"
                  type="number"
                  min="1"
                  max="156"
                  value={goalProfile.timeframeWeeks}
                  onChange={(e) =>
                    onChangeGoalProfile({
                      timeframeWeeks: Math.max(1, Math.min(156, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-20 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1 text-center text-sm font-bold text-stone-900 tabular-nums focus:border-emerald-600 focus:outline-none"
                />
                <span className="text-xs font-medium text-stone-500">weeks</span>
              </div>
            </div>

            <input
              type="range"
              min="2"
              max="52"
              value={Math.min(52, goalProfile.timeframeWeeks)}
              onChange={(e) => onChangeGoalProfile({ timeframeWeeks: Number(e.target.value) })}
              aria-label="Timeframe weeks slider"
              className="mt-2.5 w-full accent-emerald-700 cursor-pointer"
            />

            {nutrition.goalType !== 'maintain' && (
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {PACE_PRESETS.map((preset) => {
                  const presetWeeks = Math.max(
                    2,
                    Math.min(104, Math.round(nutrition.absGapKg / preset.weeklyKgRate))
                  );
                  const isSelected = Math.abs(goalProfile.timeframeWeeks - presetWeeks) <= 1;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyPacePreset(preset.weeklyKgRate)}
                      className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/80 ring-1 ring-emerald-600/30'
                          : 'border-stone-200 bg-stone-50/50 hover:border-emerald-300'
                      }`}
                    >
                      <p className="text-xs font-bold text-stone-900">{preset.label}</p>
                      <p className="mt-0.5 text-[11px] text-stone-500">
                        {unit === 'lbs'
                          ? `~${(preset.weeklyKgRate * 2.2046).toFixed(1)} lbs/wk`
                          : `~${preset.weeklyKgRate} kg/wk`}{' '}
                        · {presetWeeks} wks
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Card 3: Diet Preference */}
        <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="font-display text-base font-bold text-stone-900">
            3. Dietary Preference
          </h2>
          <p className="mt-0.5 text-xs text-stone-500">
            Controls available kitchen items, Gemini recipe rules, and grocery recommendations
          </p>

          <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onChangeGoalProfile({ dietMode: 'veg' })}
              className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                goalProfile.dietMode === 'veg'
                  ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-600/20'
                  : 'border-stone-200 bg-white hover:border-stone-300'
              }`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  goalProfile.dietMode === 'veg'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-stone-100 text-stone-600'
                }`}
              >
                <Leaf className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-stone-900">Vegetarian</p>
                <p className="mt-0.5 text-xs text-stone-500">
                  Plant & dairy staples (dal, paneer, curd, soya, grains, produce)
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeGoalProfile({ dietMode: 'nonveg' })}
              className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                goalProfile.dietMode === 'nonveg'
                  ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-600/20'
                  : 'border-stone-200 bg-white hover:border-stone-300'
              }`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  goalProfile.dietMode === 'nonveg'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-stone-100 text-stone-600'
                }`}
              >
                <Drumstick className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-stone-900">Non-Vegetarian</p>
                <p className="mt-0.5 text-xs text-stone-500">
                  Includes chicken, fish, eggs alongside vegetarian staples
                </p>
              </div>
            </button>
          </div>

          {/* Optional Egg-inclusive sub-toggle for vegetarians */}
          {goalProfile.dietMode === 'veg' && (
            <div className="mt-3.5 flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/70 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Egg className="h-4 w-4 text-amber-600" />
                <div>
                  <p className="text-xs font-semibold text-stone-800">
                    Egg-inclusive (Eggetarian)
                  </p>
                  <p className="text-[11px] text-stone-500">
                    Allow whole eggs in your pantry, meal plan, and recipes
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(goalProfile.includeEggs)}
                aria-label="Toggle egg-inclusive vegetarian mode"
                onClick={() => onChangeGoalProfile({ includeEggs: !goalProfile.includeEggs })}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  goalProfile.includeEggs ? 'bg-emerald-700' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                    goalProfile.includeEggs ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          )}
        </section>

        {/* Safe-Rate Guardrails & Warnings */}
        {nutrition.warnings.length > 0 && (
          <div className="space-y-2">
            {nutrition.warnings.map((w) => (
              <div
                key={w.code}
                className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950"
              >
                <ShieldAlert className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold">Safe-Rate Guardrail Active</p>
                  <p className="mt-0.5 leading-relaxed text-amber-900">{w.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Informational Medical Disclaimer */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-stone-200 bg-stone-100/70 p-4 text-xs text-stone-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
          <p className="leading-relaxed">
            <span className="font-semibold text-stone-800">Informational tool, not medical advice:</span>{' '}
            Daily energy and macro figures are estimates based on standard Mifflin-St Jeor equations.
            If you have medical conditions, are pregnant/nursing, or have a history of disordered eating,
            consult a physician or registered dietitian before making major dietary changes.
          </p>
        </div>
      </div>

      {/* Right Column: Live Calculation Summary */}
      <aside className="lg:col-span-5">
        <div className="sticky top-32 rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between border-b border-stone-100 pb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Your Daily Blueprint
              </span>
              <h3 className="font-display mt-0.5 text-lg font-bold text-stone-900">
                {gapDirectionLabel}
              </h3>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-700 text-white">
              <Flame className="h-5 w-5" />
            </div>
          </div>

          {/* Primary Calorie & Pace Metrics */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
                Daily Target
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-emerald-950 tabular-nums">
                {nutrition.calorieTarget}
                <span className="ml-1 text-xs font-semibold text-emerald-700">kcal</span>
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-800/80 tabular-nums">
                Maintenance TDEE: {nutrition.tdee} kcal
              </p>
            </div>

            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-600">
                Realistic Pace
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-stone-900 tabular-nums">
                {nutrition.goalType === 'maintain' ? '0.0' : realisticPaceInUnit}
                <span className="ml-1 text-xs font-semibold text-stone-500">
                  {paceDisplayUnit}
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500 tabular-nums">
                {nutrition.goalType === 'maintain'
                  ? 'Steady maintenance'
                  : `Est. ~${nutrition.realisticWeeks} weeks`}
              </p>
            </div>
          </div>

          {/* Daily Macro Targets */}
          <div className="mt-5">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Daily Macro Targets
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-3 text-center">
                <p className="text-[11px] font-semibold text-stone-500">Protein</p>
                <p className="mt-1 font-display text-lg font-extrabold text-emerald-700 tabular-nums">
                  {nutrition.proteinTarget}g
                </p>
                <p className="text-[11px] text-stone-500 tabular-nums">
                  {nutrition.macroSplitPct.protein}% kcal
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-3 text-center">
                <p className="text-[11px] font-semibold text-stone-500">Carbs</p>
                <p className="mt-1 font-display text-lg font-extrabold text-stone-900 tabular-nums">
                  {nutrition.carbsTarget}g
                </p>
                <p className="text-[11px] text-stone-500 tabular-nums">
                  {nutrition.macroSplitPct.carbs}% kcal
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-3 text-center">
                <p className="text-[11px] font-semibold text-stone-500">Fats</p>
                <p className="mt-1 font-display text-lg font-extrabold text-amber-700 tabular-nums">
                  {nutrition.fatTarget}g
                </p>
                <p className="text-[11px] text-stone-500 tabular-nums">
                  {nutrition.macroSplitPct.fats}% kcal
                </p>
              </div>
            </div>
          </div>

          {/* Micronutrient Benchmarks Preview */}
          <div className="mt-5 rounded-xl border border-stone-100 bg-stone-50/80 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Key Micronutrient Targets Tracked
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-stone-700 tabular-nums">
              <span className="rounded-md bg-white px-2 py-1 border border-stone-200">
                Fiber: <strong>{nutrition.micronutrientTargets.fiber}g</strong>
              </span>
              <span className="rounded-md bg-white px-2 py-1 border border-stone-200">
                Iron: <strong>{nutrition.micronutrientTargets.iron}mg</strong>
              </span>
              <span className="rounded-md bg-white px-2 py-1 border border-stone-200">
                Calcium: <strong>{nutrition.micronutrientTargets.calcium}mg</strong>
              </span>
              <span className="rounded-md bg-white px-2 py-1 border border-stone-200">
                B12: <strong>{nutrition.micronutrientTargets.b12}mcg</strong>
              </span>
              <span className="rounded-md bg-white px-2 py-1 border border-stone-200">
                Omega-3: <strong>{nutrition.micronutrientTargets.omega3}g</strong>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onNextStep}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 cursor-pointer"
          >
            Next: What&apos;s in My Kitchen
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </aside>
    </div>
  );
}
