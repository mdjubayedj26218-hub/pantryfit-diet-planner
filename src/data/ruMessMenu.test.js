import { describe, it, expect } from 'vitest';
import {
  WEEKDAYS,
  RU_WEEKLY_MESS_MENU,
  getDayKeyForDate,
  getMessMenuForDay,
  getAllowedHostelRoomExtras,
} from './ruMessMenu';
import { calculateNutritionProfile } from '../utils/nutritionEngine';
import { generateCompleteDietPlan } from '../utils/mealPlanner';
import { buildRecipePrompt, buildFallbackRecipe } from '../services/geminiService';

const sampleTargets = calculateNutritionProfile({
  currentWeightKg: 72,
  desiredWeightKg: 66,
  heightCm: 168,
  age: 30,
  sex: 'unspecified',
  activityLevel: 'light',
  timeframeWeeks: 12,
});

describe('ruMessMenu & daily auto-sync', () => {
  it('defines complete Breakfast, Lunch, Snack, and Dinner items for all 7 days', () => {
    expect(WEEKDAYS).toHaveLength(7);
    for (const day of WEEKDAYS) {
      const menu = RU_WEEKLY_MESS_MENU[day.key];
      expect(menu).toBeDefined();
      for (const slotId of ['breakfast', 'lunch', 'snack', 'dinner']) {
        expect(menu.slots[slotId].foods.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('maps calendar dates accurately to weekday keys for daily auto-rollover', () => {
    // Dec 27, 2026 is Sunday; Dec 28, 2026 is Monday
    expect(getDayKeyForDate(new Date('2026-12-27T08:00:00'))).toBe('sun');
    expect(getDayKeyForDate(new Date('2026-12-28T08:00:00'))).toBe('mon');
    expect(getDayKeyForDate(new Date('2026-12-29T08:00:00'))).toBe('tue');
  });

  it('allows excluding skipped mess items without affecting other dishes', () => {
    const fullSun = getMessMenuForDay('sun');
    const withoutPizza = getMessMenuForDay('sun', ['mess_pizza__snack']);

    expect(fullSun.activeFoods.some((f) => f.id === 'mess_pizza__snack')).toBe(true);
    expect(withoutPizza.activeFoods.some((f) => f.id === 'mess_pizza__snack')).toBe(false);
    expect(withoutPizza.activeFoods.length).toBe(fullSun.activeFoods.length - 1);
  });

  it('assigns mess dishes to their served meal slots and boosts coverage with room add-ons', () => {
    const sunMenu = getMessMenuForDay('sun');
    const tueMenu = getMessMenuForDay('tue');

    const sunPlan = generateCompleteDietPlan({
      availableFoods: sunMenu.activeFoods,
      targets: sampleTargets,
      dietMode: 'veg',
      includeEggs: false,
      includeAddOns: false,
    });

    const sunBreakfastIds = sunPlan.meals[0].items.map((i) => i.food.id);
    const sunDinnerIds = sunPlan.meals[3].items.map((i) => i.food.id);
    expect(sunBreakfastIds.every((id) => id.endsWith('__breakfast'))).toBe(true);
    expect(sunDinnerIds.every((id) => id.endsWith('__dinner'))).toBe(true);

    const tueBoosted = generateCompleteDietPlan({
      availableFoods: tueMenu.activeFoods,
      targets: sampleTargets,
      dietMode: 'veg',
      includeEggs: false,
      includeAddOns: true,
    });
    expect(tueBoosted.coverage.coveragePct).toBeGreaterThanOrEqual(90);

    // Mess-aware Gemini prompt & fallback recipe
    const prompt = buildRecipePrompt({
      meal: sunPlan.meals[1],
      dietMode: 'veg',
      includeEggs: false,
    });
    expect(prompt).toContain('Served cooked in hostel mess');

    const fallback = buildFallbackRecipe({
      meal: sunPlan.meals[1],
      dietMode: 'veg',
      includeEggs: false,
    });
    expect(fallback.recipeName).toContain('RU Mess');
  });

  it('keeps eggs out of the mess menu and places them in Personal Hostel-Room Extras (12 PM–12 AM)', () => {
    const vegEggSun = getMessMenuForDay('sun', [], 'veg', true);
    const nonVegSun = getMessMenuForDay('sun', [], 'nonveg', false);

    // Mess menu itself never includes eggs
    expect(vegEggSun.activeFoods.some((f) => f.baseId === 'eggs' || f.id === 'eggs')).toBe(false);
    expect(nonVegSun.activeFoods.some((f) => f.baseId === 'eggs' || f.id === 'eggs')).toBe(false);

    // Personal Hostel-Room Extras includes Whole Eggs for Veg+Eggs / Non-Veg with 12 PM-12 AM meal roles
    const strictVegExtras = getAllowedHostelRoomExtras('veg', false);
    const vegEggExtras = getAllowedHostelRoomExtras('veg', true);
    const nonVegExtras = getAllowedHostelRoomExtras('nonveg', false);

    expect(strictVegExtras.some((f) => f.id === 'eggs')).toBe(false);
    for (const extras of [vegEggExtras, nonVegExtras]) {
      const eggItem = extras.find((f) => f.id === 'eggs');
      expect(eggItem).toBeDefined();
      expect(eggItem.mealRoles).toEqual(['lunch', 'snack', 'dinner']);
      expect(eggItem.servingLabel).toContain('12 PM–12 AM');
    }
  });

  it('includes Bhature in Sunday Lunch ingredients alongside Mess Choley', () => {
    const sunMenu = getMessMenuForDay('sun', [], 'veg', false);
    expect(sunMenu.slots.lunch.foods.some((f) => f.id === 'mess_bhature__lunch')).toBe(true);
    expect(sunMenu.slots.lunch.foods.some((f) => f.name === 'Bhature')).toBe(true);
  });
});
