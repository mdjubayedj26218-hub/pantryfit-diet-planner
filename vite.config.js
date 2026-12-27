import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleChatProxy } from './api/chat.js';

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

function ruMessAndChatProxyPlugin() {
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

    // Server-side Gemini proxy (/api/chat) — keeps GEMINI_API_KEY strictly out of browser bundles
    server.middlewares.use('/api/chat', async (req, res) => {
      const mode = server.config?.mode || process.env.NODE_ENV || 'development';
      const loadedEnv = loadEnv(mode, process.cwd(), '');
      const serverApiKey = (loadedEnv.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '').trim();

      let body = null;
      if (req.method === 'POST') {
        try {
          body = await readJsonBody(req);
        } catch (err) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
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
        envKey: serverApiKey,
      });

      res.statusCode = result.status;
      for (const [k, v] of Object.entries(result.headers)) {
        res.setHeader(k, v);
      }
      res.end(result.payload ? JSON.stringify(result.payload) : '');
    });
  };

  return {
    name: 'ru-mess-and-chat-proxy',
    configureServer: attachMiddleware,
    configurePreviewServer: attachMiddleware,
  };
}

export default defineConfig(() => ({
  plugins: [react(), tailwindcss(), ruMessAndChatProxyPlugin()],
  test: {
    environment: 'node',
    exclude: ['**/node_modules/**', '**/dist/**', 'safe-backup/**'],
  },
}));
