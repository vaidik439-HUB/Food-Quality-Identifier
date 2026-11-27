interface CfAssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface CfEnv {
  ASSETS: CfAssetsBinding;
  GEMINI_API_KEY?: string;
  CSRF_SECRET?: string;
  APP_URL?: string;
}

const CSRF_COOKIE_NAME = 'fqi_csrf';
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_BASE64_IMAGE_CHARS = 11_000_000;
const MAX_BASE64_AUDIO_CHARS = 8_000_000;

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const LITE_MODEL = 'gemini-3.1-flash-lite';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';

const LANGUAGE_MAP: Record<string, string> = {
  en: 'simple, everyday English',
  hi: 'simple, everyday Hindi (हिन्दी in Devanagari script)',
  gu: 'simple, everyday Gujarati (ગુજરાતી in Gujarati script)',
  es: 'simple, everyday Spanish (Español)',
  fr: 'simple, everyday French (Français)',
  ar: 'simple, everyday Arabic (العربية)',
};

const PLAIN_LANGUAGE_RULE =
  'Use very simple, everyday words that anyone can understand easily. Never claim a visual photo check proves food is microbiologically or chemically safe. Speak warmly like a helpful kitchen advisor.';

const FALLBACK_RUNTIME_SECRET = crypto.randomUUID() + '-' + crypto.randomUUID();

function getSecurityHeaders(isApi: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=()',
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://apis.google.com https://www.gstatic.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "media-src 'self' data: blob:",
      "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://*.google-analytics.com https://api.fda.gov https://world.openfoodfacts.org https://world.openproductsfacts.org https://storage.googleapis.com https://tfhub.dev https://*.kaggle.com https://cdn.jsdelivr.net https://www.themealdb.com ws: wss:",
      "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
      "frame-ancestors 'self' https://aistudio.google.com https://*.google.com",
    ].join('; '),
  };
  if (isApi) {
    headers['X-Frame-Options'] = 'DENY';
    headers['Cache-Control'] = 'no-store';
  }
  return headers;
}

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...getSecurityHeaders(true),
      ...extraHeaders,
    },
  });
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

async function hmacSha256Hex(secret: string, data: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function createCsrfToken(secret: string): Promise<string> {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const nonce = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const sig = await hmacSha256Hex(secret, nonce);
  return `${nonce}.${sig}`;
}

async function verifyCsrfToken(secret: string, token: string): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, sig] = parts;
  if (!nonce || !sig) return false;
  const expected = await hmacSha256Hex(secret, nonce);
  if (sig.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < sig.length; i += 1) {
    diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

function isSameOriginRequest(request: Request, env: CfEnv): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const reqHost = new URL(request.url).host;
    if (originHost === reqHost) return true;
    if (env.APP_URL && new URL(env.APP_URL).host === originHost) return true;
  } catch {
    return false;
  }
  return false;
}

function hasValidImageMagicBytes(base64: string): boolean {
  try {
    const head = atob(base64.slice(0, 24));
    if (head.length < 4) return false;
    const b0 = head.charCodeAt(0);
    const b1 = head.charCodeAt(1);
    const b2 = head.charCodeAt(2);
    const b3 = head.charCodeAt(3);
    if (b0 === 0xff && b1 === 0xd8 && b2 === 0xff) return true; // JPEG
    if (b0 === 0x89 && b1 === 0x50 && b2 === 0x4e && b3 === 0x47) return true; // PNG
    if (b0 === 0x47 && b1 === 0x49 && b2 === 0x46 && b3 === 0x38) return true; // GIF
    if (
      head.length >= 12 &&
      b0 === 0x52 &&
      b1 === 0x49 &&
      b2 === 0x46 &&
      b3 === 0x46 &&
      head.charCodeAt(8) === 0x57 &&
      head.charCodeAt(9) === 0x45 &&
      head.charCodeAt(10) === 0x42 &&
      head.charCodeAt(11) === 0x50
    ) {
      return true; // WEBP
    }
    return false;
  } catch {
    return false;
  }
}

async function callGeminiRest(
  apiKey: string,
  model: string,
  payload: Record<string, unknown>,
  timeoutMs = 10000
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      }
    );
    const raw = await resp.text();
    const data = raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
    return { ok: resp.ok, status: resp.status, data };
  } catch {
    return { ok: false, status: 503, data: null };
  } finally {
    clearTimeout(timer);
  }
}

function extractGeminiText(data: Record<string, unknown> | null): string {
  const candidates = data?.candidates as Array<{
    content?: { parts?: Array<{ text?: string }> };
  }> | undefined;
  return (candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
}

function buildBarcodeVariantsWorker(barcode: string): string[] {
  const clean = barcode.replace(/[^0-9]/g, '').trim();
  if (!clean) return [];
  const variants = [clean];
  if (clean.length === 12) variants.push(`0${clean}`);
  else if (clean.length === 13 && clean.startsWith('0')) variants.push(clean.slice(1));
  else if (clean.length === 14 && clean.startsWith('0')) {
    variants.push(clean.slice(1));
    if (clean.slice(1).startsWith('0')) variants.push(clean.slice(2));
  }
  return Array.from(new Set(variants));
}

function cleanOffTagsWorker(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];
  return tags
    .map((t) => String(t || '').replace(/^[a-z]{2}:/i, '').replace(/-/g, ' ').trim())
    .filter(Boolean);
}

function numOrUndefWorker(val: unknown): number | undefined {
  const n = Number(val);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : undefined;
}

async function fetchJsonWithTimeoutWorker(
  targetUrl: string,
  timeoutMs = 5500
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'FoodQualityIdentifier/2.0 (CloudflareWorker)',
      },
    });
    const text = await resp.text();
    const data = text ? (JSON.parse(text) as Record<string, unknown>) : null;
    return { ok: resp.ok, status: resp.status, data };
  } catch {
    return { ok: false, status: 503, data: null };
  } finally {
    clearTimeout(timer);
  }
}

async function lookupMultiSourceBarcodeWorker(rawCode: string): Promise<Record<string, unknown> | null> {
  const clean = rawCode.replace(/[^0-9]/g, '').trim();
  if (clean.length < 6 || clean.length > 18) return null;
  const variants = buildBarcodeVariantsWorker(clean);

  // 1) Open Food Facts & Open Products Facts across UPC/EAN padding variants
  for (const host of ['https://world.openfoodfacts.org', 'https://world.openproductsfacts.org']) {
    for (const variant of variants) {
      const res = await fetchJsonWithTimeoutWorker(
        `${host}/api/v2/product/${encodeURIComponent(variant)}.json`
      );
      const p = res.data?.product as Record<string, unknown> | undefined;
      if (res.ok && res.data?.status !== 0 && p) {
        const nutr = (p.nutriments as Record<string, unknown>) || {};
        const brand = String(p.brands || '').trim();
        const ingredientsText = String(p.ingredients_text_en || p.ingredients_text || '').trim();
        const missingFields: string[] = [];
        if (!brand) missingFields.push('Brand');
        if (!ingredientsText) missingFields.push('Ingredients');
        if (numOrUndefWorker(nutr['energy-kcal_100g']) === undefined) missingFields.push('Nutrition');
        if (!p.nutriscore_grade) missingFields.push('Nutri-Score');

        return {
          barcode: variant,
          productName:
            String(p.product_name || p.generic_name || '').trim() || `Barcode ${variant}`,
          brand,
          quantity: String(p.quantity || '').trim(),
          categories:
            String(p.categories || 'Packaged Food').split(',')[0]?.trim() || 'Packaged Food',
          imageUrl: String(p.image_front_small_url || p.image_url || '').trim(),
          ingredientsText,
          allergens: cleanOffTagsWorker(p.allergens_tags),
          additives: cleanOffTagsWorker(p.additives_tags).map((a) => a.toUpperCase()).slice(0, 12),
          labels: cleanOffTagsWorker(p.labels_tags).slice(0, 8),
          nutriScore: String(p.nutriscore_grade || '').toUpperCase(),
          novaGroup: typeof p.nova_group === 'number' ? p.nova_group : null,
          nutriments: {
            energyKcal100g: numOrUndefWorker(nutr['energy-kcal_100g']),
            fat100g: numOrUndefWorker(nutr['fat_100g']),
            saturatedFat100g: numOrUndefWorker(nutr['saturated-fat_100g']),
            carbs100g: numOrUndefWorker(nutr['carbohydrates_100g']),
            sugars100g: numOrUndefWorker(nutr['sugars_100g']),
            fiber100g: numOrUndefWorker(nutr['fiber_100g']),
            proteins100g: numOrUndefWorker(nutr['proteins_100g']),
            salt100g: numOrUndefWorker(nutr['salt_100g']),
          },
          missingFields,
          sourceUrl: `${host}/product/${encodeURIComponent(variant)}`,
          dataSource: host.includes('openfoodfacts') ? 'Open Food Facts' : 'Open Products Facts',
          fetchedAt: new Date().toISOString(),
        };
      }
    }
  }

  // 2) UPCitemdb free trial API fallback (server-side proxy avoids browser CORS)
  for (const variant of variants) {
    const upcRes = await fetchJsonWithTimeoutWorker(
      `https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(variant)}`,
      5000
    );
    const items = Array.isArray(upcRes.data?.items)
      ? (upcRes.data?.items as Array<Record<string, unknown>>)
      : [];
    const hit = items[0];
    if (upcRes.ok && hit && (hit.title || hit.brand)) {
      const images = Array.isArray(hit.images) ? (hit.images as string[]) : [];
      return {
        barcode: variant,
        productName: String(hit.title || '').trim() || `Barcode ${variant}`,
        brand: String(hit.brand || '').trim(),
        quantity: String(hit.size || hit.weight || '').trim(),
        categories:
          String(hit.category || 'Packaged Food').split('>').pop()?.trim() || 'Packaged Food',
        imageUrl: String(images[0] || '').trim(),
        ingredientsText: String(hit.description || '').trim(),
        allergens: [],
        additives: [],
        labels: [],
        nutriScore: '',
        novaGroup: null,
        nutriments: {},
        missingFields: ['Ingredients', 'Nutrition', 'Nutri-Score', 'Allergens'],
        sourceUrl: `https://world.openfoodfacts.org/product/${encodeURIComponent(variant)}`,
        dataSource: 'UPCitemdb (Open Lookup)',
        fetchedAt: new Date().toISOString(),
      };
    }
  }

  return null;
}

export default {
  async fetch(request: Request, env: CfEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const csrfSecret = (env.CSRF_SECRET || FALLBACK_RUNTIME_SECRET).trim();

    if (pathname === '/robots.txt') {
      const origin = (env.APP_URL || url.origin).replace(/\/$/, '');
      return new Response(
        ['User-agent: *', 'Allow: /', 'Disallow: /api/', '', `Sitemap: ${origin}/sitemap.xml`].join('\n'),
        { headers: { 'Content-Type': 'text/plain; charset=utf-8', ...getSecurityHeaders(false) } }
      );
    }

    if (pathname === '/sitemap.xml') {
      const origin = (env.APP_URL || url.origin).replace(/\/$/, '');
      const lastmod = new Date().toISOString().slice(0, 10);
      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        `  <url><loc>${origin}/</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
        '</urlset>',
      ].join('\n');
      return new Response(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', ...getSecurityHeaders(false) },
      });
    }

    if (pathname.startsWith('/api/')) {
      if (pathname === '/api/health') {
        return jsonResponse({
          status: 'ok',
          service: 'food-quality-identifier-worker',
          aiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
        });
      }

      if (pathname === '/api/csrf-token') {
        const cookies = parseCookies(request.headers.get('cookie'));
        const existing = cookies[CSRF_COOKIE_NAME];
        const valid = existing ? await verifyCsrfToken(csrfSecret, existing) : false;
        const token = valid && existing ? existing : await createCsrfToken(csrfSecret);
        const isHttps = url.protocol === 'https:';
        const setCookie = [
          `${CSRF_COOKIE_NAME}=${encodeURIComponent(token)}`,
          'Path=/',
          'SameSite=Lax',
          isHttps ? 'Secure' : '',
        ]
          .filter(Boolean)
          .join('; ');
        return jsonResponse({ csrfToken: token }, 200, { 'Set-Cookie': setCookie });
      }

      if (request.method === 'POST') {
        if (!isSameOriginRequest(request, env)) {
          return jsonResponse({ error: 'Cross-site request blocked.' }, 403);
        }
        const cookies = parseCookies(request.headers.get('cookie'));
        const cookieToken = cookies[CSRF_COOKIE_NAME];
        const headerToken = request.headers.get('x-csrf-token') || '';
        if (cookieToken) {
          const okHeader = await verifyCsrfToken(csrfSecret, headerToken);
          if (!okHeader || headerToken !== cookieToken) {
            return jsonResponse({ error: 'Security token expired. Refresh and retry.' }, 403);
          }
        }
      }

      let body: Record<string, unknown> = {};
      if (request.method === 'POST') {
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
        }
      }

      if (pathname === '/api/newsletter') {
        const email = String(body.email || '').trim().toLowerCase();
        const language = String(body.language || 'en');
        const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
        if (!emailOk) {
          return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
        }
        return jsonResponse({ ok: true, email, language });
      }

      if (pathname === '/api/feedback') {
        const rating = String(body.rating || '');
        if (rating !== 'helpful' && rating !== 'needs_work') {
          return jsonResponse({ error: 'Feedback rating must be helpful or needs_work.' }, 400);
        }
        return jsonResponse({
          ok: true,
          rating,
          comment: String(body.comment || '').trim().slice(0, 400),
          itemName: String(body.itemName || '').trim().slice(0, 120),
        });
      }

      if (pathname.startsWith('/api/barcode/')) {
        const rawCode = decodeURIComponent(pathname.slice('/api/barcode/'.length));
        const clean = rawCode.replace(/[^0-9]/g, '').trim();
        if (clean.length < 6 || clean.length > 18) {
          return jsonResponse({ error: 'Invalid barcode format.' }, 400);
        }
        const product = await lookupMultiSourceBarcodeWorker(clean);
        return jsonResponse({ found: Boolean(product), barcode: clean, product });
      }

      const apiKey = (env.GEMINI_API_KEY || '').trim();
      if (!apiKey) {
        if (pathname === '/api/tts') {
          return jsonResponse({ audioBase64: null, useBrowserSpeech: true });
        }
        return jsonResponse({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
      }

      if (pathname === '/api/analyze') {
        const imageBase64 = String(body.imageBase64 || '');
        const mimeType = String(body.mimeType || '').toLowerCase().trim();
        const storageCondition = String(body.storageCondition || '');
        const itemHint = String(body.itemHint || '');
        const language = String(body.language || 'en');

        if (!imageBase64 || !mimeType) {
          return jsonResponse({ error: 'Please provide a food photo to check.' }, 400);
        }
        if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
          return jsonResponse({ error: 'Unsupported photo format. Use JPG, PNG, WebP, or GIF.' }, 400);
        }
        const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
        if (cleanBase64.length < 32 || cleanBase64.length > MAX_BASE64_IMAGE_CHARS) {
          return jsonResponse({ error: 'Photo size must be under 8 MB.' }, 400);
        }
        if (!hasValidImageMagicBytes(cleanBase64)) {
          return jsonResponse({ error: 'Invalid image file signature.' }, 400);
        }

        const targetLanguage = LANGUAGE_MAP[language] || LANGUAGE_MAP.en;
        const promptText = [
          'Perform visual food quality screening on this photo.',
          itemHint ? `User hint: ${itemHint}.` : '',
          storageCondition ? `Storage plan: ${storageCondition}.` : '',
          'Return valid JSON matching keys: itemName, category, freshnessScore (0-100 int), verdict ("Peak Freshness"|"Consume Soon"|"Spoiled / Unsafe"), verdictAction, confidence (0-100 number), isInconclusive (boolean: true ONLY if blurry, dark, or not clearly food/produce), inconclusiveReason (string), visualDisclaimer (string stating visual screening cannot prove microbiological/chemical safety), shelfLifeEstimate, nutritionalRetention, microbialRisk ("Low"|"Moderate"|"High"), microbialSummary, surfaceTextureScore, surfaceTextureNote, browningIndexScore, browningIndexNote, moistureLevelScore, moistureLevelNote, spoilageFlags (string[]), storageRecommendation, degradationCurve (6 objects for days 0,1,2,3,5,7 with day, optimalScore, ambientScore).',
          `Write all user-facing strings in ${targetLanguage}. ${PLAIN_LANGUAGE_RULE}`,
        ]
          .filter(Boolean)
          .join(' ');

        let geminiRes = await callGeminiRest(apiKey, PRIMARY_MODEL, {
          contents: [
            {
              parts: [
                { inlineData: { mimeType, data: cleanBase64 } },
                { text: promptText },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json' },
        });
        if (!geminiRes.ok) {
          geminiRes = await callGeminiRest(apiKey, LITE_MODEL, {
            contents: [
              {
                parts: [
                  { inlineData: { mimeType, data: cleanBase64 } },
                  { text: promptText },
                ],
              },
            ],
            generationConfig: { responseMimeType: 'application/json' },
          });
        }

        const rawText = extractGeminiText(geminiRes.data);
        if (!geminiRes.ok || !rawText) {
          return jsonResponse({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        }
        try {
          const parsed = JSON.parse(rawText);
          return jsonResponse({ diagnostic: parsed, engineUsed: 'gemini-vision' });
        } catch {
          return jsonResponse({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        }
      }

      if (pathname === '/api/recalibrate' || pathname === '/api/recipes') {
        const prompt = JSON.stringify(body);
        const res = await callGeminiRest(apiKey, LITE_MODEL, {
          contents: [
            {
              parts: [
                {
                  text:
                    pathname === '/api/recalibrate'
                      ? `Recalibrate storage curve JSON ({shelfLifeEstimate, storageRecommendation, degradationCurve:[{day,optimalScore,ambientScore}]}) for: ${prompt}`
                      : `Return a JSON array of 3 easy rescue recipes ([{title, prepMinutes, difficulty, usesUrgentItems, pantryIngredients, steps, wasteSavedNote}]) for: ${prompt}`,
                },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json' },
        });
        const txt = extractGeminiText(res.data);
        if (!res.ok || !txt) {
          return jsonResponse({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        }
        try {
          const parsed = JSON.parse(txt);
          return pathname === '/api/recalibrate'
            ? jsonResponse({ recalibration: parsed })
            : jsonResponse({ recipes: parsed });
        } catch {
          return jsonResponse({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        }
      }

      if (pathname === '/api/chat' || pathname === '/api/assistant') {
        const messages = Array.isArray(body.messages) ? body.messages : [];
        const latest = messages[messages.length - 1] as { text?: string } | undefined;
        const language = String(body.language || 'en');
        const targetLanguage = LANGUAGE_MAP[language] || LANGUAGE_MAP.en;
        const pantryContext = String(body.pantryContext || '');

        const res = await callGeminiRest(apiKey, LITE_MODEL, {
          systemInstruction: {
            parts: [
              {
                text: `You are Food Quality Identifier helper. ${PLAIN_LANGUAGE_RULE} Reply in ${targetLanguage}. ${pantryContext ? `Saved foods: ${pantryContext}` : ''}`,
              },
            ],
          },
          contents: [{ parts: [{ text: String(latest?.text || 'Give food storage advice.') }] }],
        });
        const txt = extractGeminiText(res.data);
        if (!res.ok || !txt) {
          return jsonResponse({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        }
        return jsonResponse({ reply: txt, modelUsed: LITE_MODEL, sources: [] });
      }

      if (pathname === '/api/safety-search') {
        return jsonResponse({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
      }

      if (pathname === '/api/tts') {
        const cleaned = String(body.text || '').trim().slice(0, 900);
        if (!cleaned) return jsonResponse({ audioBase64: null, useBrowserSpeech: true });
        const targetLanguage = LANGUAGE_MAP[String(body.language || 'en')] || LANGUAGE_MAP.en;
        const res = await callGeminiRest(apiKey, TTS_MODEL, {
          contents: [{ parts: [{ text: `Read warmly in ${targetLanguage}: ${cleaned}` }] }],
          generationConfig: { responseModalities: ['AUDIO'] },
        });
        const candidates = res.data?.candidates as Array<{
          content?: { parts?: Array<{ inlineData?: { data?: string } }> };
        }> | undefined;
        const audioBase64 = candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!audioBase64) return jsonResponse({ audioBase64: null, useBrowserSpeech: true });
        return jsonResponse({ audioBase64, mimeType: 'audio/wav' });
      }

      if (pathname === '/api/transcribe') {
        const audioBase64 = String(body.audioBase64 || '').replace(/^data:[^;]+;base64,/, '');
        const mimeType = String(body.mimeType || 'audio/webm');
        if (audioBase64.length < 32 || audioBase64.length > MAX_BASE64_AUDIO_CHARS) {
          return jsonResponse({ error: 'Audio recording invalid or too large.' }, 400);
        }
        const targetLanguage = LANGUAGE_MAP[String(body.language || 'en')] || LANGUAGE_MAP.en;
        const res = await callGeminiRest(apiKey, TRANSCRIBE_MODEL, {
          contents: [
            {
              parts: [
                { inlineData: { mimeType, data: audioBase64 } },
                { text: `Transcribe spoken words accurately in ${targetLanguage}. Return plain text only.` },
              ],
            },
          ],
        });
        const transcript = extractGeminiText(res.data);
        if (!res.ok || !transcript) {
          return jsonResponse({ error: 'Could not transcribe audio.' }, 503);
        }
        return jsonResponse({ transcript });
      }

      return jsonResponse({ error: 'Endpoint not found.' }, 404);
    }

    // Serve static SPA bundle via Cloudflare ASSETS binding
    const assetResponse = await env.ASSETS.fetch(request);
    const mutable = new Response(assetResponse.body, assetResponse);
    const secHeaders = getSecurityHeaders(false);
    for (const [k, v] of Object.entries(secHeaders)) {
      mutable.headers.set(k, v);
    }
    return mutable;
  },
};
