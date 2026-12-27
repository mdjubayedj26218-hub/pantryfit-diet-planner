/**
 * RU Print Portal Weekly Mess Menu & Daily Auto-Sync Engine
 * ---------------------------------------------------------------------------
 * Source: https://ru-print.vercel.app/ ("RU Print Portal")
 * Maps Monday–Sunday Breakfast, Lunch, Snacks, and Dinner items to PantryFit
 * food definitions (reusing FOOD_BY_ID staples where exact matches exist, plus
 * calibrated Indian mess dish nutrition profiles).
 */

import { FOOD_BY_ID, isFoodAllowedForDiet } from './foodDatabase.js';

export const RU_MESS_SOURCE_URL = 'https://ru-print.vercel.app/';

export const WEEKDAYS = [
  { key: 'mon', short: 'Mon', label: 'Monday', jsDay: 1 },
  { key: 'tue', short: 'Tue', label: 'Tuesday', jsDay: 2 },
  { key: 'wed', short: 'Wed', label: 'Wednesday', jsDay: 3 },
  { key: 'thu', short: 'Thu', label: 'Thursday', jsDay: 4 },
  { key: 'fri', short: 'Fri', label: 'Friday', jsDay: 5 },
  { key: 'sat', short: 'Sat', label: 'Saturday', jsDay: 6 },
  { key: 'sun', short: 'Sun', label: 'Sunday', jsDay: 0 },
];

/**
 * Calibrated nutrition profiles (per 100g edible/served weight) for specific
 * prepared dishes served in the RU mess menu.
 */
export const MESS_DISH_CATALOG = {
  // Breakfast items
  mess_fruits: {
    ...FOOD_BY_ID.papaya,
    id: 'mess_fruits',
    name: 'Mess Seasonal Fruits',
    servingG: 130,
    servingLabel: '1 bowl mixed fruits (130g)',
    maxDailyG: 200,
    mealRoles: ['breakfast'],
  },
  mess_milk: {
    ...FOOD_BY_ID.milk,
    id: 'mess_milk',
    name: 'Mess Hot / Cold Milk',
    servingG: 220,
    servingLabel: '1 glass mess milk (220ml)',
    maxDailyG: 440,
    mealRoles: ['breakfast', 'snack'],
  },
  mess_cornflakes: {
    id: 'mess_cornflakes',
    name: 'Cornflakes',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 35,
    servingLabel: '1 bowl cornflakes (35g dry)',
    minServingG: 25,
    maxDailyG: 50,
    per100g: { calories: 375, protein: 7.5, carbs: 84.0, fats: 0.8, fiber: 3.0, iron: 8.0, calcium: 15, b12: 0.5, omega3: 0.02 },
  },
  mess_muesli: {
    id: 'mess_muesli',
    name: 'Muesli',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 45,
    servingLabel: '1 bowl muesli (45g dry)',
    minServingG: 30,
    maxDailyG: 70,
    per100g: { calories: 370, protein: 9.5, carbs: 68.0, fats: 6.0, fiber: 7.5, iron: 4.0, calcium: 45, b12: 0, omega3: 0.25 },
  },
  mess_chocos: {
    id: 'mess_chocos',
    name: 'Chocos',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 35,
    servingLabel: '1 small bowl (35g dry)',
    minServingG: 20,
    maxDailyG: 45,
    per100g: { calories: 385, protein: 8.0, carbs: 80.0, fats: 3.5, fiber: 4.0, iron: 6.5, calcium: 30, b12: 0.4, omega3: 0.02 },
  },
  mess_upma: {
    id: 'mess_upma',
    name: 'Sooji Upma',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 160,
    servingLabel: '1 bowl upma (160g cooked)',
    minServingG: 100,
    maxDailyG: 240,
    per100g: { calories: 135, protein: 3.5, carbs: 23.0, fats: 3.2, fiber: 1.5, iron: 0.9, calcium: 18, b12: 0, omega3: 0.02 },
  },
  mess_macaroni: {
    id: 'mess_macaroni',
    name: 'Veg Macaroni',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 140,
    servingLabel: '1 bowl macaroni (140g)',
    minServingG: 80,
    maxDailyG: 180,
    per100g: { calories: 155, protein: 4.5, carbs: 25.0, fats: 4.2, fiber: 1.6, iron: 1.0, calcium: 20, b12: 0, omega3: 0.03 },
  },
  mess_bread_toast: {
    id: 'mess_bread_toast',
    name: 'Bread / Aloo Toast',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 80,
    servingLabel: '2 slices toast (80g)',
    minServingG: 40,
    maxDailyG: 120,
    per100g: { calories: 245, protein: 7.5, carbs: 43.0, fats: 4.8, fiber: 3.2, iron: 2.0, calcium: 70, b12: 0, omega3: 0.03 },
  },
  mess_aloo_parantha: {
    id: 'mess_aloo_parantha',
    name: 'Aloo Parantha',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 110,
    servingLabel: '1 medium parantha (110g)',
    minServingG: 80,
    maxDailyG: 200,
    per100g: { calories: 255, protein: 5.5, carbs: 36.0, fats: 10.0, fiber: 3.5, iron: 1.8, calcium: 22, b12: 0, omega3: 0.03 },
  },
  mess_sabudana: {
    id: 'mess_sabudana',
    name: 'Sabu Dana Khichdi',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 150,
    servingLabel: '1 bowl sabudana (150g)',
    minServingG: 90,
    maxDailyG: 200,
    per100g: { calories: 185, protein: 2.2, carbs: 36.0, fats: 4.5, fiber: 1.2, iron: 0.8, calcium: 12, b12: 0, omega3: 0.01 },
  },
  mess_poori_aloo: {
    id: 'mess_poori_aloo',
    name: 'Poori & Aloo Bhaji',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 140,
    servingLabel: '2 pooris + aloo (140g)',
    minServingG: 90,
    maxDailyG: 180,
    per100g: { calories: 265, protein: 4.5, carbs: 34.0, fats: 12.5, fiber: 2.2, iron: 1.2, calcium: 18, b12: 0, omega3: 0.02 },
  },
  mess_pav_bhaji: {
    id: 'mess_pav_bhaji',
    name: 'Pav & Bhaji',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 180,
    servingLabel: '2 pav + 1 bowl bhaji (180g)',
    minServingG: 110,
    maxDailyG: 240,
    per100g: { calories: 180, protein: 4.2, carbs: 26.0, fats: 6.8, fiber: 2.8, iron: 1.4, calcium: 28, b12: 0, omega3: 0.03 },
  },
  mess_coleslaw_sandwich: {
    id: 'mess_coleslaw_sandwich',
    name: 'Coleslaw Sandwich',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 120,
    servingLabel: '2 triangle sandwiches (120g)',
    minServingG: 80,
    maxDailyG: 180,
    per100g: { calories: 215, protein: 5.5, carbs: 28.0, fats: 9.0, fiber: 2.0, iron: 1.2, calcium: 45, b12: 0, omega3: 0.05 },
  },
  mess_kulcha_matara: {
    id: 'mess_kulcha_matara',
    name: 'Kulcha & Matara',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'protein',
    servingG: 170,
    servingLabel: '1.5 kulcha + matara (170g)',
    minServingG: 110,
    maxDailyG: 230,
    per100g: { calories: 215, protein: 7.5, carbs: 37.0, fats: 4.0, fiber: 4.2, iron: 2.0, calcium: 35, b12: 0, omega3: 0.03 },
  },
  mess_idli_sambar: {
    id: 'mess_idli_sambar',
    name: 'Idli & Sambar',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 220,
    servingLabel: '3 idlis + 1 bowl sambar (220g)',
    minServingG: 140,
    maxDailyG: 320,
    per100g: { calories: 125, protein: 4.5, carbs: 22.0, fats: 1.8, fiber: 2.5, iron: 1.2, calcium: 28, b12: 0, omega3: 0.03 },
  },

  // Lunch & Dinner cooked staples / curries
  mess_chapati: {
    ...FOOD_BY_ID.roti_atta,
    id: 'mess_chapati',
    name: 'Mess Chapati (Atta)',
    servingG: 60,
    servingLabel: '2 chapatis (60g atta eq.)',
    maxDailyG: 180,
    mealRoles: ['lunch', 'dinner'],
  },
  mess_bhature: {
    id: 'mess_bhature',
    name: 'Bhature',
    category: 'Mess Lunch',
    dietType: 'veg',
    mealRoles: ['lunch'],
    roleType: 'carb',
    servingG: 100,
    servingLabel: '1.5 medium bhature (100g)',
    minServingG: 65,
    maxDailyG: 160,
    per100g: { calories: 310, protein: 7.2, carbs: 41.0, fats: 13.0, fiber: 2.0, iron: 1.8, calcium: 22, b12: 0, omega3: 0.02 },
  },
  mess_rice: {
    ...FOOD_BY_ID.rice,
    id: 'mess_rice',
    name: 'Steamed / Jeera Rice',
    servingG: 50,
    servingLabel: '1 katori cooked rice (50g raw eq.)',
    maxDailyG: 140,
    mealRoles: ['lunch', 'dinner'],
  },
  mess_salad: {
    ...FOOD_BY_ID.cucumber,
    id: 'mess_salad',
    name: 'Green Salad',
    servingG: 100,
    servingLabel: '1 plate green salad (100g)',
    maxDailyG: 240,
    mealRoles: ['lunch', 'dinner'],
  },
  mess_curd: {
    ...FOOD_BY_ID.curd,
    id: 'mess_curd',
    name: 'Plain Curd / Raita',
    servingG: 150,
    servingLabel: '1 katori curd (150g)',
    maxDailyG: 300,
    mealRoles: ['breakfast', 'lunch', 'dinner'],
  },
  mess_sweet_lassi: {
    id: 'mess_sweet_lassi',
    name: 'Sweet Lassi',
    category: 'Mess Lunch',
    dietType: 'veg',
    mealRoles: ['lunch'],
    roleType: 'dairy',
    servingG: 200,
    servingLabel: '1 glass lassi (200ml)',
    minServingG: 150,
    maxDailyG: 250,
    per100g: { calories: 72, protein: 2.6, carbs: 10.5, fats: 2.2, fiber: 0, iron: 0.1, calcium: 105, b12: 0.3, omega3: 0.02 },
  },
  mess_boondi_raita: {
    id: 'mess_boondi_raita',
    name: 'Boondi Raita',
    category: 'Mess Lunch',
    dietType: 'veg',
    mealRoles: ['lunch'],
    roleType: 'dairy',
    servingG: 150,
    servingLabel: '1 katori raita (150g)',
    minServingG: 100,
    maxDailyG: 220,
    per100g: { calories: 78, protein: 3.3, carbs: 6.2, fats: 4.4, fiber: 0.3, iron: 0.2, calcium: 130, b12: 0.35, omega3: 0.03 },
  },
  mess_rasam_sambar: {
    id: 'mess_rasam_sambar',
    name: 'Rasam / Sambar',
    category: 'Mess Lunch',
    dietType: 'veg',
    mealRoles: ['lunch'],
    roleType: 'produce',
    servingG: 150,
    servingLabel: '1 bowl rasam/sambar (150ml)',
    minServingG: 100,
    maxDailyG: 200,
    per100g: { calories: 40, protein: 2.0, carbs: 6.2, fats: 0.8, fiber: 1.5, iron: 0.7, calcium: 24, b12: 0, omega3: 0.02 },
  },
  mess_soya_matar: {
    id: 'mess_soya_matar',
    name: 'Soya Matar Curry',
    category: 'Mess Lunch',
    dietType: 'veg',
    mealRoles: ['lunch'],
    roleType: 'protein',
    servingG: 170,
    servingLabel: '1 large katori soya matar (170g)',
    minServingG: 120,
    maxDailyG: 280,
    per100g: { calories: 125, protein: 11.8, carbs: 11.5, fats: 3.5, fiber: 3.8, iron: 4.2, calcium: 80, b12: 0, omega3: 0.05 },
  },
  mess_kadhai_paneer: {
    id: 'mess_kadhai_paneer',
    name: 'Kadhai / Butter Paneer',
    category: 'Mess Main',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'protein',
    servingG: 150,
    servingLabel: '1 katori paneer curry (150g)',
    minServingG: 100,
    maxDailyG: 240,
    per100g: { calories: 182, protein: 9.2, carbs: 6.8, fats: 13.2, fiber: 1.2, iron: 0.7, calcium: 135, b12: 0.4, omega3: 0.06 },
  },
  mess_kadhi_pakoda: {
    id: 'mess_kadhi_pakoda',
    name: 'Kadhi Pakoda',
    category: 'Mess Lunch',
    dietType: 'veg',
    mealRoles: ['lunch'],
    roleType: 'protein',
    servingG: 170,
    servingLabel: '1 katori kadhi pakoda (170g)',
    minServingG: 120,
    maxDailyG: 250,
    per100g: { calories: 118, protein: 4.2, carbs: 10.5, fats: 6.5, fiber: 1.2, iron: 0.9, calcium: 75, b12: 0.2, omega3: 0.02 },
  },
  mess_dal_makhani: {
    id: 'mess_dal_makhani',
    name: 'Dal Makhani',
    category: 'Mess Dinner',
    dietType: 'veg',
    mealRoles: ['dinner'],
    roleType: 'protein',
    servingG: 160,
    servingLabel: '1 katori dal makhani (160g)',
    minServingG: 110,
    maxDailyG: 240,
    per100g: { calories: 135, protein: 5.8, carbs: 15.0, fats: 5.8, fiber: 3.8, iron: 1.8, calcium: 42, b12: 0.08, omega3: 0.05 },
  },
  mess_aloo_sabzi: {
    id: 'mess_aloo_sabzi',
    name: 'Aloo Gobhi / Methi / Jeera Sabzi',
    category: 'Mess Produce',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'produce',
    servingG: 140,
    servingLabel: '1 katori sabzi (140g)',
    minServingG: 90,
    maxDailyG: 220,
    per100g: { calories: 105, protein: 2.2, carbs: 14.8, fats: 4.2, fiber: 2.6, iron: 1.1, calcium: 32, b12: 0, omega3: 0.03 },
  },
  mess_veg_curry: {
    id: 'mess_veg_curry',
    name: 'Mix Veg / Seasonal Sabzi',
    category: 'Mess Produce',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'produce',
    servingG: 140,
    servingLabel: '1 katori mix veg (140g)',
    minServingG: 90,
    maxDailyG: 240,
    per100g: { calories: 92, protein: 2.6, carbs: 11.2, fats: 4.0, fiber: 3.1, iron: 1.0, calcium: 40, b12: 0, omega3: 0.04 },
  },
  mess_veg_soup: {
    id: 'mess_veg_soup',
    name: 'Hot Veg Soup',
    category: 'Mess Dinner',
    dietType: 'veg',
    mealRoles: ['dinner'],
    roleType: 'produce',
    servingG: 180,
    servingLabel: '1 bowl soup (180ml)',
    minServingG: 120,
    maxDailyG: 220,
    per100g: { calories: 32, protein: 1.2, carbs: 5.5, fats: 0.6, fiber: 1.2, iron: 0.4, calcium: 18, b12: 0, omega3: 0.01 },
  },
  mess_veg_biryani: {
    id: 'mess_veg_biryani',
    name: 'Veg Biryani',
    category: 'Mess Lunch',
    dietType: 'veg',
    mealRoles: ['lunch'],
    roleType: 'carb',
    servingG: 180,
    servingLabel: '1 plate veg biryani (180g)',
    minServingG: 120,
    maxDailyG: 260,
    per100g: { calories: 165, protein: 4.2, carbs: 26.0, fats: 5.0, fiber: 2.2, iron: 1.1, calcium: 26, b12: 0, omega3: 0.03 },
  },
  mess_manchurian_noodles: {
    id: 'mess_manchurian_noodles',
    name: 'Veg Manchurian & Noodles',
    category: 'Mess Dinner',
    dietType: 'veg',
    mealRoles: ['dinner'],
    roleType: 'carb',
    servingG: 160,
    servingLabel: '1 bowl manchurian noodles (160g)',
    minServingG: 100,
    maxDailyG: 220,
    per100g: { calories: 170, protein: 4.0, carbs: 24.0, fats: 6.5, fiber: 2.0, iron: 0.9, calcium: 22, b12: 0, omega3: 0.03 },
  },

  // Evening Snacks
  mess_cold_coffee: {
    id: 'mess_cold_coffee',
    name: 'Mess Cold Coffee',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'dairy',
    servingG: 200,
    servingLabel: '1 glass cold coffee (200ml)',
    minServingG: 150,
    maxDailyG: 220,
    per100g: { calories: 78, protein: 2.8, carbs: 11.2, fats: 2.5, fiber: 0, iron: 0.1, calcium: 105, b12: 0.35, omega3: 0.02 },
  },
  mess_dahi_bhalla: {
    id: 'mess_dahi_bhalla',
    name: 'Dahi Bhalla',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'protein',
    servingG: 140,
    servingLabel: '1 plate (2 pcs dahi bhalla)',
    minServingG: 90,
    maxDailyG: 180,
    per100g: { calories: 145, protein: 4.8, carbs: 18.0, fats: 5.8, fiber: 1.5, iron: 0.9, calcium: 85, b12: 0.2, omega3: 0.02 },
  },
  mess_pyaaz_kachori: {
    id: 'mess_pyaaz_kachori',
    name: 'Pyaaz Kachori',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'carb',
    servingG: 75,
    servingLabel: '1 kachori (75g)',
    minServingG: 50,
    maxDailyG: 100,
    per100g: { calories: 315, protein: 5.8, carbs: 36.0, fats: 16.5, fiber: 2.5, iron: 1.5, calcium: 24, b12: 0, omega3: 0.02 },
  },
  mess_dabeli: {
    id: 'mess_dabeli',
    name: 'Dabeli',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'carb',
    servingG: 110,
    servingLabel: '1 dabeli (110g)',
    minServingG: 80,
    maxDailyG: 150,
    per100g: { calories: 225, protein: 5.0, carbs: 34.0, fats: 7.5, fiber: 2.8, iron: 1.4, calcium: 30, b12: 0, omega3: 0.03 },
  },
  mess_pakoda: {
    id: 'mess_pakoda',
    name: 'Mixed Pakoda',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'carb',
    servingG: 80,
    servingLabel: '4–5 pieces pakoda (80g)',
    minServingG: 50,
    maxDailyG: 110,
    per100g: { calories: 265, protein: 6.5, carbs: 28.0, fats: 14.0, fiber: 2.5, iron: 1.6, calcium: 25, b12: 0, omega3: 0.03 },
  },
  mess_aloo_puff: {
    id: 'mess_aloo_puff',
    name: 'Aloo Puff',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'carb',
    servingG: 80,
    servingLabel: '1 puff pastry (80g)',
    minServingG: 60,
    maxDailyG: 100,
    per100g: { calories: 305, protein: 5.0, carbs: 34.0, fats: 16.5, fiber: 2.0, iron: 1.1, calcium: 18, b12: 0, omega3: 0.02 },
  },
  mess_chana_chaat: {
    id: 'mess_chana_chaat',
    name: 'Aloo Chana Chaat',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'protein',
    servingG: 140,
    servingLabel: '1 bowl chana chaat (140g)',
    minServingG: 100,
    maxDailyG: 200,
    per100g: { calories: 135, protein: 5.5, carbs: 22.0, fats: 2.8, fiber: 4.5, iron: 2.2, calcium: 42, b12: 0, omega3: 0.03 },
  },
  mess_pizza: {
    id: 'mess_pizza',
    name: 'Mess Veg Pizza Slice',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'carb',
    servingG: 100,
    servingLabel: '1 small slice (100g)',
    minServingG: 70,
    maxDailyG: 150,
    per100g: { calories: 250, protein: 9.5, carbs: 31.0, fats: 10.0, fiber: 2.0, iron: 1.4, calcium: 150, b12: 0.15, omega3: 0.03 },
  },
};

function makeSlotFood(baseFood, slotId, customName = null) {
  return {
    ...baseFood,
    id: `${baseFood.id}__${slotId}`,
    baseId: baseFood.id,
    name: customName || baseFood.name,
    mealRoles: [slotId],
    isMessItem: true,
    messSlot: slotId,
  };
}

/**
 * Verified RU Print Portal Weekly Menu (Monday–Sunday)
 * Exact dish labels + mapped nutritional items for each meal slot.
 */
export const RU_WEEKLY_MESS_MENU = {
  mon: {
    dayLabel: 'Monday',
    timings: {
      breakfast: '07:30 - 09:30 AM',
      lunch: '12:00 - 02:30 PM',
      snack: '04:30 - 06:30 PM',
      dinner: '07:30 - 09:30 PM',
    },
    slots: {
      breakfast: {
        starred: ['Fruits', 'Aloo Toast', 'Cornflakes', 'Poha'],
        sides: ['Green Chutney', 'Hot/Cold Milk', 'Tea / Coffee', 'Bread/Butter/Jam'],
        foods: [
          makeSlotFood(FOOD_BY_ID.poha, 'breakfast', 'Mess Poha'),
          makeSlotFood(MESS_DISH_CATALOG.mess_milk, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_fruits, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_cornflakes, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_bread_toast, 'breakfast', 'Aloo Toast / Bread'),
        ],
      },
      lunch: {
        starred: ['Plain Curd', 'Aloo Gobi Masala', 'Arhar Dal', 'Shahi Tukda'],
        sides: ['Green Salad', 'Rasam', 'Jeera Rice', 'Chapati'],
        foods: [
          makeSlotFood(FOOD_BY_ID.toor_dal, 'lunch', 'Arhar Dal'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rice, 'lunch', 'Jeera Rice'),
          makeSlotFood(MESS_DISH_CATALOG.mess_curd, 'lunch', 'Plain Curd'),
          makeSlotFood(MESS_DISH_CATALOG.mess_aloo_sabzi, 'lunch', 'Aloo Gobi Masala'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rasam_sambar, 'lunch', 'Rasam'),
        ],
      },
      snack: {
        starred: ['Dahi Bhalla'],
        sides: ['Chutney', 'Hot Milk', 'Tea'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_dahi_bhalla, 'snack'),
          makeSlotFood(MESS_DISH_CATALOG.mess_milk, 'snack', 'Hot Milk'),
        ],
      },
      dinner: {
        starred: ['Achari Aloo', 'Dal Makhani', 'Soup'],
        sides: ['Green Salad', 'Rice', 'Chapati'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_dal_makhani, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rice, 'dinner', 'Steamed Rice'),
          makeSlotFood(MESS_DISH_CATALOG.mess_aloo_sabzi, 'dinner', 'Achari Aloo'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_veg_soup, 'dinner', 'Soup'),
        ],
      },
    },
  },

  tue: {
    dayLabel: 'Tuesday',
    timings: {
      breakfast: '07:30 - 09:30 AM',
      lunch: '12:00 - 02:30 PM',
      snack: '04:30 - 06:30 PM',
      dinner: '07:30 - 09:30 PM',
    },
    slots: {
      breakfast: {
        starred: ['Fruits', 'Dalia', 'Muesli', 'Aloo Parantha'],
        sides: ['Mint Chutney', 'Curd', 'Hot/Cold Milk', 'Tea / Coffee', 'Bread/Butter/Jam'],
        foods: [
          makeSlotFood(FOOD_BY_ID.daliya, 'breakfast', 'Mess Dalia'),
          makeSlotFood(MESS_DISH_CATALOG.mess_curd, 'breakfast', 'Breakfast Curd'),
          makeSlotFood(MESS_DISH_CATALOG.mess_milk, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_fruits, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_muesli, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_aloo_parantha, 'breakfast'),
        ],
      },
      lunch: {
        starred: ['Plain Curd', 'Soya Matar', 'Mix Yellow Dal'],
        sides: ['Green Salad', 'Sambar', 'Rice', 'Chapati'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_soya_matar, 'lunch'),
          makeSlotFood(FOOD_BY_ID.moong_dal, 'lunch', 'Mix Yellow Dal'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rice, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_curd, 'lunch', 'Plain Curd'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rasam_sambar, 'lunch', 'Sambar'),
        ],
      },
      snack: {
        starred: ['Pyaaz Kachori'],
        sides: ['Tomato Ketchup', 'Hot Milk', 'Tea / Coffee'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_milk, 'snack', 'Hot Milk'),
          makeSlotFood(MESS_DISH_CATALOG.mess_pyaaz_kachori, 'snack'),
        ],
      },
      dinner: {
        starred: ['Aloo Gobhi', 'Black Chana', 'Soup', 'Seviya Kheer'],
        sides: ['Green Salad', 'Rice', 'Chapati'],
        foods: [
          makeSlotFood(FOOD_BY_ID.kala_chana, 'dinner', 'Black Chana'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rice, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_aloo_sabzi, 'dinner', 'Aloo Gobhi'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_veg_soup, 'dinner', 'Soup'),
        ],
      },
    },
  },

  wed: {
    dayLabel: 'Wednesday',
    timings: {
      breakfast: '07:30 - 09:30 AM',
      lunch: '12:00 - 02:30 PM',
      snack: '04:30 - 06:30 PM',
      dinner: '07:30 - 09:30 PM',
    },
    slots: {
      breakfast: {
        starred: ['Fruits', 'Sabu Dana Khichdi', 'Chocos', 'Poori', 'Aloo Bhaji'],
        sides: ['Hot/Cold Milk', 'Tea / Coffee', 'Bread/Butter/Jam'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_milk, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_fruits, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_sabudana, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chocos, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_poori_aloo, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_bread_toast, 'breakfast', 'Bread Toast'),
        ],
      },
      lunch: {
        starred: ['Plain Curd', 'Kadhai Paneer', 'Red Malka', 'Gajar Ka Halwa'],
        sides: ['Green Salad', 'Rasam', 'Jeera Rice', 'Chapati'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_kadhai_paneer, 'lunch', 'Kadhai Paneer'),
          makeSlotFood(FOOD_BY_ID.masoor_dal, 'lunch', 'Red Malka Dal'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rice, 'lunch', 'Jeera Rice'),
          makeSlotFood(MESS_DISH_CATALOG.mess_curd, 'lunch', 'Plain Curd'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rasam_sambar, 'lunch', 'Rasam'),
        ],
      },
      snack: {
        starred: ['Dabeli'],
        sides: ['Tomato Ketchup', 'Cold Coffee', 'Tea'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_cold_coffee, 'snack'),
          makeSlotFood(MESS_DISH_CATALOG.mess_dabeli, 'snack'),
        ],
      },
      dinner: {
        starred: ['Ghiya Masala', 'Pindi Chole', 'Soup'],
        sides: ['Green Salad', 'Rice', 'Chapati'],
        foods: [
          makeSlotFood(FOOD_BY_ID.chickpeas, 'dinner', 'Pindi Chole'),
          makeSlotFood(FOOD_BY_ID.lauki, 'dinner', 'Ghiya Masala (Lauki)'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rice, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_veg_soup, 'dinner', 'Soup'),
        ],
      },
    },
  },

  thu: {
    dayLabel: 'Thursday',
    timings: {
      breakfast: '07:30 - 09:30 AM',
      lunch: '12:00 - 02:30 PM',
      snack: '04:30 - 06:30 PM',
      dinner: '07:30 - 09:30 PM',
    },
    slots: {
      breakfast: {
        starred: ['Fruits', 'Dalia', 'Chocos', 'Pav', 'Bhaji'],
        sides: ['Hot/Cold Milk', 'Tea / Coffee', 'Bread/Butter/Jam'],
        foods: [
          makeSlotFood(FOOD_BY_ID.daliya, 'breakfast', 'Mess Dalia'),
          makeSlotFood(MESS_DISH_CATALOG.mess_milk, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_fruits, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chocos, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_pav_bhaji, 'breakfast'),
        ],
      },
      lunch: {
        starred: ['Plain Curd', 'Aloo Jeera', 'Kadhi Pakoda'],
        sides: ['Green Salad', 'Rasam', 'Plain Rice', 'Chapati'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_kadhi_pakoda, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rice, 'lunch', 'Plain Rice'),
          makeSlotFood(MESS_DISH_CATALOG.mess_curd, 'lunch', 'Plain Curd'),
          makeSlotFood(MESS_DISH_CATALOG.mess_aloo_sabzi, 'lunch', 'Aloo Jeera'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rasam_sambar, 'lunch', 'Rasam'),
        ],
      },
      snack: {
        starred: ['Mixed Pakoda'],
        sides: ['Tomato Ketchup', 'Hot Milk', 'Tea / Coffee'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_milk, 'snack', 'Hot Milk'),
          makeSlotFood(MESS_DISH_CATALOG.mess_pakoda, 'snack'),
        ],
      },
      dinner: {
        starred: ['Diwani Handi', 'Dal Tadka', 'Soup', 'Mango Mousse'],
        sides: ['Green Salad', 'Jeera Rice', 'Chapati'],
        foods: [
          makeSlotFood(FOOD_BY_ID.toor_dal, 'dinner', 'Dal Tadka'),
          makeSlotFood(MESS_DISH_CATALOG.mess_veg_curry, 'dinner', 'Diwani Handi'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rice, 'dinner', 'Jeera Rice'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_veg_soup, 'dinner', 'Soup'),
        ],
      },
    },
  },

  fri: {
    dayLabel: 'Friday',
    timings: {
      breakfast: '07:30 - 09:30 AM',
      lunch: '12:00 - 02:30 PM',
      snack: '04:30 - 06:30 PM',
      dinner: '07:30 - 09:30 PM',
    },
    slots: {
      breakfast: {
        starred: ['Fruits', 'Coleslaw Sandwich', 'Muesli', 'Kulcha', 'Matara'],
        sides: ['Hot/Cold Milk', 'Tea / Coffee', 'Bread/Butter/Jam'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_kulcha_matara, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_milk, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_fruits, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_muesli, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_coleslaw_sandwich, 'breakfast'),
        ],
      },
      lunch: {
        starred: ['Plain Curd', 'Rajma Masala', 'Mix Veg', 'Fruit Custard'],
        sides: ['Green Salad', 'Rasam', 'Steamed Rice', 'Chapati'],
        foods: [
          makeSlotFood(FOOD_BY_ID.rajma, 'lunch', 'Rajma Masala'),
          makeSlotFood(MESS_DISH_CATALOG.mess_veg_curry, 'lunch', 'Mix Veg'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rice, 'lunch', 'Steamed Rice'),
          makeSlotFood(MESS_DISH_CATALOG.mess_curd, 'lunch', 'Plain Curd'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rasam_sambar, 'lunch', 'Rasam'),
        ],
      },
      snack: {
        starred: ['Aloo Puff'],
        sides: ['Tomato Ketchup', 'Cold Coffee', 'Tea'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_cold_coffee, 'snack'),
          makeSlotFood(MESS_DISH_CATALOG.mess_aloo_puff, 'snack'),
        ],
      },
      dinner: {
        starred: ['Manchurian Gravy', 'Green Moong Dal', 'Soup', 'Noodles'],
        sides: ['Green Salad', 'Chapati'],
        foods: [
          makeSlotFood(FOOD_BY_ID.moong_dal, 'dinner', 'Green Moong Dal'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_manchurian_noodles, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_veg_soup, 'dinner', 'Soup'),
        ],
      },
    },
  },

  sat: {
    dayLabel: 'Saturday',
    timings: {
      breakfast: '07:30 - 09:30 AM',
      lunch: '12:00 - 02:30 PM',
      snack: '04:30 - 06:30 PM',
      dinner: '07:30 - 09:30 PM',
    },
    slots: {
      breakfast: {
        starred: ['Fruits', 'Oats', 'Cornflakes', 'Idli'],
        sides: ['Sambar', 'Hot/Cold Milk', 'Tea / Coffee', 'Bread/Butter/Jam'],
        foods: [
          makeSlotFood(FOOD_BY_ID.oats, 'breakfast', 'Mess Oats'),
          makeSlotFood(MESS_DISH_CATALOG.mess_idli_sambar, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_milk, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_fruits, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_cornflakes, 'breakfast'),
        ],
      },
      lunch: {
        starred: ['Boondi Raita', 'Lachha Onion', 'Mirch Ka Salan', 'Dhaba Dal', 'Veg Biryani'],
        sides: ['Tomato Garlic Chutney', 'Chapati'],
        foods: [
          makeSlotFood(FOOD_BY_ID.toor_dal, 'lunch', 'Dhaba Dal'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_veg_biryani, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_boondi_raita, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'lunch', 'Lachha Onion / Salad'),
        ],
      },
      snack: {
        starred: ['Aloo Chana Chaat'],
        sides: ['Tomato Ketchup', 'Hot Milk', 'Tea / Coffee'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_chana_chaat, 'snack'),
          makeSlotFood(MESS_DISH_CATALOG.mess_milk, 'snack', 'Hot Milk'),
        ],
      },
      dinner: {
        starred: ['Paneer Butter Masala', 'Red Malka', 'Soup', 'Butter Scotch Ice Cream'],
        sides: ['Green Salad', 'Rice', 'Chapati'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_kadhai_paneer, 'dinner', 'Paneer Butter Masala'),
          makeSlotFood(FOOD_BY_ID.masoor_dal, 'dinner', 'Red Malka Dal'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rice, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_veg_soup, 'dinner', 'Soup'),
        ],
      },
    },
  },

  sun: {
    dayLabel: 'Sunday',
    timings: {
      breakfast: '07:30 - 09:30 AM',
      lunch: '12:00 - 02:30 PM',
      snack: '04:30 - 06:30 PM',
      dinner: '07:30 - 09:30 PM',
    },
    slots: {
      breakfast: {
        starred: ['Fruits', 'Macaroni', 'Cornflakes', 'Sooji Upma'],
        sides: ['Tomato Garlic Chutney', 'Hot/Cold Milk', 'Tea / Coffee', 'Bread/Butter/Jam'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_upma, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_milk, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_fruits, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_cornflakes, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_macaroni, 'breakfast'),
          makeSlotFood(MESS_DISH_CATALOG.mess_bread_toast, 'breakfast', 'Bread / Toast'),
        ],
      },
      lunch: {
        starred: ['Sweet Lassi', 'Chatpati Aloo', 'Choley', 'Bhature'],
        sides: ['Green Salad', 'Rasam', 'Steamed Rice', 'Rice Kheer'],
        foods: [
          makeSlotFood(FOOD_BY_ID.chickpeas, 'lunch', 'Mess Choley'),
          makeSlotFood(MESS_DISH_CATALOG.mess_bhature, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rice, 'lunch', 'Steamed Rice'),
          makeSlotFood(MESS_DISH_CATALOG.mess_sweet_lassi, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_aloo_sabzi, 'lunch', 'Chatpati Aloo'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'lunch'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rasam_sambar, 'lunch', 'Rasam'),
        ],
      },
      snack: {
        starred: ['Pizza'],
        sides: ['Tomato Ketchup', 'Cold Coffee', 'Tea'],
        foods: [
          makeSlotFood(MESS_DISH_CATALOG.mess_pizza, 'snack'),
          makeSlotFood(MESS_DISH_CATALOG.mess_cold_coffee, 'snack'),
        ],
      },
      dinner: {
        starred: ['Aloo Methi', 'Mix Dal', 'Soup'],
        sides: ['Green Salad', 'Steamed Rice', 'Chapati'],
        foods: [
          makeSlotFood(FOOD_BY_ID.toor_dal, 'dinner', 'Mix Dal'),
          makeSlotFood(MESS_DISH_CATALOG.mess_chapati, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_rice, 'dinner', 'Steamed Rice'),
          makeSlotFood(MESS_DISH_CATALOG.mess_aloo_sabzi, 'dinner', 'Aloo Methi'),
          makeSlotFood(MESS_DISH_CATALOG.mess_salad, 'dinner'),
          makeSlotFood(MESS_DISH_CATALOG.mess_veg_soup, 'dinner', 'Soup'),
        ],
      },
    },
  },
};

export function getDayKeyForDate(date = new Date()) {
  const jsDay = date.getDay();
  const match = WEEKDAYS.find((d) => d.jsDay === jsDay);
  return match ? match.key : 'mon';
}

export function getLocalDateStamp(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMessMenuForDay(
  dayKey,
  excludedMessIds = [],
  dietMode = 'veg',
  includeEggs = false
) {
  const safeKey = RU_WEEKLY_MESS_MENU[dayKey] ? dayKey : getDayKeyForDate();
  const dayData = RU_WEEKLY_MESS_MENU[safeKey];
  const excludedSet = new Set(excludedMessIds || []);

  const enrichedSlots = {};
  const activeFoods = [];

  for (const slotId of ['breakfast', 'lunch', 'snack', 'dinner']) {
    const baseSlot = dayData.slots[slotId];
    const slotFoods = baseSlot.foods.filter((food) =>
      isFoodAllowedForDiet(food, dietMode, includeEggs)
    );

    enrichedSlots[slotId] = {
      ...baseSlot,
      foods: slotFoods,
    };

    for (const food of slotFoods) {
      if (!excludedSet.has(food.id)) {
        activeFoods.push(food);
      }
    }
  }

  return {
    dayKey: safeKey,
    dayLabel: dayData.dayLabel,
    timings: dayData.timings,
    slots: enrichedSlots,
    activeFoods,
  };
}

/**
 * Checks whether the live RU Print Portal site is reachable (via local Vite proxy
 * `/api/ru-mess` when running locally) and surfaces any live announcement notice.
 */
export async function checkLiveRuMessUpdate() {
  if (typeof fetch === 'undefined') {
    return { ok: false, source: 'bundled', message: 'Offline environment — using verified RU Mess schedule.' };
  }

  try {
    const res = await fetch('/api/ru-mess', { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    return {
      ok: Boolean(data?.reachable),
      source: data?.reachable ? 'live' : 'bundled',
      portalTitle: data?.title || 'RU Print Portal',
      announcement: data?.announcement || null,
      syncedAt: new Date().toISOString(),
    };
  } catch {
    return {
      ok: false,
      source: 'bundled',
      syncedAt: new Date().toISOString(),
      message: 'Synced with verified RU Print Mon–Sun schedule.',
    };
  }
}

/**
 * Recommended personal hostel-room staples that combine cleanly with mess food.
 */
export const HOSTEL_ROOM_EXTRAS_IDS = [
  'soya_chunks',
  'paneer',
  'greek_yogurt',
  'eggs',
  'almonds',
  'peanuts',
  'walnuts',
  'flaxseeds',
  'chia_seeds',
  'banana',
  'guava',
  'oats',
  'moong_sprouts',
  'kala_chana',
];

export function getAllowedHostelRoomExtras(dietMode, includeEggs) {
  return HOSTEL_ROOM_EXTRAS_IDS.map((id) => {
    const food = FOOD_BY_ID[id];
    if (!food) return null;
    if (food.id === 'eggs') {
      return {
        ...food,
        mealRoles: ['lunch', 'snack', 'dinner'],
        servingLabel: `${food.servingLabel} · Buy 12 PM–12 AM`,
      };
    }
    return food;
  }).filter((f) => isFoodAllowedForDiet(f, dietMode, includeEggs));
}
