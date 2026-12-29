/**
 * Vercel Serverless Function & Shared Node Live Scraper for RU Print Portal
 * -------------------------------------------------------------------------
 * Fetches the live https://ru-print.vercel.app/ Next.js page bundle (no-store),
 * parses the active Monday–Sunday mess menu, meal timings, and notices, and
 * returns a normalized JSON payload with a deterministic `versionHash` so
 * PantryFit upgrades itself immediately whenever RU Print changes.
 */

export const RU_PRINT_ORIGIN = 'https://ru-print.vercel.app';

const DAY_KEY_BY_NAME = {
  monday: 'mon',
  tuesday: 'tue',
  wednesday: 'wed',
  thursday: 'thu',
  friday: 'fri',
  saturday: 'sat',
  sunday: 'sun',
};

const DAY_LABEL_BY_KEY = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

/**
 * Computes a deterministic short fingerprint across all 7 days, timings, and notices.
 */
export function computeMenuVersionHash(payload) {
  const str = JSON.stringify(payload || {});
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((h1 >>> 0) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Converts a balanced JavaScript object literal slice (`{Monday:{breakfast:[...]}}`)
 * cleanly into valid JSON without `eval`.
 */
function jsObjectLiteralToJson(jsSlice) {
  let out = '';
  let inString = false;
  let quoteChar = '"';
  let escaped = false;

  for (let i = 0; i < jsSlice.length; i += 1) {
    const c = jsSlice[i];

    if (inString) {
      if (escaped) {
        if (c === "'") {
          out += "'";
        } else if (c === 'x' && /^[0-9a-fA-F]{2}$/.test(jsSlice.slice(i + 1, i + 3))) {
          out += `\\u00${jsSlice.slice(i + 1, i + 3)}`;
          i += 2;
        } else {
          out += `\\${c}`;
        }
        escaped = false;
        continue;
      }
      if (c === '\\') {
        escaped = true;
        continue;
      }
      if (c === quoteChar) {
        inString = false;
        out += '"';
        continue;
      }
      if (quoteChar === "'" && c === '"') {
        out += '\\"';
        continue;
      }
      out += c;
      continue;
    }

    if (c === '"' || c === "'") {
      inString = true;
      quoteChar = c;
      out += '"';
      continue;
    }

    // Quote bare object keys like Monday: or breakfast:
    if (/[A-Za-z_$]/.test(c)) {
      const rest = jsSlice.slice(i);
      const keyMatch = rest.match(/^([A-Za-z_$][A-Za-z0-9_$]*)\s*:/);
      if (keyMatch) {
        out += `"${keyMatch[1]}":`;
        i += keyMatch[0].length - 1;
        continue;
      }
    }

    out += c;
  }

  return out.replace(/,\s*([}\]])/g, '$1');
}

function extractBalancedObject(source, startBraceIndex) {
  let depth = 0;
  let inString = false;
  let quoteChar = '"';
  let escaped = false;

  for (let i = startBraceIndex; i < source.length; i += 1) {
    const c = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (c === '\\') {
        escaped = true;
      } else if (c === quoteChar) {
        inString = false;
      }
      continue;
    }
    if (c === '"' || c === "'") {
      inString = true;
      quoteChar = c;
    } else if (c === '{') {
      depth += 1;
    } else if (c === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(startBraceIndex, i + 1);
      }
    }
  }
  return null;
}

/**
 * Extracts and normalizes the Monday–Sunday weekly menu object and meal timings
 * from RU Print Portal's compiled Next.js page JS bundle.
 */
export function parseRuPrintBundleMenu(jsText) {
  if (!jsText || typeof jsText !== 'string') return null;

  const anchorMatch = jsText.match(/\{["']?Monday["']?\s*:\s*\{["']?breakfast["']?\s*:\s*\[/);
  if (!anchorMatch || anchorMatch.index === undefined) return null;

  const rawObjectStr = extractBalancedObject(jsText, anchorMatch.index);
  if (!rawObjectStr) return null;

  let parsedRaw;
  try {
    parsedRaw = JSON.parse(jsObjectLiteralToJson(rawObjectStr));
  } catch {
    return null;
  }

  const weeklyMenu = {};
  for (const [dayName, slotsObj] of Object.entries(parsedRaw)) {
    const dayKey = DAY_KEY_BY_NAME[dayName.toLowerCase()];
    if (!dayKey || !slotsObj || typeof slotsObj !== 'object') continue;
    weeklyMenu[dayKey] = {
      dayLabel: DAY_LABEL_BY_KEY[dayKey],
      breakfast: Array.isArray(slotsObj.breakfast)
        ? slotsObj.breakfast.map((s) => String(s).trim()).filter(Boolean)
        : [],
      lunch: Array.isArray(slotsObj.lunch)
        ? slotsObj.lunch.map((s) => String(s).trim()).filter(Boolean)
        : [],
      snack: Array.isArray(slotsObj.snacks || slotsObj.snack)
        ? (slotsObj.snacks || slotsObj.snack).map((s) => String(s).trim()).filter(Boolean)
        : [],
      dinner: Array.isArray(slotsObj.dinner)
        ? slotsObj.dinner.map((s) => String(s).trim()).filter(Boolean)
        : [],
    };
  }

  if (Object.keys(weeklyMenu).length < 7) {
    return null;
  }

  // Parse live meal timings cleanly regardless of minified variable names
  const timings = {
    breakfast: '08:00 - 09:30 AM',
    lunch: '12:30 - 02:00 PM',
    snack: '04:30 - 05:30 PM',
    dinner: '07:30 - 09:00 PM',
  };
  const timingRegex =
    /key\s*:\s*["'](breakfast|lunch|snacks?|dinner)["']\s*,\s*label\s*:\s*["'][^"']+["']\s*,\s*time\s*:\s*["']([^"']+)["']/g;
  let tm;
  while ((tm = timingRegex.exec(jsText)) !== null) {
    const slotKey = tm[1] === 'snacks' ? 'snack' : tm[1];
    timings[slotKey] = tm[2].trim();
  }

  const hasNoMsgInBundle = /No message right now/i.test(jsText);

  return {
    weeklyMenu,
    timings,
    hasAnnouncement: !hasNoMsgInBundle,
  };
}

/**
 * Fetches RU Print Portal HTML + active Next.js page chunk (`cache: 'no-store'`)
 * and returns parsed live menu, timings, and `versionHash`.
 */
export async function handleRuMessSync({
  fetchImpl = globalThis.fetch,
  origin = RU_PRINT_ORIGIN,
} = {}) {
  const baseHeaders = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
  };

  if (typeof fetchImpl !== 'function') {
    return {
      status: 200,
      headers: baseHeaders,
      payload: { ok: false, reachable: false, error: 'Fetch unavailable' },
    };
  }

  try {
    const htmlRes = await fetchImpl(`${origin}/`, {
      cache: 'no-store',
      headers: {
        'User-Agent': 'PantryFit-Diet-Planner/1.0',
        'Cache-Control': 'no-cache',
      },
      signal:
        typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(7000)
          : undefined,
    });

    const html = await htmlRes.text();
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const portalTitle = titleMatch ? titleMatch[1].trim() : 'RU Print Portal';

    // Find Next.js app/page bundle (with fallback to other app chunks if renamed)
    const chunkMatch =
      html.match(/(\/_next\/static\/chunks\/app\/page-[^"']+\.js)/) ||
      html.match(/(\/_next\/static\/chunks\/[^"']*page[^"']*\.js)/);

    let parsedMenuData = null;
    const chunkPath = chunkMatch ? chunkMatch[1] : null;

    if (chunkPath) {
      const chunkRes = await fetchImpl(`${origin}${chunkPath}`, {
        cache: 'no-store',
        headers: {
          'User-Agent': 'PantryFit-Diet-Planner/1.0',
          'Cache-Control': 'no-cache',
        },
        signal:
          typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
            ? AbortSignal.timeout(7000)
            : undefined,
      });
      if (chunkRes.ok) {
        const jsText = await chunkRes.text();
        parsedMenuData = parseRuPrintBundleMenu(jsText);
      }
    }

    const announcement =
      parsedMenuData?.hasAnnouncement && !/No message right now/i.test(html)
        ? 'Notice updated on RU Print Portal'
        : null;

    const versionHash = parsedMenuData
      ? computeMenuVersionHash({
          weeklyMenu: parsedMenuData.weeklyMenu,
          timings: parsedMenuData.timings,
          announcement,
        })
      : null;

    return {
      status: 200,
      headers: baseHeaders,
      payload: {
        ok: Boolean(htmlRes.ok && parsedMenuData),
        reachable: Boolean(htmlRes.ok),
        status: htmlRes.status,
        portalTitle,
        chunkPath,
        versionHash,
        timings: parsedMenuData?.timings || null,
        weeklyMenu: parsedMenuData?.weeklyMenu || null,
        announcement,
        syncedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    return {
      status: 200,
      headers: baseHeaders,
      payload: {
        ok: false,
        reachable: false,
        error: err?.message || 'Offline',
        syncedAt: new Date().toISOString(),
      },
    };
  }
}

export default async function handler(_req, res) {
  const result = await handleRuMessSync();
  res.statusCode = result.status;
  for (const [k, v] of Object.entries(result.headers)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(result.payload));
}
