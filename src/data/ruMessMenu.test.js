import { describe, it, expect } from 'vitest';
import {
  WEEKDAYS,
  RU_WEEKLY_MESS_MENU,
  DEFAULT_RU_RAW_PAYLOAD,
  buildWeeklyMessMenuFromLivePayload,
  summarizeMessMenuDiff,
  getDayKeyForDate,
  getMessMenuForDay,
  getAllowedHostelRoomExtras,
} from './ruMessMenu';
import { parseRuPrintBundleMenu, handleRuMessSync } from '../../api/ru-mess.js';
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

describe('ruMessMenu & live RU Print auto-upgrade', () => {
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

  it('matches updated RU Print dishes across Wed/Fri/Sun including Chilla, Chilli Tofu & Bhature', () => {
    const wedMenu = getMessMenuForDay('wed');
    const friMenu = getMessMenuForDay('fri');
    const sunMenu = getMessMenuForDay('sun');

    expect(wedMenu.slots.lunch.foods.some((f) => /Shahi Paneer/i.test(f.name))).toBe(true);
    expect(wedMenu.slots.dinner.foods.some((f) => /Saag/i.test(f.name))).toBe(true);
    expect(friMenu.slots.dinner.foods.some((f) => /Chilli Tofu/i.test(f.name))).toBe(true);
    expect(friMenu.slots.dinner.foods.some((f) => /9:45 PM/i.test(f.name))).toBe(true);
    expect(sunMenu.slots.breakfast.foods.some((f) => /Moong Dal Chilla/i.test(f.name))).toBe(true);
    expect(sunMenu.slots.lunch.foods.some((f) => f.id === 'mess_bhature__lunch')).toBe(true);
    expect(sunMenu.slots.lunch.foods.some((f) => f.name === 'Bhature')).toBe(true);
  });

  it('maps calendar dates accurately to weekday keys for daily auto-rollover', () => {
    expect(getDayKeyForDate(new Date('2026-12-27T08:00:00'))).toBe('sun');
    expect(getDayKeyForDate(new Date('2026-12-28T08:00:00'))).toBe('mon');
    expect(getDayKeyForDate(new Date('2026-12-30T08:00:00'))).toBe('wed');
  });

  it('allows excluding skipped mess items without affecting other dishes', () => {
    const fullSun = getMessMenuForDay('sun');
    const withoutStrudel = getMessMenuForDay('sun', ['mess_veg_strudel__snack']);

    expect(fullSun.activeFoods.some((f) => f.id === 'mess_veg_strudel__snack')).toBe(true);
    expect(withoutStrudel.activeFoods.some((f) => f.id === 'mess_veg_strudel__snack')).toBe(false);
    expect(withoutStrudel.activeFoods.length).toBe(fullSun.activeFoods.length - 1);
  });

  it('assigns mess dishes to their served meal slots and boosts coverage with room add-ons', () => {
    const wedMenu = getMessMenuForDay('wed');
    const tueMenu = getMessMenuForDay('tue');

    const wedPlan = generateCompleteDietPlan({
      availableFoods: wedMenu.activeFoods,
      targets: sampleTargets,
      dietMode: 'veg',
      includeEggs: false,
      includeAddOns: false,
    });

    const wedBreakfastIds = wedPlan.meals[0].items.map((i) => i.food.id);
    const wedDinnerIds = wedPlan.meals[3].items.map((i) => i.food.id);
    expect(wedBreakfastIds.every((id) => id.endsWith('__breakfast'))).toBe(true);
    expect(wedDinnerIds.every((id) => id.endsWith('__dinner'))).toBe(true);

    const tueBoosted = generateCompleteDietPlan({
      availableFoods: tueMenu.activeFoods,
      targets: sampleTargets,
      dietMode: 'veg',
      includeEggs: false,
      includeAddOns: true,
    });
    expect(tueBoosted.coverage.coveragePct).toBeGreaterThanOrEqual(85);

    const prompt = buildRecipePrompt({
      meal: wedPlan.meals[1],
      dietMode: 'veg',
      includeEggs: false,
    });
    expect(prompt).toContain('Served cooked in hostel mess');

    const fallback = buildFallbackRecipe({
      meal: wedPlan.meals[1],
      dietMode: 'veg',
      includeEggs: false,
    });
    expect(fallback.recipeName).toContain('RU Mess');
  });

  it('keeps eggs out of the mess menu and places them in Personal Hostel-Room Extras (12 PM–12 AM)', () => {
    const vegEggSun = getMessMenuForDay('sun', [], 'veg', true);
    const nonVegSun = getMessMenuForDay('sun', [], 'nonveg', false);

    expect(vegEggSun.activeFoods.some((f) => f.baseId === 'eggs' || f.id === 'eggs')).toBe(false);
    expect(nonVegSun.activeFoods.some((f) => f.baseId === 'eggs' || f.id === 'eggs')).toBe(false);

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

  it('parses compiled RU Print Next.js bundle, detects versionHash changes, and resolves brand-new future dishes', async () => {
    const sampleChunkJs = `
      var X={Monday:{breakfast:["Fruits","Sprouts Chaat"],lunch:["Plain Curd","Soya Chaap Curry","Rice","Chapati"],snacks:["Samosa","Hot Milk (D)"],dinner:["Dal Tadka","Chapati","Rice"]},Tuesday:{breakfast:["Fruits","Upma"],lunch:["Curd","Rajma","Rice"],snacks:["Tea","Cold Milk (D)"],dinner:["Dal","Roti"]},Wednesday:{breakfast:["Fruits","Poha"],lunch:["Curd","Paneer","Rice"],snacks:["Cold Coffee","Bhel"],dinner:["\\uD83E\\uDD5B Milk (9:45 PM)","Dal","Chapati"]},Thursday:{breakfast:["Fruits","Dalia"],lunch:["Kadhi","Rice"],snacks:["Hot Milk (D)","Kachori"],dinner:["Veg Curry","Chapati"]},Friday:{breakfast:["Fruits","Oats"],lunch:["Rajma","Rice"],snacks:["Corn Chaat","Cold Coffee"],dinner:["Egg Bhurji","Dal","Chapati"]},Saturday:{breakfast:["Fruits","Idli"],lunch:["Veg Biryani","Raita"],snacks:["Burger","Hot Milk (D)"],dinner:["Paneer","Rice"]},Sunday:{breakfast:["Fruits","Moong Dal Chilla"],lunch:["Bhature","Choley","Sweet Lassi"],snacks:["Pizza","Cold Coffee"],dinner:["Mix Dal","Chapati"]}};
      var T=[{key:"breakfast",label:"Breakfast",time:"08:15 - 09:45 AM"},{key:"lunch",label:"Lunch",time:"12:30 - 02:15 PM"},{key:"snacks",label:"Snacks",time:"04:30 - 05:30 PM"},{key:"dinner",label:"Dinner",time:"07:45 - 09:15 PM"}];
      var msg="No message right now";
    `;

    const parsed = parseRuPrintBundleMenu(sampleChunkJs);
    expect(parsed).not.toBeNull();
    expect(parsed.timings.breakfast).toBe('08:15 - 09:45 AM');
    expect(parsed.weeklyMenu.mon.lunch).toContain('Soya Chaap Curry');
    expect(parsed.weeklyMenu.wed.dinner[0]).toContain('Milk (9:45 PM)');

    const built = buildWeeklyMessMenuFromLivePayload(parsed);
    const monMenu = getMessMenuForDay('mon', [], 'veg', false, built);
    const friStrictVeg = getMessMenuForDay('fri', [], 'veg', false, built);
    const friVegEgg = getMessMenuForDay('fri', [], 'veg', true, built);

    // Unknown future dish "Soya Chaap Curry" gets auto-inferred as a protein dish
    const chaap = monMenu.slots.lunch.foods.find((f) => f.name === 'Soya Chaap Curry');
    expect(chaap).toBeDefined();
    expect(chaap.roleType).toBe('protein');

    // Diet mode filters auto-inferred egg dish cleanly
    expect(friStrictVeg.slots.dinner.foods.some((f) => /Egg Bhurji/i.test(f.name))).toBe(false);
    expect(friVegEgg.slots.dinner.foods.some((f) => /Egg Bhurji/i.test(f.name))).toBe(true);

    // Diff detection highlights updated slots accurately
    const updatedRaw = structuredClone(DEFAULT_RU_RAW_PAYLOAD);
    updatedRaw.weeklyMenu.wed.lunch = [
      'Plain Curd',
      'Green Salad',
      'Soya Chaap Masala',
      'Red Malka',
      'Jeera Rice',
      'Chapati',
    ];
    const updatedBuilt = buildWeeklyMessMenuFromLivePayload(updatedRaw);
    const diff = summarizeMessMenuDiff(RU_WEEKLY_MESS_MENU, updatedBuilt);
    expect(diff.changed).toBe(true);
    expect(diff.changedSlots).toContain('wed:lunch');
    expect(diff.summaryText).toContain('Wed Lunch');
    expect(diff.summaryText).toContain('Soya Chaap Masala');

    // End-to-end handleRuMessSync with mocked fetch
    const mockFetch = async (url) => {
      if (url.endsWith('/')) {
        return new Response(
          '<title>RU Print Portal</title><script src="/_next/static/chunks/app/page-abc123.js"></script>No message right now',
          { status: 200 }
        );
      }
      if (url.includes('page-abc123.js')) {
        return new Response(sampleChunkJs, { status: 200 });
      }
      throw new Error('Unexpected URL');
    };

    const syncRes = await handleRuMessSync({ fetchImpl: mockFetch });
    expect(syncRes.payload.ok).toBe(true);
    expect(syncRes.payload.versionHash).toBeTruthy();
    expect(syncRes.payload.timings.breakfast).toBe('08:15 - 09:45 AM');
  });
});
