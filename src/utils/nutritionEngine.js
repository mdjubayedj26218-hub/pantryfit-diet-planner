/**
 * PantryFit Nutrition & Goal Calculation Engine
 * ---------------------------------------------------------------------------
 * Computes BMR (Mifflin-St Jeor), TDEE, safe-rate calorie targets, daily macros,
 * and daily micronutrient benchmarks with transparent guardrails.
 */

export const ACTIVITY_LEVELS = [
  {
    id: 'sedentary',
    label: 'Sedentary',
    detail: 'Desk job, minimal deliberate exercise',
    factor: 1.2,
  },
  {
    id: 'light',
    label: 'Lightly Active',
    detail: 'Light walks or 1–3 workouts/week',
    factor: 1.375,
  },
  {
    id: 'moderate',
    label: 'Moderately Active',
    detail: '3–5 workouts/week or active routine',
    factor: 1.55,
  },
  {
    id: 'very',
    label: 'Very Active',
    detail: '6–7 intense sessions/week or physical job',
    factor: 1.725,
  },
  {
    id: 'athlete',
    label: 'Athlete / Heavy Training',
    detail: 'Twice-daily training or endurance sports',
    factor: 1.9,
  },
];

export const PACE_PRESETS = [
  {
    id: 'gentle',
    label: 'Gentle & Sustainable',
    weeklyKgRate: 0.25,
    description: '~0.25 kg/week — minimal hunger, high adherence',
  },
  {
    id: 'balanced',
    label: 'Balanced (Recommended)',
    weeklyKgRate: 0.5,
    description: '~0.5 kg/week — steady, evidence-based pace',
  },
  {
    id: 'ambitious',
    label: 'Focused',
    weeklyKgRate: 0.75,
    description: '~0.75 kg/week — requires consistent protein & tracking',
  },
];

export const KG_PER_LB = 0.45359237;
export const LBS_PER_KG = 2.2046226218;

export function toKg(value, unit) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return unit === 'lbs' ? n * KG_PER_LB : n;
}

export function fromKg(kg, unit, decimals = 1) {
  const n = Number(kg);
  if (!Number.isFinite(n) || n <= 0) return '';
  const converted = unit === 'lbs' ? n * LBS_PER_KG : n;
  const factor = 10 ** decimals;
  return Math.round(converted * factor) / factor;
}

export function formatWeight(kg, unit = 'kg') {
  const val = fromKg(kg, unit, 1);
  return `${val} ${unit}`;
}

export function sanitizePositiveNumber(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(max, Math.max(min, n));
}

/**
 * Main calculation entry point from user goal settings (canonical kg internally).
 */
export function calculateNutritionProfile(profile) {
  const currentWeightKg = sanitizePositiveNumber(profile?.currentWeightKg, 72, 30, 260);
  const desiredWeightKg = sanitizePositiveNumber(profile?.desiredWeightKg, 66, 30, 260);
  const hasHeight = Boolean(profile?.heightCm && Number(profile.heightCm) > 0);
  const heightCm = hasHeight ? sanitizePositiveNumber(profile.heightCm, 168, 120, 230) : 168;
  const hasAge = Boolean(profile?.age && Number(profile.age) > 0);
  const age = hasAge ? sanitizePositiveNumber(profile.age, 30, 14, 95) : 30;
  const sex = ['male', 'female', 'unspecified'].includes(profile?.sex)
    ? profile.sex
    : 'unspecified';

  const activityObj =
    ACTIVITY_LEVELS.find((a) => a.id === profile?.activityLevel) || ACTIVITY_LEVELS[1];

  // Mifflin-St Jeor BMR
  const sexConstant = sex === 'male' ? 5 : sex === 'female' ? -161 : -78;
  const bmr = Math.round(10 * currentWeightKg + 6.25 * heightCm - 5 * age + sexConstant);
  const tdee = Math.round(bmr * activityObj.factor);

  const rawGapKg = Number((desiredWeightKg - currentWeightKg).toFixed(1));
  const absGapKg = Math.abs(rawGapKg);
  const goalType = absGapKg < 0.3 ? 'maintain' : rawGapKg < 0 ? 'lose' : 'gain';

  const timeframeWeeks = sanitizePositiveNumber(profile?.timeframeWeeks, 12, 1, 156);
  const rawWeeklyKg = goalType === 'maintain' ? 0 : absGapKg / timeframeWeeks;

  // Safe rate guardrails
  const maxSafeLossPerWeek = Math.min(1.0, Math.max(0.5, currentWeightKg * 0.01));
  const maxSafeGainPerWeek = 0.6;
  const minCalorieFloor = sex === 'female' ? 1200 : sex === 'male' ? 1500 : 1350;

  const warnings = [];
  let effectiveWeeklyKg = rawWeeklyKg;

  if (goalType === 'lose' && rawWeeklyKg > maxSafeLossPerWeek) {
    warnings.push({
      level: 'warning',
      code: 'FAST_LOSS_PACE',
      message: `Requested loss pace (${rawWeeklyKg.toFixed(2)} kg/week) exceeds the recommended safe ceiling (~${maxSafeLossPerWeek.toFixed(2)} kg/week). Calorie deficit has been capped for safety.`,
    });
    effectiveWeeklyKg = maxSafeLossPerWeek;
  }

  if (goalType === 'gain' && rawWeeklyKg > maxSafeGainPerWeek) {
    warnings.push({
      level: 'warning',
      code: 'FAST_GAIN_PACE',
      message: `Requested gain pace (${rawWeeklyKg.toFixed(2)} kg/week) is faster than lean-gain guidelines (~${maxSafeGainPerWeek.toFixed(2)} kg/week). Surplus has been moderated to avoid excess fat gain.`,
    });
    effectiveWeeklyKg = maxSafeGainPerWeek;
  }

  if (absGapKg / currentWeightKg > 0.3) {
    warnings.push({
      level: 'caution',
      code: 'LARGE_WEIGHT_SWING',
      message: `Your target is over 30% different from your current weight. Consider breaking this into smaller 8–12 week milestones with a clinician or dietitian.`,
    });
  }

  let projectedBmi = null;
  if (hasHeight) {
    const heightM = heightCm / 100;
    projectedBmi = Number((desiredWeightKg / (heightM * heightM)).toFixed(1));
    if (projectedBmi < 18.5) {
      warnings.push({
        level: 'caution',
        code: 'LOW_TARGET_BMI',
        message: `Desired weight corresponds to a BMI of ${projectedBmi} (below 18.5). Please verify with a healthcare professional that this target is healthy for you.`,
      });
    }
  }

  // 7700 kcal ≈ 1 kg body tissue => 1100 kcal/day per 1 kg/week
  const rawDailyDelta =
    goalType === 'maintain'
      ? 0
      : goalType === 'lose'
        ? -Math.round(effectiveWeeklyKg * 1100)
        : Math.round(effectiveWeeklyKg * 950);

  let calorieTarget = tdee + rawDailyDelta;
  let floorClamped = false;

  if (goalType === 'lose' && calorieTarget < minCalorieFloor) {
    calorieTarget = minCalorieFloor;
    floorClamped = true;
    const achievableDeficit = Math.max(0, tdee - minCalorieFloor);
    effectiveWeeklyKg = Number((achievableDeficit / 1100).toFixed(2));
    warnings.push({
      level: 'warning',
      code: 'MIN_CALORIE_FLOOR',
      message: `Daily calories are anchored at the safe minimum floor (${minCalorieFloor} kcal/day) instead of dropping dangerously low. Realistic pace adjusts to ~${effectiveWeeklyKg.toFixed(2)} kg/week.`,
    });
  }

  if (goalType === 'gain') {
    const maxSurplusTarget = tdee + 550;
    if (calorieTarget > maxSurplusTarget) {
      calorieTarget = maxSurplusTarget;
    }
  }

  calorieTarget = Math.round(calorieTarget);

  // Protein calculation:
  // Use a sensible reference weight so individuals at higher weights aren't given unattainable protein targets.
  const referenceWeight =
    goalType === 'lose'
      ? Math.min(currentWeightKg, Math.max(desiredWeightKg, currentWeightKg * 0.85))
      : currentWeightKg;

  const proteinPerKg = goalType === 'lose' ? 1.7 : goalType === 'gain' ? 1.65 : 1.4;
  let proteinTarget = Math.round(referenceWeight * proteinPerKg);
  // Keep protein within sensible 20–35% of calories
  proteinTarget = Math.max(55, Math.min(Math.round((calorieTarget * 0.35) / 4), proteinTarget));

  // Fat target: ~27% of calories (minimum 40g for hormone health)
  const fatTarget = Math.max(40, Math.round((calorieTarget * 0.27) / 9));

  // Carbs fill remaining energy
  const remainingCalories = Math.max(160, calorieTarget - proteinTarget * 4 - fatTarget * 9);
  const carbsTarget = Math.round(remainingCalories / 4);

  const realisticWeeks =
    goalType === 'maintain' || effectiveWeeklyKg <= 0
      ? 0
      : Math.ceil(absGapKg / effectiveWeeklyKg);

  // Daily micronutrient benchmarks (evidence-based general adult RDI)
  const micronutrientTargets = {
    fiber: Math.max(25, Math.round((calorieTarget / 1000) * 14)),
    iron: sex === 'female' ? 18 : sex === 'male' ? 8 : 13,
    calcium: 1000,
    b12: 2.4,
    omega3: sex === 'male' ? 1.6 : sex === 'female' ? 1.1 : 1.3,
  };

  return {
    bmr,
    tdee,
    calorieTarget,
    proteinTarget,
    carbsTarget,
    fatTarget,
    micronutrientTargets,
    goalType,
    gapKg: rawGapKg,
    absGapKg,
    requestedWeeklyKg: Number(rawWeeklyKg.toFixed(2)),
    realisticWeeklyKg: Number(effectiveWeeklyKg.toFixed(2)),
    realisticWeeks,
    floorClamped,
    usedDefaultMetrics: !hasHeight || !hasAge || sex === 'unspecified',
    projectedBmi,
    warnings,
    macroSplitPct: {
      protein: Math.round(((proteinTarget * 4) / calorieTarget) * 100),
      carbs: Math.round(((carbsTarget * 4) / calorieTarget) * 100),
      fats: Math.round(((fatTarget * 9) / calorieTarget) * 100),
    },
  };
}
