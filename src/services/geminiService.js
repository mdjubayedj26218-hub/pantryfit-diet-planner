/**
 * PantryFit Diet Planner — Dedicated Gemini API & Offline Recipe Service
 * ---------------------------------------------------------------------------
 * Migrated to the Gemini Interactions API (`ai.interactions.create`) with
 * `gemini-helium` (and automatic `gemini-3.5-flash-lite` fallback on transient
 * high-demand 503 responses) using structured JSON `response_format`.
 *
 * Supports both Google AI Studio `AIza...` keys and `AQ....` authorization keys.
 *
 * Execution & key resolution priority:
 *   1. Optional personal API key saved by the user in localStorage (API Settings)
 *   2. Secured Backend Proxy (`POST /api/chat`) — uses hidden server GEMINI_API_KEY
 *   3. Optional static client env (`VITE_GEMINI_API_KEY` if explicitly set)
 *   4. Graceful offline rule-based fallback builder
 */

export const GEMINI_MODEL = 'gemini-helium';
export const GEMINI_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
export const GEMINI_FAST_MODEL = 'gemini-3.5-flash-lite';
export const INTERACTIONS_REST_URL = 'https://generativelanguage.googleapis.com/v1/interactions';
export const BACKEND_CHAT_ENDPOINT = '/api/chat';
export const STORAGE_KEY_GEMINI_API = 'pantryfit_v1_gemini_api_key';
const STORAGE_KEY_OUTSIDE_CACHE = 'pantryfit_v1_outside_meal_cache';
const outsideMealMemoryCache = new Map();

/**
 * Plain JSON Schema for structured output via Interactions API `response_format`.
 */
export const RECIPE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    recipeName: {
      type: 'string',
      description: 'Appetizing, practical home-cooked dish name.',
    },
    prepTime: {
      type: 'string',
      description: 'Short prep time string, e.g. "10 mins".',
    },
    cookTime: {
      type: 'string',
      description: 'Short cook time string, e.g. "15 mins".',
    },
    ingredientsWithMeasurements: {
      type: 'array',
      items: { type: 'string' },
      description: 'List of ingredients with exact gram/household measurements plus basic pantry spices.',
    },
    stepByStepInstructions: {
      type: 'array',
      items: { type: 'string' },
      description: 'Clear, concise numbered-ready cooking steps.',
    },
    healthyCookingTip: {
      type: 'string',
      description: 'One practical nutrition or cooking tip tailored to this meal.',
    },
  },
  required: [
    'recipeName',
    'prepTime',
    'cookTime',
    'ingredientsWithMeasurements',
    'stepByStepInstructions',
    'healthyCookingTip',
  ],
};

/**
 * Plain JSON Schema for analyzing any custom / restaurant / ordered meal
 * with multiple realistic portion options and full macro + micronutrient density per 100g.
 */
export const OUTSIDE_MEAL_SCHEMA = {
  type: 'object',
  properties: {
    dishName: {
      type: 'string',
      description: 'Clean standardized dish name, e.g. "Hyderabadi Chicken Biryani".',
    },
    dietType: {
      type: 'string',
      enum: ['veg', 'egg', 'nonveg'],
      description: 'Dietary classification of the dish: veg, egg, or nonveg.',
    },
    per100g: {
      type: 'object',
      description: 'Accurate nutritional values strictly per 100g of ready-to-eat cooked dish.',
      properties: {
        calories: { type: 'number' },
        protein: { type: 'number' },
        carbs: { type: 'number' },
        fats: { type: 'number' },
        fiber: { type: 'number' },
        iron: { type: 'number', description: 'mg per 100g' },
        calcium: { type: 'number', description: 'mg per 100g' },
        b12: { type: 'number', description: 'mcg per 100g' },
        omega3: { type: 'number', description: 'grams per 100g' },
      },
      required: ['calories', 'protein', 'carbs', 'fats', 'fiber', 'iron', 'calcium', 'b12', 'omega3'],
    },
    portionOptions: {
      type: 'array',
      description: '3 to 4 realistic restaurant/takeout/home portion sizes from small to large.',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string', description: 'e.g. "Half / Small Plate"' },
          grams: { type: 'number', description: 'Realistic cooked edible weight in grams' },
          description: { type: 'string', description: 'e.g. "1 small bowl / half box"' },
        },
        required: ['id', 'label', 'grams', 'description'],
      },
    },
    nutritionNotes: {
      type: 'string',
      description: 'Concise practical note on hidden oil, protein density, or how to balance the rest of the day.',
    },
  },
  required: ['dishName', 'dietType', 'per100g', 'portionOptions', 'nutritionNotes'],
};

let proxyStatusState = {
  checked: false,
  configured: false,
  defaultModel: GEMINI_MODEL,
  fastModel: GEMINI_FAST_MODEL,
};

export function setProxyStatus(patch) {
  proxyStatusState = { ...proxyStatusState, ...patch };
}

export function getProxyStatus() {
  return { ...proxyStatusState };
}

export async function checkChatProxyStatus(endpoint = BACKEND_CHAT_ENDPOINT) {
  if (typeof fetch === 'undefined') {
    return { ...proxyStatusState };
  }
  try {
    const signal =
      typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
        ? AbortSignal.timeout(4000)
        : undefined;
    const res = await fetch(endpoint, {
      method: 'GET',
      cache: 'no-store',
      ...(signal ? { signal } : {}),
    });
    const contentType = res.headers?.get?.('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      proxyStatusState = { ...proxyStatusState, checked: true, configured: false };
      return { ...proxyStatusState };
    }
    const data = await res.json();
    proxyStatusState = {
      checked: true,
      configured: Boolean(data?.configured),
      defaultModel: data?.models?.default || GEMINI_MODEL,
      fastModel: data?.models?.fast || GEMINI_FAST_MODEL,
    };
    return { ...proxyStatusState };
  } catch {
    proxyStatusState = { ...proxyStatusState, checked: true, configured: false };
    return { ...proxyStatusState };
  }
}

export function getEnvApiKey() {
  // Never read server-only GEMINI_API_KEY in client code; only allow explicit VITE_ override if needed.
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return String(import.meta.env.VITE_GEMINI_API_KEY || '').trim();
  }
  return '';
}

export function getStoredApiKey() {
  if (typeof window === 'undefined' || !window.localStorage) return '';
  try {
    return (window.localStorage.getItem(STORAGE_KEY_GEMINI_API) || '').trim();
  } catch {
    return '';
  }
}

export function saveStoredApiKey(key) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const trimmed = String(key || '').trim();
    if (trimmed) {
      window.localStorage.setItem(STORAGE_KEY_GEMINI_API, trimmed);
    } else {
      window.localStorage.removeItem(STORAGE_KEY_GEMINI_API);
    }
  } catch {
    // ignore storage quota/private mode errors
  }
}

export function clearStoredApiKey() {
  saveStoredApiKey('');
}

export function maskApiKey(key) {
  if (!key || key.length < 10) return key ? '••••••••' : '';
  return `${key.slice(0, 6)}••••••${key.slice(-4)}`;
}

export function getActiveApiKeyInfo() {
  const stored = getStoredApiKey();
  if (stored) {
    return {
      apiKey: stored,
      source: 'localStorage',
      maskedKey: maskApiKey(stored),
      hasKey: true,
      proxyConfigured: proxyStatusState.configured,
    };
  }
  if (proxyStatusState.configured) {
    return {
      apiKey: '',
      source: 'proxy',
      maskedKey: 'Secured via /api/chat',
      hasKey: true,
      proxyConfigured: true,
    };
  }
  const envKey = getEnvApiKey();
  if (envKey) {
    return {
      apiKey: envKey,
      source: 'env',
      maskedKey: maskApiKey(envKey),
      hasKey: true,
      proxyConfigured: proxyStatusState.configured,
    };
  }
  return {
    apiKey: '',
    source: 'none',
    maskedKey: '',
    hasKey: false,
    proxyConfigured: proxyStatusState.configured,
  };
}

export function isAuthorizationApiKey(apiKey) {
  return String(apiKey || '').trim().startsWith('AQ.');
}

export function getDietRestrictionText(dietMode, includeEggs) {
  if (dietMode === 'nonveg') {
    return 'Non-Vegetarian (meat, poultry, fish, eggs, dairy, and plant foods allowed)';
  }
  if (includeEggs) {
    return 'Vegetarian (Egg-inclusive / Eggetarian: NO meat, poultry, or fish; eggs, dairy, and plant foods allowed)';
  }
  return 'Strict Vegetarian (NO meat, poultry, fish, or eggs; dairy and plant foods allowed)';
}

/**
 * Editable prompt template for meal recipe generation.
 */
export function buildRecipePrompt({
  meal,
  dietMode,
  includeEggs,
  goalType = 'lose',
  previousRecipeName = '',
  variationIndex = 0,
}) {
  const dietLabel = getDietRestrictionText(dietMode, includeEggs);
  const hasMessItems = meal.items.some((item) => item.food.isMessItem);
  const ingredientLines = meal.items
    .map(
      (item) =>
        `- ${item.food.name}${item.food.isMessItem ? ' [Served cooked in hostel mess]' : ' [Room staple / add-on]'}: ${item.grams}g (${item.portionText})`
    )
    .join('\n');

  const regenerationClause = previousRecipeName
    ? `\nIMPORTANT VARIATION REQUEST: Avoid repeating "${previousRecipeName}". Create a fresh, noticeably different flavor profile or plating style (variation #${variationIndex + 1}).`
    : '';

  const contextInstruction = hasMessItems
    ? `This student eats at their university hostel mess (RU Print Portal menu) and combines cooked mess dishes with personal room staples/add-ons.
Create ONE practical, realistic mess-plate & room-upgrade preparation for ${meal.label} using ONLY the listed mess items and room staples (plus basic condiments like salt, black pepper, chaat masala, roasted jeera, or lemon juice).
For items marked [Served cooked in hostel mess], treat them as already cooked on the mess counter—focus on smart portioning, pairing order, and easy hostel-room assembly (minimal/no stove cooking required unless using raw room eggs/soya).`
    : `Create ONE practical, delicious, single-serving recipe for ${meal.label} using ONLY the ingredients listed below plus zero-calorie basic kitchen staples (water, salt, black pepper, turmeric, cumin/jeera, coriander powder, chili, garlic, ginger, curry leaves, lemon juice).`;

  return `You are an expert home-style Indian & hostel nutrition chef.
${contextInstruction}

DO NOT add extra calorie-dense ingredients (like extra cheese, butter, cream, sugar, or meats) that are not in the list.

Meal Slot: ${meal.label}
Dietary Restriction (STRICT): ${dietLabel}
User Goal Context: ${goalType === 'lose' ? 'Fat loss / high satiety' : goalType === 'gain' ? 'Lean muscle & calorie support' : 'Balanced maintenance'}
Planned Meal Macros: ~${meal.totals.calories} kcal, ~${meal.totals.protein}g protein (Meal target: ~${meal.targetCalories} kcal, ~${meal.targetProtein}g protein)

Available Meal Ingredients & Planned Quantities:
${ingredientLines}
${regenerationClause}

Return valid JSON matching the requested schema with practical measurements, 4–6 clear steps, and one concise healthy cooking tip.`;
}

/**
 * Extracts text cleanly from an Interactions API response object (SDK or raw REST).
 */
export function extractInteractionOutputText(interaction) {
  if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text;
  }
  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  const parts = [];
  for (const step of steps) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const content of step.content) {
        if (content?.type === 'text' && typeof content.text === 'string') {
          parts.push(content.text);
        }
      }
    }
  }
  return parts.join('\n').trim();
}

/**
 * Safely parses and validates the JSON structure returned by Gemini.
 */
export function parseGeminiRecipeResponse(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty response from Gemini API.');
  }

  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('Gemini returned malformed JSON.');
  }

  const recipeName = String(parsed.recipeName || '').trim();
  const prepTime = String(parsed.prepTime || '10 mins').trim();
  const cookTime = String(parsed.cookTime || '15 mins').trim();
  const ingredients = Array.isArray(parsed.ingredientsWithMeasurements)
    ? parsed.ingredientsWithMeasurements.map((s) => String(s).trim()).filter(Boolean)
    : [];
  const steps = Array.isArray(parsed.stepByStepInstructions)
    ? parsed.stepByStepInstructions.map((s) => String(s).trim()).filter(Boolean)
    : [];
  const healthyCookingTip = String(
    parsed.healthyCookingTip || 'Season with fresh lemon juice and herbs right before serving.'
  ).trim();

  if (!recipeName || ingredients.length === 0 || steps.length === 0) {
    throw new Error('Gemini response missed required recipe fields.');
  }

  return {
    recipeName,
    prepTime,
    cookTime,
    ingredientsWithMeasurements: ingredients,
    stepByStepInstructions: steps,
    healthyCookingTip,
  };
}

function classifyGeminiError(err, { viaProxy = false } = {}) {
  const rawMsg = String(err?.message || err || '');
  const msg = rawMsg.toLowerCase();
  const status = err?.status || err?.code;
  const code = String(err?.code || '');

  if (code === 'PROXY_NOT_CONFIGURED' || code === 'PROXY_UNAVAILABLE') {
    return {
      code: 'NO_API_KEY',
      message:
        'Offline AI fallback active (server GEMINI_API_KEY is not configured yet). Add a personal key in API Settings or set GEMINI_API_KEY on the server.',
    };
  }

  if (
    status === 401 ||
    status === 403 ||
    code === 'UPSTREAM_INVALID_KEY' ||
    msg.includes('api_key_invalid') ||
    msg.includes('api key not valid') ||
    msg.includes('permission') ||
    msg.includes('unauthorized')
  ) {
    return {
      code: 'INVALID_KEY',
      message: viaProxy
        ? 'The server Gemini API key appears invalid or unauthorized. Update Vercel GEMINI_API_KEY or set a personal key in API Settings.'
        : 'Your Gemini API key appears invalid or unauthorized. Check API Settings to update it.',
    };
  }
  if (
    status === 429 ||
    code === 'RATE_LIMIT' ||
    msg.includes('quota') ||
    msg.includes('rate limit') ||
    msg.includes('resource_exhausted')
  ) {
    return {
      code: 'RATE_LIMIT',
      message: 'Gemini API rate limit reached. Showing our offline chef result instead — try again shortly.',
    };
  }
  if (
    status === 503 ||
    code === 'UPSTREAM_UNAVAILABLE' ||
    msg.includes('service_unavailable') ||
    msg.includes('high demand')
  ) {
    return {
      code: 'RATE_LIMIT',
      message: 'Gemini servers are experiencing high demand right now. Showing our offline result instead.',
    };
  }
  if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('offline')) {
    return {
      code: 'NETWORK_ERROR',
      message: 'Network unavailable for Gemini API. Showing our offline result instead.',
    };
  }
  return {
    code: 'API_ERROR',
    message: 'Could not reach Gemini right now. Showing a smart offline estimate built from your ingredients.',
  };
}

export async function callBackendChatProxy({
  endpoint = BACKEND_CHAT_ENDPOINT,
  task = 'chat',
  input,
  responseFormat,
  generationConfig,
  primaryModel = GEMINI_MODEL,
  secondaryModel = GEMINI_FALLBACK_MODEL,
}) {
  const signal =
    typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(24000)
      : undefined;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    ...(signal ? { signal } : {}),
    body: JSON.stringify({
      task,
      input,
      model: primaryModel,
      fallbackModel: secondaryModel,
      ...(responseFormat ? { response_format: responseFormat } : {}),
      ...(generationConfig ? { generation_config: generationConfig } : {}),
    }),
  });

  const contentType = res.headers?.get?.('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error('Backend /api/chat endpoint is not active on this host.');
    err.status = res.status || 404;
    err.code = 'PROXY_UNAVAILABLE';
    throw err;
  }

  const data = await res.json();
  if (!res.ok || !data?.ok) {
    const err = new Error(data?.error || data?.message || `HTTP ${res.status}`);
    err.status = data?.status || res.status || 500;
    err.code = data?.code || 'UPSTREAM_ERROR';
    throw err;
  }

  proxyStatusState = { ...proxyStatusState, checked: true, configured: true };
  return {
    model: data?.model || primaryModel,
    text: String(data?.text || ''),
    via: 'server-proxy',
  };
}

async function callInteractionsDirectRest({ apiKey, model, input, responseFormat, generationConfig }) {
  const signal =
    typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(12000)
      : undefined;

  const res = await fetch(INTERACTIONS_REST_URL, {
    method: 'POST',
    // Omit Api-Revision header in direct browser calls so Google's CORS preflight succeeds cleanly
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    ...(signal ? { signal } : {}),
    body: JSON.stringify({
      model,
      input,
      store: false,
      ...(responseFormat ? { response_format: responseFormat } : {}),
      ...(generationConfig ? { generation_config: generationConfig } : {}),
    }),
  });

  const data = await res.json();
  if (!res.ok || data?.error) {
    const err = new Error(data?.error?.message || `HTTP ${res.status}`);
    err.status = res.status || (data?.error?.code === 'service_unavailable' ? 503 : 500);
    err.code = data?.error?.code;
    throw err;
  }

  return {
    model: data?.model || model,
    text: extractInteractionOutputText(data),
  };
}

async function invokeGeminiInteraction({
  apiKey,
  input,
  responseFormat,
  generationConfig,
  primaryModel = GEMINI_MODEL,
  secondaryModel = GEMINI_FALLBACK_MODEL,
}) {
  const cleanKey = String(apiKey || '').trim();

  // Call CORS-safe Interactions REST endpoint directly first (avoids sandbox/local proxy timeout overhead)
  try {
    return await callInteractionsDirectRest({
      apiKey: cleanKey,
      model: primaryModel,
      input,
      responseFormat,
      generationConfig,
    });
  } catch (err) {
    const msg = String(err?.message || '').toLowerCase();
    const isTransient =
      err?.status === 503 ||
      err?.code === 'service_unavailable' ||
      msg.includes('high demand') ||
      err?.name === 'TimeoutError';

    if (isTransient && secondaryModel && secondaryModel !== primaryModel) {
      return callInteractionsDirectRest({
        apiKey: cleanKey,
        model: secondaryModel,
        input,
        responseFormat,
        generationConfig,
      });
    }
    throw err;
  }
}

/**
 * Generates a structured recipe via /api/chat backend proxy (preferred for visitors
 * so the owner's GEMINI_API_KEY stays hidden) or a personal client key if provided,
 * falling back to the deterministic offline chef builder if unconfigured or offline.
 */
export async function generateMealRecipe({
  meal,
  dietMode,
  includeEggs,
  goalType = 'lose',
  previousRecipeName = '',
  variationIndex = 0,
  overrideApiKey = '',
  proxyEndpoint = '',
}) {
  if (!meal || !meal.items || meal.items.length === 0) {
    return {
      recipe: null,
      source: 'empty',
      notice: 'Add ingredients to your kitchen to generate a recipe for this meal.',
    };
  }

  const explicitKey = String(
    overrideApiKey || getStoredApiKey() || getEnvApiKey() || ''
  ).trim();
  const explicitSource = overrideApiKey
    ? 'override'
    : getStoredApiKey()
      ? 'localStorage'
      : getEnvApiKey()
        ? 'env'
        : 'none';
  const useBackendProxy = !explicitKey && (Boolean(proxyEndpoint) || typeof window !== 'undefined');

  if (!explicitKey && !useBackendProxy) {
    const fallback = buildFallbackRecipe({ meal, dietMode, includeEggs, variationIndex });
    return {
      recipe: fallback,
      source: 'fallback',
      noticeCode: 'NO_API_KEY',
      notice:
        'Offline Chef Recipe active (no Gemini API key configured). Add a free Google AI Studio key in API Settings for AI-personalized recipes.',
    };
  }

  try {
    const prompt = buildRecipePrompt({
      meal,
      dietMode,
      includeEggs,
      goalType,
      previousRecipeName,
      variationIndex,
    });

    const responseFormat = {
      type: 'text',
      mime_type: 'application/json',
      schema: RECIPE_RESPONSE_SCHEMA,
    };
    const generationConfig = {
      thinking_level: 'minimal',
    };

    const response = useBackendProxy
      ? await callBackendChatProxy({
          endpoint: proxyEndpoint || BACKEND_CHAT_ENDPOINT,
          task: 'recipe',
          input: prompt,
          responseFormat,
          generationConfig,
          primaryModel: GEMINI_FAST_MODEL,
          secondaryModel: GEMINI_FALLBACK_MODEL,
        })
      : await invokeGeminiInteraction({
          apiKey: explicitKey,
          primaryModel: GEMINI_FAST_MODEL,
          secondaryModel: GEMINI_FALLBACK_MODEL,
          input: prompt,
          responseFormat,
          generationConfig,
        });

    const rawText = typeof response?.text === 'string' ? response.text : '';
    const recipe = parseGeminiRecipeResponse(rawText);

    return {
      recipe,
      source: 'gemini',
      model: response?.model || GEMINI_MODEL,
      keySource: useBackendProxy ? 'proxy' : explicitSource,
      via: useBackendProxy ? 'server-proxy' : 'direct',
      notice: null,
    };
  } catch (err) {
    const classified = classifyGeminiError(err, { viaProxy: useBackendProxy });
    const fallback = buildFallbackRecipe({ meal, dietMode, includeEggs, variationIndex });
    return {
      recipe: fallback,
      source: 'fallback',
      noticeCode: classified.code,
      notice: classified.message,
    };
  }
}

/**
 * Lightweight validation check used by the API Settings modal "Test Connection" button.
 * Tests either a supplied personal key OR the `/api/chat` backend proxy when empty.
 */
export async function testGeminiApiKey(
  apiKey = '',
  { testProxy = false, proxyEndpoint = BACKEND_CHAT_ENDPOINT } = {}
) {
  const cleanKey = String(apiKey || '').trim();
  const shouldTestProxy =
    !cleanKey && (testProxy || proxyStatusState.configured || typeof window !== 'undefined');

  if (!cleanKey && !shouldTestProxy) {
    return { ok: false, message: 'Please enter an API key first.' };
  }

  try {
    const testSchema = {
      type: 'object',
      properties: { status: { type: 'string' } },
      required: ['status'],
    };

    const res = shouldTestProxy
      ? await callBackendChatProxy({
          endpoint: proxyEndpoint,
          task: 'health_check',
          primaryModel: GEMINI_FAST_MODEL,
          secondaryModel: GEMINI_FALLBACK_MODEL,
          input: 'Respond with JSON: {"status":"ok"}',
          responseFormat: {
            type: 'text',
            mime_type: 'application/json',
            schema: testSchema,
          },
          generationConfig: {
            thinking_level: 'minimal',
          },
        })
      : await invokeGeminiInteraction({
          apiKey: cleanKey,
          primaryModel: GEMINI_FAST_MODEL,
          secondaryModel: GEMINI_FALLBACK_MODEL,
          input: 'Respond with JSON: {"status":"ok"}',
          responseFormat: {
            type: 'text',
            mime_type: 'application/json',
            schema: testSchema,
          },
          generationConfig: {
            thinking_level: 'minimal',
          },
        });

    if (res?.text) {
      return {
        ok: true,
        via: shouldTestProxy ? 'server-proxy' : 'direct',
        message: shouldTestProxy
          ? `Connected securely through /api/chat backend proxy (${res.model || GEMINI_FAST_MODEL}). Hidden GEMINI_API_KEY stayed on server.`
          : `Connected to ${res.model || GEMINI_MODEL} via Gemini Interactions API successfully.`,
      };
    }
    return { ok: false, message: 'Received empty response from Gemini.' };
  } catch (err) {
    const classified = classifyGeminiError(err, { viaProxy: shouldTestProxy });
    return { ok: false, message: classified.message };
  }
}

/**
 * Deterministic rule-based offline recipe builder.
 * Guarantees a coherent, culturally natural Indian/everyday home recipe
 * matching the exact JSON structure even without an internet connection or API key.
 */
export function buildFallbackRecipe({ meal, dietMode, includeEggs, variationIndex = 0 }) {
  const items = meal.items || [];
  const ids = new Set(items.map((i) => i.food.id));
  const hasId = (id) => ids.has(id);
  const names = items.map((i) => i.food.name);

  const ingredientsWithMeasurements = items.map(
    (item) => `${item.food.name} — ${item.grams}g (${item.portionText})`
  );
  if (meal.id === 'breakfast' && (hasId('oats') || hasId('milk') || hasId('banana'))) {
    ingredientsWithMeasurements.push('Pinch of cinnamon or cardamom powder + water as needed');
  } else {
    ingredientsWithMeasurements.push(
      'Basic pantry spices to taste: turmeric, cumin (jeera), salt, black pepper, & fresh lemon juice'
    );
  }

  let recipeName = `${meal.label} Pantry Bowl`;
  let prepTime = '8 mins';
  let cookTime = '12 mins';
  let stepByStepInstructions = [];
  let healthyCookingTip =
    'Finish with a squeeze of fresh lemon juice after turning off the heat to brighten flavor and aid iron absorption.';

  const v = variationIndex % 2;
  const hasMessDishes = items.some((i) => i.food.isMessItem);

  if (hasMessDishes) {
    const messItemsList = items.filter((i) => i.food.isMessItem).map((i) => i.food.name);
    const roomExtrasList = items.filter((i) => !i.food.isMessItem).map((i) => i.food.name);
    const prepLabel =
      meal.id === 'breakfast'
        ? v === 0
          ? 'Smart Hostel Mess Breakfast Plate'
          : 'High-Satiety Mess Morning Combo'
        : meal.id === 'snack'
          ? v === 0
            ? 'Portion-Controlled Mess Evening Fuel'
            : 'Balanced Hostel Tea-Time Plate'
          : v === 0
            ? `Balanced RU Mess ${meal.label} Thali`
            : `Protein-First Mess ${meal.label} Assembly`;

    return {
      recipeName: prepLabel,
      prepTime: '5 mins',
      cookTime: roomExtrasList.some((n) => /soya|egg|paneer|besan/i.test(n)) ? '8 mins' : '0 mins',
      ingredientsWithMeasurements,
      stepByStepInstructions: [
        `Collect today's cooked mess portions cleanly: ${messItemsList.join(', ') || 'selected mess items'}.`,
        'Start with salad/soup or protein items (dal, soya, paneer, chana, curd) before filling up on rice, chapati, or fried sides.',
        roomExtrasList.length > 0
          ? `Pair with your room add-ons (${roomExtrasList.join(', ')}) — sprinkle seeds onto curd/salad or prepare kettle/pan protein first.`
          : 'Season dal, curd, or salad with a pinch of roasted jeera, black pepper, or fresh lemon juice.',
        'Measure portions loosely using standard katori/plate counts so you stay aligned with your daily calorie & protein goal.',
      ],
      healthyCookingTip:
        'Eating salad and dal/protein first at the mess counter naturally improves satiety and prevents carb overshoot.',
    };
  }

  if (meal.id === 'breakfast') {
    if (hasId('oats')) {
      recipeName =
        v === 0
          ? hasId('milk')
            ? 'Warm Masala/Spiced Oats & Fruit Power Bowl'
            : 'Savory Vegetable Masala Oats'
          : hasId('milk')
            ? 'Overnight-Style Creamy Oats & Nut Bowl'
            : 'Toasted Oats & Sprouts Skillet';
      prepTime = '5 mins';
      cookTime = '8 mins';
      if (hasId('milk') || hasId('banana') || hasId('apple')) {
        stepByStepInstructions = [
          'Dry-toast the rolled oats in a non-stick pan for 2 minutes until lightly nutty.',
          hasId('milk')
            ? 'Pour in the milk (plus 1/3 cup water) and simmer 4–5 minutes until creamy.'
            : 'Add 1 cup water and simmer 4–5 minutes until soft and thick.',
          'Slice any fruit (banana/apple/guava) and roughly chop nuts or seeds.',
          'Transfer oats to a bowl, top with fruit, nuts/seeds, and a pinch of cinnamon; serve warm.',
        ];
        healthyCookingTip =
          'Toasting rolled oats before simmering lowers cooking time and enhances texture without needing added sugar.';
      } else {
        stepByStepInstructions = [
          'Dry-roast oats for 2 minutes and set aside.',
          'Sauté finely chopped aromatics/veggies with cumin and turmeric on medium heat for 3 minutes.',
          'Add 1.25 cups water and salt, bring to a boil, then stir in oats and cook 3–4 minutes.',
          'Fold in cooked protein (eggs/paneer/sprouts if included) and serve hot with black pepper.',
        ];
      }
    } else if (hasId('poha')) {
      recipeName = v === 0 ? 'Kanda-Veggie Protein Poha' : 'Lemon-Turmeric Masala Poha Bowl';
      prepTime = '10 mins';
      cookTime = '10 mins';
      stepByStepInstructions = [
        'Rinse poha in a strainer for 20 seconds and let it drain until soft (avoid oversoaking).',
        'Temper cumin/mustard seeds in a pan, sauté onions and chopped veggies with turmeric and salt for 3–4 minutes.',
        'Fold in the drained poha gently and steam covered on low heat for 2 minutes.',
        'Top with roasted nuts/peanuts, paired protein side (curd/eggs/sprouts), and fresh lemon juice.',
      ];
    } else if (hasId('eggs') && (dietMode === 'nonveg' || includeEggs)) {
      recipeName = v === 0 ? 'Herbed Vegetable Masala Omelette Plate' : 'Spiced Egg Bhurji & Toast/Roti';
      prepTime = '5 mins';
      cookTime = '8 mins';
      stepByStepInstructions = [
        'Whisk whole eggs with a pinch of salt, black pepper, turmeric, and finely chopped onions/tomatoes/spinach.',
        'Cook on a lightly greased pan over medium-low heat until set (or scramble gently for bhurji).',
        'Warm your paired carb (rotis/daliya) and serve alongside fruit or curd.',
      ];
    } else if (hasId('besan')) {
      recipeName = v === 0 ? 'Crispy Vegetable Besan Chilla' : 'Savory Spiced Gram-Flour Pancakes';
      prepTime = '8 mins';
      cookTime = '10 mins';
      stepByStepInstructions = [
        'Whisk besan with water, turmeric, cumin, salt, and grated/chopped veggies into a pourable batter.',
        'Spread thinly onto a hot non-stick tawa and cook 2–3 minutes per side until golden.',
        'Serve hot with plain curd or fruit on the side.',
      ];
    } else {
      recipeName = 'High-Protein Home Breakfast Plate';
      stepByStepInstructions = [
        `Prep and measure your morning ingredients: ${names.slice(0, 4).join(', ')}.`,
        'Cook grains/proteins gently on medium heat with minimal added oil and warming spices (cumin, turmeric, black pepper).',
        'Plate fresh fruits/dairy alongside warm items for steady morning energy.',
      ];
    }
  } else if (meal.id === 'snack') {
    if (hasId('moong_sprouts') || hasId('kala_chana') || hasId('chickpeas')) {
      recipeName =
        v === 0 ? 'Chatpata Chana/Sprouts Chaat Bowl' : 'Roasted Spiced Chickpea & Seed Crunch';
      prepTime = '7 mins';
      cookTime = '5 mins';
      stepByStepInstructions = [
        'Lightly steam sprouts or boil/dry-roast soaked chana with cumin and turmeric until crisp-tender.',
        'Toss in a bowl with diced tomatoes, onions, cucumber, black pepper, and fresh lemon juice.',
        'Serve alongside any planned fruit, curd, or nuts/seeds for lasting evening fullness.',
      ];
      healthyCookingTip =
        'Adding fresh lemon juice to pulses boosts non-heme iron absorption significantly.';
    } else if (hasId('greek_yogurt') || hasId('curd')) {
      recipeName =
        v === 0 ? 'Spiced Fruit, Nut & Yogurt Parfait' : 'Cooling Herb Raita & Crunchy Seed Bowl';
      prepTime = '5 mins';
      cookTime = '0 mins';
      stepByStepInstructions = [
        'Whisk curd/yogurt smoothly with a pinch of roasted cumin (savory) or cinnamon (sweet).',
        'Top with chopped seasonal fruit or crunchy cucumber and sprinkle almonds/walnuts/chia/flaxseeds.',
        'Chill briefly or enjoy immediately.',
      ];
    } else {
      recipeName = v === 0 ? 'Balanced Evening Fuel Plate' : 'Spiced Pantry Mini-Snack Combo';
      prepTime = '5 mins';
      cookTime = '5 mins';
      stepByStepInstructions = [
        `Portion out your evening items (${names.join(', ')}).`,
        'If using raw seeds/nuts or poha, dry-toast lightly for 2 minutes with a pinch of salt or chaat masala.',
        'Pair fresh fruit or dairy directly alongside for balanced blood sugar.',
      ];
    }
  } else {
    const hasChicken = hasId('chicken_breast') || hasId('chicken_curry_cut');
    const hasFish = hasId('indian_fish') || hasId('fatty_fish');
    const hasPaneer = hasId('paneer');
    const hasSoya = hasId('soya_chunks');
    const hasDal =
      hasId('toor_dal') || hasId('moong_dal') || hasId('masoor_dal') || hasId('rajma') || hasId('chickpeas');

    if (hasChicken && dietMode === 'nonveg') {
      recipeName =
        v === 0
          ? 'Home-Style Jeera-Garlic Chicken Skillet & Sides'
          : 'Lightly Spiced Tomato-Onion Chicken Masala';
      prepTime = '10 mins';
      cookTime = '18 mins';
      stepByStepInstructions = [
        'Marinate chicken pieces with turmeric, salt, pepper, ginger-garlic, and lemon juice for 10 minutes.',
        'Sauté onions and tomatoes in the measured cooking fat (or non-stick pan with splash of water) until soft.',
        'Add chicken and cook covered 12–15 minutes until cooked through and tender.',
        'Serve hot with your measured rotis/rice, veggies, and curd side.',
      ];
    } else if (hasFish && dietMode === 'nonveg') {
      recipeName = v === 0 ? 'Tawa Turmeric-Lemon Fish & Veggie Thali' : 'Light Coastal Fish Curry Bowl';
      prepTime = '10 mins';
      cookTime = '14 mins';
      stepByStepInstructions = [
        'Rub fish fillets with turmeric, chili/pepper, salt, and lemon juice.',
        'Pan-sear on a lightly oiled hot tawa for 3–4 minutes per side (or simmer in spiced tomato-onion broth).',
        'Sauté greens/veggies in the same pan and serve alongside steamed rice or rotis.',
      ];
    } else if (hasPaneer && hasId('spinach')) {
      recipeName = v === 0 ? 'Light Home-Style Palak Paneer & Meal Plate' : 'Garlic Spinach & Seared Paneer Bowl';
      prepTime = '10 mins';
      cookTime = '15 mins';
      stepByStepInstructions = [
        'Blanch spinach for 2 minutes, cool, and coarsely blend or finely chop.',
        'Sauté cumin, onions, and tomatoes in minimal ghee/oil until fragrant, then stir in the spinach puree with turmeric.',
        'Fold in cubed paneer and simmer gently for 3–4 minutes so paneer stays soft.',
        'Serve hot with measured rotis/rice and cucumber salad or curd.',
      ];
    } else if (hasPaneer) {
      recipeName = v === 0 ? 'Kadai Masala Paneer & Seasonal Sabzi' : 'High-Protein Paneer Bhurji Meal';
      prepTime = '10 mins';
      cookTime = '14 mins';
      stepByStepInstructions = [
        'Heat measured ghee/oil, crackle cumin seeds, and sauté onions, tomatoes, and chopped veggies for 4–5 minutes.',
        'Add turmeric, coriander powder, salt, and cubed or crumbled paneer; toss gently for 3 minutes.',
        'Plate alongside warm rotis or steamed rice and curd if included.',
      ];
    } else if (hasSoya) {
      recipeName = v === 0 ? 'High-Protein Soya Keema/Chunk Masala' : 'Spiced Soya & Veggie Pulao/Thali';
      prepTime = '10 mins';
      cookTime = '15 mins';
      stepByStepInstructions = [
        'Boil soya chunks in salted water for 5 minutes, rinse in cold water, and squeeze out excess water thoroughly.',
        'Sauté onions, tomatoes, and ginger-garlic with cumin, turmeric, and garam masala.',
        'Toss squeezed soya chunks (and veggies) into the masala and cook 4–5 minutes until coated.',
        'Serve hot with rotis or rice.',
      ];
    } else if (hasDal) {
      const dalItem = items.find((i) =>
        ['toor_dal', 'moong_dal', 'masoor_dal', 'rajma', 'chickpeas'].includes(i.food.id)
      );
      recipeName =
        v === 0
          ? `Comforting Jeera-Tadka ${dalItem?.food.name || 'Dal'} & Sabzi Thali`
          : `One-Pot Protein ${dalItem?.food.name || 'Dal'} Bowl`;
      prepTime = '10 mins';
      cookTime = '20 mins';
      stepByStepInstructions = [
        `Wash and pressure-cook ${dalItem?.food.name || 'lentils'} with turmeric, salt, and 2.5× water until creamy.`,
        'Prepare a light tempering with cumin seeds, garlic/onions, tomatoes, and measured cooking fat.',
        'Cook side veggies/greens in a separate pan with mild spices.',
        'Serve hot with measured rotis or steamed rice and a katori of curd if planned.',
      ];
    } else {
      recipeName = `Balanced ${meal.label} Kitchen Bowl`;
      stepByStepInstructions = [
        `Prepare and wash your selected ingredients (${names.join(', ')}).`,
        'Cook grains/legumes thoroughly and sauté vegetables with cumin, turmeric, and minimal oil.',
        'Combine into a balanced plate and season with fresh lemon juice and black pepper.',
      ];
    }
  }

  return {
    recipeName,
    prepTime,
    cookTime,
    ingredientsWithMeasurements: ingredientsWithMeasurements.slice(0),
    stepByStepInstructions,
    healthyCookingTip,
  };
}

// ============================================================================
// OUTSIDE / MISSED MESS MEAL NUTRITION & PROPORTION ANALYZER
// ============================================================================

function clampNum(val, min, max, decimals = 2) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  const clamped = Math.min(max, Math.max(min, n));
  const factor = 10 ** decimals;
  return Math.round(clamped * factor) / factor;
}

/**
 * Normalizes and validates per-100g macros/micros and portion options so Atwater
 * energy math (4*P + 4*C + 9*F ≈ kcal) and realistic restaurant gram weights always hold.
 */
export function normalizeOutsideMealAnalysis(raw, fallbackQuery = 'Custom Meal') {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Empty outside-meal payload.');
  }

  const dishName = String(raw.dishName || fallbackQuery).trim();
  const dietType = ['veg', 'egg', 'nonveg'].includes(raw.dietType) ? raw.dietType : 'veg';

  const p100 = raw.per100g || {};
  const protein = clampNum(p100.protein, 0, 90, 1);
  const carbs = clampNum(p100.carbs, 0, 95, 1);
  const fats = clampNum(p100.fats, 0, 95, 1);
  const fiber = clampNum(p100.fiber, 0, 40, 1);
  const iron = clampNum(p100.iron, 0, 35, 2);
  const calcium = clampNum(p100.calcium, 0, 1200, 0);
  const b12 = clampNum(p100.b12, 0, 30, 2);
  const omega3 = clampNum(p100.omega3, 0, 25, 2);

  const rawCal = clampNum(p100.calories, 0, 900, 0);
  const macroCal = Math.round(protein * 4 + carbs * 4 + fats * 9);
  // Ensure reported calories reconcile cleanly with macro grams (within 15% tolerance)
  const calories =
    macroCal > 15 && (rawCal <= 0 || Math.abs(rawCal - macroCal) / Math.max(1, macroCal) > 0.15)
      ? macroCal
      : rawCal || macroCal;

  const rawPortions = Array.isArray(raw.portionOptions) ? raw.portionOptions : [];
  let portions = rawPortions
    .map((opt, idx) => ({
      id: String(opt?.id || `portion_${idx + 1}`)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, '_'),
      label: String(opt?.label || `Option ${idx + 1}`).trim(),
      grams: Math.round(clampNum(opt?.grams, 30, 1500, 0)),
      description: String(opt?.description || '').trim(),
    }))
    .filter((p) => p.label && p.grams > 0)
    .sort((a, b) => a.grams - b.grams);

  if (portions.length === 0) {
    portions = [
      { id: 'small', label: 'Small / Half Portion', grams: 180, description: 'Light half serving' },
      { id: 'regular', label: 'Regular Single Portion', grams: 300, description: 'Standard single plate' },
      { id: 'large', label: 'Full / Large Portion', grams: 450, description: 'Full restaurant box' },
    ];
  }

  return {
    dishName,
    dietType,
    per100g: {
      calories,
      protein,
      carbs,
      fats,
      fiber,
      iron,
      calcium,
      b12,
      omega3,
    },
    portionOptions: portions.slice(0, 4),
    nutritionNotes: String(
      raw.nutritionNotes ||
        'Estimated restaurant/outside serving values; actual oil and butter levels vary by kitchen.'
    ).trim(),
  };
}

export function buildOutsideMealPrompt({
  dishQuery,
  mealSlotLabel,
  dietMode,
  includeEggs,
  targetMealCalories,
  targetMealProtein,
}) {
  const dietLabel = getDietRestrictionText(dietMode, includeEggs);
  return `Clinical Indian nutritionist: analyze "${dishQuery}" ordered instead of ${mealSlotLabel}.
Diet context: ${dietLabel}. Slot target: ~${targetMealCalories} kcal, ~${targetMealProtein}g protein.
If ambiguous (e.g. "biryani"), pick Veg/Paneer in Vegetarian mode or Chicken in Non-Veg mode.
Return JSON with:
- per100g cooked ready-to-eat macros (calories ≈ 4*P + 4*C + 9*F) and micronutrients (fiber, iron mg, calcium mg, b12 mcg, omega3 g)
- 3 realistic portionOptions (small, regular, full) in grams
- dietType ('veg'|'egg'|'nonveg') and 1 short nutritionNotes tip.`;
}

const OUTSIDE_DISH_FALLBACK_CATALOG = [
  {
    keywords: ['chicken biryani', 'murgh biryani', 'nonveg biryani'],
    dishName: 'Chicken Biryani (Restaurant Style)',
    dietType: 'nonveg',
    per100g: { calories: 172, protein: 9.8, carbs: 19.5, fats: 6.1, fiber: 1.1, iron: 1.1, calcium: 24, b12: 0.28, omega3: 0.04 },
    portionOptions: [
      { id: 'small', label: 'Half / Mini Box', grams: 220, description: '1 small bowl + raita' },
      { id: 'regular', label: 'Regular Single Plate', grams: 350, description: 'Standard 1-person biryani box' },
      { id: 'large', label: 'Full / Jumbo Handi', grams: 500, description: 'Heavy full restaurant box' },
    ],
    nutritionNotes: 'Restaurant biryani carries ~12–16g oil/ghee per plate; pair with plain curd/raita and keep remaining meals light in fats.',
  },
  {
    keywords: ['mutton biryani', 'lamb biryani'],
    dishName: 'Mutton Biryani',
    dietType: 'nonveg',
    per100g: { calories: 195, protein: 10.2, carbs: 18.5, fats: 8.8, fiber: 1.0, iron: 1.6, calcium: 22, b12: 1.1, omega3: 0.06 },
    portionOptions: [
      { id: 'small', label: 'Half Plate', grams: 220, description: 'Small single serving' },
      { id: 'regular', label: 'Regular Single Plate', grams: 350, description: 'Standard single box' },
      { id: 'large', label: 'Full Box', grams: 500, description: 'Large sharing box' },
    ],
    nutritionNotes: 'Higher in saturated fats and Vitamin B12; balance with cucumber salad and lighter carbs earlier in the day.',
  },
  {
    keywords: ['egg biryani'],
    dishName: 'Egg Biryani',
    dietType: 'egg',
    per100g: { calories: 162, protein: 7.2, carbs: 20.5, fats: 5.6, fiber: 1.2, iron: 1.2, calcium: 28, b12: 0.35, omega3: 0.04 },
    portionOptions: [
      { id: 'small', label: 'Half Plate (1 egg)', grams: 220, description: 'Light half portion' },
      { id: 'regular', label: 'Regular Plate (2 eggs)', grams: 350, description: 'Standard box with 2 boiled eggs' },
      { id: 'large', label: 'Full Box (2–3 eggs)', grams: 480, description: 'Large box' },
    ],
    nutritionNotes: 'Good moderate protein when paired with extra curd/raita or 1 extra boiled egg.',
  },
  {
    keywords: ['paneer biryani'],
    dishName: 'Paneer Biryani',
    dietType: 'veg',
    per100g: { calories: 178, protein: 6.8, carbs: 21.0, fats: 7.4, fiber: 1.6, iron: 0.9, calcium: 78, b12: 0.2, omega3: 0.04 },
    portionOptions: [
      { id: 'small', label: 'Half Plate', grams: 220, description: 'Small bowl' },
      { id: 'regular', label: 'Regular Single Plate', grams: 350, description: 'Standard restaurant box' },
      { id: 'large', label: 'Full Box', grams: 500, description: 'Large box' },
    ],
    nutritionNotes: 'Provides decent calcium & carbs, though paneer cubes are limited—add curd or soya/whey if daily protein lags.',
  },
  {
    keywords: ['biryani', 'biriyani'],
    dishName: 'Veg Biryani (Restaurant Style)',
    dietType: 'veg',
    per100g: { calories: 158, protein: 3.8, carbs: 24.5, fats: 5.0, fiber: 2.0, iron: 1.0, calcium: 24, b12: 0, omega3: 0.03 },
    portionOptions: [
      { id: 'small', label: 'Half / Small Plate', grams: 220, description: '1 small bowl' },
      { id: 'regular', label: 'Regular Single Plate', grams: 350, description: 'Standard single box' },
      { id: 'large', label: 'Full / Jumbo Box', grams: 500, description: 'Full restaurant container' },
    ],
    nutritionNotes: 'Veg biryani is mainly spiced rice + oil with low protein—pair with plain curd/raita, soya chunks, or eggs.',
  },
  {
    keywords: ['paneer roll', 'paneer tikka roll', 'paneer wrap', 'kathi roll'],
    dishName: 'Paneer Tikka Kathi Roll',
    dietType: 'veg',
    per100g: { calories: 228, protein: 8.6, carbs: 26.0, fats: 9.8, fiber: 2.2, iron: 1.1, calcium: 95, b12: 0.22, omega3: 0.04 },
    portionOptions: [
      { id: 'single_small', label: '1 Light / Single Roti Roll', grams: 180, description: '1 medium wrap' },
      { id: 'regular', label: '1 Jumbo Paratha Roll', grams: 250, description: 'Standard street/cafe roll' },
      { id: 'double', label: '2 Medium Rolls', grams: 360, description: 'Double roll order' },
    ],
    nutritionNotes: 'Flaky paratha wraps add extra oil; ask for minimal mayo/sauce and pair with salad.',
  },
  {
    keywords: ['chicken roll', 'egg chicken roll', 'chicken shawarma'],
    dishName: 'Chicken Kathi Roll / Shawarma',
    dietType: 'nonveg',
    per100g: { calories: 215, protein: 12.8, carbs: 22.0, fats: 8.4, fiber: 1.6, iron: 1.2, calcium: 32, b12: 0.26, omega3: 0.04 },
    portionOptions: [
      { id: 'single', label: '1 Regular Roll', grams: 200, description: 'Single wrap' },
      { id: 'jumbo', label: '1 Double-Chicken / Egg Roll', grams: 270, description: 'Heavy double-filled roll' },
      { id: 'two', label: '2 Regular Rolls', grams: 400, description: 'Two wraps' },
    ],
    nutritionNotes: 'Solid protein (~25–34g in a roll), but skip heavy mayo/cream dressings if cutting fat.',
  },
  {
    keywords: ['masala dosa', 'dosa'],
    dishName: 'Masala Dosa with Sambar & Chutney',
    dietType: 'veg',
    per100g: { calories: 168, protein: 3.9, carbs: 26.5, fats: 5.2, fiber: 2.1, iron: 1.0, calcium: 24, b12: 0, omega3: 0.02 },
    portionOptions: [
      { id: 'one_plain', label: '1 Light Dosa + Sambar', grams: 220, description: '1 standard dosa + sambar bowl' },
      { id: 'regular', label: '1 Masala Dosa + Chutney + Sambar', grams: 320, description: 'Full restaurant plate' },
      { id: 'two', label: '2 Masala Dosas', grams: 540, description: 'Double order' },
    ],
    nutritionNotes: 'Go heavy on lentil sambar and light on coconut chutney/ghee topping for cleaner macros.',
  },
  {
    keywords: ['momos', 'momo', 'dumpling'],
    dishName: 'Steamed Momos (with Spicy Chutney)',
    dietType: 'veg',
    per100g: { calories: 165, protein: 5.2, carbs: 26.0, fats: 4.4, fiber: 1.8, iron: 1.1, calcium: 20, b12: 0, omega3: 0.02 },
    portionOptions: [
      { id: 'half', label: 'Half Plate (5 pcs)', grams: 140, description: '5 steamed momos' },
      { id: 'full', label: 'Full Plate (8–10 pcs)', grams: 240, description: '8–10 steamed momos' },
      { id: 'tandoori', label: 'Full Tandoori/Fried (8 pcs)', grams: 260, description: 'Higher oil/cream marinade (~+140 kcal)' },
    ],
    nutritionNotes: 'Steamed momos keep fats modest, while fried/kurkure/afghani momos add 150–250 kcal of oil & cream.',
  },
  {
    keywords: ['chole bhature', 'bhature'],
    dishName: 'Chole Bhature (Restaurant Plate)',
    dietType: 'veg',
    per100g: { calories: 238, protein: 6.4, carbs: 32.0, fats: 9.4, fiber: 3.4, iron: 2.1, calcium: 38, b12: 0, omega3: 0.04 },
    portionOptions: [
      { id: 'one', label: '1 Bhatura + Chole', grams: 220, description: 'Light half plate' },
      { id: 'regular', label: '2 Bhature + Chole', grams: 360, description: 'Standard full plate' },
      { id: 'heavy', label: '2 Large Bhature + Extra Chole & Lassi', grams: 500, description: 'Heavy brunch combo' },
    ],
    nutritionNotes: 'Very energy-dense due to deep-fried bhature; keep 1 bhatura + extra chole for better protein-to-calorie ratio.',
  },
  {
    keywords: ['fried rice', 'schezwan rice', 'noodles', 'chowmein'],
    dishName: 'Veg Fried Rice / Hakka Noodles',
    dietType: 'veg',
    per100g: { calories: 162, protein: 3.6, carbs: 25.0, fats: 5.2, fiber: 1.8, iron: 0.9, calcium: 18, b12: 0, omega3: 0.03 },
    portionOptions: [
      { id: 'half', label: 'Half Plate', grams: 220, description: 'Small bowl' },
      { id: 'full', label: 'Full Single Plate', grams: 360, description: 'Standard Chinese takeout box' },
      { id: 'jumbo', label: 'Large Box', grams: 500, description: 'Heavy container' },
    ],
    nutritionNotes: 'Street-style fried rice/noodles are carb-heavy and low protein—add boiled eggs, paneer, or soya on the side.',
  },
  {
    keywords: ['paneer tikka'],
    dishName: 'Tandoori Paneer Tikka',
    dietType: 'veg',
    per100g: { calories: 215, protein: 14.5, carbs: 5.5, fats: 15.0, fiber: 1.0, iron: 0.6, calcium: 175, b12: 0.5, omega3: 0.07 },
    portionOptions: [
      { id: 'half', label: 'Half Plate (4–5 pcs)', grams: 140, description: 'Light starter portion' },
      { id: 'full', label: 'Full Plate (8 pcs + veggies)', grams: 240, description: 'Full tandoori portion' },
      { id: 'large', label: 'Large / With 1 Rumali Roti', grams: 320, description: 'Dinner combo' },
    ],
    nutritionNotes: 'One of the best high-protein vegetarian restaurant swaps (~35g protein in a full plate).',
  },
];

export function buildFallbackOutsideMealAnalysis({ dishQuery, dietMode }) {
  const cleanQuery = String(dishQuery || '').trim();
  const lower = cleanQuery.toLowerCase();

  for (const item of OUTSIDE_DISH_FALLBACK_CATALOG) {
    if (item.keywords.some((kw) => lower.includes(kw))) {
      // If user typed generic "biryani" in Non-Veg mode, default cleanly to Chicken Biryani
      if (item.keywords.includes('biryani') && !lower.includes('veg') && !lower.includes('paneer') && dietMode === 'nonveg') {
        const chickenBiryani = OUTSIDE_DISH_FALLBACK_CATALOG[0];
        return normalizeOutsideMealAnalysis(chickenBiryani, cleanQuery);
      }
      return normalizeOutsideMealAnalysis(item, cleanQuery);
    }
  }

  const looksNonVeg = ['chicken', 'mutton', 'fish', 'prawn', 'meat', 'lamb', 'keema', 'tuna'].some(
    (w) => lower.includes(w)
  );
  const looksEgg = lower.includes('egg') || lower.includes('omelette') || lower.includes('anda');
  const dietType = looksNonVeg ? 'nonveg' : looksEgg ? 'egg' : 'veg';

  const fallbackRaw = {
    dishName: cleanQuery || 'Ordered Outside Meal',
    dietType,
    per100g: looksNonVeg
      ? { calories: 185, protein: 13.5, carbs: 14.0, fats: 8.2, fiber: 1.0, iron: 1.3, calcium: 24, b12: 0.4, omega3: 0.05 }
      : looksEgg
        ? { calories: 165, protein: 9.5, carbs: 13.5, fats: 8.0, fiber: 1.0, iron: 1.5, calcium: 42, b12: 0.5, omega3: 0.06 }
        : { calories: 175, protein: 5.2, carbs: 24.5, fats: 6.2, fiber: 2.4, iron: 1.2, calcium: 38, b12: 0.05, omega3: 0.03 },
    portionOptions: [
      { id: 'small', label: 'Half / Small Portion', grams: 200, description: 'Light half serving' },
      { id: 'regular', label: 'Regular Single Portion', grams: 320, description: 'Standard 1-person plate/box' },
      { id: 'large', label: 'Full / Heavy Portion', grams: 460, description: 'Large restaurant container' },
    ],
    nutritionNotes:
      'Estimated offline nutritional profile for your outside meal. Add a Gemini API key in API Settings for dish-specific macro & micronutrient precision.',
  };

  return normalizeOutsideMealAnalysis(fallbackRaw, cleanQuery);
}

function getCachedOutsideMeal(cacheKey) {
  if (outsideMealMemoryCache.has(cacheKey)) {
    return outsideMealMemoryCache.get(cacheKey);
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_OUTSIDE_CACHE);
      if (raw) {
        const map = JSON.parse(raw);
        if (map && map[cacheKey]) {
          outsideMealMemoryCache.set(cacheKey, map[cacheKey]);
          return map[cacheKey];
        }
      }
    } catch {
      // ignore storage errors
    }
  }
  return null;
}

function setCachedOutsideMeal(cacheKey, value) {
  outsideMealMemoryCache.set(cacheKey, value);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_OUTSIDE_CACHE);
      const map = raw ? JSON.parse(raw) : {};
      const keys = Object.keys(map);
      if (keys.length >= 25) {
        delete map[keys[0]];
      }
      map[cacheKey] = value;
      window.localStorage.setItem(STORAGE_KEY_OUTSIDE_CACHE, JSON.stringify(map));
    } catch {
      // ignore storage errors
    }
  }
}

/**
 * Analyzes any ordered/outside dish via `/api/chat` backend proxy (or personal key
 * if saved locally), using `gemini-3.5-flash-lite` fast path with `gemini-helium`
 * fallback to return accurate per-100g macros + micronutrients and 3–4 portion options.
 */
export async function analyzeOutsideMeal({
  dishQuery,
  mealSlotLabel = 'Dinner',
  dietMode = 'veg',
  includeEggs = false,
  targetMealCalories = 500,
  targetMealProtein = 30,
  overrideApiKey = '',
  proxyEndpoint = '',
}) {
  const cleanQuery = String(dishQuery || '').trim();
  if (!cleanQuery) {
    throw new Error('Please type what food you ordered or ate instead.');
  }

  const explicitKey = String(
    overrideApiKey || getStoredApiKey() || getEnvApiKey() || ''
  ).trim();
  const useBackendProxy = !explicitKey && (Boolean(proxyEndpoint) || typeof window !== 'undefined');

  if (!explicitKey && !useBackendProxy) {
    return {
      analysis: buildFallbackOutsideMealAnalysis({ dishQuery: cleanQuery, dietMode }),
      source: 'fallback',
      noticeCode: 'NO_API_KEY',
      notice:
        'Using offline nutrition estimate (no Gemini key set). Add your key in API Settings for exact AI dish analysis.',
    };
  }

  const cacheKey = `${cleanQuery.toLowerCase()}__${dietMode}__${Boolean(includeEggs)}`;
  const cached = getCachedOutsideMeal(cacheKey);
  if (cached) {
    return cached;
  }

  try {
    const prompt = buildOutsideMealPrompt({
      dishQuery: cleanQuery,
      mealSlotLabel,
      dietMode,
      includeEggs,
      targetMealCalories,
      targetMealProtein,
    });

    const responseFormat = {
      type: 'text',
      mime_type: 'application/json',
      schema: OUTSIDE_MEAL_SCHEMA,
    };
    const generationConfig = {
      thinking_level: 'minimal',
    };

    const response = useBackendProxy
      ? await callBackendChatProxy({
          endpoint: proxyEndpoint || BACKEND_CHAT_ENDPOINT,
          task: 'outside_meal',
          input: prompt,
          responseFormat,
          generationConfig,
          primaryModel: GEMINI_FAST_MODEL,
          secondaryModel: GEMINI_FALLBACK_MODEL,
        })
      : await invokeGeminiInteraction({
          apiKey: explicitKey,
          primaryModel: GEMINI_FAST_MODEL,
          secondaryModel: GEMINI_FALLBACK_MODEL,
          input: prompt,
          responseFormat,
          generationConfig,
        });

    const rawText = typeof response?.text === 'string' ? response.text : '';
    const cleaned = rawText
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned);
    const analysis = normalizeOutsideMealAnalysis(parsed, cleanQuery);

    const finalResult = {
      analysis,
      source: 'gemini',
      via: useBackendProxy ? 'server-proxy' : 'direct',
      model: response?.model || GEMINI_FAST_MODEL,
      notice: null,
    };
    setCachedOutsideMeal(cacheKey, finalResult);
    return finalResult;
  } catch (err) {
    const classified = classifyGeminiError(err, { viaProxy: useBackendProxy });
    return {
      analysis: buildFallbackOutsideMealAnalysis({ dishQuery: cleanQuery, dietMode }),
      source: 'fallback',
      noticeCode: classified.code,
      notice: classified.message,
    };
  }
}

