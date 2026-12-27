import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { GoogleGenAI } from '@google/genai';

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Request too large'));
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

function extractTextFromInteraction(interaction) {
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

function ruMessAndGeminiProxyPlugin() {
  const attachMiddleware = (server) => {
    server.middlewares.use('/api/ru-mess', async (_req, res) => {
      try {
        const upstream = await fetch('https://ru-print.vercel.app/', {
          headers: { 'User-Agent': 'PantryFit-Diet-Planner/1.0' },
          signal: AbortSignal.timeout(5000),
        });
        const html = await upstream.text();
        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
        const hasNoMsg = /No message right now/i.test(html);
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            reachable: upstream.ok,
            status: upstream.status,
            title: titleMatch ? titleMatch[1].trim() : 'RU Print Portal',
            announcement: hasNoMsg ? null : 'Menu / notice updated on RU Print Portal',
          })
        );
      } catch (err) {
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            reachable: false,
            error: err?.message || 'Offline',
          })
        );
      }
    });

    // Local Node proxy using @google/genai Interactions API (supports Google AI Studio AIza & AQ. keys)
    server.middlewares.use('/api/gemini', async (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: false, message: 'Method not allowed' }));
        return;
      }

      try {
        const body = await readJsonBody(req);
        const apiKey = String(body?.apiKey || '').trim();
        if (!apiKey) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, status: 400, message: 'Missing API key.' }));
          return;
        }

        const primaryModel = body?.model || 'gemini-helium';
        const fallbackModel = body?.fallbackModel || 'gemini-3.5-flash-lite';
        const ai = new GoogleGenAI({ apiKey });

        const runInteraction = async (model) =>
          ai.interactions.create({
            model,
            input: body?.input || '',
            store: false,
            ...(body?.response_format ? { response_format: body.response_format } : {}),
            ...(body?.generation_config ? { generation_config: body.generation_config } : {}),
          });

        let usedModel = primaryModel;
        let interaction;
        try {
          interaction = await runInteraction(primaryModel);
        } catch (err) {
          const msg = String(err?.message || '').toLowerCase();
          if (
            fallbackModel &&
            fallbackModel !== primaryModel &&
            (err?.status === 503 || msg.includes('service_unavailable') || msg.includes('high demand'))
          ) {
            usedModel = fallbackModel;
            interaction = await runInteraction(fallbackModel);
          } else {
            throw err;
          }
        }

        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            ok: true,
            model: usedModel,
            text: extractTextFromInteraction(interaction),
          })
        );
      } catch (err) {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            ok: false,
            status: err?.status || err?.code || 500,
            message: err?.message || 'Gemini request failed',
          })
        );
      }
    });
  };

  return {
    name: 'ru-mess-and-gemini-proxy',
    configureServer: attachMiddleware,
    configurePreviewServer: attachMiddleware,
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const envApiKey = env.VITE_GEMINI_API_KEY || env.GEMINI_API_KEY || '';

  return {
    plugins: [react(), tailwindcss(), ruMessAndGeminiProxyPlugin()],
    define: {
      __ENV_GEMINI_API_KEY__: JSON.stringify(envApiKey),
    },
    test: {
      environment: 'node',
      exclude: ['**/node_modules/**', '**/dist/**', 'safe-backup/**'],
    },
  };
});
