import { describe, it, expect, vi, afterEach } from 'vitest';
import { FOOD_BY_ID } from '../data/foodDatabase';
import { handleChatProxy } from '../../api/chat.js';
import {
  GEMINI_MODEL,
  buildRecipePrompt,
  parseGeminiRecipeResponse,
  extractInteractionOutputText,
  buildFallbackRecipe,
  generateMealRecipe,
  isAuthorizationApiKey,
  normalizeOutsideMealAnalysis,
  analyzeOutsideMeal,
  testGeminiApiKey,
} from './geminiService';

const sampleMeal = {
  id: 'lunch',
  label: 'Lunch',
  targetCalories: 600,
  targetProtein: 35,
  totals: { calories: 580, protein: 32, carbs: 65, fats: 16, fiber: 10 },
  items: [
    {
      food: FOOD_BY_ID.paneer,
      grams: 80,
      portionText: '80g cubes',
    },
    {
      food: FOOD_BY_ID.spinach,
      grams: 100,
      portionText: '1 katori cooked (100g)',
    },
    {
      food: FOOD_BY_ID.roti_atta,
      grams: 60,
      portionText: '2 medium rotis (60g atta)',
    },
  ],
};

describe('geminiService (Interactions API + gemini-helium)', () => {
  it('uses gemini-helium as the active default model', () => {
    expect(GEMINI_MODEL).toBe('gemini-helium');
  });

  it('extracts text from Interactions API SDK and REST steps payloads', () => {
    expect(extractInteractionOutputText({ output_text: '{"status":"ok"}' })).toBe(
      '{"status":"ok"}'
    );
    expect(
      extractInteractionOutputText({
        steps: [
          { type: 'thought', signature: 'sig' },
          { type: 'model_output', content: [{ type: 'text', text: '{"recipeName":"Test"}' }] },
        ],
      })
    ).toBe('{"recipeName":"Test"}');
  });

  it('parses valid structured JSON and strips markdown code fences', () => {
    const raw = `\`\`\`json
    {
      "recipeName": "Light Palak Paneer & Phulkas",
      "prepTime": "10 mins",
      "cookTime": "15 mins",
      "ingredientsWithMeasurements": ["80g paneer", "100g spinach"],
      "stepByStepInstructions": ["Blanch spinach", "Simmer with paneer"],
      "healthyCookingTip": "Add lemon juice before serving."
    }
    \`\`\``;

    const parsed = parseGeminiRecipeResponse(raw);
    expect(parsed.recipeName).toBe('Light Palak Paneer & Phulkas');
    expect(parsed.ingredientsWithMeasurements).toHaveLength(2);
    expect(parsed.stepByStepInstructions).toHaveLength(2);
  });

  it('throws on malformed JSON or missing required fields', () => {
    expect(() => parseGeminiRecipeResponse('{bad json')).toThrow();
    expect(() =>
      parseGeminiRecipeResponse(JSON.stringify({ recipeName: 'Only Name' }))
    ).toThrow();
  });

  it('builds prompts honoring strict vegetarian restrictions and ingredients', () => {
    const prompt = buildRecipePrompt({
      meal: sampleMeal,
      dietMode: 'veg',
      includeEggs: false,
      goalType: 'lose',
    });

    expect(prompt).toContain('Strict Vegetarian');
    expect(prompt).toContain('Paneer');
    expect(prompt).toContain('600 kcal');
    expect(prompt).toContain('35g protein');
  });

  it('falls back cleanly to offline chef recipe when no API key is set', async () => {
    const res = await generateMealRecipe({
      meal: sampleMeal,
      dietMode: 'veg',
      includeEggs: false,
      goalType: 'lose',
    });

    expect(res.source).toBe('fallback');
    expect(res.noticeCode).toBe('NO_API_KEY');
    expect(res.recipe.recipeName).toContain('Palak Paneer');
    expect(res.recipe.ingredientsWithMeasurements.length).toBeGreaterThanOrEqual(3);
    expect(res.recipe.stepByStepInstructions.length).toBeGreaterThanOrEqual(3);

    const v2 = buildFallbackRecipe({
      meal: sampleMeal,
      dietMode: 'veg',
      includeEggs: false,
      variationIndex: 1,
    });
    expect(v2.recipeName).not.toBe(res.recipe.recipeName);
  });

  it('recognizes AQ. Gemini authorization keys cleanly', () => {
    expect(isAuthorizationApiKey('AQ.Ab8RN6Example')).toBe(true);
    expect(isAuthorizationApiKey('AIzaSyExample')).toBe(false);
  });

  it('validates Atwater macro math and portion sorting for analyzed outside meals', () => {
    const normalized = normalizeOutsideMealAnalysis({
      dishName: 'Chicken Biryani',
      dietType: 'nonveg',
      per100g: {
        calories: 50, // intentionally mismatched vs 10P + 20C + 6F = 174 kcal
        protein: 10,
        carbs: 20,
        fats: 6,
        fiber: 1.5,
        iron: 1.2,
        calcium: 25,
        b12: 0.3,
        omega3: 0.04,
      },
      portionOptions: [
        { id: 'large', label: 'Full Box', grams: 500, description: 'Big' },
        { id: 'small', label: 'Half Plate', grams: 200, description: 'Small' },
      ],
    });

    expect(normalized.per100g.calories).toBe(174);
    expect(normalized.portionOptions[0].grams).toBe(200);
    expect(normalized.portionOptions[1].grams).toBe(500);
  });

  it('analyzes biryani offline cleanly with realistic portion choices and micronutrients', async () => {
    const res = await analyzeOutsideMeal({
      dishQuery: 'biryani',
      mealSlotLabel: 'Dinner',
      dietMode: 'nonveg',
    });

    expect(res.source).toBe('fallback');
    expect(res.analysis.dishName).toContain('Biryani');
    expect(res.analysis.portionOptions.length).toBe(3);
    expect(res.analysis.per100g.calories).toBeGreaterThan(140);
    expect(res.analysis.per100g.b12).toBeGreaterThan(0);
  });
});

describe('/api/chat backend proxy', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports proxy configuration on GET without ever exposing the API key', async () => {
    const fakeSecret = 'AQ.SecretKeyShouldNeverLeak12345';
    const configuredRes = await handleChatProxy({
      method: 'GET',
      envKey: fakeSecret,
    });
    expect(configuredRes.status).toBe(200);
    expect(configuredRes.payload.configured).toBe(true);
    expect(JSON.stringify(configuredRes.payload)).not.toContain('SecretKeyShouldNeverLeak');

    const unconfiguredRes = await handleChatProxy({
      method: 'GET',
      envKey: '',
    });
    expect(unconfiguredRes.status).toBe(200);
    expect(unconfiguredRes.payload.configured).toBe(false);
  });

  it('returns 503 PROXY_NOT_CONFIGURED on POST when server key is missing', async () => {
    const res = await handleChatProxy({
      method: 'POST',
      body: { task: 'recipe', input: 'Create dinner recipe' },
      envKey: '',
    });
    expect(res.status).toBe(503);
    expect(res.payload.ok).toBe(false);
    expect(res.payload.code).toBe('PROXY_NOT_CONFIGURED');
  });

  it('attaches hidden server key in clientFactory and falls back cleanly on transient 503', async () => {
    const calls = [];
    const clientFactory = (key) => {
      expect(key).toBe('AQ.ServerSecretKeyXYZ');
      return {
        interactions: {
          create: async (args) => {
            calls.push(args);
            if (calls.length === 1) {
              const err = new Error('service_unavailable');
              err.status = 503;
              throw err;
            }
            return {
              model: args.model,
              output_text: '{"status":"ok"}',
            };
          },
        },
      };
    };

    const res = await handleChatProxy({
      method: 'POST',
      body: {
        task: 'outside_meal',
        input: 'Analyze chicken biryani',
      },
      envKey: 'AQ.ServerSecretKeyXYZ',
      clientFactory,
    });

    expect(res.status).toBe(200);
    expect(res.payload.ok).toBe(true);
    expect(res.payload.via).toBe('server-proxy');
    expect(res.payload.model).toBe('gemini-3.1-flash-lite');
    expect(calls[0].model).toBe('gemini-3.5-flash-lite');
    expect(calls[0].store).toBe(false);
    expect(JSON.stringify(res.payload)).not.toContain('ServerSecretKeyXYZ');
  });

  it('routes frontend recipe and health checks through /api/chat without client API keys', async () => {
    const recordedRequests = [];
    vi.stubGlobal('fetch', async (url, init) => {
      recordedRequests.push({ url, init, body: JSON.parse(init.body) });
      const textPayload =
        recordedRequests[recordedRequests.length - 1].body.task === 'health_check'
          ? '{"status":"ok"}'
          : JSON.stringify({
              recipeName: 'Proxied Palak Paneer Bowl',
              prepTime: '10 mins',
              cookTime: '12 mins',
              ingredientsWithMeasurements: ['80g paneer', '100g spinach'],
              stepByStepInstructions: ['Cook spinach', 'Simmer paneer'],
              healthyCookingTip: 'Finish with lemon juice.',
            });
      return new Response(
        JSON.stringify({ ok: true, model: 'gemini-helium', text: textPayload, via: 'server-proxy' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    const recipeRes = await generateMealRecipe({
      meal: sampleMeal,
      dietMode: 'veg',
      includeEggs: false,
      proxyEndpoint: '/api/chat',
    });

    expect(recipeRes.source).toBe('gemini');
    expect(recipeRes.via).toBe('server-proxy');
    expect(recipeRes.recipe.recipeName).toBe('Proxied Palak Paneer Bowl');
    expect(recordedRequests[0].url).toBe('/api/chat');
    expect(recordedRequests[0].body.model).toBe('gemini-3.5-flash-lite');
    expect(recordedRequests[0].body.apiKey).toBeUndefined();

    const healthRes = await testGeminiApiKey('', {
      testProxy: true,
      proxyEndpoint: '/api/chat',
    });
    expect(healthRes.ok).toBe(true);
    expect(healthRes.via).toBe('server-proxy');
  });
});
