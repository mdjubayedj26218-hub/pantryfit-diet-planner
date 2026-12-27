/**
 * Muscle Building & Gym Planner Engine (Trainer + Sports Dietician Logic)
 * ---------------------------------------------------------------------------
 * 1. Selects an evidence-based training split based on training days & physique goal.
 * 2. Generates 5–6 equipment-filtered exercises per training day with warm-ups,
 *    sets/reps/rest/RPE, form cues, swap alternatives, and progressive overload rules.
 * 3. Calculates dynamic gym macro targets (+300 surplus / -350 deficit, 1.8g/kg protein)
 *    and integrates directly with today's RU Mess menu & 12 PM–12 AM egg availability.
 */

import {
  EXERCISE_LIBRARY,
  EXERCISE_BY_ID,
  PHYSIQUE_GOALS,
} from '../data/exerciseLibrary.js';
import { FOOD_BY_ID, isFoodAllowedForDiet } from '../data/foodDatabase.js';
import { generateCompleteDietPlan } from './mealPlanner.js';
import { sanitizePositiveNumber } from './nutritionEngine.js';

const PATTERN_FALLBACKS = {
  side_delt: ['vertical_push', 'rear_delt'],
  chest_isolation: ['horizontal_push'],
  rear_delt: ['horizontal_pull'],
  leg_isolation: ['quad_compound', 'hinge_compound'],
  biceps: ['vertical_pull', 'horizontal_pull'],
  triceps: ['horizontal_push', 'vertical_push'],
  calves_abs: ['quad_compound'],
};

const EQUIPMENT_PREFERENCE_ORDER = ['barbells', 'dumbbells', 'cables', 'machines', 'bodyweight'];

function buildSplitDays(daysPerWeek, goalId, splitStyle = 'auto') {
  const days = Number(daysPerWeek);
  const useArnold =
    splitStyle === 'arnold' || (splitStyle === 'auto' && goalId === 'aesthetic_vtaper' && days >= 5);

  if (days <= 3) {
    return {
      splitName: 'Full Body Foundation (3-Day Split)',
      splitReason:
        'Training 3 days/week favors Full Body sessions so every muscle receives 3× weekly growth stimulus with ample recovery.',
      days: [
        {
          id: 'day_1',
          shortLabel: 'Day 1 · Full Body A',
          title: 'Day 1: Full Body A (Squat & Push Focus)',
          focus: 'Quads, Chest, Back Width, Side Delts, Arms',
          warmupMobility: '5 mins: Leg swings, hip 90/90 openers, band/arm shoulder dislocates, scapular push-ups.',
          slots: ['quad_compound', 'horizontal_push', 'vertical_pull', 'side_delt', 'biceps', 'calves_abs'],
        },
        {
          id: 'day_2',
          shortLabel: 'Day 2 · Full Body B',
          title: 'Day 2: Full Body B (Hinge & Overhead Focus)',
          focus: 'Hamstrings, Glutes, Shoulders, Mid-Back, Triceps',
          warmupMobility: '5 mins: World’s greatest stretch, bodyweight hip hinges, thoracic rotations, band pull-aparts.',
          slots: ['hinge_compound', 'vertical_push', 'horizontal_pull', 'chest_isolation', 'triceps', 'calves_abs'],
        },
        {
          id: 'day_3',
          shortLabel: 'Day 3 · Full Body C',
          title: 'Day 3: Full Body C (Unilateral & V-Taper)',
          focus: 'Legs, Upper Chest, Lats, Rear Delts, Arms',
          warmupMobility: '5 mins: Walking lunges, cat-cow spine flow, wall slides, light plank holds.',
          slots: ['leg_isolation', 'horizontal_push', 'vertical_pull', 'rear_delt', 'biceps', 'triceps'],
        },
      ],
    };
  }

  if (days === 4) {
    return {
      splitName: 'Upper / Lower (4-Day Split)',
      splitReason:
        '4 days/week hits every muscle group twice per week via Upper/Lower rotation—the gold standard for balanced hypertrophy and strength.',
      days: [
        {
          id: 'day_1',
          shortLabel: 'Day 1 · Upper A',
          title: 'Day 1: Upper A (Strength & Chest/Back)',
          focus: 'Chest, Mid-Back, Shoulders, Biceps, Triceps',
          warmupMobility: '5 mins: Arm circles, scapular push-ups, thoracic wall rotations, 2 ramp-up press sets.',
          slots: ['horizontal_push', 'horizontal_pull', 'vertical_push', 'vertical_pull', 'triceps', 'biceps'],
        },
        {
          id: 'day_2',
          shortLabel: 'Day 2 · Lower A',
          title: 'Day 2: Lower A (Quad Dominant & Core)',
          focus: 'Quads, Hamstrings, Glutes, Calves, Abs',
          warmupMobility: '5 mins: Ankle dorsiflexion rocks, bodyweight squats, hip flexor stretch, glute bridges.',
          slots: ['quad_compound', 'hinge_compound', 'leg_isolation', 'calves_abs', 'calves_abs'],
        },
        {
          id: 'day_3',
          shortLabel: 'Day 3 · Upper B',
          title: 'Day 3: Upper B (V-Taper Width & Arms)',
          focus: 'Lats, Side & Rear Delts, Upper Chest, Arms',
          warmupMobility: '5 mins: Dead hangs or lat stretch, external shoulder rotations, light lateral raises.',
          slots: ['vertical_pull', 'vertical_push', 'chest_isolation', 'side_delt', 'rear_delt', 'biceps'],
        },
        {
          id: 'day_4',
          shortLabel: 'Day 4 · Lower B',
          title: 'Day 4: Lower B (Posterior Chain & Balance)',
          focus: 'Hamstrings, Glutes, Quads, Calves, Core',
          warmupMobility: '5 mins: Bodyweight RDLs, frog hip stretch, bird-dogs, 2 light hinge ramp-up sets.',
          slots: ['hinge_compound', 'quad_compound', 'leg_isolation', 'calves_abs', 'calves_abs'],
        },
      ],
    };
  }

  if (days === 5) {
    if (useArnold) {
      return {
        splitName: 'Arnold Hybrid + Upper/Lower (5-Day V-Taper)',
        splitReason:
          'Pairs chest/back antagonist supersets and dedicated shoulder/arm width days to maximize V-taper proportions across 5 sessions.',
        days: [
          {
            id: 'day_1',
            shortLabel: 'Day 1 · Chest & Back',
            title: 'Day 1: Chest & Back (Torso Density)',
            focus: 'Upper/Mid Chest, Lats, Mid-Back',
            warmupMobility: '5 mins: Shoulder dislocates, scapular pull-ups, thoracic foam/floor openers.',
            slots: ['horizontal_push', 'vertical_pull', 'chest_isolation', 'horizontal_pull', 'rear_delt'],
          },
          {
            id: 'day_2',
            shortLabel: 'Day 2 · Shoulders & Arms',
            title: 'Day 2: Shoulders & Arms (V-Taper Width)',
            focus: 'Front/Side/Rear Delts, Biceps, Triceps',
            warmupMobility: '5 mins: External shoulder rotations, light wrist circles, 2 ramp-up overhead press sets.',
            slots: ['vertical_push', 'side_delt', 'rear_delt', 'biceps', 'triceps', 'biceps'],
          },
          {
            id: 'day_3',
            shortLabel: 'Day 3 · Legs & Core',
            title: 'Day 3: Legs & Core',
            focus: 'Quads, Hamstrings, Glutes, Calves, Abs',
            warmupMobility: '5 mins: Hip 90/90s, ankle rocks, bodyweight squats, glute bridges.',
            slots: ['quad_compound', 'hinge_compound', 'leg_isolation', 'calves_abs', 'calves_abs'],
          },
          {
            id: 'day_4',
            shortLabel: 'Day 4 · Upper Width',
            title: 'Day 4: Upper Width & Hypertrophy',
            focus: 'Upper Chest, Lats, Side Delts, Triceps',
            warmupMobility: '5 mins: Lat stretch, wall slides, scapular push-ups, 2 light warm-up sets.',
            slots: ['horizontal_push', 'vertical_pull', 'horizontal_pull', 'side_delt', 'triceps'],
          },
          {
            id: 'day_5',
            shortLabel: 'Day 5 · Lower & Arms',
            title: 'Day 5: Posterior Legs & Arm Finisher',
            focus: 'Hamstrings, Quads, Calves, Biceps, Core',
            warmupMobility: '5 mins: World’s greatest stretch, bodyweight hinges, light calf pumps.',
            slots: ['hinge_compound', 'quad_compound', 'leg_isolation', 'biceps', 'calves_abs'],
          },
        ],
      };
    }

    return {
      splitName: 'Push / Pull / Legs + Upper / Lower (5-Day Split)',
      splitReason:
        'Combines focused Push/Pull/Legs stimulus early in the week with a high-frequency Upper/Lower repeat so every muscle grows twice weekly.',
      days: [
        {
          id: 'day_1',
          shortLabel: 'Day 1 · Push',
          title: 'Day 1: Push (Chest, Shoulders & Triceps)',
          focus: 'Chest, Front & Side Delts, Triceps',
          warmupMobility: '5 mins: Arm circles, scapular push-ups, band pull-aparts, 2 ramp-up press sets.',
          slots: ['horizontal_push', 'vertical_push', 'chest_isolation', 'side_delt', 'triceps'],
        },
        {
          id: 'day_2',
          shortLabel: 'Day 2 · Pull',
          title: 'Day 2: Pull (Back, Rear Delts & Biceps)',
          focus: 'Lats, Mid-Back, Rear Delts, Biceps',
          warmupMobility: '5 mins: Dead hangs, thoracic rotations, scapular rows, 2 light pulldown/row sets.',
          slots: ['vertical_pull', 'horizontal_pull', 'rear_delt', 'biceps', 'biceps'],
        },
        {
          id: 'day_3',
          shortLabel: 'Day 3 · Legs',
          title: 'Day 3: Legs (Quads, Hamstrings & Calves)',
          focus: 'Quads, Hamstrings, Glutes, Calves, Abs',
          warmupMobility: '5 mins: Hip openers, ankle rocks, bodyweight squats & hinges, 2 squat ramp-ups.',
          slots: ['quad_compound', 'hinge_compound', 'leg_isolation', 'calves_abs', 'calves_abs'],
        },
        {
          id: 'day_4',
          shortLabel: 'Day 4 · Upper',
          title: 'Day 4: Upper Hypertrophy',
          focus: 'Upper Chest, Back Width, Side Delts, Arms',
          warmupMobility: '5 mins: Wall slides, band pull-aparts, light dumbbell presses.',
          slots: ['horizontal_push', 'vertical_pull', 'horizontal_pull', 'side_delt', 'triceps', 'biceps'],
        },
        {
          id: 'day_5',
          shortLabel: 'Day 5 · Lower',
          title: 'Day 5: Lower Posterior & Core',
          focus: 'Hamstrings, Quads, Glutes, Calves, Core',
          warmupMobility: '5 mins: World’s greatest stretch, glute bridges, single-leg balance drills.',
          slots: ['hinge_compound', 'quad_compound', 'leg_isolation', 'calves_abs', 'calves_abs'],
        },
      ],
    };
  }

  // 6 days
  if (useArnold) {
    return {
      splitName: 'Arnold Split (6-Day Chest/Back · Shoulders/Arms · Legs)',
      splitReason:
        '6-day Arnold rotation gives Shoulders & Arms dedicated fresh energy twice weekly—ideal for Aesthetic V-Taper sculpting.',
      days: [
        {
          id: 'day_1',
          shortLabel: 'Day 1 · Chest/Back A',
          title: 'Day 1: Chest & Back A (Heavy Compound)',
          focus: 'Chest, Lats, Mid-Back',
          warmupMobility: '5 mins: Thoracic openers, scapular pull-ups, push-up plus, 2 ramp-up sets.',
          slots: ['horizontal_push', 'vertical_pull', 'chest_isolation', 'horizontal_pull', 'calves_abs'],
        },
        {
          id: 'day_2',
          shortLabel: 'Day 2 · Delts/Arms A',
          title: 'Day 2: Shoulders & Arms A (Width & Lockout)',
          focus: 'Shoulders, Rear Delts, Biceps, Triceps',
          warmupMobility: '5 mins: Shoulder external rotations, light raises, triceps/biceps dynamic swings.',
          slots: ['vertical_push', 'side_delt', 'rear_delt', 'biceps', 'triceps', 'biceps'],
        },
        {
          id: 'day_3',
          shortLabel: 'Day 3 · Legs A',
          title: 'Day 3: Legs A (Quad Emphasis)',
          focus: 'Quads, Hamstrings, Calves, Core',
          warmupMobility: '5 mins: Ankle mobility, goblet hold stretch, glute bridges, 2 squat ramp-ups.',
          slots: ['quad_compound', 'hinge_compound', 'leg_isolation', 'calves_abs', 'calves_abs'],
        },
        {
          id: 'day_4',
          shortLabel: 'Day 4 · Chest/Back B',
          title: 'Day 4: Chest & Back B (Upper Chest & Width)',
          focus: 'Upper Chest, Lat Width, Mid-Back',
          warmupMobility: '5 mins: Lat hangs, wall slides, 2 light incline/row ramp-up sets.',
          slots: ['horizontal_push', 'horizontal_pull', 'chest_isolation', 'vertical_pull', 'calves_abs'],
        },
        {
          id: 'day_5',
          shortLabel: 'Day 5 · Delts/Arms B',
          title: 'Day 5: Shoulders & Arms B (Pump & Symmetry)',
          focus: 'Side Delts, Rear Delts, Triceps, Biceps',
          warmupMobility: '5 mins: Cuff warm-ups, arm swings, light cable/band rotations.',
          slots: ['side_delt', 'vertical_push', 'rear_delt', 'triceps', 'biceps', 'triceps'],
        },
        {
          id: 'day_6',
          shortLabel: 'Day 6 · Legs B',
          title: 'Day 6: Legs B (Posterior Chain & Core)',
          focus: 'Hamstrings, Glutes, Quads, Calves, Abs',
          warmupMobility: '5 mins: World’s greatest stretch, bodyweight hinges, light lunges.',
          slots: ['hinge_compound', 'quad_compound', 'leg_isolation', 'calves_abs', 'calves_abs'],
        },
      ],
    };
  }

  return {
    splitName: 'Push / Pull / Legs (6-Day Split)',
    splitReason:
      'Classic 2×/week Push/Pull/Legs split maximizes hypertrophy stimulus per muscle group while keeping individual session fatigue manageable.',
    days: [
      {
        id: 'day_1',
        shortLabel: 'Day 1 · Push A',
        title: 'Day 1: Push A (Heavy Chest & Delts)',
        focus: 'Chest, Shoulders, Triceps',
        warmupMobility: '5 mins: Arm circles, scapular push-ups, band pull-aparts, 2 ramp-up sets.',
        slots: ['horizontal_push', 'vertical_push', 'chest_isolation', 'side_delt', 'triceps'],
      },
      {
        id: 'day_2',
        shortLabel: 'Day 2 · Pull A',
        title: 'Day 2: Pull A (Width & Thickness)',
        focus: 'Lats, Mid-Back, Rear Delts, Biceps',
        warmupMobility: '5 mins: Dead hangs, thoracic twists, light face pulls/rows.',
        slots: ['vertical_pull', 'horizontal_pull', 'rear_delt', 'biceps', 'biceps'],
      },
      {
        id: 'day_3',
        shortLabel: 'Day 3 · Legs A',
        title: 'Day 3: Legs A (Quad Focus)',
        focus: 'Quads, Hamstrings, Calves, Core',
        warmupMobility: '5 mins: Hip openers, ankle rocks, bodyweight squats, 2 squat ramp-ups.',
        slots: ['quad_compound', 'hinge_compound', 'leg_isolation', 'calves_abs', 'calves_abs'],
      },
      {
        id: 'day_4',
        shortLabel: 'Day 4 · Push B',
        title: 'Day 4: Push B (Upper Chest & Side Delts)',
        focus: 'Upper Chest, Side Delts, Triceps',
        warmupMobility: '5 mins: Wall slides, shoulder rotations, 2 light press ramp-ups.',
        slots: ['horizontal_push', 'side_delt', 'vertical_push', 'chest_isolation', 'triceps'],
      },
      {
        id: 'day_5',
        shortLabel: 'Day 5 · Pull B',
        title: 'Day 5: Pull B (Back Detail & Arms)',
        focus: 'Mid-Back, Lats, Rear Delts, Biceps',
        warmupMobility: '5 mins: Cat-cow spine mobility, scapular rows, light curls.',
        slots: ['horizontal_pull', 'vertical_pull', 'rear_delt', 'biceps', 'biceps'],
      },
      {
        id: 'day_6',
        shortLabel: 'Day 6 · Legs B',
        title: 'Day 6: Legs B (Posterior Chain & Core)',
        focus: 'Hamstrings, Glutes, Quads, Calves, Abs',
        warmupMobility: '5 mins: World’s greatest stretch, glute bridges, bodyweight hinges.',
        slots: ['hinge_compound', 'quad_compound', 'leg_isolation', 'calves_abs', 'calves_abs'],
      },
    ],
  };
}

function getPrescription(exercise, goalId, experienceLevel) {
  const isStrength = goalId === 'strength_foundation';
  const isCut = goalId === 'lean_athletic';

  const compoundSets =
    experienceLevel === 'beginner' ? 3 : experienceLevel === 'advanced' ? 4 : isStrength ? 4 : 3;
  const isoSets = experienceLevel === 'beginner' ? 2 : experienceLevel === 'advanced' ? 4 : 3;

  if (exercise.isCompound) {
    if (isStrength) {
      return {
        sets: compoundSets,
        repRange: '4–6',
        minReps: 4,
        maxReps: 6,
        restSeconds: 180,
        rpeText: 'RPE 8 (2 reps in reserve)',
        overloadRule:
          'Add +2.5 kg next week once all working sets cleanly reach 6 reps with crisp bar speed.',
      };
    }
    if (isCut) {
      return {
        sets: compoundSets,
        repRange: '6–10',
        minReps: 6,
        maxReps: 10,
        restSeconds: 120,
        rpeText: 'RPE 8 (1–2 reps in reserve)',
        overloadRule:
          'Protect strength during fat loss: aim to maintain load and add 1 rep/week until hitting 10 reps.',
      };
    }
    return {
      sets: compoundSets,
      repRange: '6–10',
      minReps: 6,
      maxReps: 10,
      restSeconds: 150,
      rpeText: 'RPE 8 (1–2 reps in reserve)',
      overloadRule:
        'Double Progression: Work from 6 toward 10 reps across sets, then increase load by +2.5 kg.',
    };
  }

  return {
    sets: isoSets,
    repRange: '10–15',
    minReps: 10,
    maxReps: 15,
    restSeconds: 90,
    rpeText: 'RPE 8.5–9 (1 rep in reserve)',
    overloadRule:
      'Add reps each session toward 15 with strict tempo, then step up to the next dumbbell/pin increment.',
  };
}

function getAlternativeExercises(pattern, availableEquipmentSet, excludeIds) {
  const samePattern = EXERCISE_LIBRARY.filter(
    (e) => e.pattern === pattern && availableEquipmentSet.has(e.equipment) && !excludeIds.has(e.id)
  );
  if (samePattern.length > 0) return samePattern;

  const fallbackPatterns = PATTERN_FALLBACKS[pattern] || [];
  return EXERCISE_LIBRARY.filter(
    (e) =>
      fallbackPatterns.includes(e.pattern) &&
      availableEquipmentSet.has(e.equipment) &&
      !excludeIds.has(e.id)
  );
}

function pickExerciseForPattern(pattern, availableEquipmentSet, usedIdsInDay, slotIndex) {
  const sortWithVariation = (list) => {
    const sorted = [...list].sort((a, b) => {
      const aPref = EQUIPMENT_PREFERENCE_ORDER.indexOf(a.equipment);
      const bPref = EQUIPMENT_PREFERENCE_ORDER.indexOf(b.equipment);
      return aPref - bPref;
    });
    if (sorted.length <= 1) return sorted;
    // Rotate slightly across day variants (e.g. A vs B days) for variety
    const offset = slotIndex % sorted.length;
    return [...sorted.slice(offset), ...sorted.slice(0, offset)];
  };

  const direct = sortWithVariation(
    EXERCISE_LIBRARY.filter(
      (e) =>
        e.pattern === pattern &&
        availableEquipmentSet.has(e.equipment) &&
        !usedIdsInDay.has(e.id)
    )
  );
  if (direct.length > 0) return direct[0];

  const fallbacks = PATTERN_FALLBACKS[pattern] || [];
  for (const fb of fallbacks) {
    const fbPool = sortWithVariation(
      EXERCISE_LIBRARY.filter(
        (e) =>
          e.pattern === fb &&
          availableEquipmentSet.has(e.equipment) &&
          !usedIdsInDay.has(e.id)
      )
    );
    if (fbPool.length > 0) return fbPool[0];
  }

  // Last resort: any allowed exercise not yet used today
  const anyLeft = EXERCISE_LIBRARY.filter(
    (e) => availableEquipmentSet.has(e.equipment) && !usedIdsInDay.has(e.id)
  );
  return anyLeft[0] || null;
}

/**
 * Generates the complete weekly workout split filtered strictly by user equipment.
 */
export function generateWorkoutProgram(gymProfile, swappedBySlotKey = {}) {
  const daysPerWeek = sanitizePositiveNumber(gymProfile?.daysPerWeek, 4, 3, 6);
  const goalId = PHYSIQUE_GOALS.some((g) => g.id === gymProfile?.goalId)
    ? gymProfile.goalId
    : 'aesthetic_vtaper';
  const experienceLevel = ['beginner', 'intermediate', 'advanced'].includes(
    gymProfile?.experienceLevel
  )
    ? gymProfile.experienceLevel
    : 'intermediate';

  const equipList =
    Array.isArray(gymProfile?.equipment) && gymProfile.equipment.length > 0
      ? gymProfile.equipment
      : ['bodyweight'];
  const equipmentSet = new Set(equipList);

  const split = buildSplitDays(daysPerWeek, goalId, gymProfile?.splitStyle || 'auto');

  const days = split.days.map((day, dayIdx) => {
    const usedIds = new Set();
    const exercises = [];

    day.slots.forEach((pattern, slotIdx) => {
      const slotKey = `${day.id}__${slotIdx}`;
      const requestedSwapId = swappedBySlotKey?.[slotKey];
      const requestedSwap = requestedSwapId ? EXERCISE_BY_ID[requestedSwapId] : null;

      let chosen =
        requestedSwap && equipmentSet.has(requestedSwap.equipment) && !usedIds.has(requestedSwap.id)
          ? requestedSwap
          : pickExerciseForPattern(pattern, equipmentSet, usedIds, dayIdx + slotIdx);

      if (!chosen) return;
      usedIds.add(chosen.id);

      const prescription = getPrescription(chosen, goalId, experienceLevel);
      const swapPool = getAlternativeExercises(
        chosen.pattern,
        equipmentSet,
        new Set([...usedIds])
      );

      exercises.push({
        slotKey,
        exercise: chosen,
        ...prescription,
        swapOptions: swapPool,
      });
    });

    const totalSets = exercises.reduce((sum, e) => sum + e.sets, 0);

    return {
      ...day,
      totalSets,
      estimatedMinutes: Math.max(40, Math.min(75, 10 + totalSets * 3)),
      exercises,
    };
  });

  return {
    splitName: split.splitName,
    splitReason: split.splitReason,
    goalMeta: PHYSIQUE_GOALS.find((g) => g.id === goalId) || PHYSIQUE_GOALS[1],
    experienceLevel,
    daysPerWeek,
    equipment: equipList,
    days,
  };
}

/**
 * Computes progressive overload coaching message from user's logged weight & reps.
 */
export function evaluateProgressiveOverload(logEntry, targetMinReps, targetMaxReps) {
  const weight = Number(logEntry?.weightKg);
  const reps = Number(logEntry?.reps);
  if (!Number.isFinite(weight) || weight <= 0 || !Number.isFinite(reps) || reps <= 0) {
    return {
      status: 'pending',
      message: `Log today's weight & reps (Target: ${targetMinReps}–${targetMaxReps} reps) to get next-week load advice.`,
    };
  }
  if (reps >= targetMaxReps) {
    return {
      status: 'level_up',
      message: `Top rep target hit (${weight} kg × ${reps})! Next week, increase weight by +2.5 kg (or next dumbbell step) and work back up from ${targetMinReps} reps.`,
    };
  }
  if (reps >= targetMinReps) {
    return {
      status: 'build_reps',
      message: `Solid working set (${weight} kg × ${reps}). Keep ${weight} kg next week and push toward ${targetMaxReps} clean reps before raising weight.`,
    };
  }
  return {
    status: 'consolidate',
    message: `Below target rep range (${reps} < ${targetMinReps}). Keep or reduce load slightly (-2.5 kg) to master form and hit ${targetMinReps}+ reps safely.`,
  };
}

/**
 * Sports Dietician Engine: calculates Gym Macro Targets (1.8 g/kg protein,
 * +300 surplus / -350 deficit) and optimizes today's RU Mess Menu around workout timing.
 */
export function calculateGymNutritionAndMessPlan({
  gymProfile,
  messMenu,
  dietMode = 'veg',
  includeEggs = false,
  roomExtraFoods = [],
  mealOverrides = {},
}) {
  const weightKg = sanitizePositiveNumber(gymProfile?.weightKg, 70, 35, 230);
  const heightCm = sanitizePositiveNumber(gymProfile?.heightCm, 172, 130, 225);
  const age = sanitizePositiveNumber(gymProfile?.age, 21, 15, 80);
  const gender = ['male', 'female', 'other'].includes(gymProfile?.gender)
    ? gymProfile.gender
    : 'male';
  const daysPerWeek = sanitizePositiveNumber(gymProfile?.daysPerWeek, 4, 3, 6);
  const goalMeta =
    PHYSIQUE_GOALS.find((g) => g.id === gymProfile?.goalId) || PHYSIQUE_GOALS[1];
  const workoutTiming = gymProfile?.workoutTiming || 'evening';

  const sexConstant = gender === 'male' ? 5 : gender === 'female' ? -161 : -78;
  const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + sexConstant);

  const activityMap = { 3: 1.45, 4: 1.55, 5: 1.62, 6: 1.7 };
  const activityFactor = activityMap[daysPerWeek] || 1.55;
  const maintenanceTdee = Math.round(bmr * activityFactor);

  const minSafeCalories = gender === 'female' ? 1300 : gender === 'male' ? 1550 : 1400;
  let calorieTarget = maintenanceTdee + goalMeta.calorieDelta;
  let floorClamped = false;

  if (calorieTarget < minSafeCalories) {
    calorieTarget = minSafeCalories;
    floorClamped = true;
  }

  // Exact evidence-based muscle protein rule: 1.8 g/kg body weight
  const proteinTarget = Math.round(weightKg * 1.8);
  const fatTarget = Math.max(45, Math.round((calorieTarget * 0.26) / 9));
  const remainingCal = Math.max(200, calorieTarget - proteinTarget * 4 - fatTarget * 9);
  const carbsTarget = Math.round(remainingCal / 4);

  const gymTargets = {
    bmr,
    maintenanceTdee,
    calorieTarget,
    proteinTarget,
    carbsTarget,
    fatTarget,
    calorieDelta: goalMeta.calorieDelta,
    floorClamped,
    micronutrientTargets: {
      fiber: Math.max(28, Math.round((calorieTarget / 1000) * 14)),
      iron: gender === 'female' ? 18 : 10,
      calcium: 1000,
      b12: 2.4,
      omega3: gender === 'male' ? 1.6 : 1.2,
    },
  };

  // Generate meal plan strictly from today's RU Mess menu + saved room extras
  const messAndRoomPool = [
    ...(messMenu?.activeFoods || []).filter((f) =>
      isFoodAllowedForDiet(f, dietMode, includeEggs)
    ),
    ...roomExtraFoods.filter((f) => isFoodAllowedForDiet(f, dietMode, includeEggs)),
  ];

  const messPlan = generateCompleteDietPlan({
    availableFoods: messAndRoomPool,
    targets: gymTargets,
    dietMode,
    includeEggs,
    includeAddOns: false,
    mealOverrides,
  });

  // Workout-timing coaching tags for each mess meal slot
  const timingGuides = {
    morning: {
      breakfast: {
        role: 'Post-Workout Recovery',
        advice:
          'Eggs cannot be bought until 12:00 PM—so right after your morning workout, pair Mess Oats/Dalia/Poha + Hot/Cold Milk with room whey, curd, or soya for rapid protein.',
      },
      lunch: {
        role: 'Midday Protein Anchor (Egg Shop Open 12 PM)',
        advice:
          dietMode === 'nonveg' || includeEggs
            ? 'Eggs can be bought from 12:00 PM–12:00 AM! Pair 3–4 boiled eggs (if added to your room extras) with Mess Dal/Curd/Paneer to hit your 1.8g/kg protein goal.'
            : 'Focus heavily on Mess Dal/Rajma/Paneer/Soya + Plain Curd + Green Salad for midday muscle synthesis.',
      },
      snack: {
        role: 'Afternoon Protein Bridge',
        advice: 'Keep energy steady with Mess Milk/Cold Coffee or light chana chaat; skip deep-fried puffs/kachoris.',
      },
      dinner: {
        role: 'Overnight Muscle Repair',
        advice:
          dietMode === 'nonveg' || includeEggs
            ? 'Wrap up daily protein before midnight using Mess Dal + Chapatis + bought Boiled Eggs (available till 12 AM).'
            : 'Pair Mess Dal + Chapatis with a scoop of room soya/paneer/curd for overnight recovery.',
      },
    },
    afternoon: {
      breakfast: {
        role: 'Baseline Morning Fuel',
        advice: 'Complex carbs + milk + fruit to stay hydrated and fueled before midday classes.',
      },
      lunch: {
        role: 'Pre-Workout Fuel (12:00–2:30 PM)',
        advice:
          'Eat 60–90 mins before lifting: focus on Steamed/Jeera Rice or Chapatis + Dal/Curd for steady glycogen without heavy grease.',
      },
      snack: {
        role: 'Post-Workout Recovery (4:30–6:30 PM)',
        advice:
          dietMode === 'nonveg' || includeEggs
            ? 'Eggs are buyable 12 PM–12 AM! Have 3–4 boiled eggs + Mess Cold Coffee/Hot Milk right after training.'
            : 'Have Mess Hot Milk/Dahi Bhalla or Chana Chaat + room soya/whey immediately post-workout.',
      },
      dinner: {
        role: 'Main Anabolic Meal',
        advice: 'Load up on Mess Dal/Paneer/Chana + Chapatis + Salad (plus bought eggs till 12 AM if needed).',
      },
    },
    evening: {
      breakfast: {
        role: 'Morning Energy Base',
        advice: 'Moderate carbs + mess milk/fruit; save calorie headroom for evening training.',
      },
      lunch: {
        role: 'Primary Glycogen Load (12:00–2:30 PM)',
        advice:
          dietMode === 'nonveg' || includeEggs
            ? 'Egg shops open at 12:00 PM: pair 2 eggs + Mess Dal/Paneer/Soya + Rice/Chapatis to top up muscle glycogen.'
            : 'Prioritize Mess Dal/Soya/Paneer + Rice + Curd to fuel your evening lifting session.',
      },
      snack: {
        role: 'Pre-Workout Energy (4:30–6:30 PM)',
        advice:
          '30–60 mins pre-gym: opt for Cold Coffee/Milk + Toast/Banana or light Chana Chaat; avoid heavy fried Kachori/Pizza right before squats.',
      },
      dinner: {
        role: 'Post-Workout Anabolic Window (7:30–9:30 PM)',
        advice:
          dietMode === 'nonveg' || includeEggs
            ? 'Highest-priority meal! Combine Mess Dal/Curry + Chapatis with 3–4 bought Boiled Eggs (buyable till 12 AM) for 35–45g post-workout protein.'
            : 'Combine Mess Dal + Chapatis with room Soya Chunks/Paneer/Whey for 35–45g post-workout protein.',
      },
    },
    night: {
      breakfast: {
        role: 'Steady Morning Base',
        advice: 'Start light with Mess Oats/Dalia/Fruits + Milk.',
      },
      lunch: {
        role: 'Midday Protein & Carbs',
        advice:
          dietMode === 'nonveg' || includeEggs
            ? 'Buy eggs from 12 PM–12 AM: add 2–3 eggs alongside Mess Dal & Curd.'
            : 'Prioritize Mess Dal/Paneer/Soya + Curd.',
      },
      snack: {
        role: 'Late-Afternoon Fuel',
        advice: 'Have Hot Milk/Cold Coffee + light complex carbs or room nuts/banana.',
      },
      dinner: {
        role: 'Pre/Post-Workout Split (7:30–9:30 PM + Eggs till 12 AM)',
        advice:
          dietMode === 'nonveg' || includeEggs
            ? 'Eat Rice/Chapatis + light Dal pre-lift, then buy 3–4 Boiled Eggs before 12:00 AM for post-workout recovery!'
            : 'Eat Chapatis/Rice + Dal before training, then have room Whey/Paneer/Curd post-session.',
      },
    },
  };

  const activeTimingGuide = timingGuides[workoutTiming] || timingGuides.evening;
  const optimizedMeals = messPlan.meals.map((meal) => ({
    ...meal,
    timingRole: activeTimingGuide[meal.id]?.role || 'Balanced Nutrition',
    timingAdvice: activeTimingGuide[meal.id]?.advice || '',
  }));

  // Hostel Protein Booster list tailored to 1.8 g/kg target & Veg / Egg / Non-Veg + 12 PM-12 AM egg rule
  const currentProtein = messPlan.totals.protein;
  const proteinDeficit = Math.max(0, Math.round(proteinTarget - currentProtein));
  const proteinBoosters = buildHostelProteinBoosters({
    proteinDeficit,
    dietMode,
    includeEggs,
    workoutTiming,
    existingPoolIds: new Set(messAndRoomPool.map((f) => f.baseId || f.id)),
  });

  return {
    gymTargets,
    messPlan: {
      ...messPlan,
      meals: optimizedMeals,
    },
    proteinDeficit,
    proteinBoosters,
    eggsWindowNote:
      dietMode === 'nonveg' || includeEggs
        ? 'Eggs are not in the mess menu—you can buy them outside from 12:00 PM – 12:00 AM and toggle "Whole Eggs" in Personal Hostel-Room Extras (scheduled in Lunch, Snacks & Dinner).'
        : 'Vegetarian (no eggs) mode active — all protein boosters stay 100% egg-free and meat-free.',
  };
}

function buildHostelProteinBoosters({
  proteinDeficit,
  dietMode,
  includeEggs,
  workoutTiming,
}) {
  const candidates = [];

  if (dietMode === 'nonveg' || includeEggs) {
    candidates.push({
      id: 'booster_eggs',
      foodId: 'eggs',
      name: 'Boiled Eggs (Buy 12 PM – 12 AM)',
      portion: '4 whole eggs (or 2 whole + 4 whites)',
      proteinG: 25,
      calories: 286,
      budgetNote: 'Buy outside mess (12:00 PM – 12:00 AM) · keep in Hostel-Room Extras',
      timingTip:
        workoutTiming === 'morning'
          ? 'Since you can buy eggs from 12 PM–12 AM, pair them with Lunch or Dinner rather than 8 AM Breakfast.'
          : 'Ideal post-workout recovery bought between 12 PM and 12 AM.',
    });
  }

  candidates.push({
    id: 'booster_soya',
    foodId: 'soya_chunks',
    name: 'Soya Chunks (Kettle-Boiled)',
    portion: '50g dry (~1.5 cups soaked)',
    proteinG: 26,
    calories: 173,
    budgetNote: 'Ultra-budget (~₹10–15/serving) · high-protein hostel staple',
    timingTip: 'Great post-workout or with mess dinner when daily protein lags.',
  });

  candidates.push({
    id: 'booster_whey',
    foodId: null,
    customName: 'Whey Protein Concentrate / Isolate',
    name: '1 Scoop Whey Protein (Optional)',
    portion: '30g scoop in water/milk',
    proteinG: 24,
    calories: 115,
    budgetNote: 'Fastest option for morning workouts (before 12 PM eggs open)',
    timingTip: 'Mix in water after morning/evening lifting for zero cooking.',
  });

  candidates.push({
    id: 'booster_paneer',
    foodId: 'paneer',
    name: 'Low-Fat / Fresh Paneer Cubes',
    portion: '100g fresh paneer',
    proteinG: 18,
    calories: 265,
    budgetNote: 'Great if you are also targeting +300 kcal lean surplus',
    timingTip: 'Toss with chaat masala & lemon alongside Lunch or Dinner.',
  });

  candidates.push({
    id: 'booster_curd',
    foodId: 'greek_yogurt',
    name: 'Extra Mess Curd / Hung Curd',
    portion: '200g plain or strained curd',
    proteinG: 14,
    calories: 155,
    budgetNote: 'Free/low-cost mess add-on + Calcium & Vitamin B12',
    timingTip: 'Pair with Lunch or post-dinner for slow-digesting casein protein.',
  });

  candidates.push({
    id: 'booster_chana',
    foodId: 'kala_chana',
    name: 'Roasted Kala Chana / Sprouts',
    portion: '50g roasted chana',
    proteinG: 10,
    calories: 180,
    budgetNote: 'Shelf-stable hostel snack + rich in Fiber & Iron',
    timingTip: 'Easy replacement on days Mess Snacks serves Pakoda/Puff/Pizza.',
  });

  if (dietMode === 'nonveg') {
    candidates.splice(1, 0, {
      id: 'booster_chicken',
      foodId: 'chicken_breast',
      name: 'Grilled / Boiled Chicken Breast (Canteen)',
      portion: '150g raw (~110g cooked)',
      proteinG: 34,
      calories: 180,
      budgetNote: 'Leanest non-veg protein option outside mess hours',
      timingTip: 'Split across Lunch or post-workout Dinner.',
    });
  }

  // Pick enough boosters cleanly to cover proteinDeficit (minimum 3 practical options shown)
  const picked = [];
  let covered = 0;
  for (const item of candidates) {
    picked.push(item);
    covered += item.proteinG;
    if (picked.length >= 3 && covered >= proteinDeficit) break;
    if (picked.length >= 5) break;
  }

  return picked;
}
