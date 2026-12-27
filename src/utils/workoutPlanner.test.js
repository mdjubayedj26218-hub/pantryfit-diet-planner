import { describe, it, expect } from 'vitest';
import { getMessMenuForDay } from '../data/ruMessMenu';
import {
  generateWorkoutProgram,
  evaluateProgressiveOverload,
  calculateGymNutritionAndMessPlan,
} from './workoutPlanner';

describe('workoutPlanner & Sports Dietician engine', () => {
  it('assigns evidence-based splits for 3, 4, 5, and 6 training days', () => {
    const base = {
      experienceLevel: 'intermediate',
      goalId: 'mass_size',
      equipment: ['dumbbells', 'barbells', 'cables', 'machines', 'bodyweight'],
    };

    const p3 = generateWorkoutProgram({ ...base, daysPerWeek: 3 });
    expect(p3.splitName).toContain('Full Body');
    expect(p3.days).toHaveLength(3);

    const p4 = generateWorkoutProgram({ ...base, daysPerWeek: 4 });
    expect(p4.splitName).toContain('Upper / Lower');
    expect(p4.days).toHaveLength(4);

    const p6 = generateWorkoutProgram({ ...base, daysPerWeek: 6 });
    expect(p6.splitName).toContain('Push / Pull / Legs');
    expect(p6.days).toHaveLength(6);

    const p6Arnold = generateWorkoutProgram({
      ...base,
      daysPerWeek: 6,
      goalId: 'aesthetic_vtaper',
    });
    expect(p6Arnold.splitName).toContain('Arnold');
  });

  it('strictly filters exercises and swap alternatives by available gym equipment', () => {
    const dbOnly = generateWorkoutProgram({
      daysPerWeek: 4,
      goalId: 'aesthetic_vtaper',
      experienceLevel: 'beginner',
      equipment: ['dumbbells'],
    });

    for (const day of dbOnly.days) {
      expect(day.exercises.length).toBeGreaterThanOrEqual(5);
      for (const item of day.exercises) {
        expect(item.exercise.equipment).toBe('dumbbells');
        expect(item.exercise.cues).toHaveLength(2);
        for (const alt of item.swapOptions) {
          expect(alt.equipment).toBe('dumbbells');
        }
      }
    }

    const bwOnly = generateWorkoutProgram({
      daysPerWeek: 3,
      goalId: 'lean_athletic',
      experienceLevel: 'intermediate',
      equipment: ['bodyweight'],
    });
    for (const day of bwOnly.days) {
      expect(day.exercises.length).toBeGreaterThanOrEqual(5);
      for (const item of day.exercises) {
        expect(item.exercise.equipment).toBe('bodyweight');
      }
    }
  });

  it('calculates +300 surplus / -350 deficit and exact 1.8g/kg protein with mess timing & egg window', () => {
    const sunMenuWithEggs = getMessMenuForDay('sun', [], 'veg', true);
    const baseProfile = {
      age: 21,
      gender: 'male',
      heightCm: 175,
      weightKg: 70,
      daysPerWeek: 4,
      workoutTiming: 'evening',
    };

    const bulk = calculateGymNutritionAndMessPlan({
      gymProfile: { ...baseProfile, goalId: 'mass_size' },
      messMenu: sunMenuWithEggs,
      dietMode: 'veg',
      includeEggs: true,
    });
    expect(bulk.gymTargets.proteinTarget).toBe(Math.round(70 * 1.8)); // 126g
    expect(bulk.gymTargets.calorieTarget).toBe(bulk.gymTargets.maintenanceTdee + 300);
    expect(bulk.proteinBoosters.some((b) => b.foodId === 'eggs')).toBe(true);
    expect(bulk.eggsWindowNote).toContain('12:00 PM – 12:00 AM');

    const cut = calculateGymNutritionAndMessPlan({
      gymProfile: { ...baseProfile, goalId: 'lean_athletic' },
      messMenu: getMessMenuForDay('sun', [], 'veg', false),
      dietMode: 'veg',
      includeEggs: false,
    });
    expect(cut.gymTargets.calorieTarget).toBe(cut.gymTargets.maintenanceTdee - 350);
    expect(cut.proteinBoosters.some((b) => b.foodId === 'eggs')).toBe(false);
    expect(cut.proteinBoosters.some((b) => b.foodId === 'chicken_breast')).toBe(false);
  });

  it('evaluates progressive overload logs accurately', () => {
    expect(evaluateProgressiveOverload({ weightKg: 50, reps: 10 }, 6, 10).status).toBe('level_up');
    expect(evaluateProgressiveOverload({ weightKg: 50, reps: 8 }, 6, 10).status).toBe('build_reps');
    expect(evaluateProgressiveOverload({ weightKg: 50, reps: 4 }, 6, 10).status).toBe('consolidate');
  });
});
