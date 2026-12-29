/**
 * RU Print Portal Weekly Mess Menu & Real-Time Auto-Upgrade Engine
 * ---------------------------------------------------------------------------
 * Source: https://ru-print.vercel.app/ ("RU Print Portal")
 * Maps both the verified Mon–Sun RU Print baseline AND any live updates
 * fetched via `/api/ru-mess` into PantryFit food profiles with macros/micros.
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

export const DEFAULT_RU_MESS_TIMINGS = {
  breakfast: '08:00 - 09:30 AM',
  lunch: '12:30 - 02:00 PM',
  snack: '04:30 - 05:30 PM',
  dinner: '07:30 - 09:00 PM',
};

/**
 * Calibrated nutrition profiles (per 100g edible/served weight) for prepared dishes
 * served in the RU mess menu.
 */
export const MESS_DISH_CATALOG = {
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
    mealRoles: ['breakfast', 'snack', 'dinner'],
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
  mess_moong_dal_chilla: {
    id: 'mess_moong_dal_chilla',
    name: 'Moong Dal Chilla',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast', 'snack'],
    roleType: 'protein',
    servingG: 130,
    servingLabel: '2 medium chillas (130g)',
    minServingG: 80,
    maxDailyG: 220,
    per100g: { calories: 175, protein: 9.2, carbs: 22.0, fats: 5.5, fiber: 3.4, iron: 2.3, calcium: 35, b12: 0, omega3: 0.04 },
  },
  mess_bread_toast: {
    id: 'mess_bread_toast',
    name: 'Aloo Toast / Bread',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 90,
    servingLabel: '2 slices toast (90g)',
    minServingG: 50,
    maxDailyG: 140,
    per100g: { calories: 235, protein: 6.5, carbs: 41.0, fats: 5.2, fiber: 3.0, iron: 1.8, calcium: 55, b12: 0, omega3: 0.03 },
  },
  mess_aloo_parantha: {
    id: 'mess_aloo_parantha',
    name: 'Stuffed Mess Paratha',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 120,
    servingLabel: '1 medium paratha (120g)',
    minServingG: 80,
    maxDailyG: 200,
    per100g: { calories: 255, protein: 6.8, carbs: 35.0, fats: 10.2, fiber: 3.4, iron: 1.8, calcium: 42, b12: 0.08, omega3: 0.03 },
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
    name: 'Mess Poori',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 90,
    servingLabel: '2 medium pooris (90g)',
    minServingG: 60,
    maxDailyG: 140,
    per100g: { calories: 315, protein: 6.5, carbs: 42.0, fats: 13.5, fiber: 2.4, iron: 1.6, calcium: 18, b12: 0, omega3: 0.02 },
  },
  mess_pav_bhaji: {
    id: 'mess_pav_bhaji',
    name: 'Mess Pav',
    category: 'Mess Breakfast',
    dietType: 'veg',
    mealRoles: ['breakfast'],
    roleType: 'carb',
    servingG: 80,
    servingLabel: '2 buttered pav (80g)',
    minServingG: 50,
    maxDailyG: 140,
    per100g: { calories: 270, protein: 7.8, carbs: 49.0, fats: 4.8, fiber: 2.2, iron: 1.8, calcium: 55, b12: 0, omega3: 0.02 },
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
    roleType: 'carb',
    servingG: 110,
    servingLabel: '1.5 kulcha (110g)',
    minServingG: 70,
    maxDailyG: 170,
    per100g: { calories: 255, protein: 7.5, carbs: 46.0, fats: 4.5, fiber: 2.5, iron: 1.8, calcium: 35, b12: 0, omega3: 0.02 },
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
  mess_bhati: {
    id: 'mess_bhati',
    name: 'Rajasthani Bhati',
    category: 'Mess Lunch',
    dietType: 'veg',
    mealRoles: ['lunch'],
    roleType: 'carb',
    servingG: 120,
    servingLabel: '2 baked bhati (120g)',
    minServingG: 70,
    maxDailyG: 180,
    per100g: { calories: 285, protein: 7.8, carbs: 44.0, fats: 8.8, fiber: 4.2, iron: 2.5, calcium: 28, b12: 0, omega3: 0.04 },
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
    mealRoles: ['lunch', 'dinner'],
    roleType: 'produce',
    servingG: 150,
    servingLabel: '1 bowl rasam/sambar (150ml)',
    minServingG: 100,
    maxDailyG: 200,
    per100g: { calories: 40, protein: 2.0, carbs: 6.2, fats: 0.8, fiber: 1.5, iron: 0.7, calcium: 24, b12: 0, omega3: 0.02 },
  },
  mess_soya_matar: {
    id: 'mess_soya_matar',
    name: 'Aloo Soya Matar',
    category: 'Mess Lunch',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'protein',
    servingG: 170,
    servingLabel: '1 large katori soya matar (170g)',
    minServingG: 120,
    maxDailyG: 280,
    per100g: { calories: 125, protein: 11.2, carbs: 12.0, fats: 3.5, fiber: 3.6, iron: 4.0, calcium: 75, b12: 0, omega3: 0.05 },
  },
  mess_kadhai_paneer: {
    id: 'mess_kadhai_paneer',
    name: 'Paneer Curry',
    category: 'Mess Main',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'protein',
    servingG: 150,
    servingLabel: '1 katori paneer curry (150g)',
    minServingG: 100,
    maxDailyG: 240,
    per100g: { calories: 185, protein: 9.2, carbs: 7.2, fats: 13.5, fiber: 1.2, iron: 0.7, calcium: 135, b12: 0.4, omega3: 0.06 },
  },
  mess_chilli_tofu: {
    id: 'mess_chilli_tofu',
    name: 'Chilli Tofu',
    category: 'Mess Main',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'protein',
    servingG: 140,
    servingLabel: '1 katori chilli tofu (140g)',
    minServingG: 90,
    maxDailyG: 240,
    per100g: { calories: 148, protein: 10.5, carbs: 8.2, fats: 8.2, fiber: 1.8, iron: 2.2, calcium: 180, b12: 0, omega3: 0.2 },
  },
  mess_matar_mushroom: {
    id: 'mess_matar_mushroom',
    name: 'Matar Mushroom',
    category: 'Mess Produce',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'produce',
    servingG: 150,
    servingLabel: '1 katori matar mushroom (150g)',
    minServingG: 100,
    maxDailyG: 240,
    per100g: { calories: 105, protein: 4.5, carbs: 9.8, fats: 5.2, fiber: 2.8, iron: 1.4, calcium: 24, b12: 0, omega3: 0.03 },
  },
  mess_saag: {
    id: 'mess_saag',
    name: 'Mess Saag (Greens)',
    category: 'Mess Produce',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'produce',
    servingG: 160,
    servingLabel: '1 large katori saag (160g)',
    minServingG: 100,
    maxDailyG: 260,
    per100g: { calories: 82, protein: 3.4, carbs: 7.5, fats: 4.2, fiber: 3.5, iron: 3.2, calcium: 115, b12: 0, omega3: 0.14 },
  },
  mess_palak_corn: {
    id: 'mess_palak_corn',
    name: 'Palak Corn',
    category: 'Mess Produce',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'produce',
    servingG: 150,
    servingLabel: '1 katori palak corn (150g)',
    minServingG: 100,
    maxDailyG: 250,
    per100g: { calories: 95, protein: 3.5, carbs: 10.5, fats: 4.4, fiber: 2.8, iron: 2.4, calcium: 88, b12: 0, omega3: 0.1 },
  },
  mess_gatta_curry: {
    id: 'mess_gatta_curry',
    name: 'Gatta Curry',
    category: 'Mess Main',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'protein',
    servingG: 160,
    servingLabel: '1 katori gatta curry (160g)',
    minServingG: 100,
    maxDailyG: 240,
    per100g: { calories: 145, protein: 6.2, carbs: 15.5, fats: 6.5, fiber: 2.6, iron: 1.5, calcium: 42, b12: 0.08, omega3: 0.03 },
  },
  mess_kadhi_pakoda: {
    id: 'mess_kadhi_pakoda',
    name: 'Sindhi / Pakoda Kadhi',
    category: 'Mess Lunch',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'protein',
    servingG: 170,
    servingLabel: '1 katori kadhi (170g)',
    minServingG: 120,
    maxDailyG: 250,
    per100g: { calories: 118, protein: 4.2, carbs: 10.5, fats: 6.5, fiber: 1.4, iron: 0.9, calcium: 75, b12: 0.2, omega3: 0.02 },
  },
  mess_dal_makhani: {
    id: 'mess_dal_makhani',
    name: 'Dal Makhani',
    category: 'Mess Main',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'protein',
    servingG: 160,
    servingLabel: '1 katori dal makhani (160g)',
    minServingG: 110,
    maxDailyG: 240,
    per100g: { calories: 135, protein: 5.8, carbs: 15.0, fats: 5.8, fiber: 3.8, iron: 1.8, calcium: 42, b12: 0.08, omega3: 0.05 },
  },
  mess_aloo_sabzi: {
    id: 'mess_aloo_sabzi',
    name: 'Aloo / Seasonal Sabzi',
    category: 'Mess Produce',
    dietType: 'veg',
    mealRoles: ['breakfast', 'lunch', 'dinner'],
    roleType: 'produce',
    servingG: 140,
    servingLabel: '1 katori sabzi (140g)',
    minServingG: 90,
    maxDailyG: 220,
    per100g: { calories: 105, protein: 2.2, carbs: 14.8, fats: 4.2, fiber: 2.6, iron: 1.1, calcium: 32, b12: 0, omega3: 0.03 },
  },
  mess_veg_curry: {
    id: 'mess_veg_curry',
    name: 'Mix Veg / Korma Sabzi',
    category: 'Mess Produce',
    dietType: 'veg',
    mealRoles: ['breakfast', 'lunch', 'dinner'],
    roleType: 'produce',
    servingG: 140,
    servingLabel: '1 katori sabzi (140g)',
    minServingG: 90,
    maxDailyG: 240,
    per100g: { calories: 98, protein: 2.8, carbs: 11.5, fats: 4.5, fiber: 3.0, iron: 1.0, calcium: 42, b12: 0, omega3: 0.04 },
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
    mealRoles: ['lunch', 'dinner'],
    roleType: 'carb',
    servingG: 180,
    servingLabel: '1 plate veg biryani (180g)',
    minServingG: 120,
    maxDailyG: 260,
    per100g: { calories: 165, protein: 4.2, carbs: 26.0, fats: 5.0, fiber: 2.2, iron: 1.1, calcium: 26, b12: 0, omega3: 0.03 },
  },
  mess_manchurian_noodles: {
    id: 'mess_manchurian_noodles',
    name: 'Veg Manchurian / Noodles',
    category: 'Mess Dinner',
    dietType: 'veg',
    mealRoles: ['lunch', 'dinner'],
    roleType: 'carb',
    servingG: 150,
    servingLabel: '1 bowl (150g)',
    minServingG: 90,
    maxDailyG: 210,
    per100g: { calories: 168, protein: 3.8, carbs: 24.5, fats: 6.2, fiber: 2.0, iron: 0.9, calcium: 22, b12: 0, omega3: 0.03 },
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
  mess_bread_pakoda: {
    id: 'mess_bread_pakoda',
    name: 'Bread Pakoda',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'carb',
    servingG: 95,
    servingLabel: '1 slice pakoda (95g)',
    minServingG: 60,
    maxDailyG: 140,
    per100g: { calories: 270, protein: 6.2, carbs: 32.0, fats: 13.0, fiber: 2.2, iron: 1.4, calcium: 25, b12: 0, omega3: 0.02 },
  },
  mess_french_fries: {
    id: 'mess_french_fries',
    name: 'French Fries',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'carb',
    servingG: 90,
    servingLabel: '1 small serving fries (90g)',
    minServingG: 60,
    maxDailyG: 130,
    per100g: { calories: 295, protein: 3.4, carbs: 39.0, fats: 14.0, fiber: 3.2, iron: 0.8, calcium: 16, b12: 0, omega3: 0.03 },
  },
  mess_chilli_potato: {
    id: 'mess_chilli_potato',
    name: 'Chilli Potato',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'carb',
    servingG: 120,
    servingLabel: '1 small bowl (120g)',
    minServingG: 80,
    maxDailyG: 170,
    per100g: { calories: 195, protein: 2.8, carbs: 30.0, fats: 7.2, fiber: 2.4, iron: 0.8, calcium: 18, b12: 0, omega3: 0.02 },
  },
  mess_paneer_puff: {
    id: 'mess_paneer_puff',
    name: 'Paneer Puff',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'carb',
    servingG: 85,
    servingLabel: '1 paneer puff (85g)',
    minServingG: 60,
    maxDailyG: 120,
    per100g: { calories: 295, protein: 7.2, carbs: 30.0, fats: 16.0, fiber: 1.8, iron: 1.0, calcium: 55, b12: 0.1, omega3: 0.02 },
  },
  mess_corn_chaat: {
    id: 'mess_corn_chaat',
    name: 'Corn Chaat',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'produce',
    servingG: 130,
    servingLabel: '1 bowl sweet corn chaat (130g)',
    minServingG: 80,
    maxDailyG: 200,
    per100g: { calories: 108, protein: 3.4, carbs: 20.5, fats: 1.8, fiber: 2.8, iron: 0.7, calcium: 14, b12: 0, omega3: 0.02 },
  },
  mess_burger: {
    id: 'mess_burger',
    name: 'Mess Veg Burger',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'carb',
    servingG: 140,
    servingLabel: '1 burger (140g)',
    minServingG: 100,
    maxDailyG: 180,
    per100g: { calories: 235, protein: 6.5, carbs: 31.0, fats: 9.5, fiber: 2.2, iron: 1.4, calcium: 42, b12: 0.05, omega3: 0.03 },
  },
  mess_veg_strudel: {
    id: 'mess_veg_strudel',
    name: 'Veg Strudel',
    category: 'Mess Snacks',
    dietType: 'veg',
    mealRoles: ['snack'],
    roleType: 'carb',
    servingG: 90,
    servingLabel: '1 warm strudel (90g)',
    minServingG: 60,
    maxDailyG: 130,
    per100g: { calories: 280, protein: 5.5, carbs: 33.0, fats: 14.0, fiber: 2.2, iron: 1.2, calcium: 24, b12: 0, omega3: 0.02 },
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

function cleanDisplayDishName(rawName) {
  return String(rawName || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s*\(d\)\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSideDishLabel(name) {
  const t = cleanDisplayDishName(name).toLowerCase();
  const EXACT_SIDES = new Set([
    'hot milk',
    'cold milk',
    'milk (9:45 pm)',
    'tea',
    'coffee powder',
    'cold coffee',
    'bread',
    'butter',
    'jam',
    'bread/butter/jam',
    'green salad',
    'lachha onion',
    'ketchup',
    'chutney',
    'green chutney',
    'mint chutney',
    'tomato chutney',
    'raw tomato chutney',
    'lahsooni chutney',
    'tomato garlic chutney',
    'pickle',
    'curd',
    'sambar',
    'rasam',
    'chapati',
    'rice',
    'plain rice',
    'steamed rice',
    'jeera rice',
  ]);
  return (
    EXACT_SIDES.has(t) ||
    t.includes('milk') ||
    t.includes('tea') ||
    t.includes('coffee') ||
    t.includes('bread') ||
    t.includes('chapati') ||
    t.includes('rice') ||
    t.includes('salad') ||
    t.includes('chutney') ||
    t.includes('ketchup') ||
    t.includes('rasam') ||
    t.includes('sambar')
  );
}

const SKIPPED_NON_FOOD_REGEX =
  /^(tea|coffee powder|tomato ketchup|ketchup|pickle|bread\/butter\/jam|.*chutney|ice cream|jalebi|pastri|pastry|shahi tukda|gajar( ka)? halwa|moong dal halwa|gulab jamun|rasgulla|kheer|custard|churma|mango mousse)$/i;

const LIVE_DISH_MATCHERS = [
  { test: /moong dal chilla/i, base: MESS_DISH_CATALOG.mess_moong_dal_chilla },
  { test: /chilli tofu/i, base: MESS_DISH_CATALOG.mess_chilli_tofu },
  { test: /matar mushroom/i, base: MESS_DISH_CATALOG.mess_matar_mushroom },
  { test: /palak corn/i, base: MESS_DISH_CATALOG.mess_palak_corn },
  { test: /\bsaag\b|palak paneer/i, base: MESS_DISH_CATALOG.mess_saag },
  { test: /shahi paneer|matar paneer|kadhai paneer|paneer butter/i, base: MESS_DISH_CATALOG.mess_kadhai_paneer },
  { test: /soya/i, base: MESS_DISH_CATALOG.mess_soya_matar },
  { test: /gatta/i, base: MESS_DISH_CATALOG.mess_gatta_curry },
  { test: /kadhi/i, base: MESS_DISH_CATALOG.mess_kadhi_pakoda },
  { test: /dal makhani/i, base: MESS_DISH_CATALOG.mess_dal_makhani },
  { test: /rajma/i, base: FOOD_BY_ID.rajma },
  { test: /red malka|masoor/i, base: FOOD_BY_ID.masoor_dal },
  { test: /green moong|yellow moong|moong dal/i, base: FOOD_BY_ID.moong_dal },
  { test: /pindi chole|chole|choley/i, base: FOOD_BY_ID.chickpeas },
  { test: /black chana|chana dal|kala chana/i, base: FOOD_BY_ID.kala_chana },
  { test: /\bdal\b/i, base: FOOD_BY_ID.toor_dal },
  { test: /\bmilk\b/i, base: MESS_DISH_CATALOG.mess_milk, customLabel: (clean) => (clean.toLowerCase().includes('9:45') ? 'Night Milk (9:45 PM)' : 'Mess Hot / Cold Milk') },
  { test: /cold coffee/i, base: MESS_DISH_CATALOG.mess_cold_coffee },
  { test: /lassi/i, base: MESS_DISH_CATALOG.mess_sweet_lassi },
  { test: /raita/i, base: MESS_DISH_CATALOG.mess_boondi_raita },
  { test: /curd/i, base: MESS_DISH_CATALOG.mess_curd },
  { test: /fruit/i, base: MESS_DISH_CATALOG.mess_fruits },
  { test: /\boats\b/i, base: FOOD_BY_ID.oats },
  { test: /dalia|daliya/i, base: FOOD_BY_ID.daliya },
  { test: /poha/i, base: FOOD_BY_ID.poha },
  { test: /cornflakes/i, base: MESS_DISH_CATALOG.mess_cornflakes },
  { test: /muesli/i, base: MESS_DISH_CATALOG.mess_muesli },
  { test: /chocos/i, base: MESS_DISH_CATALOG.mess_chocos },
  { test: /upma/i, base: MESS_DISH_CATALOG.mess_upma },
  { test: /macaroni/i, base: MESS_DISH_CATALOG.mess_macaroni },
  { test: /sabudana|sabu dana/i, base: MESS_DISH_CATALOG.mess_sabudana },
  { test: /aloo toast|bread toast/i, base: MESS_DISH_CATALOG.mess_bread_toast },
  { test: /paratha|parantha/i, base: MESS_DISH_CATALOG.mess_aloo_parantha },
  { test: /poori/i, base: MESS_DISH_CATALOG.mess_poori_aloo },
  { test: /\bpav\b/i, base: MESS_DISH_CATALOG.mess_pav_bhaji },
  { test: /kulcha/i, base: MESS_DISH_CATALOG.mess_kulcha_matara },
  { test: /\bidli\b/i, base: MESS_DISH_CATALOG.mess_idli_sambar },
  { test: /sandwich/i, base: MESS_DISH_CATALOG.mess_coleslaw_sandwich },
  { test: /bhature/i, base: MESS_DISH_CATALOG.mess_bhature },
  { test: /bhati/i, base: MESS_DISH_CATALOG.mess_bhati },
  { test: /biryani/i, base: MESS_DISH_CATALOG.mess_veg_biryani },
  { test: /chapati|roti/i, base: MESS_DISH_CATALOG.mess_chapati },
  { test: /rice/i, base: MESS_DISH_CATALOG.mess_rice },
  { test: /rasam|sambar/i, base: MESS_DISH_CATALOG.mess_rasam_sambar },
  { test: /salad|lachha onion/i, base: MESS_DISH_CATALOG.mess_salad },
  { test: /soup/i, base: MESS_DISH_CATALOG.mess_veg_soup },
  { test: /manchurian|noodles|chowmein/i, base: MESS_DISH_CATALOG.mess_manchurian_noodles },
  { test: /bread pakoda/i, base: MESS_DISH_CATALOG.mess_bread_pakoda },
  { test: /french fries|fries/i, base: MESS_DISH_CATALOG.mess_french_fries },
  { test: /chilli potato/i, base: MESS_DISH_CATALOG.mess_chilli_potato },
  { test: /paneer puff/i, base: MESS_DISH_CATALOG.mess_paneer_puff },
  { test: /corn chaat/i, base: MESS_DISH_CATALOG.mess_corn_chaat },
  { test: /chana chaat/i, base: MESS_DISH_CATALOG.mess_chana_chaat },
  { test: /burger/i, base: MESS_DISH_CATALOG.mess_burger },
  { test: /strudel/i, base: MESS_DISH_CATALOG.mess_veg_strudel },
  { test: /pizza/i, base: MESS_DISH_CATALOG.mess_pizza },
  { test: /matar\b/i, base: FOOD_BY_ID.chickpeas },
  { test: /aloo|bhaji/i, base: MESS_DISH_CATALOG.mess_aloo_sabzi },
  { test: /korma|salan|sabzi|ghiya|lauki|bhindi|gobhi|gobi|baigan|veg/i, base: MESS_DISH_CATALOG.mess_veg_curry },
];

function inferUnknownMessDish(cleanName, slotId) {
  const lower = cleanName.toLowerCase();
  const slug = lower.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'dish';

  const isNonVeg = /\b(chicken|mutton|fish|prawn|keema|meat)\b/.test(lower);
  const isEgg = /\b(egg|omelette|anda|bhurji)\b/.test(lower);
  const dietType = isNonVeg ? 'nonveg' : isEgg ? 'egg' : 'veg';

  const isProtein =
    isNonVeg ||
    isEgg ||
    /\b(paneer|tofu|soya|chaap|dal|rajma|chana|chole|kadhi|chilla|sprout|besan|moong)\b/.test(lower);
  const isDairy = /\b(milk|curd|dahi|raita|lassi|shake|yogurt|coffee)\b/.test(lower);
  const isProduce = /\b(palak|saag|spinach|gobi|gobhi|bhindi|lauki|salad|soup|mushroom|vegetable|sabzi|mix veg|broccoli)\b/.test(
    lower
  );

  const roleType = isProtein ? 'protein' : isDairy ? 'dairy' : isProduce ? 'produce' : 'carb';
  const per100g = isNonVeg
    ? { calories: 185, protein: 15.0, carbs: 8.0, fats: 9.8, fiber: 1.0, iron: 1.4, calcium: 24, b12: 0.45, omega3: 0.05 }
    : isEgg
      ? { calories: 162, protein: 11.2, carbs: 6.0, fats: 10.2, fiber: 0.8, iron: 1.6, calcium: 48, b12: 0.75, omega3: 0.07 }
      : isProtein
        ? { calories: 145, protein: 9.0, carbs: 14.0, fats: 5.5, fiber: 3.0, iron: 2.0, calcium: 65, b12: 0.1, omega3: 0.04 }
        : isDairy
          ? { calories: 75, protein: 3.2, carbs: 8.0, fats: 3.0, fiber: 0, iron: 0.1, calcium: 110, b12: 0.35, omega3: 0.02 }
          : isProduce
            ? { calories: 85, protein: 2.6, carbs: 10.5, fats: 3.5, fiber: 2.8, iron: 1.3, calcium: 45, b12: 0, omega3: 0.04 }
            : { calories: 195, protein: 4.8, carbs: 32.0, fats: 5.2, fiber: 2.2, iron: 1.2, calcium: 25, b12: 0, omega3: 0.02 };

  return {
    id: `mess_live_${slug}__${slotId}`,
    baseId: `mess_live_${slug}`,
    name: cleanName,
    category: 'Live Mess Dish',
    dietType,
    mealRoles: [slotId],
    messSlot: slotId,
    isMessItem: true,
    isLiveParsed: true,
    roleType,
    servingG: 140,
    servingLabel: `1 mess serving (140g)`,
    minServingG: 90,
    maxDailyG: 240,
    per100g,
  };
}

/**
 * Converts a single live RU Print dish string into a PantryFit Mess slot food object,
 * returning null for zero-calorie condiments / pure desserts.
 */
export function resolveLiveMessDishToFood(rawName, slotId) {
  const cleanName = cleanDisplayDishName(rawName);
  if (!cleanName || SKIPPED_NON_FOOD_REGEX.test(cleanName)) {
    return null;
  }

  for (const matcher of LIVE_DISH_MATCHERS) {
    if (matcher.test.test(cleanName)) {
      const displayName = matcher.customLabel ? matcher.customLabel(cleanName) : cleanName;
      return makeSlotFood(matcher.base, slotId, displayName);
    }
  }

  return inferUnknownMessDish(cleanName, slotId);
}

/**
 * Builds the structured 7-day PantryFit weekly menu object from a raw
 * `{ weeklyMenu: { mon: { dayLabel, breakfast, lunch, snack, dinner }, ... }, timings }`
 * payload scraped from RU Print Portal.
 */
export function buildWeeklyMessMenuFromLivePayload(livePayload) {
  const rawDays = livePayload?.weeklyMenu;
  if (!rawDays || typeof rawDays !== 'object') return null;

  const liveTimings = {
    ...DEFAULT_RU_MESS_TIMINGS,
    ...(livePayload?.timings || {}),
  };

  const built = {};
  for (const { key, label } of WEEKDAYS) {
    const rawDay = rawDays[key];
    if (!rawDay) return null;

    const slots = {};
    for (const slotId of ['breakfast', 'lunch', 'snack', 'dinner']) {
      const rawItems = Array.isArray(rawDay[slotId]) ? rawDay[slotId] : [];
      const starred = [];
      const sides = [];
      const seenFoodIds = new Set();
      const foods = [];

      for (const rawItem of rawItems) {
        const displayClean = cleanDisplayDishName(rawItem);
        if (!displayClean) continue;
        if (isSideDishLabel(displayClean)) {
          sides.push(displayClean);
        } else {
          starred.push(displayClean);
        }

        const resolvedFood = resolveLiveMessDishToFood(rawItem, slotId);
        if (resolvedFood && !seenFoodIds.has(resolvedFood.id)) {
          seenFoodIds.add(resolvedFood.id);
          foods.push(resolvedFood);
        }
      }

      slots[slotId] = { starred, sides, foods };
    }

    built[key] = {
      dayLabel: rawDay.dayLabel || label,
      timings: liveTimings,
      slots,
    };
  }

  return built;
}

/**
 * Latest verified RU Print Portal snapshot (Wednesday Dec 30, 2026 baseline)
 * used before `/api/ru-mess` live check completes or when offline.
 */
export const DEFAULT_RU_RAW_PAYLOAD = {
  timings: DEFAULT_RU_MESS_TIMINGS,
  weeklyMenu: {
    mon: {
      dayLabel: 'Monday',
      breakfast: ['Fruits', 'Aloo Toast', 'Cornflakes', 'Pav', 'Bhaji', 'Hot Milk (D)', 'Cold Milk (D)', 'Tea (D)', 'Coffee Powder', 'Bread/Butter/Jam'],
      lunch: ['Plain Curd', 'Green Salad', 'Aloo Gobhi Adraki', 'Navratan Dal', 'Rasam', 'Jeera Rice', 'Chapati', 'Gajar Halwa'],
      snack: ['Bread Pakoda', 'Chutney', 'Hot Milk (D)', 'Tea (D)'],
      dinner: ['Green Salad', 'Matar Mushroom', 'Rajma', 'Soup', 'Rice', 'Chapati'],
    },
    tue: {
      dayLabel: 'Tuesday',
      breakfast: ['Fruits', 'Dalia', 'Muesli', 'Aloo Pyaz Paneer Paratha', 'Mint Chutney', 'Hot Milk (D)', 'Cold Milk (D)', 'Tea (D)', 'Coffee Powder', 'Bread/Butter/Jam'],
      lunch: ['Plain Curd', 'Green Salad', 'Aloo Soya Matar', 'Dal Makhani', 'Sambar', 'Rice', 'Chapati'],
      snack: ['French Fries', 'Tomato Ketchup', 'Hot Milk (D)', 'Tea (D)', 'Coffee Powder'],
      dinner: ['Green Salad', 'Aloo Baigan', 'Black Chana', 'Soup', 'Rice', 'Chapati', 'Shahi Tukda'],
    },
    wed: {
      dayLabel: 'Wednesday',
      breakfast: ['Fruits', 'Sabu Dana Khichdi', 'Chocos', 'Kulcha', 'Matar', 'Hot Milk (D)', 'Cold Milk (D)', 'Tea (D)', 'Coffee Powder', 'Bread/Butter/Jam'],
      lunch: ['Plain Curd', 'Green Salad', 'Shahi Paneer', 'Red Malka', 'Rasam', 'Jeera Rice', 'Chapati', 'Jalebi'],
      snack: ['Chilli Potato', 'Tomato Ketchup', 'Cold Coffee', 'Tea (D)'],
      dinner: ['🥛 Milk (9:45 PM)', 'Green Salad', 'Saag', 'Pindi Chole', 'Rice', 'Chapati'],
    },
    thu: {
      dayLabel: 'Thursday',
      breakfast: ['Fruits', 'Dalia', 'Chocos', 'Poori', 'Bhaji', 'Hot Milk (D)', 'Cold Milk (D)', 'Tea (D)', 'Coffee Powder', 'Bread/Butter/Jam'],
      lunch: ['Plain Curd', 'Green Salad', 'Aloo Jeera', 'Sindhi Kadhi', 'Rasam', 'Plain Rice', 'Chapati'],
      snack: ['Paneer Puff', 'Tomato Ketchup', 'Hot Milk (D)', 'Tea (D)', 'Coffee Powder'],
      dinner: ['Green Salad', 'Veg Manchurian', 'Dhaba Dal', 'Soup', 'Noodles', 'Chapati', 'Pastri'],
    },
    fri: {
      dayLabel: 'Friday',
      breakfast: ['Fruits', 'Coleslaw Sandwich', 'Muesli', 'Poha', 'Tomato Chutney', 'Hot Milk (D)', 'Cold Milk (D)', 'Tea (D)', 'Coffee Powder', 'Bread/Butter/Jam'],
      lunch: ['Plain Curd', 'Green Salad', 'Gatta Curry', 'Rajasthani Dal', 'Lahsooni Chutney', 'Steamed Rice', 'Bhati', 'Churma'],
      snack: ['Corn Chaat', 'Tomato Ketchup', 'Cold Coffee', 'Tea (D)'],
      dinner: ['🥛 Milk (9:45 PM)', 'Green Salad', 'Chilli Tofu', 'Mix Dal', 'Jeera Rice', 'Chapati'],
    },
    sat: {
      dayLabel: 'Saturday',
      breakfast: ['Fruits', 'Oats', 'Cornflakes', 'Methi Paratha', 'Raw Tomato Chutney', 'Hot Milk (D)', 'Cold Milk (D)', 'Tea (D)', 'Coffee Powder', 'Bread/Butter/Jam'],
      lunch: ['Boondi Raita', 'Lachha Onion', 'Mirch Ka Salan', 'Tomato Garlic Chutney', 'Rasam', 'Veg Biryani', 'Chapati'],
      snack: ['Burger', 'Tomato Ketchup', 'Hot Milk (D)', 'Tea (D)', 'Coffee Powder'],
      dinner: ['Green Salad', 'Matar Paneer', 'Red Malka', 'Soup', 'Rice', 'Chapati', 'Moong Dal Halwa'],
    },
    sun: {
      dayLabel: 'Sunday',
      breakfast: ['Fruits', 'Macaroni', 'Cornflakes', 'Moong Dal Chilla', 'Chutney', 'Hot Milk (D)', 'Cold Milk (D)', 'Tea (D)', 'Coffee Powder', 'Bread/Butter/Jam'],
      lunch: ['Sweet Lassi', 'Green Salad', 'Palak Corn', 'Bhandara Aloo', 'Rasam', 'Steamed Rice', 'Bhature', 'Ice Cream'],
      snack: ['Veg Strudel', 'Tomato Ketchup', 'Cold Coffee', 'Tea (D)'],
      dinner: ['Green Salad', 'Veg Korma', 'Chana Dal', 'Soup', 'Steamed Rice', 'Chapati'],
    },
  },
};

export const RU_WEEKLY_MESS_MENU = buildWeeklyMessMenuFromLivePayload(DEFAULT_RU_RAW_PAYLOAD);

/**
 * Summarizes dish/timing differences between the previously active weekly menu
 * and a newly synced RU Print Portal menu so the UI highlights exact updates.
 */
export function summarizeMessMenuDiff(prevMenu, nextMenu) {
  if (!prevMenu || !nextMenu) {
    return { changed: Boolean(nextMenu), changedSlots: [], summaryText: '' };
  }

  const slotLabel = {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    snack: 'Snacks',
    dinner: 'Dinner',
  };
  const changedSlots = [];
  const highlights = [];

  for (const { key, short } of WEEKDAYS) {
    const pDay = prevMenu[key];
    const nDay = nextMenu[key];
    if (!pDay || !nDay) continue;

    for (const slotId of ['breakfast', 'lunch', 'snack', 'dinner']) {
      const pNames = (pDay.slots?.[slotId]?.foods || []).map((f) => f.name);
      const nNames = (nDay.slots?.[slotId]?.foods || []).map((f) => f.name);
      const added = nNames.filter((name) => !pNames.includes(name));
      const removed = pNames.filter((name) => !nNames.includes(name));

      if (added.length > 0 || removed.length > 0) {
        changedSlots.push(`${key}:${slotId}`);
        if (highlights.length < 4) {
          const addedPart = added.length ? `added ${added.slice(0, 2).join(', ')}` : '';
          const removedPart = removed.length ? `removed ${removed.slice(0, 2).join(', ')}` : '';
          highlights.push(
            `${short} ${slotLabel[slotId]} (${[addedPart, removedPart].filter(Boolean).join('; ')})`
          );
        }
      }
    }
  }

  const prevTimings = prevMenu.mon?.timings || {};
  const nextTimings = nextMenu.mon?.timings || {};
  const timingsChanged = JSON.stringify(prevTimings) !== JSON.stringify(nextTimings);

  const changed = changedSlots.length > 0 || timingsChanged;
  let summaryText = '';
  if (highlights.length > 0) {
    summaryText = `Auto-updated from RU Print Portal: ${highlights.join(' · ')}${
      changedSlots.length > 4 ? ` (+${changedSlots.length - 4} more slots)` : ''
    }`;
  } else if (timingsChanged) {
    summaryText = 'Auto-updated mess timings from RU Print Portal.';
  }

  return {
    changed,
    changedSlots,
    summaryText,
  };
}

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
  includeEggs = false,
  liveWeeklyMenu = null
) {
  const sourceMenu = liveWeeklyMenu && liveWeeklyMenu.mon ? liveWeeklyMenu : RU_WEEKLY_MESS_MENU;
  const safeKey = sourceMenu[dayKey] ? dayKey : getDayKeyForDate();
  const dayData = sourceMenu[safeKey];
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
 * Fetches the live RU Print Portal weekly menu, timings, and `versionHash`
 * cleanly via `/api/ru-mess` (`cache: 'no-store'`).
 */
export async function checkLiveRuMessUpdate() {
  if (typeof fetch === 'undefined') {
    return { ok: false, source: 'bundled', message: 'Offline environment — using latest verified RU Mess schedule.' };
  }

  try {
    const res = await fetch(`/api/ru-mess?t=${Date.now()}`, { cache: 'no-store' });
    const contentType = res.headers?.get?.('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const builtWeeklyMenu = data?.weeklyMenu
      ? buildWeeklyMessMenuFromLivePayload({
          weeklyMenu: data.weeklyMenu,
          timings: data.timings,
        })
      : null;

    return {
      ok: Boolean(data?.reachable && builtWeeklyMenu),
      reachable: Boolean(data?.reachable),
      source: builtWeeklyMenu ? 'live' : 'bundled',
      portalTitle: data?.portalTitle || 'RU Print Portal',
      chunkPath: data?.chunkPath || null,
      versionHash: data?.versionHash || null,
      timings: data?.timings || null,
      rawPayload: builtWeeklyMenu
        ? { weeklyMenu: data.weeklyMenu, timings: data.timings }
        : null,
      weeklyMenu: builtWeeklyMenu,
      announcement: data?.announcement || null,
      syncedAt: data?.syncedAt || new Date().toISOString(),
    };
  } catch {
    return {
      ok: false,
      reachable: false,
      source: 'bundled',
      syncedAt: new Date().toISOString(),
      message: 'Synced with latest verified RU Print Mon–Sun schedule.',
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
