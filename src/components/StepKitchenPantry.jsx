import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Check,
  X,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Trash2,
  ShieldAlert,
  Leaf,
  AlertCircle,
  CalendarDays,
  RefreshCw,
  ExternalLink,
  Utensils,
  Home,
} from 'lucide-react';
import {
  FOOD_DATABASE,
  FOOD_CATEGORIES,
  PANTRY_PRESETS,
  isFoodAllowedForDiet,
  inferCustomFoodProfile,
} from '../data/foodDatabase';
import {
  WEEKDAYS,
  RU_MESS_SOURCE_URL,
  getDayKeyForDate,
  getAllowedHostelRoomExtras,
} from '../data/ruMessMenu';

export default function StepKitchenPantry({
  selectedFoodIds,
  customFoods,
  dietMode,
  includeEggs,
  modeSwitchNotice,
  onDismissModeNotice,
  onToggleFoodId,
  onAddCustomFood,
  onRemoveCustomFood,
  onApplyPreset,
  onClearPantry,
  onPrevStep,
  onNextStep,
  // RU Mess Daily Sync props
  messState,
  activeMessMenu,
  syncingMess,
  onToggleMessEnabled,
  onSelectMessDay,
  onSetMessAutoToday,
  onToggleMessItemExcluded,
  onSyncLiveMess,
  onDismissAutoUpgradeNotice,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [customInput, setCustomInput] = useState('');
  const [customFeedback, setCustomFeedback] = useState(null);

  const selectedIdSet = useMemo(() => new Set(selectedFoodIds), [selectedFoodIds]);
  const todayKey = useMemo(() => getDayKeyForDate(), []);

  const visibleCategories = useMemo(() => {
    if (dietMode === 'veg' && !includeEggs) {
      return FOOD_CATEGORIES.filter((cat) => cat !== 'Eggs & Meat');
    }
    return FOOD_CATEGORIES;
  }, [dietMode, includeEggs]);

  const effectiveCategory = visibleCategories.includes(activeCategory)
    ? activeCategory
    : 'All';

  const allowedDatabaseFoods = useMemo(
    () => FOOD_DATABASE.filter((f) => isFoodAllowedForDiet(f, dietMode, includeEggs)),
    [dietMode, includeEggs]
  );

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allowedDatabaseFoods.filter((food) => {
      const catMatch = effectiveCategory === 'All' || food.category === effectiveCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        food.name.toLowerCase().includes(q) ||
        food.category.toLowerCase().includes(q) ||
        (food.aliases || []).some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [allowedDatabaseFoods, effectiveCategory, searchQuery]);

  const hostelExtras = useMemo(
    () => getAllowedHostelRoomExtras(dietMode, includeEggs),
    [dietMode, includeEggs]
  );

  const activeSelectedBuiltIn = useMemo(
    () => allowedDatabaseFoods.filter((f) => selectedIdSet.has(f.id)),
    [allowedDatabaseFoods, selectedIdSet]
  );

  const activeCustomFoods = useMemo(
    () => customFoods.filter((f) => isFoodAllowedForDiet(f, dietMode, includeEggs)),
    [customFoods, dietMode, includeEggs]
  );

  const excludedMessSet = useMemo(() => {
    const list = messState?.excludedMessIdsByDay?.[activeMessMenu.dayKey] || [];
    return new Set(list);
  }, [messState, activeMessMenu.dayKey]);

  const totalSelectedCount = messState.enabled
    ? activeMessMenu.activeFoods.length + activeSelectedBuiltIn.length + activeCustomFoods.length
    : activeSelectedBuiltIn.length + activeCustomFoods.length;

  const handleAddCustomSubmit = (e) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) return;

    const lower = trimmed.toLowerCase();

    const duplicateCustom = customFoods.some(
      (c) => c.name.trim().toLowerCase() === lower
    );
    if (duplicateCustom) {
      setCustomFeedback({
        type: 'error',
        text: `"${trimmed}" is already in your custom kitchen list.`,
      });
      return;
    }

    const matchingDbFood = FOOD_DATABASE.find(
      (f) =>
        f.name.toLowerCase() === lower ||
        (f.aliases || []).some((a) => a.toLowerCase() === lower)
    );

    if (matchingDbFood) {
      if (!isFoodAllowedForDiet(matchingDbFood, dietMode, includeEggs)) {
        setCustomFeedback({
          type: 'error',
          text: `"${matchingDbFood.name}" is hidden because ${
            dietMode === 'veg' ? 'Vegetarian' : 'current'
          } mode is active. Update Goal & Diet setup to include it.`,
        });
        return;
      }

      if (selectedIdSet.has(matchingDbFood.id)) {
        setCustomFeedback({
          type: 'info',
          text: `"${matchingDbFood.name}" is already selected in your ${
            messState.enabled ? 'room extras' : 'staples grid'
          }.`,
        });
      } else {
        onToggleFoodId(matchingDbFood.id);
        setCustomInput('');
        setCustomFeedback({
          type: 'success',
          text: `Selected "${matchingDbFood.name}" with full micronutrient data!`,
        });
      }
      return;
    }

    const inferred = inferCustomFoodProfile(trimmed);
    if (!isFoodAllowedForDiet(inferred, dietMode, includeEggs)) {
      setCustomFeedback({
        type: 'error',
        text: `"${trimmed}" appears to be non-vegetarian while Vegetarian mode is active.`,
      });
      return;
    }

    onAddCustomFood(inferred);
    setCustomInput('');
    setCustomFeedback({
      type: 'success',
      text: `Added "${inferred.name}" with smart baseline nutrition estimates.`,
    });
  };

  return (
    <div className="space-y-5">
      {/* Mode Switch Notice */}
      {modeSwitchNotice && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">Non-Veg items automatically filtered</p>
              <p className="mt-0.5 text-amber-900">{modeSwitchNotice}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissModeNotice}
            className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Kitchen Source Switcher: RU Mess Auto-Sync vs Custom Kitchen */}
      <section className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-stone-900">
              Kitchen Source Mode
            </h2>
            <p className="text-xs text-stone-500">
              Auto-sync daily with your RU Print hostel mess menu or build a custom home pantry
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-stone-200 bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => onToggleMessEnabled(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                messState.enabled
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Utensils className="h-3.5 w-3.5" />
              RU Mess Daily Auto-Sync
            </button>
            <button
              type="button"
              onClick={() => onToggleMessEnabled(false)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                !messState.enabled
                  ? 'bg-stone-900 text-white shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              Custom Home Kitchen
            </button>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* RU MESS AUTO-SYNC MODE                                              */}
      {/* =================================================================== */}
      {messState.enabled && (
        <>
          <section className="rounded-2xl border border-sky-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-900">
                    <CalendarDays className="h-3 w-3" />
                    {messState.autoFollowToday
                      ? `Auto-Upgrading Daily · Today (${activeMessMenu.dayLabel})`
                      : `Previewing ${activeMessMenu.dayLabel}`}
                  </span>
                  <a
                    href={RU_MESS_SOURCE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-700 hover:underline"
                  >
                    ru-print.vercel.app
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <h3 className="font-display mt-2 text-lg font-bold text-stone-900">
                  {activeMessMenu.dayLabel}&apos;s Mess Menu Ingredients
                </h3>
                <p className="mt-0.5 text-xs text-stone-500">
                  Kitchen items automatically rotate every day based on RU Print Portal. Tap any
                  dish below to skip/exclude items you don&apos;t eat today.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!messState.autoFollowToday && (
                  <button
                    type="button"
                    onClick={onSetMessAutoToday}
                    className="rounded-xl border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 cursor-pointer"
                  >
                    Snap to Today ({WEEKDAYS.find((d) => d.key === todayKey)?.short})
                  </button>
                )}
                <button
                  type="button"
                  disabled={syncingMess}
                  onClick={onSyncLiveMess}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncingMess ? 'animate-spin' : ''}`} />
                  {syncingMess ? 'Checking...' : 'Sync Live'}
                </button>
              </div>
            </div>

            {messState.autoUpgradeNotice?.text && (
              <div
                role="status"
                className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-950"
              >
                <div className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <p className="font-bold">Menu Automatically Upgraded!</p>
                    <p className="mt-0.5 text-emerald-900">{messState.autoUpgradeNotice.text}</p>
                  </div>
                </div>
                {onDismissAutoUpgradeNotice && (
                  <button
                    type="button"
                    onClick={onDismissAutoUpgradeNotice}
                    className="shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            )}
            {messState.liveSyncInfo?.message && (
              <p className="mt-3 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-[11px] text-stone-600">
                {messState.liveSyncInfo.message}
              </p>
            )}
            {messState.liveSyncInfo?.announcement && (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
                RU Print Notice: {messState.liveSyncInfo.announcement}
              </p>
            )}

            {/* Day of Week Selector */}
            <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Mess menu day selector">
              {WEEKDAYS.map((day) => {
                const isSelected = activeMessMenu.dayKey === day.key;
                const isToday = day.key === todayKey;
                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => onSelectMessDay(day.key)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'border-sky-600 bg-sky-600 text-white shadow-2xs'
                        : 'border-stone-200 bg-white text-stone-700 hover:border-sky-300 hover:bg-sky-50/50'
                    }`}
                  >
                    <span>{day.short}</span>
                    {isToday && (
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                          isSelected
                            ? 'bg-white/25 text-white'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        Today
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 4 Mess Slots Breakdown */}
            <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
              {[
                { id: 'breakfast', title: 'Breakfast' },
                { id: 'lunch', title: 'Lunch' },
                { id: 'snack', title: 'Snacks' },
                { id: 'dinner', title: 'Dinner' },
              ].map((slotMeta) => {
                const slot = activeMessMenu.slots[slotMeta.id];
                const timing = activeMessMenu.timings[slotMeta.id];
                return (
                  <div
                    key={slotMeta.id}
                    className="rounded-xl border border-stone-200 bg-stone-50/60 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-stone-200/70 pb-2">
                      <span className="font-display text-sm font-bold text-stone-900">
                        {slotMeta.title}
                      </span>
                      <span className="text-[11px] font-medium text-stone-500">{timing}</span>
                    </div>

                    <p className="mt-2 text-[11px] leading-relaxed text-stone-500">
                      <span className="font-semibold text-stone-700">Counter menu:</span>{' '}
                      {slot.starred.join(', ')} · {slot.sides.join(', ')}
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {slot.foods.map((food) => {
                        const isIncluded = !excludedMessSet.has(food.id);
                        return (
                          <button
                            key={food.id}
                            type="button"
                            aria-pressed={isIncluded}
                            onClick={() => onToggleMessItemExcluded(activeMessMenu.dayKey, food.id)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                              isIncluded
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                                : 'border-stone-200 bg-white text-stone-400 line-through'
                            }`}
                          >
                            {isIncluded ? (
                              <Check className="h-3 w-3 text-emerald-700" />
                            ) : (
                              <X className="h-3 w-3 text-stone-400" />
                            )}
                            {food.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Personal Hostel Room Extras */}
          <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-6">
            <div className="border-b border-stone-100 pb-3.5">
              <h3 className="font-display text-base font-bold text-stone-900">
                Personal Hostel-Room Extras (Persist Daily)
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                Select items you keep in your room or buy outside the mess (like soya, eggs from
                12 PM–12 AM, nuts, seeds, whey, or fruit) to combine with today&apos;s mess menu.
              </p>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {hostelExtras.map((food) => {
                const isSelected = selectedIdSet.has(food.id);
                return (
                  <button
                    key={food.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onToggleFoodId(food.id)}
                    className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/90 ring-1 ring-emerald-600/25'
                        : 'border-stone-200 bg-white hover:border-emerald-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-stone-900">{food.name}</p>
                      <p className="mt-0.5 truncate text-[11px] text-stone-500">
                        {food.servingLabel}
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-stone-600 tabular-nums">
                        {food.per100g.calories} kcal ·{' '}
                        <span className="font-semibold text-emerald-700">
                          {food.per100g.protein}g P
                        </span>
                        /100g
                      </p>
                    </div>
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        isSelected
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-stone-300 bg-white text-transparent'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* =================================================================== */}
      {/* CUSTOM HOME KITCHEN MODE (Full Database Picker)                      */}
      {/* =================================================================== */}
      {!messState.enabled && (
        <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold text-stone-900">
                  What&apos;s in My Kitchen?
                </h2>
                {dietMode === 'veg' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    <Leaf className="h-3 w-3" />
                    {includeEggs ? 'Vegetarian + Eggs Filter Active' : 'Strict Vegetarian Filter Active'}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-stone-500">
                Tap the ingredients you actually have at home right now. Missing items won&apos;t be faked in your plan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onApplyPreset(PANTRY_PRESETS.indianVeg.ids)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Typical Indian Veg
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset(PANTRY_PRESETS.highProteinVeg.ids)}
                className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                High-Protein Veg
              </button>
              {dietMode === 'nonveg' && (
                <button
                  type="button"
                  onClick={() => onApplyPreset(PANTRY_PRESETS.nonVegBalanced.ids)}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  Non-Veg Kitchen
                </button>
              )}
              <button
                type="button"
                onClick={onClearPantry}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All
              </button>
            </div>
          </div>

          {/* Search & Category Filter Tabs */}
          <div className="mt-5 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search staples (dal, paneer, poha, spinach, oats, rajma...)"
                aria-label="Search foods"
                className="w-full rounded-xl border border-stone-200 bg-stone-50/60 py-2.5 pr-9 pl-10 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {visibleCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    effectiveCategory === cat
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Multi-select Quick Chips Grid */}
          <div className="mt-4">
            {filteredFoods.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50 p-6 text-center text-xs text-stone-500">
                No staples match &ldquo;{searchQuery}&rdquo;. You can add it below as a custom ingredient!
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFoods.map((food) => {
                  const isSelected = selectedIdSet.has(food.id);
                  return (
                    <button
                      key={food.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onToggleFoodId(food.id)}
                      className={`flex items-start justify-between gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/90 ring-1 ring-emerald-600/25 shadow-2xs'
                          : 'border-stone-200 bg-white hover:border-emerald-300 hover:bg-stone-50/70'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-stone-900">
                          {food.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-stone-500">
                          {food.servingLabel}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-stone-600 tabular-nums">
                          {food.per100g.calories} kcal ·{' '}
                          <span className="font-semibold text-emerald-700">
                            {food.per100g.protein}g P
                          </span>{' '}
                          <span className="text-stone-400">/100g</span>
                        </p>
                      </div>
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isSelected
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-stone-300 bg-white text-transparent'
                        }`}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Custom Food Tag Input (Shared across Mess Mode & Home Kitchen Mode) */}
      <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-6">
        <form onSubmit={handleAddCustomSubmit}>
          <label htmlFor="custom-food-input" className="block text-xs font-semibold text-stone-700">
            Add Any Extra Ingredient (Custom Tag — e.g., Whey Protein, Makhana, Peanut Butter)
          </label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
            <input
              id="custom-food-input"
              type="text"
              value={customInput}
              onChange={(e) => {
                setCustomInput(e.target.value);
                if (customFeedback) setCustomFeedback(null);
              }}
              placeholder="e.g., Makhana, Quinoa, Whey Protein, Idli Batter, Avocado..."
              className="flex-1 rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!customInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Food
            </button>
          </div>

          {customFeedback && (
            <p
              className={`mt-2 flex items-center gap-1.5 text-xs ${
                customFeedback.type === 'error'
                  ? 'text-rose-700'
                  : customFeedback.type === 'success'
                    ? 'text-emerald-700'
                    : 'text-stone-600'
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {customFeedback.text}
            </p>
          )}
        </form>

        {activeCustomFoods.length > 0 && (
          <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50/70 p-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Custom Items ({activeCustomFoods.length})
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {activeCustomFoods.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900"
                >
                  <span>{item.name}</span>
                  <span className="text-[10px] font-normal text-emerald-700">
                    (~{item.per100g.protein}g P/100g)
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveCustomFood(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded-full p-0.5 hover:bg-emerald-200/70 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Bottom Selected Kitchen Summary & CTA */}
      <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold text-stone-900">
              Active Daily Inventory ({totalSelectedCount})
            </h3>
            <p className="text-xs text-stone-500">
              {messState.enabled
                ? `${activeMessMenu.activeFoods.length} items from ${activeMessMenu.dayLabel}'s RU Mess + ${activeSelectedBuiltIn.length + activeCustomFoods.length} room extras`
                : totalSelectedCount === 0
                  ? 'Your kitchen is currently empty — you can still preview the plan and see recommended staples.'
                  : 'Ready to build an honest daily meal plan from these ingredients.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onPrevStep}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Goal
            </button>
            <button
              type="button"
              onClick={onNextStep}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 cursor-pointer"
            >
              Generate Meal Plan
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
