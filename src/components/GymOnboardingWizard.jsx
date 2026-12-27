import React, { useState } from 'react';
import {
  User,
  Target,
  Dumbbell,
  ArrowRight,
  ArrowLeft,
  Check,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  EQUIPMENT_OPTIONS,
  PHYSIQUE_GOALS,
  EXPERIENCE_LEVELS,
  WORKOUT_TIMINGS,
} from '../data/exerciseLibrary';

export default function GymOnboardingWizard({
  initialProfile,
  onComplete,
  onCancel,
  canCancel = false,
}) {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState(() => ({ ...initialProfile }));

  const updateDraft = (patch) => setDraft((prev) => ({ ...prev, ...patch }));

  const toggleEquipment = (eqId) => {
    setDraft((prev) => {
      const current = prev.equipment || [];
      if (current.includes(eqId)) {
        // Keep at least 1 equipment selected
        if (current.length === 1) return prev;
        return { ...prev, equipment: current.filter((x) => x !== eqId) };
      }
      return { ...prev, equipment: [...current, eqId] };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onComplete(draft);
  };

  const stepsMeta = [
    { id: 1, label: 'Stats & Level', icon: User },
    { id: 2, label: 'Physique Goal', icon: Target },
    { id: 3, label: 'Gym & Schedule', icon: Dumbbell },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-7">
        {/* Header & Mini Stepper */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              <Sparkles className="h-3 w-3" />
              Trainer + Sports Dietician Intake
            </span>
            <h2 className="font-display mt-2 text-lg font-bold text-stone-900 sm:text-xl">
              Muscle Building &amp; Gym Planner Setup
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Personalizes your weekly split, equipment exercises, and 1.8 g/kg RU Mess nutrition plan.
            </p>
          </div>
          {canCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
            >
              Back to Plan
            </button>
          )}
        </div>

        {/* 3-Step Indicator */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {stepsMeta.map((s) => {
            const Icon = s.icon;
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : done
                      ? 'border-emerald-200 bg-emerald-50/40 text-emerald-800'
                      : 'border-stone-200 bg-stone-50 text-stone-500'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {s.id}. {s.label}
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="mt-6">
          {/* STEP 1: STATS & EXPERIENCE */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="gym-age" className="block text-xs font-semibold text-stone-700">
                    Age (years)
                  </label>
                  <input
                    id="gym-age"
                    type="number"
                    min="15"
                    max="80"
                    value={draft.age}
                    onChange={(e) => updateDraft({ age: Number(e.target.value) || 21 })}
                    className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/60 px-3 py-2.5 text-sm font-semibold text-stone-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="gym-gender" className="block text-xs font-semibold text-stone-700">
                    Gender
                  </label>
                  <select
                    id="gym-gender"
                    value={draft.gender}
                    onChange={(e) => updateDraft({ gender: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/60 px-3 py-2.5 text-sm font-medium text-stone-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other / Prefer not to say</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="gym-height" className="block text-xs font-semibold text-stone-700">
                    Height (cm)
                  </label>
                  <input
                    id="gym-height"
                    type="number"
                    min="130"
                    max="225"
                    value={draft.heightCm}
                    onChange={(e) => updateDraft({ heightCm: Number(e.target.value) || 172 })}
                    className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/60 px-3 py-2.5 text-sm font-semibold text-stone-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="gym-weight" className="block text-xs font-semibold text-stone-700">
                    Current Weight (kg)
                  </label>
                  <input
                    id="gym-weight"
                    type="number"
                    step="0.5"
                    min="35"
                    max="230"
                    value={draft.weightKg}
                    onChange={(e) => updateDraft({ weightKg: Number(e.target.value) || 70 })}
                    className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/60 px-3 py-2.5 text-sm font-semibold text-stone-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-stone-700">Fitness Experience Level</p>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                  {EXPERIENCE_LEVELS.map((lvl) => {
                    const selected = draft.experienceLevel === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => updateDraft({ experienceLevel: lvl.id })}
                        className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-emerald-600 bg-emerald-50/90 ring-1 ring-emerald-600/25'
                            : 'border-stone-200 bg-white hover:border-emerald-300'
                        }`}
                      >
                        <p className="text-xs font-bold text-stone-900">{lvl.label}</p>
                        <p className="mt-1 text-[11px] leading-relaxed text-stone-500">
                          {lvl.detail}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: TARGET PHYSIQUE GOAL */}
          {step === 2 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-stone-700">
                Choose Your Primary Target Physique Goal
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {PHYSIQUE_GOALS.map((goal) => {
                  const selected = draft.goalId === goal.id;
                  const deltaLabel =
                    goal.calorieDelta > 0
                      ? `+${goal.calorieDelta} kcal surplus`
                      : `${goal.calorieDelta} kcal deficit`;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => updateDraft({ goalId: goal.id })}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50/90 ring-2 ring-emerald-600/20'
                          : 'border-stone-200 bg-white hover:border-emerald-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display text-sm font-bold text-stone-900">
                            {goal.label}
                          </p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              goal.calorieDelta > 0
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-sky-100 text-sky-900'
                            }`}
                          >
                            {deltaLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs font-semibold text-emerald-700">
                          {goal.tagline}
                        </p>
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-stone-600">
                        {goal.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: SCHEDULE, TIMING & EQUIPMENT */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-stone-700">
                    Training Days per Week
                  </p>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {[3, 4, 5, 6].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => updateDraft({ daysPerWeek: d })}
                        className={`rounded-xl border py-2.5 text-center text-xs font-bold transition-all cursor-pointer ${
                          draft.daysPerWeek === d
                            ? 'border-emerald-600 bg-emerald-700 text-white shadow-2xs'
                            : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-emerald-300'
                        }`}
                      >
                        {d} Days
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] text-stone-500">
                    {draft.daysPerWeek === 3
                      ? 'Auto-assigns Full Body (3-Day Split)'
                      : draft.daysPerWeek === 4
                        ? 'Auto-assigns Upper / Lower (4-Day Split)'
                        : draft.goalId === 'aesthetic_vtaper'
                          ? 'Auto-assigns Arnold / V-Taper Split'
                          : 'Auto-assigns Push / Pull / Legs Split'}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="workout-timing"
                    className="flex items-center gap-1.5 text-xs font-semibold text-stone-700"
                  >
                    <Clock className="h-3.5 w-3.5 text-emerald-700" />
                    Typical Workout Timing (for Mess Meals)
                  </label>
                  <select
                    id="workout-timing"
                    value={draft.workoutTiming}
                    onChange={(e) => updateDraft({ workoutTiming: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-stone-300 bg-stone-50/60 px-3 py-2.5 text-xs font-semibold text-stone-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  >
                    {WORKOUT_TIMINGS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label} — {t.note}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {draft.daysPerWeek >= 5 && (
                <div>
                  <p className="text-xs font-semibold text-stone-700">Split Preference</p>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {[
                      { id: 'auto', label: 'Auto-Recommended' },
                      { id: 'ppl', label: 'Push / Pull / Legs (PPL)' },
                      { id: 'arnold', label: 'Arnold Split (Chest/Back · Delts/Arms · Legs)' },
                    ].map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => updateDraft({ splitStyle: sp.id })}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          (draft.splitStyle || 'auto') === sp.id
                            ? 'border-stone-900 bg-stone-900 text-white'
                            : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-stone-700">
                  Available Gym Equipment (exercises strictly filtered to your selection)
                </p>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {EQUIPMENT_OPTIONS.map((eq) => {
                    const checked = (draft.equipment || []).includes(eq.id);
                    return (
                      <button
                        key={eq.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleEquipment(eq.id)}
                        className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          checked
                            ? 'border-emerald-600 bg-emerald-50/90 ring-1 ring-emerald-600/25'
                            : 'border-stone-200 bg-white hover:border-emerald-300'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-stone-900">{eq.label}</p>
                          <p className="mt-0.5 text-[11px] text-stone-500">{eq.description}</p>
                        </div>
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            checked
                              ? 'border-emerald-700 bg-emerald-700 text-white'
                              : 'border-stone-300 bg-white text-transparent'
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Wizard Footer Controls */}
          <div className="mt-6 flex items-center justify-between border-t border-stone-100 pt-4">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            {step < 3 ? (
              <button
                key="wizard-continue-btn"
                type="button"
                onClick={() => setStep((s) => Math.min(3, s + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 cursor-pointer"
              >
                Continue
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                key="wizard-submit-btn"
                type="button"
                onClick={() => onComplete(draft)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 cursor-pointer"
              >
                Generate Workout &amp; Mess Plan
                <Sparkles className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
