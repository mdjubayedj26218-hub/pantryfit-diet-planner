/**
 * Vercel Serverless Function & Shared Node Proxy for Gemini Interactions API
 * --------------------------------------------------------------------------
 * Keeps GEMINI_API_KEY strictly on the server (Vercel Environment Variables
 * or local .env.local), attaches it server-side with @google/genai, and
 * forwards only clean JSON answers back to the browser.
 */

import { GoogleGenAI } from '@google/genai';

export const DEFAULT_CHAT_MODEL = 'gemini-3.5-flash-lite';
export const FALLBACK_CHAT_MODEL = 'gemini-3.1-flash-lite';
export const FAST_CHAT_MODEL = 'gemini-3.5-flash-lite';
export const ALLOWED_CHAT_MODELS = new Set([
  'gemini-helium',
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-4-neon',
  'gemini-4-carbon',
  'gemini-3.1-flash-lite',
]);

const MAX_INPUT_CHARS = 24000;

export function extractTextFromInteraction(interaction) {
  if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text;
  }
  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  const texts = [];
  for (const step of steps) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const item of step.content) {
        if (item?.type === 'text' && typeof item.text === 'string') {
          texts.push(item.text);
        }
      }
    }
  }
  return texts.join('\n').trim();
}

function sanitizeErrorMessage(rawMessage, secretKey) {
  let msg = String(rawMessage || 'Gemini request failed');
  if (secretKey && secretKey.length > 6) {
    msg = msg.split(secretKey).join('[REDACTED]');
  }
  return msg;
}

function resolveAllowedModel(candidate, defaultModel) {
  const clean = typeof candidate === 'string' ? candidate.trim() : '';
  return ALLOWED_CHAT_MODELS.has(clean) ? clean : defaultModel;
}

function readNodeJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string') {
    try {
      return Promise.resolve(req.body ? JSON.parse(req.body) : {});
    } catch {
      return Promise.reject(new Error('Invalid JSON payload'));
    }
  }

  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Request payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeGenerationConfig(rawConfig) {
  if (!rawConfig || typeof rawConfig !== 'object') {
    return { thinking_level: 'minimal' };
  }
  const clean = {};
  const allowedLevels = new Set(['minimal', 'low', 'medium', 'high']);
  if (allowedLevels.has(rawConfig.thinking_level)) {
    clean.thinking_level = rawConfig.thinking_level;
  } else {
    clean.thinking_level = 'minimal';
  }
  if (Number.isFinite(rawConfig.max_output_tokens) && rawConfig.max_output_tokens > 0) {
    clean.max_output_tokens = Math.min(8192, Math.round(rawConfig.max_output_tokens));
  }
  return clean;
}

function defaultClientFactory(apiKey) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: 12000 },
  });
}

/**
 * Pure request handler shared between Vercel serverless runtime and Vite dev middleware.
 */
export async function handleChatProxy({
  method = 'GET',
  body = null,
  envKey = process.env.GEMINI_API_KEY,
  clientFactory = defaultClientFactory,
}) {
  const baseHeaders = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  };

  const serverKey = String(envKey || '').trim();

  if (method === 'OPTIONS') {
    return {
      status: 204,
      headers: {
        ...baseHeaders,
        Allow: 'GET, POST, OPTIONS',
      },
      payload: null,
    };
  }

  if (method === 'GET') {
    return {
      status: 200,
      headers: baseHeaders,
      payload: {
        ok: true,
        proxyReady: true,
        configured: Boolean(serverKey),
        endpoint: '/api/chat',
        models: {
          default: DEFAULT_CHAT_MODEL,
          fast: FAST_CHAT_MODEL,
        },
      },
    };
  }

  if (method !== 'POST') {
    return {
      status: 405,
      headers: {
        ...baseHeaders,
        Allow: 'GET, POST, OPTIONS',
      },
      payload: {
        ok: false,
        code: 'METHOD_NOT_ALLOWED',
        error: 'Method not allowed. Use POST /api/chat.',
      },
    };
  }

  if (!serverKey) {
    return {
      status: 503,
      headers: baseHeaders,
      payload: {
        ok: false,
        status: 503,
        code: 'PROXY_NOT_CONFIGURED',
        error:
          'Server GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in Vercel Environment Variables or .env.local.',
      },
    };
  }

  const input = body?.input ?? body?.prompt;
  const isValidString = typeof input === 'string' && input.trim().length > 0;
  const isValidArray = Array.isArray(input) && input.length > 0;
  if (!isValidString && !isValidArray) {
    return {
      status: 400,
      headers: baseHeaders,
      payload: {
        ok: false,
        status: 400,
        code: 'INVALID_INPUT',
        error: 'Request must include a non-empty prompt or input.',
      },
    };
  }

  if (typeof input === 'string' && input.length > MAX_INPUT_CHARS) {
    return {
      status: 400,
      headers: baseHeaders,
      payload: {
        ok: false,
        status: 400,
        code: 'INPUT_TOO_LARGE',
        error: `Prompt exceeds maximum allowed length (${MAX_INPUT_CHARS} characters).`,
      },
    };
  }

  const task = String(body?.task || 'chat').trim();
  const preferFast = task === 'recipe' || task === 'outside_meal' || task === 'health_check';
  const defaultPrimary = preferFast ? FAST_CHAT_MODEL : DEFAULT_CHAT_MODEL;
  const defaultFallback = FALLBACK_CHAT_MODEL;

  const primaryModel = resolveAllowedModel(body?.model, defaultPrimary);
  const fallbackModel = resolveAllowedModel(body?.fallbackModel, defaultFallback);

  const responseFormat =
    body?.response_format && typeof body.response_format === 'object'
      ? body.response_format
      : undefined;
  const generationConfig = sanitizeGenerationConfig(body?.generation_config);

  try {
    const ai = clientFactory(serverKey);

    const runInteraction = (model) => {
      let timerId;
      return Promise.race([
        ai.interactions.create({
          model,
          input: typeof input === 'string' ? input.trim() : input,
          store: false,
          ...(responseFormat ? { response_format: responseFormat } : {}),
          generation_config: generationConfig,
        }),
        new Promise((_, reject) => {
          timerId = setTimeout(() => {
            const timeoutErr = new Error(`Model ${model} timed out`);
            timeoutErr.status = 504;
            timeoutErr.name = 'TimeoutError';
            reject(timeoutErr);
          }, 12000);
        }),
      ]).finally(() => {
        if (timerId) clearTimeout(timerId);
      });
    };

    let usedModel = primaryModel;
    let interaction;

    try {
      interaction = await runInteraction(primaryModel);
    } catch (err) {
      const msg = String(err?.message || '').toLowerCase();
      const status = err?.status || err?.statusCode || err?.code;
      const isTransient =
        status === 503 ||
        status === 504 ||
        status === 'service_unavailable' ||
        msg.includes('service_unavailable') ||
        msg.includes('high demand') ||
        msg.includes('timed out') ||
        msg.includes('timeout') ||
        err?.name === 'AbortError' ||
        err?.name === 'TimeoutError';

      if (isTransient && fallbackModel && fallbackModel !== primaryModel) {
        usedModel = fallbackModel;
        interaction = await runInteraction(fallbackModel);
      } else {
        throw err;
      }
    }

    const text = extractTextFromInteraction(interaction);
    if (!text) {
      return {
        status: 502,
        headers: baseHeaders,
        payload: {
          ok: false,
          status: 502,
          code: 'EMPTY_RESPONSE',
          error: 'Gemini returned an empty response.',
        },
      };
    }

    return {
      status: 200,
      headers: baseHeaders,
      payload: {
        ok: true,
        model: interaction?.model || usedModel,
        text,
        via: 'server-proxy',
      },
    };
  } catch (err) {
    const rawMsg = sanitizeErrorMessage(err?.message, serverKey);
    const lower = rawMsg.toLowerCase();
    const rawStatus = Number(err?.status || err?.statusCode);
    let httpStatus = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
    let code = 'UPSTREAM_ERROR';

    if (
      httpStatus === 401 ||
      httpStatus === 403 ||
      lower.includes('api_key_invalid') ||
      lower.includes('api key not valid') ||
      lower.includes('unauthorized') ||
      lower.includes('permission')
    ) {
      httpStatus = httpStatus === 403 ? 403 : 401;
      code = 'UPSTREAM_INVALID_KEY';
    } else if (
      httpStatus === 429 ||
      lower.includes('quota') ||
      lower.includes('rate limit') ||
      lower.includes('resource_exhausted')
    ) {
      httpStatus = 429;
      code = 'RATE_LIMIT';
    } else if (
      httpStatus === 503 ||
      lower.includes('service_unavailable') ||
      lower.includes('high demand')
    ) {
      httpStatus = 503;
      code = 'UPSTREAM_UNAVAILABLE';
    }

    return {
      status: httpStatus,
      headers: baseHeaders,
      payload: {
        ok: false,
        status: httpStatus,
        code,
        error: rawMsg,
      },
    };
  }
}

export default async function handler(req, res) {
  let body = null;
  if (req.method === 'POST') {
    try {
      body = await readNodeJsonBody(req);
    } catch (err) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          ok: false,
          status: 400,
          code: 'INVALID_JSON',
          error: err?.message || 'Invalid JSON body',
        })
      );
      return;
    }
  }

  const result = await handleChatProxy({
    method: req.method,
    body,
    envKey: process.env.GEMINI_API_KEY,
  });

  res.statusCode = result.status;
  for (const [k, v] of Object.entries(result.headers)) {
    res.setHeader(k, v);
  }
  res.end(result.payload ? JSON.stringify(result.payload) : '');
}
