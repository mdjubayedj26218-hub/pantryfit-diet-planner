import { FOOD_DATABASE, isFoodAllowedForDiet } from '../data/foodDatabase.js';

export const MEAL_SLOTS = [
  {
    id: 'breakfast',
    label: 'Breakfast',
    subtitle: 'Energizing morning foundation',
    calorieShare: 0.25,
    proteinShare: 0.25,
  },
  {
    id: 'lunch',
    label: 'Lunch',
    subtitle: 'Balanced midday staple meal',
    calorieShare: 0.34,
    proteinShare: 0.33,
  },
  {
    id: 'snack',
    label: 'Evening Snack',
    subtitle: 'Satiety & micronutrient bridge',
    calorieShare: 0.13,
    proteinShare: 0.14,
  },
  {
    id: 'dinner',
    label: 'Dinner',
    subtitle: 'Protein-rich recovery meal',
    calorieShare: 0.28,
    proteinShare: 0.28,
  },
];

const NUTRIENT_KEYS = [
  'calories',
  'protein',
  'carbs',
  'fats',
  'fiber',
  'iron',
  'calcium',
  'b12',
  'omega3',
];

export function emptyTotals() {
  return {
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    fiber: 0,
    iron: 0,
    calcium: 0,
    b12: 0,
    omega3: 0,
  };
}

export function scaleFoodNutrients(food, grams) {
  const ratio = Math.max(0, grams) / 100;
  const p = food.per100g;
  return {
    calories: p.calories * ratio,
    protein: p.protein * ratio,
    carbs: p.carbs * ratio,
    fats: p.fats * ratio,
    fiber: (p.fiber || 0) * ratio,
    iron: (p.iron || 0) * ratio,
    calcium: (p.calcium || 0) * ratio,
    b12: (p.b12 || 0) * ratio,
    omega3: (p.omega3 || 0) * ratio,
  };
}

function sumNutrients(items) {
  const total = emptyTotals();
  for (const item of items) {
    for (const k of NUTRIENT_KEYS) {
      total[k] += item.nutrients[k] || 0;
    }
  }
  return roundTotals(total);
}

export function roundTotals(t) {
  return {
    calories: Math.round(t.calories),
    protein: Math.round(t.protein * 10) / 10,
    carbs: Math.round(t.carbs * 10) / 10,
    fats: Math.round(t.fats * 10) / 10,
    fiber: Math.round(t.fiber * 10) / 10,
    iron: Math.round(t.iron * 10) / 10,
    calcium: Math.round(t.calcium),
    b12: Math.round(t.b12 * 100) / 100,
    omega3: Math.round(t.omega3 * 100) / 100,
  };
}

function formatPortionText(food, grams) {
  if (food?.customPortionText) return food.customPortionText;
  const g = Math.round(grams);
  if (!food.servingG) return `${g}g`;
  const multiplier = grams / food.servingG;
  if (Math.abs(multiplier - 1) <= 0.15) {
    return food.servingLabel ? `${food.servingLabel}` : `${g}g`;
  }
  const roundedMult = Math.round(multiplier * 2) / 2;
  if (roundedMult > 0 && food.servingLabel) {
    // Strip trailing "(Xg ...)" so we don't print duplicate gram measurements
    const baseDesc = food.servingLabel.replace(/\s*\([^)]*\)/g, '').trim();
    return `${g}g (${roundedMult}× ${baseDesc})`;
  }
  return `${g}g`;
}

function pickBestCandidate(pool, slotId, roleTypes, dailyAllocated, usedTodayIds, preferUnused = true) {
  const candidates = pool.filter((f) => {
    const remaining = (f.maxDailyG || f.servingG * 2) - (dailyAllocated[f.id] || 0);
    const minNeeded = f.minServingG || Math.round(f.servingG * 0.5);
    if (remaining < minNeeded) return false;
    if (!roleTypes.includes(f.roleType)) return false;
    return f.mealRoles.includes(slotId);
  });

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    // Prefer items not yet used in another meal for variety
    if (preferUnused) {
      const aUsed = usedTodayIds.has(a.id) ? 1 : 0;
      const bUsed = usedTodayIds.has(b.id) ? 1 : 0;
      if (aUsed !== bUsed) return aUsed - bUsed;
    }

    // Prioritize high-protein density for protein slots, fiber/iron for produce, omega3 for fats
    if (roleTypes.includes('protein')) {
      return b.per100g.protein - a.per100g.protein;
    }
    if (roleTypes.includes('fat')) {
      // Slightly prefer nutrient-dense nuts/seeds over plain cooking oil for snacks/breakfast
      const aScore = (a.per100g.omega3 || 0) * 15 + (a.per100g.protein || 0);
      const bScore = (b.per100g.omega3 || 0) * 15 + (b.per100g.protein || 0);
      return bScore - aScore;
    }
    if (roleTypes.includes('produce')) {
      const aScore = (a.per100g.iron || 0) * 2 + (a.per100g.fiber || 0);
      const bScore = (b.per100g.iron || 0) * 2 + (b.per100g.fiber || 0);
      return bScore - aScore;
    }
    return b.per100g.protein + (b.per100g.fiber || 0) - (a.per100g.protein + (a.per100g.fiber || 0));
  });

  return candidates[0];
}

function addItemToMeal(mealItems, food, desiredGrams, dailyAllocated, addOnIdSet) {
  if (!food) return;
  const maxDaily = food.maxDailyG || food.servingG * 2;
  const remaining = maxDaily - (dailyAllocated[food.id] || 0);
  const minG = food.minServingG || Math.round(food.servingG * 0.5);
  if (remaining < minG) return;

  const grams = Math.round(Math.min(remaining, Math.max(minG, desiredGrams)));
  dailyAllocated[food.id] = (dailyAllocated[food.id] || 0) + grams;

  mealItems.push({
    food,
    grams,
    isAddOn: addOnIdSet.has(food.id),
    portionText: formatPortionText(food, grams),
    nutrients: scaleFoodNutrients(food, grams),
  });
}

/**
 * Generates an honest 4-meal daily plan strictly from `availableFoods`
 * (or `availableFoods + addOnFoods` when Recalculate with Add-ons is ON).
 */
export function buildMealStructure(
  pool,
  targets,
  addOnIdSet = new Set(),
  mealOverrides = {}
) {
  const dailyAllocated = {};
  const usedInProteinSlot = new Set();
  const usedToday = new Set();

  const meals = MEAL_SLOTS.map((slot) => {
    const slotCalTarget = Math.round(targets.calorieTarget * slot.calorieShare);
    const slotProtTarget = Math.round(targets.proteinTarget * slot.proteinShare);

    const override = mealOverrides?.[slot.id];
    if (override && override.per100g && Number(override.grams) > 0) {
      const overrideFood = {
        id: `outside_${slot.id}`,
        name: override.dishName || 'Outside Meal',
        category: 'Outside / Ordered Meal',
        dietType: override.dietType || 'veg',
        roleType: 'outside',
        servingG: override.grams,
        customPortionText: override.portionLabel || `${override.grams}g`,
        per100g: override.per100g,
        isOutsideOverride: true,
      };
      const items = [
        {
          food: overrideFood,
          grams: Math.round(override.grams),
          isAddOn: false,
          isOutsideOverride: true,
          portionText: overrideFood.customPortionText,
          nutrients: scaleFoodNutrients(overrideFood, override.grams),
        },
      ];
      return {
        ...slot,
        targetCalories: slotCalTarget,
        targetProtein: slotProtTarget,
        isOverridden: true,
        overrideMeta: override,
        items,
        totals: sumNutrients(items),
      };
    }

    const items = [];

    if (slot.id === 'breakfast') {
      const proteinPick =
        pickBestCandidate(pool, 'breakfast', ['protein'], dailyAllocated, usedInProteinSlot) ||
        pickBestCandidate(pool, 'breakfast', ['dairy'], dailyAllocated, usedInProteinSlot);
      if (proteinPick) {
        addItemToMeal(items, proteinPick, proteinPick.servingG, dailyAllocated, addOnIdSet);
        usedInProteinSlot.add(proteinPick.id);
        usedToday.add(proteinPick.id);
      }

      const carbPick = pickBestCandidate(pool, 'breakfast', ['carb'], dailyAllocated, usedToday);
      if (carbPick) {
        addItemToMeal(items, carbPick, carbPick.servingG, dailyAllocated, addOnIdSet);
        usedToday.add(carbPick.id);
      }

      const dairyExtra = !items.some((i) => i.food.roleType === 'dairy')
        ? pickBestCandidate(pool, 'breakfast', ['dairy'], dailyAllocated, usedToday)
        : null;
      if (dairyExtra) {
        addItemToMeal(items, dairyExtra, dairyExtra.servingG, dailyAllocated, addOnIdSet);
        usedToday.add(dairyExtra.id);
      }

      const fruitOrVeg =
        pickBestCandidate(pool, 'breakfast', ['fruit'], dailyAllocated, usedToday) ||
        pickBestCandidate(pool, 'breakfast', ['produce'], dailyAllocated, usedToday);
      if (fruitOrVeg) {
        addItemToMeal(items, fruitOrVeg, fruitOrVeg.servingG, dailyAllocated, addOnIdSet);
        usedToday.add(fruitOrVeg.id);
      }

      const nutPick = pickBestCandidate(pool, 'breakfast', ['fat'], dailyAllocated, usedToday);
      if (nutPick && nutPick.id !== 'cooking_fat') {
        addItemToMeal(items, nutPick, nutPick.servingG, dailyAllocated, addOnIdSet);
        usedToday.add(nutPick.id);
      }
    } else if (slot.id === 'lunch' || slot.id === 'dinner') {
      const proteinPick = pickBestCandidate(
        pool,
        slot.id,
        ['protein'],
        dailyAllocated,
        usedInProteinSlot
      );
      if (proteinPick) {
        addItemToMeal(items, proteinPick, proteinPick.servingG, dailyAllocated, addOnIdSet);
        usedInProteinSlot.add(proteinPick.id);
        usedToday.add(proteinPick.id);
      }

      // If this meal also has a complementary pulse/dal OR a lean high-protein main alongside dal, include it
      const secondaryProtein = pool.find((f) => {
        if (f.id === proteinPick?.id) return false;
        if (f.roleType !== 'protein') return false;
        if (!f.mealRoles.includes(slot.id)) return false;
        if (usedToday.has(f.id)) return false;
        const primaryIsDal = proteinPick?.category === 'Pulses & Dal';
        const isComplementary = primaryIsDal
          ? f.category === 'Proteins & Dairy' || f.category === 'Eggs & Meat'
          : f.category === 'Pulses & Dal' || (f.isMessItem && f.messSlot === slot.id);
        if (!isComplementary) return false;
        const rem = (f.maxDailyG || f.servingG * 2) - (dailyAllocated[f.id] || 0);
        return rem >= (f.minServingG || Math.round(f.servingG * 0.5));
      });
      if (secondaryProtein) {
        addItemToMeal(
          items,
          secondaryProtein,
          secondaryProtein.servingG,
          dailyAllocated,
          addOnIdSet
        );
        usedToday.add(secondaryProtein.id);
      }

      const carbPick = pickBestCandidate(pool, slot.id, ['carb'], dailyAllocated, usedToday, false);
      if (carbPick) {
        addItemToMeal(items, carbPick, carbPick.servingG, dailyAllocated, addOnIdSet);
        usedToday.add(carbPick.id);
      }

      const vegPick = pickBestCandidate(pool, slot.id, ['produce'], dailyAllocated, usedToday);
      if (vegPick) {
        addItemToMeal(items, vegPick, vegPick.servingG, dailyAllocated, addOnIdSet);
        usedToday.add(vegPick.id);
      }

      // Optional aromatic / second veggie (e.g. tomatoes/onions/cucumber) for realism
      const secondVeg = pickBestCandidate(pool, slot.id, ['produce'], dailyAllocated, usedToday);
      if (secondVeg && secondVeg.id !== vegPick?.id) {
        addItemToMeal(items, secondVeg, secondVeg.servingG, dailyAllocated, addOnIdSet);
        usedToday.add(secondVeg.id);
      }

      const dairySide = pickBestCandidate(pool, slot.id, ['dairy'], dailyAllocated, usedToday, false);
      if (dairySide && slot.id === 'lunch') {
        addItemToMeal(items, dairySide, dairySide.servingG, dailyAllocated, addOnIdSet);
        usedToday.add(dairySide.id);
      }

      const cookingFat = pool.find(
        (f) => f.id === 'cooking_fat' && (f.maxDailyG - (dailyAllocated[f.id] || 0)) >= 5
      );
      if (cookingFat && items.length > 0) {
        addItemToMeal(items, cookingFat, cookingFat.servingG, dailyAllocated, addOnIdSet);
      }
    } else if (slot.id === 'snack') {
      const snackProtein =
        pickBestCandidate(pool, 'snack', ['protein'], dailyAllocated, usedInProteinSlot) ||
        pickBestCandidate(pool, 'snack', ['protein'], dailyAllocated, usedToday, false) ||
        pickBestCandidate(pool, 'snack', ['dairy'], dailyAllocated, usedToday, false);
      if (snackProtein) {
        addItemToMeal(items, snackProtein, snackProtein.servingG, dailyAllocated, addOnIdSet);
        usedToday.add(snackProtein.id);
      }

      const fruitPick = pickBestCandidate(pool, 'snack', ['fruit'], dailyAllocated, usedToday);
      if (fruitPick) {
        addItemToMeal(items, fruitPick, fruitPick.servingG, dailyAllocated, addOnIdSet);
        usedToday.add(fruitPick.id);
      }

      const seedOrNut = pickBestCandidate(pool, 'snack', ['fat'], dailyAllocated, usedToday);
      if (seedOrNut && seedOrNut.id !== 'cooking_fat') {
        addItemToMeal(items, seedOrNut, seedOrNut.servingG, dailyAllocated, addOnIdSet);
        usedToday.add(seedOrNut.id);
      }

      const snackCarb = pickBestCandidate(pool, 'snack', ['carb'], dailyAllocated, usedToday);
      if (snackCarb && (items.length < 2 || sumNutrients(items).calories < slotCalTarget * 0.8)) {
        addItemToMeal(items, snackCarb, snackCarb.servingG, dailyAllocated, addOnIdSet);
        usedToday.add(snackCarb.id);
      }
    }

    // Fallback: if meal ended up empty because pantry only contains e.g. dinner items, try any unused capacity
    if (items.length === 0 && pool.length > 0) {
      const anyAllowed = pool.find((f) => {
        const rem = (f.maxDailyG || f.servingG * 2) - (dailyAllocated[f.id] || 0);
        return rem >= (f.minServingG || 20) && f.id !== 'cooking_fat';
      });
      if (anyAllowed) {
        addItemToMeal(items, anyAllowed, anyAllowed.servingG, dailyAllocated, addOnIdSet);
      }
    }

    // Local meal portion calibration against meal target (staying within maxDailyG!)
    calibrateMealPortions(items, slotCalTarget, slotProtTarget, dailyAllocated);

    return {
      ...slot,
      targetCalories: slotCalTarget,
      targetProtein: slotProtTarget,
      isOverridden: false,
      overrideMeta: null,
      items,
      totals: sumNutrients(items),
    };
  });

  // Trim any initial excess carbs/fats before daily calibration so protein has calorie room
  trimExcessCalories(meals, targets, dailyAllocated);

  // Global daily pass: if still below calorie or protein target, top up high-value items within maxDailyG
  calibrateDailyTotals(meals, targets, dailyAllocated);

  // Final calorie guardrail pass
  trimExcessCalories(meals, targets, dailyAllocated);

  // Refresh meal totals & formatted portion labels after calibration
  for (const meal of meals) {
    for (const item of meal.items) {
      item.nutrients = scaleFoodNutrients(item.food, item.grams);
      item.portionText = formatPortionText(item.food, item.grams);
    }
    meal.totals = sumNutrients(meal.items);
  }

  return meals;
}

function calibrateMealPortions(items, slotCalTarget, slotProtTarget, dailyAllocated) {
  if (items.length === 0) return;

  const currentTotals = sumNutrients(items);

  // Gently scale down if single meal overshoots by >15%
  if (currentTotals.calories > slotCalTarget * 1.15) {
    const ratio = (slotCalTarget * 1.05) / currentTotals.calories;
    for (const item of items) {
      if (item.food.roleType === 'produce') continue;
      const minG = item.food.minServingG || Math.round(item.food.servingG * 0.5);
      const nextG = Math.max(minG, Math.round(item.grams * ratio));
      dailyAllocated[item.food.id] -= item.grams - nextG;
      item.grams = nextG;
      item.nutrients = scaleFoodNutrients(item.food, nextG);
    }
    return;
  }

  // Boost protein or carbs/fats modestly if meal is under target and capacity exists
  for (let step = 0; step < 3; step++) {
    const t = sumNutrients(items);
    const needProt = t.protein < slotProtTarget * 0.92;
    const needCal = t.calories < slotCalTarget * 0.92;
    if (!needProt && !needCal) break;

    let changed = false;
    for (const item of items) {
      if (item.food.roleType === 'produce') continue;
      if (needProt && item.food.per100g.protein < 6 && item.food.roleType !== 'dairy') continue;
      if (!needProt && item.food.per100g.calories < 80) continue;

      const maxDaily = item.food.maxDailyG || item.food.servingG * 2;
      const maxMealG = Math.round(item.food.servingG * 1.65);
      const remaining = maxDaily - (dailyAllocated[item.food.id] || 0);
      if (remaining <= 4 || item.grams >= maxMealG) continue;

      const addG = Math.min(remaining, maxMealG - item.grams, Math.max(5, Math.round(item.food.servingG * 0.35)));
      if (addG > 0) {
        item.grams += addG;
        dailyAllocated[item.food.id] += addG;
        item.nutrients = scaleFoodNutrients(item.food, item.grams);
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }
}

function calibrateDailyTotals(meals, targets, dailyAllocated) {
  const allItems = meals.flatMap((m) => m.items);
  if (allItems.length === 0) return;

  for (let iter = 0; iter < 14; iter++) {
    const totals = sumNutrients(allItems);
    const calDeficit = targets.calorieTarget - totals.calories;
    const protDeficit = targets.proteinTarget - totals.protein;

    if (calDeficit <= 50 && protDeficit <= 4) break;
    // Stop adding calorie-dense carbs/fats once calorie target is met; only allow lean high-protein top-ups
    const caloriesAlreadyFull = totals.calories >= targets.calorieTarget * 1.02;
    if (caloriesAlreadyFull && protDeficit <= 4) break;

    // Pick best item with remaining daily capacity
    let bestItem = null;
    let bestScore = -1;

    for (const item of allItems) {
      if (item.isOutsideOverride || item.food.isOutsideOverride) continue;
      if (item.food.roleType === 'produce') continue;
      const maxDaily = item.food.maxDailyG || item.food.servingG * 2;
      const remaining = maxDaily - (dailyAllocated[item.food.id] || 0);
      const maxSinglePortion = Math.round(item.food.servingG * 1.85);
      if (remaining < 5 || item.grams >= maxSinglePortion) continue;

      const proteinCalRatio =
        item.food.per100g.calories > 0
          ? (item.food.per100g.protein * 4) / item.food.per100g.calories
          : 0;

      const hasCarbSwapRoom = allItems.some(
        (i) =>
          (i.food.roleType === 'carb' || i.food.id === 'cooking_fat') &&
          i.grams > (i.food.minServingG || Math.round(i.food.servingG * 0.5))
      );

      // When calories are already at/above target, only boost lean protein or trade carbs if swap room exists
      if (
        caloriesAlreadyFull &&
        (proteinCalRatio < (hasCarbSwapRoom ? 0.26 : 0.35) ||
          totals.calories >= targets.calorieTarget * 1.07)
      ) {
        continue;
      }

      const pScore = protDeficit > 4 ? item.food.per100g.protein * 2.8 : item.food.per100g.protein * 0.5;
      const cScore = calDeficit > 50 ? item.food.per100g.calories * 0.08 : 0;
      const score = pScore + cScore;

      if (score > bestScore) {
        bestScore = score;
        bestItem = item;
      }
    }

    if (!bestItem) break;

    const maxDaily = bestItem.food.maxDailyG || bestItem.food.servingG * 2;
    const remaining = maxDaily - (dailyAllocated[bestItem.food.id] || 0);
    const maxSinglePortion = Math.round(bestItem.food.servingG * 1.85);
    const stepG = Math.min(remaining, maxSinglePortion - bestItem.grams, Math.max(8, Math.round(bestItem.food.servingG * 0.35)));
    if (stepG <= 0) break;

    const proteinCalRatio =
      bestItem.food.per100g.calories > 0
        ? (bestItem.food.per100g.protein * 4) / bestItem.food.per100g.calories
        : 0;

    // If adding high-protein food while near calorie ceiling, trade off excess carb/fat calories across meals
    if (
      totals.calories + (bestItem.food.per100g.calories * stepG) / 100 > targets.calorieTarget * 1.01 &&
      proteinCalRatio >= 0.26
    ) {
      let kcalToFree =
        totals.calories + (bestItem.food.per100g.calories * stepG) / 100 - targets.calorieTarget;
      for (const swap of allItems) {
        if (kcalToFree <= 0) break;
        if (swap.isOutsideOverride || swap.food.isOutsideOverride) continue;
        if (swap.food.id === bestItem.food.id) continue;
        if (swap.food.roleType !== 'carb' && swap.food.id !== 'cooking_fat') continue;
        const minG = swap.food.minServingG || Math.round(swap.food.servingG * 0.45);
        if (swap.grams <= minG) continue;

        const neededG = Math.ceil((kcalToFree / Math.max(1, swap.food.per100g.calories)) * 100);
        const swapGrams = Math.min(swap.grams - minG, neededG);
        if (swapGrams > 0) {
          swap.grams -= swapGrams;
          dailyAllocated[swap.food.id] -= swapGrams;
          swap.nutrients = scaleFoodNutrients(swap.food, swap.grams);
          kcalToFree -= (swap.food.per100g.calories * swapGrams) / 100;
        }
      }
    }

    bestItem.grams += stepG;
    dailyAllocated[bestItem.food.id] += stepG;
    bestItem.nutrients = scaleFoodNutrients(bestItem.food, bestItem.grams);
  }
}

function trimExcessCalories(meals, targets, dailyAllocated) {
  const allItems = meals.flatMap((m) => m.items);
  if (allItems.length === 0) return;

  for (let iter = 0; iter < 16; iter++) {
    const totals = sumNutrients(allItems);
    if (totals.calories <= targets.calorieTarget * 1.04) break;

    // Prioritize trimming low-protein carbs, fruits, and cooking fats first so protein stays intact
    let trimCandidate = null;
    let lowestProteinDensity = Infinity;

    for (const item of allItems) {
      if (item.isOutsideOverride || item.food.isOutsideOverride) continue;
      if (item.food.roleType === 'produce' && item.food.per100g.calories < 70) continue;
      const minG = item.food.minServingG || Math.round(item.food.servingG * 0.5);
      if (item.grams <= minG) continue;

      const protDensity =
        item.food.per100g.calories > 0
          ? (item.food.per100g.protein * 4) / item.food.per100g.calories
          : 0;
      // Preserve lean protein sources unless calories are still far over target
      if (protDensity >= 0.4 && totals.calories <= targets.calorieTarget * 1.15) continue;

      if (protDensity < lowestProteinDensity) {
        lowestProteinDensity = protDensity;
        trimCandidate = item;
      }
    }

    if (!trimCandidate) break;

    const minG = trimCandidate.food.minServingG || Math.round(trimCandidate.food.servingG * 0.5);
    const trimG = Math.min(
      trimCandidate.grams - minG,
      Math.max(5, Math.round(trimCandidate.food.servingG * 0.25))
    );
    if (trimG <= 0) break;

    trimCandidate.grams -= trimG;
    dailyAllocated[trimCandidate.food.id] -= trimG;
    trimCandidate.nutrients = scaleFoodNutrients(trimCandidate.food, trimCandidate.grams);
  }
}

/**
 * Computes honest Coverage % based on both daily calories and daily protein targets.
 */
export function computeCoverageMetrics(totals, targets) {
  const rawCaloriePct = targets.calorieTarget > 0 ? (totals.calories / targets.calorieTarget) * 100 : 0;
  const rawProteinPct = targets.proteinTarget > 0 ? (totals.protein / targets.proteinTarget) * 100 : 0;

  // Penalize large caloric overshoot slightly if way over target, while capping under-target linearly
  const effectiveCalorieCov =
    rawCaloriePct <= 110
      ? Math.min(100, rawCaloriePct)
      : Math.max(50, 100 - (rawCaloriePct - 110) * 0.8);

  const effectiveProteinCov = Math.min(100, rawProteinPct);

  const coveragePct = Math.round(effectiveCalorieCov * 0.5 + effectiveProteinCov * 0.5);

  const status =
    coveragePct >= 95 ? 'complete' : coveragePct >= 65 ? 'partial' : 'low';

  return {
    coveragePct,
    calorieCoveragePct: Math.min(100, Math.round(rawCaloriePct)),
    proteinCoveragePct: Math.min(100, Math.round(rawProteinPct)),
    rawCaloriePct: Math.round(rawCaloriePct),
    rawProteinPct: Math.round(rawProteinPct),
    status,
  };
}

/**
 * Nutrient Gap Engine: compares planned totals vs. daily macro & micronutrient benchmarks.
 */
export function analyzeNutrientGaps(totals, targets, dietMode, includeEggs) {
  const micro = targets.micronutrientTargets;
  const items = [
    {
      key: 'calories',
      label: 'Calories',
      unit: 'kcal',
      actual: totals.calories,
      target: targets.calorieTarget,
      tip: 'Add complex grains (atta, oats, rice), pulses, or nuts to close energy gaps.',
    },
    {
      key: 'protein',
      label: 'Protein',
      unit: 'g',
      actual: totals.protein,
      target: targets.proteinTarget,
      tip:
        dietMode === 'nonveg'
          ? 'Include chicken breast, fish, eggs, paneer, or soya chunks.'
          : includeEggs
            ? 'Include eggs, soya chunks, paneer, hung curd, or dals.'
            : 'Include soya chunks, paneer, hung curd/tofu, dal, or besan.',
    },
    {
      key: 'fiber',
      label: 'Dietary Fiber',
      unit: 'g',
      actual: totals.fiber,
      target: micro.fiber,
      tip: 'Boost with whole wheat atta, oats, rajma/chana, guava, or chia seeds.',
    },
    {
      key: 'iron',
      label: 'Iron',
      unit: 'mg',
      actual: totals.iron,
      target: micro.iron,
      tip: 'Pair spinach (palak), kala chana, masoor dal, poha, or soya chunks with vitamin-C rich lemon/tomatoes.',
    },
    {
      key: 'calcium',
      label: 'Calcium',
      unit: 'mg',
      actual: totals.calcium,
      target: micro.calcium,
      tip: 'Curd/dahi, milk, paneer, tofu, and chia seeds efficiently build daily calcium.',
    },
    {
      key: 'b12',
      label: 'Vitamin B12',
      unit: 'mcg',
      actual: totals.b12,
      target: micro.b12,
      tip:
        dietMode === 'veg' && !includeEggs
          ? 'Vegetarian diets rely heavily on dairy (milk, curd, paneer) or fortified foods/supplements for B12.'
          : dietMode === 'veg'
            ? 'Eggs, milk, curd, and paneer help meet B12; consider fortified foods if consistently low.'
            : 'Fish, eggs, milk, and curd provide bioavailable Vitamin B12.',
    },
    {
      key: 'omega3',
      label: 'Omega-3',
      unit: 'g',
      actual: totals.omega3,
      target: micro.omega3,
      tip:
        dietMode === 'nonveg'
          ? 'Mackerel/salmon, walnuts, flaxseeds (alsi), or chia seeds rapidly close Omega-3 deficits.'
          : 'Just 1 tbsp of ground flaxseeds (alsi), chia seeds, or 4 walnut halves cover plant Omega-3 (ALA).',
    },
  ];

  return items.map((item) => {
    const pct = item.target > 0 ? Math.round((item.actual / item.target) * 100) : 100;
    const status = pct >= 85 ? 'met' : pct >= 55 ? 'moderate' : 'low';
    const deficit = Math.max(0, Math.round((item.target - item.actual) * 100) / 100);
    return {
      ...item,
      pct,
      status,
      deficit,
    };
  });
}

/**
 * Recommends practical Indian & everyday staples NOT currently in the user's pantry
 * to close calorie, protein, and micronutrient deficits—strictly respecting diet restrictions.
 */
export function recommendAddOns({
  basePool,
  baseTotals,
  targets,
  gaps,
  dietMode,
  includeEggs,
}) {
  const existingIds = new Set();
  for (const f of basePool) {
    existingIds.add(f.id);
    if (f.baseId) existingIds.add(f.baseId);
    // Map mess equivalent IDs so we don't recommend buying what the mess already serves today
    if (f.baseId === 'mess_chapati') existingIds.add('roti_atta');
    if (f.baseId === 'mess_rice') existingIds.add('rice');
    if (f.baseId === 'mess_curd') existingIds.add('curd');
    if (f.baseId === 'mess_milk') existingIds.add('milk');
    if (f.baseId === 'mess_salad') existingIds.add('cucumber');
    if (f.baseId === 'mess_fruits') existingIds.add('papaya');
    if (f.baseId === 'mess_kadhai_paneer') existingIds.add('paneer');
    if (f.baseId === 'mess_soya_matar') existingIds.add('soya_chunks');
  }
  const coverage = computeCoverageMetrics(baseTotals, targets);
  const gapMap = Object.fromEntries(gaps.map((g) => [g.key, g]));

  const needsEnergy = baseTotals.calories < targets.calorieTarget * 0.94;
  const needsProtein = baseTotals.protein < targets.proteinTarget * 0.92;
  const needsFiber = gapMap.fiber?.pct < 80;
  const needsIron = gapMap.iron?.pct < 80;
  const needsCalcium = gapMap.calcium?.pct < 80;
  const needsB12 = gapMap.b12?.pct < 80;
  const needsOmega3 = gapMap.omega3?.pct < 80;

  if (
    coverage.coveragePct >= 96 &&
    !needsFiber &&
    !needsIron &&
    !needsCalcium &&
    !needsB12 &&
    !needsOmega3
  ) {
    return [];
  }

  const candidates = FOOD_DATABASE.filter(
    (f) => !existingIds.has(f.id) && isFoodAllowedForDiet(f, dietMode, includeEggs)
  );

  const proteinSimTarget =
    baseTotals.calories >= targets.calorieTarget * 0.9
      ? Math.round(targets.proteinTarget * 1.12)
      : targets.proteinTarget;

  // Iteratively select the highest marginal-impact foods up to 8 items,
  // avoiding redundant picks in the exact same narrow niche when possible.
  const selected = [];
  let simTotals = { ...baseTotals };
  const pickedRoles = {};

  for (let round = 0; round < 8; round++) {
    const curCalGap = Math.max(0, targets.calorieTarget - simTotals.calories);
    const curProtGap = Math.max(0, proteinSimTarget - simTotals.protein);
    const curFiberGap = Math.max(0, targets.micronutrientTargets.fiber - simTotals.fiber);
    const curIronGap = Math.max(0, targets.micronutrientTargets.iron - simTotals.iron);
    const curCalcGap = Math.max(0, targets.micronutrientTargets.calcium - simTotals.calcium);
    const curB12Gap = Math.max(0, targets.micronutrientTargets.b12 - simTotals.b12);
    const curOmegaGap = Math.max(0, targets.micronutrientTargets.omega3 - simTotals.omega3);

    const curCov = computeCoverageMetrics(simTotals, targets);
    if (
      curCov.coveragePct >= 98 &&
      simTotals.protein >= proteinSimTarget &&
      curFiberGap <= 3 &&
      curIronGap <= 2 &&
      curCalcGap <= 150 &&
      curB12Gap <= 0.4 &&
      curOmegaGap <= 0.2
    ) {
      break;
    }

    let bestFood = null;
    let bestScore = 0;
    let bestReasons = [];

    for (const food of candidates) {
      if (selected.some((s) => s.food.id === food.id)) continue;

      const typicalDailyG = food.servingG;
      const contrib = scaleFoodNutrients(food, typicalDailyG);

      let score = 0;
      const reasons = [];

      if (curProtGap > 4 && contrib.protein >= 5) {
        const gain = Math.min(curProtGap, contrib.protein);
        const protDensity =
          food.per100g.calories > 0
            ? (food.per100g.protein * 4) / food.per100g.calories
            : 0;
        // Favor lean protein density especially when calories are already near/at target
        const densityBonus = curCalGap < 150 ? protDensity * 35 : protDensity * 12;
        score += gain * 3.2 + densityBonus;
        reasons.push(`+${Math.round(contrib.protein)}g protein`);
      }

      if (curCalGap > 80 && contrib.calories >= 70) {
        const gain = Math.min(curCalGap, contrib.calories);
        score += gain * 0.14;
        reasons.push(`+${Math.round(contrib.calories)} kcal`);
      }

      if (curB12Gap > 0.3 && contrib.b12 >= 0.35) {
        const gain = Math.min(curB12Gap, contrib.b12);
        score += gain * 22;
        reasons.push(`+${contrib.b12.toFixed(1)} mcg B12`);
      }

      if (curOmegaGap > 0.15 && contrib.omega3 >= 0.3) {
        const gain = Math.min(curOmegaGap, contrib.omega3);
        score += gain * 26;
        reasons.push(`+${contrib.omega3.toFixed(1)}g Omega-3`);
      }

      if (curCalciumGapRelevant(curCalcGap, contrib.calcium)) {
        const gain = Math.min(curCalcGap, contrib.calcium);
        score += gain * 0.06;
        reasons.push(`+${Math.round(contrib.calcium)}mg calcium`);
      }

      if (curIronGap > 1.5 && contrib.iron >= 1.8) {
        const gain = Math.min(curIronGap, contrib.iron);
        score += gain * 3.0;
        reasons.push(`+${contrib.iron.toFixed(1)}mg iron`);
      }

      if (curFiberGap > 3 && contrib.fiber >= 3.5) {
        const gain = Math.min(curFiberGap, contrib.fiber);
        score += gain * 2.2;
        reasons.push(`+${Math.round(contrib.fiber)}g fiber`);
      }

      // Encourage diversity across categories, while allowing complementary dairy + plant proteins when protein gap is high
      const catCount = pickedRoles[food.category] || 0;
      if (food.category === 'Proteins & Dairy' && curProtGap > 8) {
        if (catCount >= 3) score *= 0.6;
      } else if (catCount >= 2) {
        score *= 0.45;
      } else if (catCount === 1) {
        score *= 0.78;
      }

      if (score > bestScore && reasons.length > 0) {
        bestScore = score;
        bestFood = food;
        bestReasons = reasons.slice(0, 3);
      }
    }

    if (!bestFood) break;

    const typicalDailyG = bestFood.servingG;
    const contrib = scaleFoodNutrients(bestFood, typicalDailyG);
    for (const k of NUTRIENT_KEYS) {
      simTotals[k] = (simTotals[k] || 0) + contrib[k];
    }

    pickedRoles[bestFood.category] = (pickedRoles[bestFood.category] || 0) + 1;
    selected.push({
      food: bestFood,
      reasons: bestReasons,
      suggestedDailyNote: bestFood.servingLabel,
    });
  }

  // Ensure if base plan is near-empty and needs energy/protein, we still return sensible balanced staples
  if (selected.length === 0 && (needsEnergy || needsProtein)) {
    const fallbackIds =
      dietMode === 'nonveg'
        ? ['eggs', 'chicken_breast', 'roti_atta', 'toor_dal', 'curd', 'flaxseeds']
        : includeEggs
          ? ['eggs', 'paneer', 'toor_dal', 'roti_atta', 'curd', 'flaxseeds']
          : ['soya_chunks', 'paneer', 'toor_dal', 'roti_atta', 'curd', 'flaxseeds'];

    for (const id of fallbackIds) {
      const f = candidates.find((c) => c.id === id);
      if (f) {
        selected.push({
          food: f,
          reasons: ['Core daily staple'],
          suggestedDailyNote: f.servingLabel,
        });
      }
      if (selected.length >= 5) break;
    }
  }

  return selected;
}

function curCalciumGapRelevant(curCalcGap, itemCalcium) {
  return curCalcGap > 120 && itemCalcium >= 110;
}

/**
 * Orchestrates full meal plan generation, coverage score, nutrient gap engine,
 * and grocery add-on recommendations (supporting "Recalculate with Add-ons").
 */
export function generateCompleteDietPlan({
  availableFoods,
  targets,
  dietMode,
  includeEggs,
  includeAddOns = false,
  mealOverrides = {},
}) {
  const basePool = availableFoods.filter((f) => isFoodAllowedForDiet(f, dietMode, includeEggs));
  const hasOverrides = Object.keys(mealOverrides || {}).some((k) => Boolean(mealOverrides[k]));

  // Always compute baseline pantry plan first so recommendations stay anchored to what's missing
  const baseMeals = buildMealStructure(basePool, targets, new Set(), mealOverrides);
  const baseTotals = sumNutrients(baseMeals.flatMap((m) => m.items));
  const baseCoverage = computeCoverageMetrics(baseTotals, targets);
  const baseGaps = analyzeNutrientGaps(baseTotals, targets, dietMode, includeEggs);

  const recommendations = recommendAddOns({
    basePool,
    baseTotals,
    targets,
    gaps: baseGaps,
    dietMode,
    includeEggs,
  });

  if (includeAddOns && recommendations.length > 0) {
    const addOnFoods = recommendations.map((r) => r.food);
    const addOnIdSet = new Set(addOnFoods.map((f) => f.id));
    const boostedPool = [...basePool, ...addOnFoods];
    const boostedMeals = buildMealStructure(boostedPool, targets, addOnIdSet, mealOverrides);
    const boostedTotals = sumNutrients(boostedMeals.flatMap((m) => m.items));
    const boostedCoverage = computeCoverageMetrics(boostedTotals, targets);
    const boostedGaps = analyzeNutrientGaps(boostedTotals, targets, dietMode, includeEggs);

    return {
      isEmptyPantry: basePool.length === 0 && !hasOverrides && !includeAddOns,
      pantryCount: basePool.length,
      meals: boostedMeals,
      totals: boostedTotals,
      coverage: boostedCoverage,
      gaps: boostedGaps,
      recommendations,
      baseCoverage,
      addOnsApplied: true,
    };
  }

  return {
    isEmptyPantry: basePool.length === 0 && !hasOverrides,
    pantryCount: basePool.length,
    meals: baseMeals,
    totals: baseTotals,
    coverage: baseCoverage,
    gaps: baseGaps,
    recommendations,
    baseCoverage,
    addOnsApplied: false,
  };
}
