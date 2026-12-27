import { describe, it, expect } from 'vitest';
import { FOOD_BY_ID } from '../data/foodDatabase';
import { calculateNutritionProfile } from './nutritionEngine';
import { generateCompleteDietPlan } from './mealPlanner';

const sampleTargets = calculateNutritionProfile({
  currentWeightKg: 72,
  desiredWeightKg: 66,
  heightCm: 168,
  age: 30,
  sex: 'unspecified',
  activityLevel: 'light',
  timeframeWeeks: 12,
});

describe('mealPlanner & Nutrient Gap Engine', () => {
  it('handles an empty pantry gracefully without fabricating fake meals', () => {
    const plan = generateCompleteDietPlan({
      availableFoods: [],
      targets: sampleTargets,
      dietMode: 'veg',
      includeEggs: false,
      includeAddOns: false,
    });

    expect(plan.isEmptyPantry).toBe(true);
    expect(plan.coverage.coveragePct).toBe(0);
    expect(plan.recommendations.length).toBeGreaterThan(0);
    expect(
      plan.recommendations.every((r) => r.food.dietType === 'veg')
    ).toBe(true);
  });

  it('keeps macros honest on a sparse produce-only pantry (does not fake 100%)', () => {
    const sparseFoods = [FOOD_BY_ID.spinach, FOOD_BY_ID.tomatoes, FOOD_BY_ID.banana];
    const plan = generateCompleteDietPlan({
      availableFoods: sparseFoods,
      targets: sampleTargets,
      dietMode: 'veg',
      includeEggs: false,
      includeAddOns: false,
    });

    expect(plan.coverage.coveragePct).toBeLessThan(40);
    expect(plan.gaps.find((g) => g.key === 'b12')?.status).toBe('low');
    expect(plan.gaps.find((g) => g.key === 'protein')?.status).toBe('low');
    expect(plan.recommendations.length).toBeGreaterThanOrEqual(4);
  });

  it('strictly filters diet modes in recommendations (veg vs veg+eggs vs nonveg)', () => {
    const base = [FOOD_BY_ID.roti_atta, FOOD_BY_ID.spinach, FOOD_BY_ID.tomatoes];

    const strictVeg = generateCompleteDietPlan({
      availableFoods: base,
      targets: sampleTargets,
      dietMode: 'veg',
      includeEggs: false,
    });
    expect(
      strictVeg.recommendations.every((r) => r.food.dietType === 'veg')
    ).toBe(true);

    const vegEggs = generateCompleteDietPlan({
      availableFoods: base,
      targets: sampleTargets,
      dietMode: 'veg',
      includeEggs: true,
    });
    expect(
      vegEggs.recommendations.every((r) => r.food.dietType !== 'nonveg')
    ).toBe(true);
  });

  it('boosts Coverage % toward 100% when Recalculate with Add-ons is enabled', () => {
    const partialIndianPantry = [
      FOOD_BY_ID.toor_dal,
      FOOD_BY_ID.roti_atta,
      FOOD_BY_ID.rice,
      FOOD_BY_ID.poha,
      FOOD_BY_ID.spinach,
      FOOD_BY_ID.tomatoes,
      FOOD_BY_ID.banana,
    ];

    const withoutAddOns = generateCompleteDietPlan({
      availableFoods: partialIndianPantry,
      targets: sampleTargets,
      dietMode: 'veg',
      includeEggs: false,
      includeAddOns: false,
    });

    const withAddOns = generateCompleteDietPlan({
      availableFoods: partialIndianPantry,
      targets: sampleTargets,
      dietMode: 'veg',
      includeEggs: false,
      includeAddOns: true,
    });

    expect(withoutAddOns.coverage.coveragePct).toBeLessThan(95);
    expect(withAddOns.addOnsApplied).toBe(true);
    expect(withAddOns.coverage.coveragePct).toBeGreaterThan(
      withoutAddOns.coverage.coveragePct
    );
    expect(withAddOns.coverage.coveragePct).toBeGreaterThanOrEqual(92);
    expect(
      withAddOns.meals.some((m) => m.items.some((i) => i.isAddOn))
    ).toBe(true);
  });

  it('prevents calorie overshoot on lower-calorie default pantry and reaches high coverage with add-ons', () => {
    const defaultPantry = [
      FOOD_BY_ID.toor_dal,
      FOOD_BY_ID.curd,
      FOOD_BY_ID.milk,
      FOOD_BY_ID.roti_atta,
      FOOD_BY_ID.rice,
      FOOD_BY_ID.poha,
      FOOD_BY_ID.spinach,
      FOOD_BY_ID.tomatoes,
      FOOD_BY_ID.onions,
      FOOD_BY_ID.banana,
      FOOD_BY_ID.cooking_fat,
    ];

    const basePlan = generateCompleteDietPlan({
      availableFoods: defaultPantry,
      targets: sampleTargets,
      dietMode: 'veg',
      includeEggs: false,
      includeAddOns: false,
    });

    expect(basePlan.totals.calories).toBeLessThanOrEqual(
      sampleTargets.calorieTarget * 1.12
    );

    const boostedPlan = generateCompleteDietPlan({
      availableFoods: defaultPantry,
      targets: sampleTargets,
      dietMode: 'veg',
      includeEggs: false,
      includeAddOns: true,
    });

    expect(boostedPlan.totals.calories).toBeLessThanOrEqual(
      sampleTargets.calorieTarget * 1.12
    );
    expect(boostedPlan.coverage.coveragePct).toBeGreaterThanOrEqual(92);
  });

  it('locks replaced outside meal portions and dynamically updates daily macros, micros & coverage', () => {
    const defaultPantry = [
      FOOD_BY_ID.toor_dal,
      FOOD_BY_ID.curd,
      FOOD_BY_ID.milk,
      FOOD_BY_ID.roti_atta,
      FOOD_BY_ID.rice,
      FOOD_BY_ID.poha,
      FOOD_BY_ID.spinach,
    ];

    const overrideDinnerSmall = {
      dinner: {
        slotId: 'dinner',
        dishName: 'Chicken Biryani',
        dietType: 'nonveg',
        grams: 220,
        portionLabel: 'Half / Mini Box (220g)',
        per100g: { calories: 172, protein: 9.8, carbs: 19.5, fats: 6.1, fiber: 1.1, iron: 1.1, calcium: 24, b12: 0.28, omega3: 0.04 },
      },
    };

    const overrideDinnerFull = {
      dinner: {
        ...overrideDinnerSmall.dinner,
        grams: 500,
        portionLabel: 'Full / Jumbo Handi (500g)',
      },
    };

    const planSmall = generateCompleteDietPlan({
      availableFoods: defaultPantry,
      targets: sampleTargets,
      dietMode: 'nonveg',
      includeEggs: false,
      mealOverrides: overrideDinnerSmall,
    });

    const planFull = generateCompleteDietPlan({
      availableFoods: defaultPantry,
      targets: sampleTargets,
      dietMode: 'nonveg',
      includeEggs: false,
      mealOverrides: overrideDinnerFull,
    });

    const dinnerSmall = planSmall.meals.find((m) => m.id === 'dinner');
    const dinnerFull = planFull.meals.find((m) => m.id === 'dinner');
    expect(dinnerSmall.isOverridden).toBe(true);
    expect(dinnerSmall.totals.calories).toBe(Math.round((172 * 220) / 100));
    expect(dinnerFull.totals.calories).toBe(Math.round((172 * 500) / 100));
    expect(dinnerFull.totals.protein).toBeGreaterThan(dinnerSmall.totals.protein);
    expect(planFull.totals.b12).toBeGreaterThan(planSmall.totals.b12);
  });
});
