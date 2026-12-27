import React, { useState, useEffect, useMemo } from 'react';
import {
  Dumbbell,
  Flame,
  Clock,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  ArrowLeftRight,
  TrendingUp,
  SlidersHorizontal,
  Utensils,
  PlusCircle,
  Egg,
  ShieldCheck,
  Info,
} from 'lucide-react';
import GymOnboardingWizard from './GymOnboardingWizard';
import ReplaceMealPanel from './ReplaceMealPanel';
import {
  generateWorkoutProgram,
  evaluateProgressiveOverload,
  calculateGymNutritionAndMessPlan,
} from '../utils/workoutPlanner';
import { EQUIPMENT_OPTIONS } from '../data/exerciseLibrary';

function formatTimer(seconds) {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playRestBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // ignore audio block
  }
}

export default function StepGymPlanner({
  gymState,
  onUpdateGymState,
  activeMessMenu,
  dietMode,
  includeEggs,
  roomExtraFoods,
  selectedRoomIds,
  onToggleRoomFood,
  onAddCustomFoodByName,
  mealOverrides,
  analyzingOutsideMeals,
  onAnalyzeOutsideMeal,
  onSelectOutsideProportion,
  onRestoreMeal,
  onOpenApiModal,
}) {
  const [subTab, setSubTab] = useState('workout'); // 'workout' | 'diet'
  const [editingOnboarding, setEditingOnboarding] = useState(
    !gymState.onboardingCompleted
  );
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [openSwapSlotKey, setOpenSwapSlotKey] = useState(null);

  // Built-in Rest Timer state
  const [timerSeconds, setTimerSeconds] = useState(120);
  const [timerPreset, setTimerPreset] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playRestBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  const startRestTimer = (seconds) => {
    setTimerPreset(seconds);
    setTimerSeconds(seconds);
    setTimerRunning(true);
  };

  const program = useMemo(
    () => generateWorkoutProgram(gymState.profile, gymState.swappedBySlotKey),
    [gymState.profile, gymState.swappedBySlotKey]
  );

  const safeDayIndex = Math.min(activeDayIndex, Math.max(0, program.days.length - 1));
  const currentDay = program.days[safeDayIndex];

  const gymNutrition = useMemo(
    () =>
      calculateGymNutritionAndMessPlan({
        gymProfile: gymState.profile,
        messMenu: activeMessMenu,
        dietMode,
        includeEggs,
        roomExtraFoods,
        mealOverrides,
      }),
    [gymState.profile, activeMessMenu, dietMode, includeEggs, roomExtraFoods, mealOverrides]
  );

  const handleCompleteOnboarding = (nextProfile) => {
    onUpdateGymState({
      profile: nextProfile,
      onboardingCompleted: true,
    });
    setEditingOnboarding(false);
    setActiveDayIndex(0);
  };

  const toggleSetDone = (slotKey, setIdx) => {
    const dayChecks = gymState.completedSets?.[slotKey] || [];
    const exists = dayChecks.includes(setIdx);
    const nextList = exists
      ? dayChecks.filter((i) => i !== setIdx)
      : [...dayChecks, setIdx];
    onUpdateGymState({
      completedSets: {
        ...(gymState.completedSets || {}),
        [slotKey]: nextList,
      },
    });
  };

  const resetDayProgress = (day) => {
    const nextCompleted = { ...(gymState.completedSets || {}) };
    for (const ex of day.exercises) {
      delete nextCompleted[ex.slotKey];
    }
    onUpdateGymState({ completedSets: nextCompleted });
  };

  const handleSwapExercise = (slotKey, newExerciseId) => {
    const nextSwaps = { ...(gymState.swappedBySlotKey || {}) };
    if (newExerciseId) {
      nextSwaps[slotKey] = newExerciseId;
    } else {
      delete nextSwaps[slotKey];
    }
    onUpdateGymState({ swappedBySlotKey: nextSwaps });
    setOpenSwapSlotKey(null);
  };

  const updateOverloadLog = (slotKey, field, value) => {
    const prevEntry = gymState.overloadLogs?.[slotKey] || {};
    onUpdateGymState({
      overloadLogs: {
        ...(gymState.overloadLogs || {}),
        [slotKey]: {
          ...prevEntry,
          [field]: value,
        },
      },
    });
  };

  if (editingOnboarding) {
    return (
      <GymOnboardingWizard
        initialProfile={gymState.profile}
        canCancel={Boolean(gymState.onboardingCompleted)}
        onCancel={() => setEditingOnboarding(false)}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  const totalDaySets = currentDay ? currentDay.totalSets : 0;
  const completedDaySets = currentDay
    ? currentDay.exercises.reduce((sum, ex) => {
        const checked = (gymState.completedSets?.[ex.slotKey] || []).filter(
          (idx) => idx < ex.sets
        );
        return sum + checked.length;
      }, 0)
    : 0;

  const dayProgressPct = totalDaySets > 0 ? Math.round((completedDaySets / totalDaySets) * 100) : 0;

  const selectedRoomSet = new Set(selectedRoomIds);

  return (
    <div className="space-y-6">
      {/* Top Muscle Building Hero Card */}
      <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-0.5 text-xs font-bold text-white">
                <Dumbbell className="h-3.5 w-3.5" />
                {program.splitName}
              </span>
              <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-xs font-semibold text-stone-700">
                {program.goalMeta.label}
              </span>
              <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-xs font-medium text-stone-600 capitalize">
                {program.experienceLevel}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-stone-600">
              {program.splitReason}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setEditingOnboarding(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Edit Onboarding &amp; Equipment
          </button>
        </div>

        {/* Dynamic Sports Nutrition Summary Strip */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
              Gym Daily Calories
            </p>
            <p className="mt-1 font-display text-xl font-extrabold text-emerald-950 tabular-nums">
              {gymNutrition.gymTargets.calorieTarget}{' '}
              <span className="text-xs font-semibold text-emerald-700">kcal</span>
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-800 tabular-nums">
              TDEE {gymNutrition.gymTargets.maintenanceTdee} kcal (
              {gymNutrition.gymTargets.calorieDelta > 0
                ? `+${gymNutrition.gymTargets.calorieDelta}`
                : gymNutrition.gymTargets.calorieDelta}{' '}
              kcal)
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-900">
              Protein Target (1.8 g/kg)
            </p>
            <p className="mt-1 font-display text-xl font-extrabold text-amber-950 tabular-nums">
              {gymNutrition.gymTargets.proteinTarget}g{' '}
              <span className="text-xs font-semibold text-amber-800">/ day</span>
            </p>
            <p className="mt-0.5 text-[11px] text-amber-900 tabular-nums">
              {gymState.profile.weightKg} kg × 1.8 g/kg · Mess supplies{' '}
              {gymNutrition.messPlan.totals.protein}g
            </p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-600">
              Carbs &amp; Fats Fuel
            </p>
            <p className="mt-1 font-display text-xl font-extrabold text-stone-900 tabular-nums">
              {gymNutrition.gymTargets.carbsTarget}g C · {gymNutrition.gymTargets.fatTarget}g F
            </p>
            <p className="mt-0.5 text-[11px] text-stone-500">
              Optimized around {gymState.profile.workoutTiming} lifting
            </p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-600">
              Filtered Equipment ({program.equipment.length})
            </p>
            <p className="mt-1 text-xs font-semibold leading-snug text-stone-800">
              {program.equipment
                .map((id) => EQUIPMENT_OPTIONS.find((e) => e.id === id)?.label || id)
                .join(' · ')}
            </p>
          </div>
        </div>

        {/* Sub-view Switcher */}
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-stone-200 bg-stone-100 p-1">
          <button
            type="button"
            onClick={() => setSubTab('workout')}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
              subTab === 'workout'
                ? 'bg-emerald-700 text-white shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Dumbbell className="h-4 w-4" />
            <span>Workout Program &amp; Tracker</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('diet')}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
              subTab === 'diet'
                ? 'bg-stone-900 text-white shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Utensils className="h-4 w-4" />
            <span>Mess Optimizer &amp; Protein Boosters</span>
          </button>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SUB-TAB 1: WORKOUT SPLIT, LIVE SET TRACKER, REST TIMER & OVERLOAD   */}
      {/* =================================================================== */}
      {subTab === 'workout' && currentDay && (
        <div className="space-y-5">
          {/* Interactive Rest Timer + Day Tabs */}
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Day Selector Card */}
            <section className="lg:col-span-7 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-stone-900">
                  Weekly Training Schedule ({program.daysPerWeek} Days)
                </h3>
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  {completedDaySets} / {totalDaySets} sets done ({dayProgressPct}%)
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {program.days.map((d, idx) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setActiveDayIndex(idx);
                      setOpenSwapSlotKey(null);
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      idx === safeDayIndex
                        ? 'border-emerald-600 bg-emerald-700 text-white shadow-2xs'
                        : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-emerald-300'
                    }`}
                  >
                    {d.shortLabel}
                  </button>
                ))}
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${dayProgressPct}%` }}
                />
              </div>
            </section>

            {/* Built-in Rest Timer */}
            <section className="lg:col-span-5 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs sm:p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-emerald-700" />
                  <h3 className="font-display text-sm font-bold text-stone-900">
                    Built-in Rest Timer
                  </h3>
                </div>
                <span
                  data-testid="rest-timer-display"
                  className={`font-display text-2xl font-extrabold tabular-nums ${
                    timerSeconds === 0
                      ? 'text-emerald-700'
                      : timerRunning
                        ? 'text-amber-600'
                        : 'text-stone-900'
                  }`}
                >
                  {formatTimer(timerSeconds)}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {[90, 120, 150, 180].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => startRestTimer(sec)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold tabular-nums cursor-pointer ${
                        timerPreset === sec && timerRunning
                          ? 'border-amber-400 bg-amber-50 text-amber-900'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
                  >
                    {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {timerRunning ? 'Pause' : 'Start'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSeconds(timerPreset);
                    }}
                    aria-label="Reset rest timer"
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Active Day Warm-Up & Overview */}
          <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-stone-900">
                  {currentDay.title}
                </h3>
                <p className="mt-0.5 text-xs text-stone-600">
                  Target Focus: <strong>{currentDay.focus}</strong> · {currentDay.exercises.length} exercises ·{' '}
                  {currentDay.totalSets} working sets · ~{currentDay.estimatedMinutes} mins
                </p>
              </div>
              {completedDaySets > 0 && (
                <button
                  type="button"
                  onClick={() => resetDayProgress(currentDay)}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  Reset Checkboxes
                </button>
              )}
            </div>

            <div className="mt-3 rounded-xl border border-amber-200/80 bg-white/90 p-3 text-xs text-stone-700">
              <p className="font-bold text-amber-900">5-Minute Warm-Up &amp; Ramp-Up Protocol</p>
              <p className="mt-1">{currentDay.warmupMobility}</p>
              <p className="mt-1 text-stone-600">
                Before Exercise 1 working sets: complete 2 light ramp-up sets (50% weight × 8 reps,
                75% weight × 4 reps) to prime joints and nervous system.
              </p>
            </div>
          </section>

          {/* Exercise Cards */}
          <div className="space-y-4">
            {currentDay.exercises.map((item, idx) => {
              const checkedSets = gymState.completedSets?.[item.slotKey] || [];
              const logEntry = gymState.overloadLogs?.[item.slotKey] || {};
              const overloadAdvice = evaluateProgressiveOverload(
                logEntry,
                item.minReps,
                item.maxReps
              );
              const isSwapOpen = openSwapSlotKey === item.slotKey;
              const isSwapped = Boolean(gymState.swappedBySlotKey?.[item.slotKey]);

              return (
                <article
                  key={item.slotKey}
                  className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-3.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-stone-900 text-xs font-bold text-white">
                          {idx + 1}
                        </span>
                        <h4 className="font-display text-base font-bold text-stone-900">
                          {item.exercise.name}
                        </h4>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          {item.exercise.muscleGroup}
                        </span>
                        <span className="rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-medium capitalize text-stone-600">
                          {item.exercise.equipment}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-stone-600 tabular-nums">
                        <strong>
                          {item.sets} × {item.repRange} reps
                        </strong>{' '}
                        · Rest: <strong>{item.restSeconds}s</strong> · Target Effort:{' '}
                        <strong>{item.rpeText}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startRestTimer(item.restSeconds)}
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        Rest {item.restSeconds}s
                      </button>

                      {(item.swapOptions.length > 0 || isSwapped) && (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenSwapSlotKey(isSwapOpen ? null : item.slotKey)
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5" />
                          Swap Exercise
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Swap Exercise Drawer (machine occupied fallback) */}
                  {isSwapOpen && (
                    <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5">
                      <p className="text-xs font-bold text-sky-950">
                        Machine Occupied? Swap to an Equivalent Movement (Filtered to Your Gym)
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {item.swapOptions.map((alt) => (
                          <button
                            key={alt.id}
                            type="button"
                            onClick={() => handleSwapExercise(item.slotKey, alt.id)}
                            className="rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer"
                          >
                            {alt.name}{' '}
                            <span className="font-normal text-sky-700 capitalize">
                              ({alt.equipment})
                            </span>
                          </button>
                        ))}
                        {isSwapped && (
                          <button
                            type="button"
                            onClick={() => handleSwapExercise(item.slotKey, null)}
                            className="rounded-xl border border-stone-300 bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-200 cursor-pointer"
                          >
                            Restore Original
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Interactive Set Completion Checkboxes */}
                  <div className="mt-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      Track Working Sets
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {Array.from({ length: item.sets }).map((_, setIdx) => {
                        const done = checkedSets.includes(setIdx);
                        return (
                          <label
                            key={setIdx}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer select-none ${
                              done
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                                : 'border-stone-200 bg-stone-50/70 text-stone-700 hover:border-emerald-300'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={done}
                              onChange={() => toggleSetDone(item.slotKey, setIdx)}
                              className="h-4 w-4 rounded accent-emerald-700 cursor-pointer"
                            />
                            <span>
                              Set {setIdx + 1} ({item.repRange})
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Form & Execution Cues */}
                  <div className="mt-4 rounded-xl border border-stone-100 bg-stone-50/80 p-3.5">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                      Form &amp; Injury-Prevention Cues
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-stone-700">
                      {item.exercise.cues.map((cue, cIdx) => (
                        <li key={cIdx}>{cue}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Progressive Overload Log & Weekly Guide */}
                  <div className="mt-3.5 rounded-xl border border-stone-200/80 bg-[#faf9f5] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
                        <TrendingUp className="h-3.5 w-3.5 text-emerald-700" />
                        Progressive Overload Log
                      </p>
                      <span className="text-[11px] text-stone-500">{item.overloadRule}</span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <label
                          htmlFor={`wt-${item.slotKey}`}
                          className="text-[11px] font-semibold text-stone-600"
                        >
                          Weight (kg):
                        </label>
                        <input
                          id={`wt-${item.slotKey}`}
                          type="number"
                          step="0.5"
                          min="0"
                          placeholder="e.g. 40"
                          value={logEntry.weightKg || ''}
                          onChange={(e) =>
                            updateOverloadLog(item.slotKey, 'weightKg', e.target.value)
                          }
                          className="w-20 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-900 tabular-nums focus:border-emerald-600 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <label
                          htmlFor={`rp-${item.slotKey}`}
                          className="text-[11px] font-semibold text-stone-600"
                        >
                          Best Reps:
                        </label>
                        <input
                          id={`rp-${item.slotKey}`}
                          type="number"
                          min="0"
                          placeholder={String(item.maxReps)}
                          value={logEntry.reps || ''}
                          onChange={(e) =>
                            updateOverloadLog(item.slotKey, 'reps', e.target.value)
                          }
                          className="w-20 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-900 tabular-nums focus:border-emerald-600 focus:outline-none"
                        />
                      </div>

                      <p
                        className={`flex-1 text-[11px] font-medium ${
                          overloadAdvice.status === 'level_up'
                            ? 'text-emerald-800'
                            : overloadAdvice.status === 'build_reps'
                              ? 'text-sky-800'
                              : 'text-stone-600'
                        }`}
                      >
                        {overloadAdvice.message}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 2: MESS MEAL OPTIMIZER & HOSTEL PROTEIN BOOSTERS            */}
      {/* =================================================================== */}
      {subTab === 'diet' && (
        <div className="space-y-6">
          {/* Egg Window & Dietician Overview Banner */}
          <section className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-xs text-sky-950 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Egg className="mt-0.5 h-4.5 w-4.5 shrink-0 text-sky-700" />
                <div>
                  <p className="font-bold">
                    Sports Dietician Mess Integration · {activeMessMenu.dayLabel} RU Mess Menu
                  </p>
                  <p className="mt-0.5 leading-relaxed text-sky-900">
                    {gymNutrition.eggsWindowNote}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-sky-200 bg-white px-3 py-2 text-right tabular-nums">
                <p className="text-[11px] font-semibold text-stone-500">Current Mess + Room</p>
                <p className="font-display text-sm font-extrabold text-stone-900">
                  {gymNutrition.messPlan.totals.calories} / {gymNutrition.gymTargets.calorieTarget} kcal ·{' '}
                  <span className="text-emerald-700">
                    {gymNutrition.messPlan.totals.protein} / {gymNutrition.gymTargets.proteinTarget}g P
                  </span>
                </p>
              </div>
            </div>
          </section>

          {/* Mess Meal Timing Optimizer Cards */}
          <section className="space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-stone-900">
                Mess Meal Optimizer (Aligned to Your {gymState.profile.workoutTiming} Workout)
              </h3>
              <p className="text-xs text-stone-500">
                Uses today&apos;s {activeMessMenu.dayLabel} RU Mess menu and places pre-workout carbs
                before training and protein-dense mess dishes + 12 PM–12 AM eggs post-workout.
              </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {gymNutrition.messPlan.meals.map((meal) => (
                <article
                  key={meal.id}
                  className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-100 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-display text-base font-bold text-stone-900">
                          {meal.label}
                        </h4>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                          {meal.timingRole}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-500">
                        Mess Counter: {activeMessMenu.timings[meal.id]}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="text-sm font-bold text-stone-900">
                        {meal.totals.calories} kcal
                      </p>
                      <p className="text-xs font-bold text-emerald-700">
                        {meal.totals.protein}g protein
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 rounded-xl border border-amber-200/70 bg-amber-50/70 p-2.5 text-xs leading-relaxed text-amber-950">
                    <span className="font-semibold">Dietician Coaching: </span>
                    {meal.timingAdvice}
                  </p>

                  <div className="mt-3 space-y-1.5">
                    {meal.items.length === 0 ? (
                      <p className="text-xs text-stone-400">
                        No mess items left active for this slot.
                      </p>
                    ) : (
                      meal.items.map((item) => (
                        <div
                          key={item.food.id}
                          className="flex items-center justify-between rounded-lg bg-stone-50 px-3 py-1.5 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-stone-800">
                              {item.food.name}
                            </span>{' '}
                            {item.isOutsideOverride && (
                              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                                Ate Outside
                              </span>
                            )}{' '}
                            <span className="text-[11px] text-stone-500">
                              ({item.portionText})
                            </span>
                          </div>
                          <span className="shrink-0 font-semibold text-stone-700 tabular-nums">
                            {Math.round(item.nutrients.calories)} kcal ·{' '}
                            <span className="text-emerald-700">
                              {item.nutrients.protein.toFixed(1)}g P
                            </span>
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  <ReplaceMealPanel
                    meal={meal}
                    dietMode={dietMode}
                    isOverridden={Boolean(meal.isOverridden)}
                    overrideMeta={meal.overrideMeta}
                    isAnalyzing={Boolean(analyzingOutsideMeals?.[meal.id])}
                    onAnalyzeOutsideMeal={onAnalyzeOutsideMeal}
                    onSelectProportion={onSelectOutsideProportion}
                    onRestoreMeal={onRestoreMeal}
                    onOpenApiModal={onOpenApiModal}
                  />
                </article>
              ))}
            </div>
          </section>

          {/* Hostel Protein Booster Card */}
          <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <h3 className="font-display text-base font-bold text-stone-900">
                  Hostel Protein Booster
                </h3>
                <p className="mt-0.5 text-xs text-stone-500">
                  {gymNutrition.proteinDeficit > 0
                    ? `Today's mess menu hits ${gymNutrition.messPlan.totals.protein}g vs your ${gymNutrition.gymTargets.proteinTarget}g target (${gymNutrition.proteinDeficit}g gap). Add 1–2 budget hostel options below:`
                    : `Awesome! Today's mess + room items already reach your ${gymNutrition.gymTargets.proteinTarget}g protein target.`}
                </p>
              </div>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 tabular-nums">
                {gymNutrition.proteinDeficit > 0
                  ? `Gap: +${gymNutrition.proteinDeficit}g Protein`
                  : '1.8 g/kg Protein Met'}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {gymNutrition.proteinBoosters.map((booster) => {
                const alreadyInRoom = booster.foodId && selectedRoomSet.has(booster.foodId);
                return (
                  <div
                    key={booster.id}
                    className="flex flex-col justify-between rounded-xl border border-stone-200 bg-stone-50/70 p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-stone-900">{booster.name}</p>
                        <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 tabular-nums">
                          +{booster.proteinG}g P · {booster.calories} kcal
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-stone-700">
                        Portion: {booster.portion}
                      </p>
                      <p className="mt-1 text-[11px] text-stone-500">{booster.budgetNote}</p>
                      <p className="mt-1.5 text-[11px] text-emerald-900">{booster.timingTip}</p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-stone-200/70">
                      {booster.foodId ? (
                        <button
                          type="button"
                          onClick={() => onToggleRoomFood(booster.foodId)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                            alreadyInRoom
                              ? 'border border-emerald-300 bg-emerald-50 text-emerald-900'
                              : 'bg-stone-900 text-white hover:bg-stone-800'
                          }`}
                        >
                          {alreadyInRoom ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                              Active in Room Extras (Tap to remove)
                            </>
                          ) : (
                            <>
                              <PlusCircle className="h-3.5 w-3.5" />
                              Add to My Room Extras
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAddCustomFoodByName(booster.customName)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Add Whey to Room Custom Items
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="flex items-start gap-2 rounded-2xl border border-stone-200 bg-stone-100/70 p-4 text-xs text-stone-600">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
            <p>
              Educational training &amp; sports nutrition guide — not medical advice. Progress loads
              gradually with clean form and prioritize 7–8 hours of sleep for recovery.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
