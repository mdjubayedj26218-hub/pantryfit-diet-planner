import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import Header from './components/Header';
import StepGoalSetup from './components/StepGoalSetup';
import StepKitchenPantry from './components/StepKitchenPantry';
import StepMealPlan from './components/StepMealPlan';
import StepGymPlanner from './components/StepGymPlanner';
import ApiSettingsModal from './components/ApiSettingsModal';
import PrintSummary from './components/PrintSummary';
import {
  FOOD_DATABASE,
  FOOD_BY_ID,
  isFoodAllowedForDiet,
  inferCustomFoodProfile,
} from './data/foodDatabase';
import {
  RU_WEEKLY_MESS_MENU,
  buildWeeklyMessMenuFromLivePayload,
  summarizeMessMenuDiff,
  getDayKeyForDate,
  getLocalDateStamp,
  getMessMenuForDay,
  checkLiveRuMessUpdate,
} from './data/ruMessMenu';
import { calculateNutritionProfile, formatWeight } from './utils/nutritionEngine';
import { generateCompleteDietPlan } from './utils/mealPlanner';
import {
  getActiveApiKeyInfo,
  checkChatProxyStatus,
  saveStoredApiKey,
  clearStoredApiKey,
  generateMealRecipe,
  analyzeOutsideMeal,
} from './services/geminiService';

const STORAGE_KEY_STATE = 'pantryfit_v1_app_state';

const DEFAULT_GOAL_PROFILE = {
  weightUnit: 'kg',
  currentWeightKg: 72,
  desiredWeightKg: 66,
  heightCm: '168',
  age: '30',
  sex: 'unspecified',
  activityLevel: 'light',
  timeframeWeeks: 12,
  dietMode: 'veg',
  includeEggs: false,
};

const DEFAULT_PANTRY_IDS = [
  'toor_dal',
  'curd',
  'milk',
  'roti_atta',
  'rice',
  'poha',
  'spinach',
  'tomatoes',
  'onions',
  'banana',
  'cooking_fat',
];

function createDefaultMessState() {
  return {
    enabled: true,
    autoFollowToday: true,
    manualDayKey: getDayKeyForDate(),
    lastAutoDate: getLocalDateStamp(),
    excludedMessIdsByDay: {},
    liveRawPayload: null,
    liveVersionHash: null,
    liveSyncInfo: null,
    autoUpgradeNotice: null,
  };
}

function createDefaultGymState(goalProfile) {
  return {
    onboardingCompleted: false,
    profile: {
      age: Number(goalProfile?.age) || 21,
      gender: ['male', 'female'].includes(goalProfile?.sex) ? goalProfile.sex : 'male',
      heightCm: Number(goalProfile?.heightCm) || 172,
      weightKg: Number(goalProfile?.currentWeightKg) || 70,
      experienceLevel: 'intermediate',
      goalId: 'aesthetic_vtaper',
      daysPerWeek: 4,
      splitStyle: 'auto',
      workoutTiming: 'evening',
      equipment: ['dumbbells', 'barbells', 'cables', 'machines', 'bodyweight'],
    },
    completedSets: {},
    swappedBySlotKey: {},
    overloadLogs: {},
  };
}

function loadSavedState() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_STATE);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function App() {
  const saved = useMemo(() => loadSavedState(), []);

  const [activeStep, setActiveStep] = useState(() =>
    [1, 2, 3, 4].includes(saved?.activeStep) ? saved.activeStep : 1
  );
  const [goalProfile, setGoalProfile] = useState(() => ({
    ...DEFAULT_GOAL_PROFILE,
    ...(saved?.goalProfile || {}),
  }));

  const [messState, setMessState] = useState(() => {
    const base = createDefaultMessState();
    if (!saved?.messState) return base;
    const savedMess = { ...base, ...saved.messState };
    const todayStamp = getLocalDateStamp();
    if (savedMess.autoFollowToday && savedMess.lastAutoDate !== todayStamp) {
      savedMess.manualDayKey = getDayKeyForDate();
      savedMess.lastAutoDate = todayStamp;
    }
    return savedMess;
  });

  const [gymState, setGymState] = useState(() => {
    const base = createDefaultGymState(saved?.goalProfile || DEFAULT_GOAL_PROFILE);
    if (!saved?.gymState) return base;
    return {
      ...base,
      ...saved.gymState,
      profile: {
        ...base.profile,
        ...(saved.gymState.profile || {}),
      },
    };
  });

  const [selectedFoodIds, setSelectedFoodIds] = useState(() => {
    if (Array.isArray(saved?.selectedFoodIds)) return saved.selectedFoodIds;
    return [];
  });

  const [customFoods, setCustomFoods] = useState(() =>
    Array.isArray(saved?.customFoods) ? saved.customFoods : []
  );
  const [includeAddOns, setIncludeAddOns] = useState(() =>
    Boolean(saved?.includeAddOns)
  );
  const [recipesByMeal, setRecipesByMeal] = useState(() =>
    saved?.recipesByMeal && typeof saved.recipesByMeal === 'object' ? saved.recipesByMeal : {}
  );
  const [loadingMeals, setLoadingMeals] = useState({});
  const [analyzingOutsideMeals, setAnalyzingOutsideMeals] = useState({});
  const [mealOverridesState, setMealOverridesState] = useState(() => {
    const todayStamp = getLocalDateStamp();
    if (saved?.mealOverridesState?.dateStamp === todayStamp && saved?.mealOverridesState?.bySlot) {
      return saved.mealOverridesState;
    }
    return { dateStamp: todayStamp, bySlot: {} };
  });
  const [syncingMess, setSyncingMess] = useState(false);
  const [modeSwitchNotice, setModeSwitchNotice] = useState('');
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [apiKeyInfo, setApiKeyInfo] = useState(() => getActiveApiKeyInfo());

  const messStateRef = useRef(messState);
  messStateRef.current = messState;
  const lastLiveCheckAtRef = useRef(0);
  const syncInFlightRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    checkChatProxyStatus().then(() => {
      if (!cancelled) {
        setApiKeyInfo(getActiveApiKeyInfo());
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const runLiveMessSync = useCallback(async ({ force = false } = {}) => {
    const current = messStateRef.current;
    if (!current.enabled) return;
    if (syncInFlightRef.current) return;

    const now = Date.now();
    if (!force && now - lastLiveCheckAtRef.current < 10_000) {
      return;
    }

    syncInFlightRef.current = true;
    lastLiveCheckAtRef.current = now;
    if (force) setSyncingMess(true);

    try {
      const info = await checkLiveRuMessUpdate();
      const todayStamp = getLocalDateStamp();
      const currentSnap = messStateRef.current;
      const timeLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      if (!info.ok || !info.weeklyMenu) {
        setMessState((prev) => ({
          ...prev,
          liveSyncInfo: {
            ...info,
            dateStamp: todayStamp,
            message:
              info.message ||
              `Using verified RU Print schedule (offline check at ${timeLabel}).`,
          },
        }));
        return;
      }

      const prevBuiltMenu = currentSnap.liveRawPayload
        ? buildWeeklyMessMenuFromLivePayload(currentSnap.liveRawPayload)
        : RU_WEEKLY_MESS_MENU;

      const hasNewHash = Boolean(
        info.versionHash && info.versionHash !== currentSnap.liveVersionHash
      );
      const diff = hasNewHash
        ? summarizeMessMenuDiff(prevBuiltMenu, info.weeklyMenu)
        : { changed: false, changedSlots: [], summaryText: '' };

      if (diff.changed && diff.changedSlots.length > 0) {
        const activeDay = currentSnap.autoFollowToday
          ? getDayKeyForDate()
          : currentSnap.manualDayKey;
        const activeChangedMealIds = diff.changedSlots
          .filter((entry) => entry.startsWith(`${activeDay}:`))
          .map((entry) => entry.split(':')[1]);
        if (activeChangedMealIds.length > 0) {
          setRecipesByMeal((oldRecipes) => {
            const nextRecipes = { ...oldRecipes };
            for (const slotId of activeChangedMealIds) {
              delete nextRecipes[slotId];
            }
            return nextRecipes;
          });
        }
      }

      setMessState((prev) => {
        const upgradeNotice = diff.changed
          ? {
              text: diff.summaryText,
              syncedAt: info.syncedAt,
              versionHash: info.versionHash,
            }
          : prev.autoUpgradeNotice;

        return {
          ...prev,
          liveRawPayload: info.rawPayload || prev.liveRawPayload,
          liveVersionHash: info.versionHash || prev.liveVersionHash,
          autoUpgradeNotice: upgradeNotice,
          liveSyncInfo: {
            ok: true,
            source: 'live',
            portalTitle: info.portalTitle || 'RU Print Portal',
            announcement: info.announcement || null,
            versionHash: info.versionHash || null,
            dateStamp: todayStamp,
            syncedAt: info.syncedAt,
            message: `Auto-synced live with ${info.portalTitle || 'RU Print Portal'} (ru-print.vercel.app) · Checked ${timeLabel} (auto-updates on tab switch & every 60s).`,
          },
        };
      });
    } finally {
      syncInFlightRef.current = false;
      if (force) setSyncingMess(false);
    }
  }, []);

  // Daily rollover + immediate live auto-upgrade watcher (on mount, window focus, visibility, & every 60s)
  useEffect(() => {
    const checkDateAndMenu = () => {
      const todayStamp = getLocalDateStamp();
      const todayDayKey = getDayKeyForDate();
      setMessState((prev) => {
        if (!prev.autoFollowToday) return prev;
        if (prev.lastAutoDate === todayStamp && prev.manualDayKey === todayDayKey) {
          return prev;
        }
        return {
          ...prev,
          manualDayKey: todayDayKey,
          lastAutoDate: todayStamp,
        };
      });
      setMealOverridesState((prev) => {
        if (prev.dateStamp === todayStamp) return prev;
        return { dateStamp: todayStamp, bySlot: {} };
      });
      if (messStateRef.current.enabled) {
        runLiveMessSync({ force: false });
      }
    };

    checkDateAndMenu();

    const interval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        checkDateAndMenu();
      }
    }, 60_000);

    const handleWakeCheck = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        checkDateAndMenu();
      }
    };

    window.addEventListener('focus', handleWakeCheck);
    document.addEventListener('visibilitychange', handleWakeCheck);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleWakeCheck);
      document.removeEventListener('visibilitychange', handleWakeCheck);
    };
  }, [runLiveMessSync]);

  // Persist app state cleanly to localStorage
  useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY_STATE,
        JSON.stringify({
          activeStep,
          goalProfile,
          selectedFoodIds,
          customFoods,
          includeAddOns,
          recipesByMeal,
          messState,
          gymState,
          mealOverridesState,
        })
      );
    } catch {
      // ignore storage quota / private mode issues
    }
  }, [
    activeStep,
    goalProfile,
    selectedFoodIds,
    customFoods,
    includeAddOns,
    recipesByMeal,
    messState,
    gymState,
    mealOverridesState,
  ]);

  const nutrition = useMemo(
    () => calculateNutritionProfile(goalProfile),
    [goalProfile]
  );

  const effectiveMessDayKey = messState.autoFollowToday
    ? getDayKeyForDate()
    : messState.manualDayKey;

  const liveWeeklyMenu = useMemo(
    () =>
      messState.liveRawPayload
        ? buildWeeklyMessMenuFromLivePayload(messState.liveRawPayload)
        : null,
    [messState.liveRawPayload]
  );

  const activeMessMenu = useMemo(
    () =>
      getMessMenuForDay(
        effectiveMessDayKey,
        messState.excludedMessIdsByDay?.[effectiveMessDayKey] || [],
        goalProfile.dietMode,
        goalProfile.includeEggs,
        liveWeeklyMenu
      ),
    [
      effectiveMessDayKey,
      messState.excludedMessIdsByDay,
      goalProfile.dietMode,
      goalProfile.includeEggs,
      liveWeeklyMenu,
    ]
  );

  const roomExtraFoods = useMemo(() => {
    const builtIn = selectedFoodIds
      .map((id) => {
        const food = FOOD_BY_ID[id];
        if (!food) return null;
        // In Hostel/Mess Mode, eggs can be bought 12 PM – 12 AM (Lunch/Snacks/Dinner, not early Breakfast)
        if (messState.enabled && food.id === 'eggs') {
          return {
            ...food,
            mealRoles: ['lunch', 'snack', 'dinner'],
            servingLabel: `${food.servingLabel} · Buy 12 PM–12 AM`,
          };
        }
        return food;
      })
      .filter((food) => isFoodAllowedForDiet(food, goalProfile.dietMode, goalProfile.includeEggs));

    const custom = customFoods.filter((food) =>
      isFoodAllowedForDiet(food, goalProfile.dietMode, goalProfile.includeEggs)
    );

    return [...builtIn, ...custom];
  }, [selectedFoodIds, customFoods, goalProfile.dietMode, goalProfile.includeEggs, messState.enabled]);

  const availableFoods = useMemo(() => {
    if (!messState.enabled) {
      return roomExtraFoods;
    }
    return [...activeMessMenu.activeFoods, ...roomExtraFoods];
  }, [messState.enabled, activeMessMenu, roomExtraFoods]);

  const mealOverrides = mealOverridesState?.bySlot || {};

  const dietPlan = useMemo(
    () =>
      generateCompleteDietPlan({
        availableFoods,
        targets: nutrition,
        dietMode: goalProfile.dietMode,
        includeEggs: goalProfile.includeEggs,
        includeAddOns,
        mealOverrides,
      }),
    [
      availableFoods,
      nutrition,
      goalProfile.dietMode,
      goalProfile.includeEggs,
      includeAddOns,
      mealOverrides,
    ]
  );

  const handleGoalProfileChange = (patch) => {
    const nextProfile = { ...goalProfile, ...patch };
    const dietChanged = patch.dietMode !== undefined || patch.includeEggs !== undefined;

    if (dietChanged) {
      const removedNames = [];
      const keptBuiltIn = selectedFoodIds.filter((id) => {
        const food = FOOD_BY_ID[id];
        if (!food) return false;
        const allowed = isFoodAllowedForDiet(food, nextProfile.dietMode, nextProfile.includeEggs);
        if (!allowed) removedNames.push(food.name);
        return allowed;
      });

      const keptCustom = customFoods.filter((food) => {
        const allowed = isFoodAllowedForDiet(food, nextProfile.dietMode, nextProfile.includeEggs);
        if (!allowed) removedNames.push(food.name);
        return allowed;
      });

      if (removedNames.length > 0) {
        setSelectedFoodIds(keptBuiltIn);
        setCustomFoods(keptCustom);
        setModeSwitchNotice(
          `Switched to ${
            nextProfile.dietMode === 'veg'
              ? nextProfile.includeEggs
                ? 'Vegetarian (Egg-inclusive)'
                : 'Strict Vegetarian'
              : 'Non-Vegetarian'
          } mode. Automatically removed incompatible items: ${removedNames.join(', ')}.`
        );
      } else {
        setModeSwitchNotice('');
      }
    }

    setGoalProfile(nextProfile);
  };

  const handleToggleFoodId = (id) => {
    const food = FOOD_DATABASE.find((f) => f.id === id);
    if (!food) return;
    setSelectedFoodIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddCustomFood = (customFood) => {
    setCustomFoods((prev) => [...prev, customFood]);
  };

  const handleAddCustomFoodByName = (rawName) => {
    const trimmed = String(rawName || '').trim();
    if (!trimmed) return;
    const exists = customFoods.some((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    if (exists) return;
    const inferred = inferCustomFoodProfile(trimmed);
    if (isFoodAllowedForDiet(inferred, goalProfile.dietMode, goalProfile.includeEggs)) {
      setCustomFoods((prev) => [...prev, inferred]);
    }
  };

  const handleRemoveCustomFood = (id) => {
    setCustomFoods((prev) => prev.filter((f) => f.id !== id));
  };

  const handleApplyPreset = (presetIds) => {
    const filtered = presetIds.filter((id) =>
      isFoodAllowedForDiet(FOOD_BY_ID[id], goalProfile.dietMode, goalProfile.includeEggs)
    );
    setSelectedFoodIds(filtered);
    setIncludeAddOns(false);
  };

  const handleClearPantry = () => {
    setSelectedFoodIds([]);
    setCustomFoods([]);
    setIncludeAddOns(false);
  };

  const handleAdoptAddOnsToPantry = (addOnIds) => {
    setSelectedFoodIds((prev) => Array.from(new Set([...prev, ...addOnIds])));
    setIncludeAddOns(false);
  };

  const handleUpdateGymState = (patch) => {
    setGymState((prev) => ({ ...prev, ...patch }));
  };

  // RU Mess controls
  const handleToggleMessEnabled = (enabled) => {
    setMessState((prev) => ({ ...prev, enabled }));
    if (!enabled && selectedFoodIds.length === 0) {
      setSelectedFoodIds(DEFAULT_PANTRY_IDS);
    }
    setIncludeAddOns(false);
  };

  const handleSelectMessDay = (dayKey) => {
    const todayKey = getDayKeyForDate();
    setMessState((prev) => ({
      ...prev,
      autoFollowToday: dayKey === todayKey,
      manualDayKey: dayKey,
      lastAutoDate: getLocalDateStamp(),
    }));
  };

  const handleSetMessAutoToday = () => {
    setMessState((prev) => ({
      ...prev,
      autoFollowToday: true,
      manualDayKey: getDayKeyForDate(),
      lastAutoDate: getLocalDateStamp(),
    }));
  };

  const handleToggleMessItemExcluded = (dayKey, messFoodId) => {
    setMessState((prev) => {
      const current = prev.excludedMessIdsByDay?.[dayKey] || [];
      const exists = current.includes(messFoodId);
      const nextDayList = exists
        ? current.filter((id) => id !== messFoodId)
        : [...current, messFoodId];
      return {
        ...prev,
        excludedMessIdsByDay: {
          ...(prev.excludedMessIdsByDay || {}),
          [dayKey]: nextDayList,
        },
      };
    });
  };

  const handleSyncLiveMess = async () => {
    setMessState((prev) => ({
      ...prev,
      autoFollowToday: true,
      manualDayKey: getDayKeyForDate(),
      lastAutoDate: getLocalDateStamp(),
    }));
    await runLiveMessSync({ force: true });
  };

  const handleDismissAutoUpgradeNotice = () => {
    setMessState((prev) => ({
      ...prev,
      autoUpgradeNotice: null,
    }));
  };

  const handleGenerateRecipe = async (meal, previousRecipeName = '') => {
    if (!meal || meal.items.length === 0) return;

    const mealSig = meal.items.map((i) => `${i.food.id}:${i.grams}`).join(',');
    const prevEntry = recipesByMeal[meal.id];
    const nextVariation = prevEntry ? (prevEntry.variationIndex || 0) + 1 : 0;

    setLoadingMeals((prev) => ({ ...prev, [meal.id]: true }));

    try {
      const result = await generateMealRecipe({
        meal,
        dietMode: goalProfile.dietMode,
        includeEggs: goalProfile.includeEggs,
        goalType: nutrition.goalType,
        previousRecipeName,
        variationIndex: nextVariation,
      });

      if (result.via === 'server-proxy') {
        setApiKeyInfo(getActiveApiKeyInfo());
      }

      if (result.recipe) {
        setRecipesByMeal((prev) => ({
          ...prev,
          [meal.id]: {
            ...result,
            signature: mealSig,
            variationIndex: nextVariation,
          },
        }));
      }
    } finally {
      setLoadingMeals((prev) => ({ ...prev, [meal.id]: false }));
    }
  };

  const handleGenerateAllRecipes = async () => {
    const targetMeals = dietPlan.meals.filter((m) => m.items.length > 0 && !m.isOverridden);
    for (const meal of targetMeals) {
      // eslint-disable-next-line no-await-in-loop
      await handleGenerateRecipe(meal);
    }
  };

  const handleAnalyzeOutsideMeal = async (meal, dishQuery) => {
    if (!meal) return;
    setAnalyzingOutsideMeals((prev) => ({ ...prev, [meal.id]: true }));
    try {
      const result = await analyzeOutsideMeal({
        dishQuery,
        mealSlotLabel: meal.label,
        dietMode: goalProfile.dietMode,
        includeEggs: goalProfile.includeEggs,
        targetMealCalories: meal.targetCalories,
        targetMealProtein: meal.targetProtein,
      });

      if (result.via === 'server-proxy') {
        setApiKeyInfo(getActiveApiKeyInfo());
      }

      const options = result.analysis.portionOptions;
      const defaultOpt = options[Math.min(1, options.length - 1)] || options[0];

      setMealOverridesState((prev) => ({
        dateStamp: getLocalDateStamp(),
        bySlot: {
          ...(prev.bySlot || {}),
          [meal.id]: {
            slotId: meal.id,
            dishName: result.analysis.dishName,
            dietType: result.analysis.dietType,
            per100g: result.analysis.per100g,
            portionOptions: options,
            selectedPortionId: defaultOpt.id,
            grams: defaultOpt.grams,
            portionLabel: `${defaultOpt.label} (${defaultOpt.grams}g)`,
            nutritionNotes: result.analysis.nutritionNotes,
            source: result.source,
            via: result.via || null,
            noticeCode: result.noticeCode || null,
            notice: result.notice || null,
          },
        },
      }));
    } finally {
      setAnalyzingOutsideMeals((prev) => ({ ...prev, [meal.id]: false }));
    }
  };

  const handleSelectOutsideProportion = (slotId, patch) => {
    setMealOverridesState((prev) => {
      const existing = prev.bySlot?.[slotId];
      if (!existing) return prev;
      return {
        ...prev,
        bySlot: {
          ...prev.bySlot,
          [slotId]: {
            ...existing,
            ...patch,
          },
        },
      };
    });
  };

  const handleRestoreMeal = (slotId) => {
    setMealOverridesState((prev) => {
      const next = { ...(prev.bySlot || {}) };
      delete next[slotId];
      return {
        ...prev,
        bySlot: next,
      };
    });
  };

  const handleSaveApiKey = (newKey) => {
    saveStoredApiKey(newKey);
    setApiKeyInfo(getActiveApiKeyInfo());
  };

  const handleClearApiKey = () => {
    clearStoredApiKey();
    setApiKeyInfo(getActiveApiKeyInfo());
  };

  const handleDownloadSummary = () => {
    const unit = goalProfile.weightUnit || 'kg';
    const dietLabel =
      goalProfile.dietMode === 'nonveg'
        ? 'Non-Vegetarian'
        : goalProfile.includeEggs
          ? 'Vegetarian (Egg-inclusive)'
          : 'Strict Vegetarian';

    const lines = [
      'PANTRYFIT DIET PLANNER — SUMMARY',
      '=================================',
      ...(messState.enabled ? [`Mess Menu Source: RU Print Portal (${activeMessMenu.dayLabel})`] : []),
      `Goal: ${formatWeight(goalProfile.currentWeightKg, unit)} -> ${formatWeight(goalProfile.desiredWeightKg, unit)} (${nutrition.realisticWeeklyKg} kg/wk)`,
      `Diet Mode: ${dietLabel}`,
      `Daily Target: ${nutrition.calorieTarget} kcal | ${nutrition.proteinTarget}g Protein | ${nutrition.carbsTarget}g Carbs | ${nutrition.fatTarget}g Fats`,
      `Coverage: ${dietPlan.coverage.coveragePct}% (Calories ${dietPlan.coverage.calorieCoveragePct}% | Protein ${dietPlan.coverage.proteinCoveragePct}%)${dietPlan.addOnsApplied ? ' [Add-ons Preview]' : ''}`,
      '',
      'DAILY MEALS',
      '-----------',
      ...dietPlan.meals.flatMap((meal) => {
        const mealSig = meal.items.map((i) => `${i.food.id}:${i.grams}`).join(',');
        const cached = recipesByMeal[meal.id];
        const recipe = cached && cached.signature === mealSig ? cached.recipe : null;
        return [
          `${meal.label} (${meal.totals.calories} kcal, ${meal.totals.protein}g protein):`,
          ...meal.items.map((i) => `  - ${i.food.name}: ${i.grams}g (${i.portionText})`),
          ...(recipe
            ? [
                `  Recipe: ${recipe.recipeName} (${recipe.prepTime} prep, ${recipe.cookTime} cook)`,
                ...recipe.stepByStepInstructions.map((s, idx) => `    ${idx + 1}. ${s}`),
              ]
            : []),
          '',
        ];
      }),
      ...(dietPlan.recommendations.length > 0
        ? [
            messState.enabled ? 'WHAT TO KEEP IN ROOM NEXT' : 'WHAT TO BUY NEXT',
            '-------------------------',
            ...dietPlan.recommendations.map(
              (r) => `- ${r.food.name} (${r.suggestedDailyNote}) — ${r.reasons.join(', ')}`
            ),
          ]
        : ['All key daily targets covered!']),
      '',
      'Disclaimer: Informational tool only — not medical advice.',
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pantryfit-diet-plan.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#faf9f5] text-stone-900">
      <Header
        activeStep={activeStep}
        onSelectStep={setActiveStep}
        apiKeyInfo={apiKeyInfo}
        onOpenApiModal={() => setApiModalOpen(true)}
        onPrint={() => window.print()}
        onDownloadSummary={handleDownloadSummary}
        pantryCount={availableFoods.length}
        coveragePct={dietPlan.coverage.coveragePct}
        dietMode={goalProfile.dietMode}
        includeEggs={goalProfile.includeEggs}
        calorieTarget={nutrition.calorieTarget}
        messEnabled={messState.enabled}
        messDayLabel={activeMessMenu.dayLabel}
        messAutoToday={messState.autoFollowToday}
        gymDaysPerWeek={gymState.profile.daysPerWeek}
      />

      <main className="no-print mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {activeStep === 1 && (
          <StepGoalSetup
            goalProfile={goalProfile}
            onChangeGoalProfile={handleGoalProfileChange}
            nutrition={nutrition}
            modeSwitchNotice={modeSwitchNotice}
            onDismissModeNotice={() => setModeSwitchNotice('')}
            onNextStep={() => setActiveStep(2)}
          />
        )}

        {activeStep === 2 && (
          <StepKitchenPantry
            selectedFoodIds={selectedFoodIds}
            customFoods={customFoods}
            dietMode={goalProfile.dietMode}
            includeEggs={goalProfile.includeEggs}
            modeSwitchNotice={modeSwitchNotice}
            onDismissModeNotice={() => setModeSwitchNotice('')}
            onToggleFoodId={handleToggleFoodId}
            onAddCustomFood={handleAddCustomFood}
            onRemoveCustomFood={handleRemoveCustomFood}
            onApplyPreset={handleApplyPreset}
            onClearPantry={handleClearPantry}
            onPrevStep={() => setActiveStep(1)}
            onNextStep={() => setActiveStep(3)}
            messState={messState}
            activeMessMenu={activeMessMenu}
            syncingMess={syncingMess}
            onToggleMessEnabled={handleToggleMessEnabled}
            onSelectMessDay={handleSelectMessDay}
            onSetMessAutoToday={handleSetMessAutoToday}
            onToggleMessItemExcluded={handleToggleMessItemExcluded}
            onSyncLiveMess={handleSyncLiveMess}
            onDismissAutoUpgradeNotice={handleDismissAutoUpgradeNotice}
          />
        )}

        {activeStep === 3 && (
          <StepMealPlan
            plan={dietPlan}
            targets={nutrition}
            dietMode={goalProfile.dietMode}
            includeEggs={goalProfile.includeEggs}
            includeAddOns={includeAddOns}
            onToggleAddOns={setIncludeAddOns}
            onAdoptAddOnsToPantry={handleAdoptAddOnsToPantry}
            recipesByMeal={recipesByMeal}
            loadingMeals={loadingMeals}
            onGenerateRecipe={handleGenerateRecipe}
            onGenerateAllRecipes={handleGenerateAllRecipes}
            onOpenApiModal={() => setApiModalOpen(true)}
            onGoToKitchen={() => setActiveStep(2)}
            messEnabled={messState.enabled}
            messDayLabel={activeMessMenu.dayLabel}
            messAutoToday={messState.autoFollowToday}
            messAutoUpgradeNotice={messState.autoUpgradeNotice}
            onDismissAutoUpgradeNotice={handleDismissAutoUpgradeNotice}
            analyzingOutsideMeals={analyzingOutsideMeals}
            onAnalyzeOutsideMeal={handleAnalyzeOutsideMeal}
            onSelectOutsideProportion={handleSelectOutsideProportion}
            onRestoreMeal={handleRestoreMeal}
          />
        )}

        {activeStep === 4 && (
          <StepGymPlanner
            gymState={gymState}
            onUpdateGymState={handleUpdateGymState}
            activeMessMenu={activeMessMenu}
            dietMode={goalProfile.dietMode}
            includeEggs={goalProfile.includeEggs}
            roomExtraFoods={roomExtraFoods}
            selectedRoomIds={selectedFoodIds}
            onToggleRoomFood={handleToggleFoodId}
            onAddCustomFoodByName={handleAddCustomFoodByName}
            mealOverrides={mealOverrides}
            analyzingOutsideMeals={analyzingOutsideMeals}
            onAnalyzeOutsideMeal={handleAnalyzeOutsideMeal}
            onSelectOutsideProportion={handleSelectOutsideProportion}
            onRestoreMeal={handleRestoreMeal}
            onOpenApiModal={() => setApiModalOpen(true)}
          />
        )}
      </main>

      <PrintSummary
        goalProfile={goalProfile}
        nutrition={nutrition}
        plan={dietPlan}
        recipesByMeal={recipesByMeal}
        messEnabled={messState.enabled}
        messDayLabel={activeMessMenu.dayLabel}
      />

      <ApiSettingsModal
        isOpen={apiModalOpen}
        onClose={() => setApiModalOpen(false)}
        apiKeyInfo={apiKeyInfo}
        onSaveKey={handleSaveApiKey}
        onClearKey={handleClearApiKey}
      />
    </div>
  );
}
