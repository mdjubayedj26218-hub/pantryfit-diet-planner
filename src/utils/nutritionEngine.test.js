import { describe, it, expect } from 'vitest';
import {
  toKg,
  fromKg,
  calculateNutritionProfile,
} from './nutritionEngine';

describe('nutritionEngine', () => {
  it('converts between kg and lbs accurately', () => {
    const kg = toKg(154.3, 'lbs');
    expect(kg).toBeCloseTo(70, 1);
    expect(fromKg(70, 'lbs', 1)).toBeCloseTo(154.3, 1);
    expect(fromKg(70, 'kg', 1)).toBe(70);
  });

  it('computes a sensible calorie deficit and macros for fat loss', () => {
    const res = calculateNutritionProfile({
      currentWeightKg: 75,
      desiredWeightKg: 69,
      heightCm: 170,
      age: 30,
      sex: 'male',
      activityLevel: 'moderate',
      timeframeWeeks: 12,
    });

    expect(res.goalType).toBe('lose');
    expect(res.gapKg).toBe(-6);
    expect(res.realisticWeeklyKg).toBeCloseTo(0.5, 2);
    expect(res.calorieTarget).toBeLessThan(res.tdee);
    expect(res.proteinTarget).toBeGreaterThanOrEqual(100);
    expect(res.warnings).toHaveLength(0);
  });

  it('computes modest surplus for weight gain and maintenance when equal', () => {
    const gain = calculateNutritionProfile({
      currentWeightKg: 60,
      desiredWeightKg: 65,
      heightCm: 175,
      age: 24,
      sex: 'male',
      activityLevel: 'light',
      timeframeWeeks: 20,
    });
    expect(gain.goalType).toBe('gain');
    expect(gain.calorieTarget).toBeGreaterThan(gain.tdee);

    const maintain = calculateNutritionProfile({
      currentWeightKg: 65,
      desiredWeightKg: 65,
      heightCm: 168,
      age: 30,
      sex: 'female',
      activityLevel: 'light',
      timeframeWeeks: 12,
    });
    expect(maintain.goalType).toBe('maintain');
    expect(maintain.calorieTarget).toBe(maintain.tdee);
  });

  it('enforces safe-rate guardrails for extreme pace and low calorie floor', () => {
    const extreme = calculateNutritionProfile({
      currentWeightKg: 62,
      desiredWeightKg: 48,
      heightCm: 165,
      age: 28,
      sex: 'female',
      activityLevel: 'sedentary',
      timeframeWeeks: 4,
    });

    expect(extreme.floorClamped).toBe(true);
    expect(extreme.calorieTarget).toBe(1200);
    expect(extreme.warnings.some((w) => w.code === 'FAST_LOSS_PACE')).toBe(true);
    expect(extreme.warnings.some((w) => w.code === 'MIN_CALORIE_FLOOR')).toBe(true);
    expect(extreme.warnings.some((w) => w.code === 'LOW_TARGET_BMI')).toBe(true);
  });
});
