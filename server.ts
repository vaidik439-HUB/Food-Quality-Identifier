import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type, type GenerateContentParameters, type GenerateContentResponse } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CSRF_SECRET = process.env.CSRF_SECRET || crypto.randomBytes(32).toString('hex');
const CSRF_COOKIE_NAME = 'fqi_csrf';
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_BASE64_IMAGE_CHARS = 11_000_000; // ~8 MB decoded image limit
const MAX_BASE64_AUDIO_CHARS = 8_000_000;

function hasValidImageMagicBytes(base64: string): boolean {
  try {
    const buf = Buffer.from(base64.slice(0, 32), 'base64');
    if (buf.length < 4) return false;
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true; // JPEG
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true; // PNG
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return true; // GIF
    if (
      buf.length >= 12 &&
      buf[0] === 0x52 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x46 &&
      buf[8] === 0x57 &&
      buf[9] === 0x45 &&
      buf[10] === 0x42 &&
      buf[11] === 0x50
    ) {
      return true; // WEBP
    }
    return false;
  } catch {
    return false;
  }
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) result[key] = decodeURIComponent(val);
  }
  return result;
}

function createSignedCsrfToken(): string {
  const nonce = crypto.randomBytes(16).toString('hex');
  const sig = crypto.createHmac('sha256', CSRF_SECRET).update(nonce).digest('hex');
  return `${nonce}.${sig}`;
}

function verifySignedCsrfToken(token?: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, sig] = parts;
  if (!nonce || !sig) return false;
  const expected = crypto.createHmac('sha256', CSRF_SECRET).update(nonce).digest('hex');
  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 50;

function apiRateLimiter(req: Request, res: Response, next: NextFunction): void {
  if (req.path === '/api/health' || req.path === '/api/csrf-token') {
    next();
    return;
  }
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0]?.trim();
  const clientKey = forwarded || req.ip || 'local';
  const now = Date.now();
  const recent = (rateBuckets.get(clientKey) || []).filter((ts) => now - ts < RATE_WINDOW_MS);

  if (recent.length >= RATE_MAX_REQUESTS) {
    res.setHeader('Retry-After', '60');
    res.status(429).json({
      error: 'Too many requests in one minute. Please wait a moment and try again.',
    });
    return;
  }

  recent.push(now);
  rateBuckets.set(clientKey, recent);
  if (rateBuckets.size > 5000) {
    // Periodic bound cleanup
    for (const [key, timestamps] of rateBuckets.entries()) {
      if (timestamps.every((ts) => now - ts >= RATE_WINDOW_MS)) {
        rateBuckets.delete(key);
      }
    }
  }
  next();
}

function isSameOriginOrTrusted(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '');
    if (originHost && reqHost && originHost === reqHost) return true;
    if (process.env.APP_URL) {
      const appHost = new URL(process.env.APP_URL).host;
      if (originHost === appHost) return true;
    }
  } catch {
    return false;
  }
  return false;
}

const PORT = Number(process.env.PORT) || 3000;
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

function getLanguageLabel(code?: string): string {
  return LANGUAGE_MAP[code || 'en'] || LANGUAGE_MAP.en;
}

const PLAIN_LANGUAGE_RULE =
  'Use very simple, everyday words that anyone (including people with basic schooling or elderly users) can understand easily. NEVER use hard scientific or medical jargon such as turgor, exocarp, mesocarp, oxidation, enzymatic, polyphenol, Botrytis, mycelium, hyphae, chlorophyll, retrograded starch, or lamina. Speak warmly like a helpful friend in the kitchen.';

function getOptionalGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isQuotaOrRateLimitError(error: unknown): boolean {
  const err = error as { status?: number; message?: string };
  if (err?.status === 429) return true;
  const msg = String(err?.message || '');
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.toLowerCase().includes('quota');
}

function isApiUnavailableError(error: unknown): boolean {
  if (isQuotaOrRateLimitError(error)) return true;
  const err = error as { status?: number; message?: string };
  if (err?.status === 401 || err?.status === 403) return true;
  const msg = String(err?.message || '').toLowerCase();
  return (
    msg.includes('gemini_api_key is not configured') ||
    msg.includes('api_key_invalid') ||
    msg.includes('api key not valid') ||
    msg.includes('api key expired') ||
    msg.includes('permission_denied') ||
    msg.includes('unauthenticated') ||
    msg.includes('401') ||
    msg.includes('403')
  );
}

function extractReadableError(error: unknown, fallbackMessage: string): { status: number; message: string } {
  const err = error as { status?: number; message?: string };
  const rawStatus = typeof err?.status === 'number' && err.status >= 400 ? err.status : 500;
  const rawMsg = String(err?.message || '').trim();

  let parsedMsg = rawMsg;
  if (rawMsg.startsWith('{')) {
    try {
      const outer = JSON.parse(rawMsg) as { error?: { message?: string; code?: number; status?: string } };
      if (outer?.error?.message) {
        parsedMsg = outer.error.message;
      }
    } catch {
      // keep rawMsg
    }
  }

  if (isQuotaOrRateLimitError(error)) {
    return {
      status: 429,
      message:
        'Gemini API quota or rate limit reached (429). Please wait a moment and try again, or add a billing-enabled API key in Settings > Secrets.',
    };
  }

  return {
    status: rawStatus,
    message: parsedMsg || fallbackMessage,
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function shouldFallbackFromPrimary(error: unknown): boolean {
  if (isQuotaOrRateLimitError(error)) return true;
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error || '').toLowerCase();
  return msg.includes('timed out') || msg.includes('timeout') || msg.includes('503') || msg.includes('unavailable');
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, 'model'>,
  useLowThinking = true
): Promise<{ response: GenerateContentResponse; modelUsed: string }> {
  const primaryConfig = useLowThinking
    ? {
        ...(params.config || {}),
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      }
    : params.config;

  try {
    const response = await withTimeout(
      ai.models.generateContent({
        ...params,
        model: PRIMARY_MODEL,
        config: primaryConfig,
      }),
      9000,
      PRIMARY_MODEL
    );
    return { response, modelUsed: PRIMARY_MODEL };
  } catch (primaryErr) {
    if (!shouldFallbackFromPrimary(primaryErr)) {
      throw primaryErr;
    }
    console.warn(`Primary model ${PRIMARY_MODEL} unavailable/rate-limited; falling back to ${LITE_MODEL}.`);
    const response = await ai.models.generateContent({
      ...params,
      model: LITE_MODEL,
    });
    return { response, modelUsed: LITE_MODEL };
  }
}

interface OpenFdaRecallSummary {
  recallNumber: string;
  status: string;
  classification: string;
  reportDate: string;
  recallingFirm: string;
  productDescription: string;
  reasonForRecall: string;
  distributionPattern: string;
}

interface OpenFdaLookupResult {
  searchTerm: string;
  lastUpdated: string;
  totalMatches: number;
  recalls: OpenFdaRecallSummary[];
}

const GENERIC_FOOD_ADJECTIVES = new Set([
  'organic',
  'fresh',
  'artisan',
  'crisp',
  'aging',
  'spoiled',
  'ripe',
  'unripe',
  'raw',
  'whole',
  'sliced',
  'bagged',
  'baby',
  'wild',
  'local',
  'conventional',
  'hass',
  'green',
  'red',
  'yellow',
  'mixed',
]);

function extractSearchKeywords(rawInput: string): string[] {
  const cleaned = rawInput
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !GENERIC_FOOD_ADJECTIVES.has(w));
  if (cleaned.length === 0) {
    const fallback = rawInput.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();
    return fallback ? [fallback] : [];
  }
  const lastWord = cleaned[cleaned.length - 1];
  const candidates = [cleaned.join(' ')];
  if (lastWord && lastWord !== candidates[0]) {
    candidates.push(lastWord);
  }
  if (lastWord.endsWith('ies') && lastWord.length > 4) {
    candidates.push(lastWord.slice(0, -3) + 'y');
  } else if (lastWord.endsWith('s') && lastWord.length > 4) {
    candidates.push(lastWord.slice(0, -1));
  }
  return Array.from(new Set(candidates));
}

async function fetchOpenFdaRecalls(rawQuery: string): Promise<OpenFdaLookupResult> {
  const candidates = extractSearchKeywords(rawQuery);
  let lastUpdated = '';

  for (const term of candidates) {
    const safeTerm = term.replace(/"/g, '').trim();
    if (!safeTerm) continue;
    const queryExpr = safeTerm.includes(' ')
      ? `product_description:"${safeTerm}"`
      : `product_description:${safeTerm}`;
    const url = `https://api.fda.gov/food/enforcement.json?search=${encodeURIComponent(queryExpr)}&sort=report_date:desc&limit=4`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const resp = await fetch(url, { signal: controller.signal });
      if (resp.status === 404) {
        continue;
      }
      if (!resp.ok) {
        throw new Error(`openFDA returned HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as {
        meta?: { last_updated?: string; results?: { total?: number } };
        results?: Array<{
          recall_number?: string;
          status?: string;
          classification?: string;
          report_date?: string;
          recalling_firm?: string;
          product_description?: string;
          reason_for_recall?: string;
          distribution_pattern?: string;
        }>;
      };
      lastUpdated = data.meta?.last_updated || '';
      const recalls: OpenFdaRecallSummary[] = (data.results || []).map((r) => ({
        recallNumber: r.recall_number || 'N/A',
        status: r.status || 'Unknown',
        classification: r.classification || 'Unclassified',
        reportDate: r.report_date || '',
        recallingFirm: r.recalling_firm || 'Unknown firm',
        productDescription: (r.product_description || '').slice(0, 220),
        reasonForRecall: (r.reason_for_recall || '').slice(0, 220),
        distributionPattern: (r.distribution_pattern || '').slice(0, 120),
      }));
      return {
        searchTerm: safeTerm,
        lastUpdated,
        totalMatches: Number(data.meta?.results?.total || recalls.length),
        recalls,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    searchTerm: candidates[0] || rawQuery,
    lastUpdated,
    totalMatches: 0,
    recalls: [],
  };
}

const diagnosticSchema = {
  type: Type.OBJECT,
  properties: {
    itemName: {
      type: Type.STRING,
      description: 'Specific food or produce name, e.g., Hass Avocado, Organic Strawberries, Artisan Sourdough.',
    },
    category: {
      type: Type.STRING,
      description: 'Food category such as Produce, Berries, Bakery, Leafy Greens, Dairy, or Protein.',
    },
    freshnessScore: {
      type: Type.INTEGER,
      description: 'Overall freshness score from 0 to 100 based on visual inspection.',
    },
    verdict: {
      type: Type.STRING,
      description: 'Must be exactly one of: "Peak Freshness", "Consume Soon", or "Spoiled / Unsafe".',
    },
    verdictAction: {
      type: Type.STRING,
      description: 'Short actionable directive such as "Safe to Eat & Store", "Consume Within 24h", or "Discard Safely".',
    },
    confidence: {
      type: Type.NUMBER,
      description: 'Diagnostic confidence percentage between 15.0 and 96.0 (honest calibrated certainty).',
    },
    isInconclusive: {
      type: Type.BOOLEAN,
      description: 'True ONLY if the photo is blurry, dark, unrecognizable, or not clearly food/produce.',
    },
    inconclusiveReason: {
      type: Type.STRING,
      description: 'Short explanation when isInconclusive is true; empty string otherwise.',
    },
    visualDisclaimer: {
      type: Type.STRING,
      description: 'Short reminder that visual screening cannot detect invisible bacteria, toxins, or chemical contamination.',
    },
    shelfLifeEstimate: {
      type: Type.STRING,
      description: 'Concise remaining shelf life estimate with storage context, e.g., "4–5 days refrigerated" or "0 days — discard immediately".',
    },
    nutritionalRetention: {
      type: Type.STRING,
      description: 'Concise nutritional vitality summary, e.g., "96% vitamin and lipid vitality retained".',
    },
    microbialRisk: {
      type: Type.STRING,
      description: 'Must be exactly one of: "Low", "Moderate", or "High".',
    },
    microbialSummary: {
      type: Type.STRING,
      description: 'One-sentence clinical assessment of mold, yeast, or bacterial spoilage indicators.',
    },
    surfaceTextureScore: {
      type: Type.INTEGER,
      description: 'Surface firmness and cellular turgor score from 0 to 100.',
    },
    surfaceTextureNote: {
      type: Type.STRING,
      description: 'Brief note on surface firmness, wilting, or structural integrity.',
    },
    browningIndexScore: {
      type: Type.INTEGER,
      description: 'Color vibrancy and lack of oxidation/browning score from 0 to 100 (100 means zero browning/discoloration).',
    },
    browningIndexNote: {
      type: Type.STRING,
      description: 'Brief note on chlorophyll, pigment saturation, bruising, or oxidation.',
    },
    moistureLevelScore: {
      type: Type.INTEGER,
      description: 'Optimal hydration balance score from 0 to 100.',
    },
    moistureLevelNote: {
      type: Type.STRING,
      description: 'Brief note on desiccation, condensation, or sliminess.',
    },
    spoilageFlags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'List of observed blemishes, bruises, mold colonies, or dehydration markers. Empty array if completely prime.',
    },
    storageRecommendation: {
      type: Type.STRING,
      description: 'Specific storage or remediation instruction for the consumer.',
    },
    degradationCurve: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          day: { type: Type.INTEGER, description: 'Day offset: 0, 1, 2, 3, 5, or 7.' },
          optimalScore: { type: Type.INTEGER, description: 'Projected freshness under optimal refrigeration (0-100).' },
          ambientScore: { type: Type.INTEGER, description: 'Projected freshness at room temperature (0-100).' },
        },
        required: ['day', 'optimalScore', 'ambientScore'],
      },
      description: 'Six data points for days 0, 1, 2, 3, 5, and 7.',
    },
  },
  required: [
    'itemName',
    'category',
    'freshnessScore',
    'verdict',
    'verdictAction',
    'confidence',
    'shelfLifeEstimate',
    'nutritionalRetention',
    'microbialRisk',
    'microbialSummary',
    'surfaceTextureScore',
    'surfaceTextureNote',
    'browningIndexScore',
    'browningIndexNote',
    'moistureLevelScore',
    'moistureLevelNote',
    'spoilageFlags',
    'storageRecommendation',
    'degradationCurve',
  ],
};

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '15mb' }));

  // Global security headers middleware
  app.use((req, res, next) => {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://apis.google.com https://www.gstatic.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https:",
        "media-src 'self' data: blob:",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://*.google-analytics.com https://api.fda.gov https://world.openfoodfacts.org https://world.openproductsfacts.org https://storage.googleapis.com https://tfhub.dev https://*.kaggle.com https://cdn.jsdelivr.net https://www.themealdb.com ws: wss:",
        "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
        "frame-ancestors 'self' https://aistudio.google.com https://*.google.com",
      ].join('; ')
    );

    if (req.path.startsWith('/api/')) {
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  app.use('/api', apiRateLimiter);

  // CSRF validation on browser-originated POST API requests
  app.use('/api', (req, res, next) => {
    if (req.method !== 'POST') {
      next();
      return;
    }
    if (!isSameOriginOrTrusted(req)) {
      res.status(403).json({ error: 'Cross-site request blocked.' });
      return;
    }
    const cookies = parseCookies(req.headers.cookie);
    const cookieToken = cookies[CSRF_COOKIE_NAME];
    const headerToken = String(req.headers['x-csrf-token'] || '');
    // When browser session has issued a CSRF cookie or sends Origin, verify signed token match
    if (cookieToken || req.headers.origin) {
      if (!verifySignedCsrfToken(headerToken) || (cookieToken && headerToken !== cookieToken)) {
        res.status(403).json({ error: 'Security token expired. Please refresh and try again.' });
        return;
      }
    }
    next();
  });

  app.get('/api/csrf-token', (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const existing = cookies[CSRF_COOKIE_NAME];
    const token = verifySignedCsrfToken(existing) ? existing : createSignedCsrfToken();
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    const cookieFlags = [
      `${CSRF_COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/',
      'SameSite=Lax',
      isHttps ? 'Secure' : '',
    ]
      .filter(Boolean)
      .join('; ');
    res.setHeader('Set-Cookie', cookieFlags);
    res.json({ csrfToken: token });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'bioveritas-food-intelligence' });
  });

  app.get('/api/barcode/:code', async (req, res) => {
    const rawCode = String(req.params.code || '').replace(/[^0-9]/g, '').trim();
    if (rawCode.length < 6 || rawCode.length > 18) {
      res.status(400).json({ error: 'Invalid barcode number.' });
      return;
    }

    const variants = [rawCode];
    if (rawCode.length === 12) variants.push(`0${rawCode}`);
    else if (rawCode.length === 13 && rawCode.startsWith('0')) variants.push(rawCode.slice(1));
    else if (rawCode.length === 14 && rawCode.startsWith('0')) {
      variants.push(rawCode.slice(1));
      if (rawCode.slice(1).startsWith('0')) variants.push(rawCode.slice(2));
    }
    const uniqueVariants = Array.from(new Set(variants));

    const cleanTags = (tags: unknown): string[] =>
      Array.isArray(tags)
        ? tags
            .map((t) => String(t || '').replace(/^[a-z]{2}:/i, '').replace(/-/g, ' ').trim())
            .filter(Boolean)
        : [];
    const numOrUndef = (v: unknown): number | undefined => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.round(n * 10) / 10 : undefined;
    };

    const safeFetchJson = async (url: string, timeoutMs = 5500) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const r = await fetch(url, {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
            'User-Agent': 'FoodQualityIdentifier/2.0 (NodeServer)',
          },
        });
        const txt = await r.text();
        return { ok: r.ok, data: txt ? (JSON.parse(txt) as Record<string, unknown>) : null };
      } catch {
        return { ok: false, data: null };
      } finally {
        clearTimeout(timer);
      }
    };

    for (const host of ['https://world.openfoodfacts.org', 'https://world.openproductsfacts.org']) {
      for (const variant of uniqueVariants) {
        const result = await safeFetchJson(`${host}/api/v2/product/${encodeURIComponent(variant)}.json`);
        const p = result.data?.product as Record<string, unknown> | undefined;
        if (result.ok && result.data?.status !== 0 && p) {
          const nutr = (p.nutriments as Record<string, unknown>) || {};
          const brand = String(p.brands || '').trim();
          const ingredientsText = String(p.ingredients_text_en || p.ingredients_text || '').trim();
          const missingFields: string[] = [];
          if (!brand) missingFields.push('Brand');
          if (!ingredientsText) missingFields.push('Ingredients');
          if (numOrUndef(nutr['energy-kcal_100g']) === undefined) missingFields.push('Nutrition');
          if (!p.nutriscore_grade) missingFields.push('Nutri-Score');

          res.json({
            found: true,
            barcode: variant,
            product: {
              barcode: variant,
              productName:
                String(p.product_name || p.generic_name || '').trim() || `Barcode ${variant}`,
              brand,
              quantity: String(p.quantity || '').trim(),
              categories:
                String(p.categories || 'Packaged Food').split(',')[0]?.trim() || 'Packaged Food',
              imageUrl: String(p.image_front_small_url || p.image_url || '').trim(),
              ingredientsText,
              allergens: cleanTags(p.allergens_tags),
              additives: cleanTags(p.additives_tags).map((a) => a.toUpperCase()).slice(0, 12),
              labels: cleanTags(p.labels_tags).slice(0, 8),
              nutriScore: String(p.nutriscore_grade || '').toUpperCase(),
              novaGroup: typeof p.nova_group === 'number' ? p.nova_group : null,
              nutriments: {
                energyKcal100g: numOrUndef(nutr['energy-kcal_100g']),
                fat100g: numOrUndef(nutr['fat_100g']),
                saturatedFat100g: numOrUndef(nutr['saturated-fat_100g']),
                carbs100g: numOrUndef(nutr['carbohydrates_100g']),
                sugars100g: numOrUndef(nutr['sugars_100g']),
                fiber100g: numOrUndef(nutr['fiber_100g']),
                proteins100g: numOrUndef(nutr['proteins_100g']),
                salt100g: numOrUndef(nutr['salt_100g']),
              },
              missingFields,
              sourceUrl: `${host}/product/${encodeURIComponent(variant)}`,
              dataSource: host.includes('openfoodfacts')
                ? 'Open Food Facts'
                : 'Open Products Facts',
              fetchedAt: new Date().toISOString(),
            },
          });
          return;
        }
      }
    }

    for (const variant of uniqueVariants) {
      const upcRes = await safeFetchJson(
        `https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(variant)}`,
        5000
      );
      const items = Array.isArray(upcRes.data?.items)
        ? (upcRes.data?.items as Array<Record<string, unknown>>)
        : [];
      const hit = items[0];
      if (upcRes.ok && hit && (hit.title || hit.brand)) {
        const images = Array.isArray(hit.images) ? (hit.images as string[]) : [];
        res.json({
          found: true,
          barcode: variant,
          product: {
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
          },
        });
        return;
      }
    }

    res.json({ found: false, barcode: rawCode, product: null });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const { imageBase64, mimeType, storageCondition, itemHint, language } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        storageCondition?: string;
        itemHint?: string;
        language?: string;
      };

      if (!imageBase64 || !mimeType) {
        res.status(400).json({ error: 'Please provide a food photo to check.' });
        return;
      }

      const normalizedMime = String(mimeType).toLowerCase().trim();
      if (!ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime)) {
        res.status(400).json({ error: 'Unsupported photo format. Please use JPG, PNG, WebP, or GIF.' });
        return;
      }

      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
      if (cleanBase64.length < 32 || cleanBase64.length > MAX_BASE64_IMAGE_CHARS) {
        res.status(400).json({ error: 'Photo size must be under 8 MB.' });
        return;
      }
      if (!hasValidImageMagicBytes(cleanBase64)) {
        res.status(400).json({ error: 'Invalid image file header.' });
        return;
      }
      const ai = getOptionalGeminiClient();
      if (!ai) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }
      const targetLanguage = getLanguageLabel(language);

      const promptText = [
        'Look closely at this food photo for visual quality screening.',
        itemHint ? `User hint: ${itemHint}.` : '',
        storageCondition ? `Where they plan to keep it: ${storageCondition}.` : '',
        'Check surface firmness, color/brown spots, bruising, physical damage, moisture/dryness, and any mold-like spots.',
        'If the image is blurry, too dark, obstructed, or NOT clearly food/produce, set "isInconclusive" to true and explain briefly in "inconclusiveReason".',
        'CRITICAL SAFETY RULE: NEVER claim that looking at a photo proves food is microbiologically or chemically safe. Always state a concise reminder in "visualDisclaimer".',
        'Scoring rules:',
        '- 85 to 100: verdict MUST be exactly "Peak Freshness", microbialRisk MUST be "Low".',
        '- 50 to 84: verdict MUST be exactly "Consume Soon", microbialRisk MUST be "Moderate" or "Low".',
        '- 0 to 49 (or any visible mold / rot): verdict MUST be exactly "Spoiled / Unsafe", microbialRisk MUST be "High".',
        `IMPORTANT: Keep the JSON field "verdict" strictly one of ("Peak Freshness", "Consume Soon", "Spoiled / Unsafe") and "microbialRisk" strictly one of ("Low", "Moderate", "High"). Write ALL other text fields in ${targetLanguage}.`,
        PLAIN_LANGUAGE_RULE,
      ]
        .filter(Boolean)
        .join(' ');

      const { response } = await generateWithFallback(ai, {
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            { text: promptText },
          ],
        },
        config: {
          systemInstruction: `You are the Food Quality Identifier helper. ${PLAIN_LANGUAGE_RULE} Always write user-facing descriptions in ${targetLanguage}, and be careful about food safety if you see mold or decay.`,
          responseMimeType: 'application/json',
          responseSchema: diagnosticSchema,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ diagnostic: parsed, engineUsed: 'gemini-vision' });
    } catch (error) {
      if (isApiUnavailableError(error)) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }
      console.warn('Analyze endpoint fallback triggered:', (error as Error)?.message || 'unknown');
      res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
    }
  });

  const recalibrateSchema = {
    type: Type.OBJECT,
    properties: {
      shelfLifeEstimate: {
        type: Type.STRING,
        description: 'Updated shelf-life window under the newly selected storage environment.',
      },
      storageRecommendation: {
        type: Type.STRING,
        description: 'Practical storage protocol specific to this food item and target storage condition.',
      },
      degradationCurve: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            day: { type: Type.INTEGER },
            optimalScore: { type: Type.INTEGER },
            ambientScore: { type: Type.INTEGER },
          },
          required: ['day', 'optimalScore', 'ambientScore'],
        },
        description: 'Six data points for days 0, 1, 2, 3, 5, and 7.',
      },
    },
    required: ['shelfLifeEstimate', 'storageRecommendation', 'degradationCurve'],
  };

  app.post('/api/recalibrate', async (req, res) => {
    try {
      const { itemName, category, freshnessScore, targetStorage, language } = req.body as {
        itemName?: string;
        category?: string;
        freshnessScore?: number;
        targetStorage?: string;
        language?: string;
      };

      if (!itemName || typeof freshnessScore !== 'number' || !targetStorage) {
        res.status(400).json({ error: 'itemName, freshnessScore, and targetStorage are required.' });
        return;
      }

      const ai = getOptionalGeminiClient();
      if (!ai) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }
      const targetLanguage = getLanguageLabel(language);
      const { response } = await generateWithFallback(ai, {
        contents: `Update how long ${itemName} (${category || 'Food'}) stays good when it is currently ${freshnessScore}/100 fresh and stored in: ${targetStorage}. Keep Day 0 at ${freshnessScore} for both optimalScore (fridge) and ambientScore (room temp), and return 6 points for days 0, 1, 2, 3, 5, 7. Write shelfLifeEstimate and storageRecommendation in ${targetLanguage}. ${PLAIN_LANGUAGE_RULE}`,
        config: {
          systemInstruction: `You are the Food Quality Identifier storage helper. ${PLAIN_LANGUAGE_RULE} Write all text in ${targetLanguage}.`,
          responseMimeType: 'application/json',
          responseSchema: recalibrateSchema,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }

      res.json({ recalibration: JSON.parse(rawText) });
    } catch (error) {
      if (isApiUnavailableError(error)) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }
      console.warn('Recalibrate fallback triggered:', (error as Error)?.message || 'unknown');
      res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
    }
  });

  const recipesSchema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Appetizing, practical dish name.' },
        prepMinutes: { type: Type.INTEGER, description: 'Total prep and cook minutes.' },
        difficulty: { type: Type.STRING, description: 'Easy, Moderate, or Quick Assembly.' },
        usesUrgentItems: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Names of the user pantry items rescued by this recipe.',
        },
        pantryIngredients: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Full concise ingredient list with quantities.',
        },
        steps: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3 to 5 clear, concise preparation steps.',
        },
        wasteSavedNote: {
          type: Type.STRING,
          description: 'One-sentence explanation of how this recipe rescues peak nutrients before spoilage.',
        },
      },
      required: [
        'title',
        'prepMinutes',
        'difficulty',
        'usesUrgentItems',
        'pantryIngredients',
        'steps',
        'wasteSavedNote',
      ],
    },
  };

  app.post('/api/recipes', async (req, res) => {
    try {
      const { priorityItems, allActiveItems, dietaryPreference, language } = req.body as {
        priorityItems?: { name: string; freshnessScore: number; verdict: string }[];
        allActiveItems?: string[];
        dietaryPreference?: string;
        language?: string;
      };

      if (!priorityItems?.length && !allActiveItems?.length) {
        res.status(400).json({ error: 'At least one active pantry item is required to generate rescue recipes.' });
        return;
      }

      const ai = getOptionalGeminiClient();
      if (!ai) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }
      const targetLanguage = getLanguageLabel(language);
      const urgentSummary = (priorityItems || [])
        .map((i) => `${i.name} (${i.freshnessScore}% freshness - ${i.verdict})`)
        .join(', ');
      const otherSummary = (allActiveItems || []).join(', ');
      const dietNote =
        dietaryPreference && dietaryPreference !== 'All'
          ? `Dietary filter: ${dietaryPreference}.`
          : '';

      const prompt = [
        'Give 3 easy, tasty home recipes to use up food before it goes bad.',
        urgentSummary ? `Foods to cook first: ${urgentSummary}.` : '',
        otherSummary ? `Other fresh foods available: ${otherSummary}.` : '',
        dietNote,
        'Never include any spoiled or moldy items that were marked unsafe. Keep steps very simple and easy to follow.',
        `Write every recipe field (title, difficulty, usesUrgentItems, pantryIngredients, steps, wasteSavedNote) in ${targetLanguage}. ${PLAIN_LANGUAGE_RULE}`,
      ]
        .filter(Boolean)
        .join(' ');

      const { response } = await generateWithFallback(ai, {
        contents: prompt,
        config: {
          systemInstruction: `You are a friendly home cook helping families avoid wasting food. ${PLAIN_LANGUAGE_RULE} Write all text in ${targetLanguage}.`,
          responseMimeType: 'application/json',
          responseSchema: recipesSchema,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }

      res.json({ recipes: JSON.parse(rawText) });
    } catch (error) {
      if (isApiUnavailableError(error)) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }
      console.warn('Recipes fallback triggered:', (error as Error)?.message || 'unknown');
      res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
    }
  });

  const handleAssistantChat = async (req: Request, res: Response) => {
    try {
      const { messages, mode, pantryContext, language } = req.body as {
        messages?: { role: 'user' | 'model'; text: string }[];
        mode?: 'general' | 'fast' | 'search';
        pantryContext?: string;
        language?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'At least one chat message is required.' });
        return;
      }

      const ai = getOptionalGeminiClient();
      if (!ai) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }
      let selectedModel = mode === 'fast' ? LITE_MODEL : PRIMARY_MODEL;
      const targetLanguage = getLanguageLabel(language);

      const systemInstruction = [
        'You are the Food Quality Identifier helper—a warm, easy-to-understand kitchen advisor.',
        'Help everyday people decide if food is safe to eat, how to store it in the fridge or freezer, and how to avoid mold or food sickness.',
        'Keep answers short, clear, and easy to listen to when read aloud. Avoid Markdown symbols like ### or ** where simple bullets and short lines work better. Never tell someone to eat moldy or rotting food.',
        PLAIN_LANGUAGE_RULE,
        `Always reply in ${targetLanguage}.`,
        pantryContext ? `User's current saved foods: ${pantryContext}` : '',
      ]
        .filter(Boolean)
        .join(' ');

      const history = messages.slice(0, -1).map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));
      const latestMessage = messages[messages.length - 1];

      const baseConfig: Record<string, unknown> = {
        systemInstruction,
      };
      if (mode === 'search') {
        baseConfig.tools = [{ googleSearch: {} }];
      }

      let response: GenerateContentResponse;
      let fallbackSources: { title: string; uri: string }[] = [];
      try {
        const primaryConfig =
          selectedModel === PRIMARY_MODEL
            ? { ...baseConfig, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : baseConfig;
        const chat = ai.chats.create({
          model: selectedModel,
          history,
          config: primaryConfig,
        });
        response = await withTimeout(
          chat.sendMessage({
            message: latestMessage.text,
          }),
          9000,
          selectedModel
        );
      } catch (primaryErr) {
        if (selectedModel !== PRIMARY_MODEL || !shouldFallbackFromPrimary(primaryErr)) {
          throw primaryErr;
        }
        console.warn(`Chat model ${PRIMARY_MODEL} unavailable/rate-limited; falling back to ${LITE_MODEL}.`);
        selectedModel = LITE_MODEL;
        try {
          const fallbackChat = ai.chats.create({
            model: LITE_MODEL,
            history,
            config: baseConfig,
          });
          response = await fallbackChat.sendMessage({
            message: latestMessage.text,
          });
        } catch (liteSearchErr) {
          if (mode !== 'search' || !isQuotaOrRateLimitError(liteSearchErr)) {
            throw liteSearchErr;
          }
          // When Google Search grounding quota is exhausted on the API key, ground recall/safety queries via openFDA
          const fdaData = await fetchOpenFdaRecalls(latestMessage.text);
          const fdaContext = fdaData.recalls.length
            ? `Live openFDA Food Enforcement matches for "${fdaData.searchTerm}" (total=${fdaData.totalMatches}): ${JSON.stringify(fdaData.recalls)}`
            : `No active or historical FDA Food Enforcement matches returned in openFDA for "${fdaData.searchTerm}".`;
          const ungroundedChat = ai.chats.create({
            model: LITE_MODEL,
            history,
            config: {
              systemInstruction: `${systemInstruction} Live FDA Recall Database context: ${fdaContext}`,
            },
          });
          response = await ungroundedChat.sendMessage({
            message: latestMessage.text,
          });
          fallbackSources = [
            {
              title: 'openFDA Food Enforcement & Recalls API',
              uri: 'https://open.fda.gov/apis/food/enforcement/',
            },
            {
              title: 'FDA Recalls, Market Withdrawals, & Safety Alerts',
              uri: 'https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts',
            },
            {
              title: 'USDA FSIS Food Recalls & Public Health Alerts',
              uri: 'https://www.fsis.usda.gov/recalls',
            },
          ];
        }
      }

      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources: { title: string; uri: string }[] = [];
      const seenUris = new Set<string>();
      for (const chunk of rawChunks) {
        const web = (chunk as { web?: { uri?: string; title?: string } }).web;
        if (web?.uri && !seenUris.has(web.uri)) {
          seenUris.add(web.uri);
          sources.push({
            title: web.title || web.uri,
            uri: web.uri,
          });
        }
      }
      for (const src of fallbackSources) {
        if (!seenUris.has(src.uri)) {
          seenUris.add(src.uri);
          sources.push(src);
        }
      }

      res.json({
        reply: (response.text ?? '').trim(),
        modelUsed: selectedModel,
        sources: sources.slice(0, 8),
      });
    } catch (error) {
      if (isApiUnavailableError(error)) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }
      console.warn('Assistant fallback triggered:', (error as Error)?.message || 'unknown');
      res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
    }
  };

  app.post('/api/chat', handleAssistantChat);
  app.post('/api/assistant', handleAssistantChat);

  app.post('/api/safety-search', async (req, res) => {
    try {
      const { itemName, category, language } = req.body as {
        itemName?: string;
        category?: string;
        language?: string;
      };

      if (!itemName) {
        res.status(400).json({ error: 'itemName is required for safety search.' });
        return;
      }

      const ai = getOptionalGeminiClient();
      const targetLanguage = getLanguageLabel(language);
      const fdaPromise = fetchOpenFdaRecalls(itemName).catch((err) => {
        console.warn('openFDA lookup error:', err);
        return null;
      });

      if (!ai) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }

      try {
        const { response, modelUsed } = await generateWithFallback(ai, {
          contents: `Check current FDA/USDA food recalls, food safety advisories, and safe fridge storage tips for ${itemName} (${category || 'fresh food'}). Write 3 short, easy-to-read bullet points in ${targetLanguage}. ${PLAIN_LANGUAGE_RULE} Use plain text with "• " bullets and NO Markdown asterisks (**) or hash headers (###).`,
          config: {
            systemInstruction: `You are a helpful food safety guide. ${PLAIN_LANGUAGE_RULE} Write in ${targetLanguage} using clean plain text only (no ** or ###).`,
            tools: [{ googleSearch: {} }],
          },
        });

        const rawChunks =
          response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        const sources: { title: string; uri: string }[] = [];
        const seenUris = new Set<string>();
        for (const chunk of rawChunks) {
          const web = (chunk as { web?: { uri?: string; title?: string } }).web;
          if (web?.uri && !seenUris.has(web.uri)) {
            seenUris.add(web.uri);
            sources.push({
              title: web.title || web.uri,
              uri: web.uri,
            });
          }
        }

        const summary = (response.text ?? '').trim();
        if (!summary) {
          throw new Error('Safety search returned an empty summary.');
        }

        res.json({
          summary,
          sources: sources.slice(0, 6),
          modelUsed,
        });
        return;
      } catch (searchErr) {
        if (!shouldFallbackFromPrimary(searchErr) && !isQuotaOrRateLimitError(searchErr) && !isApiUnavailableError(searchErr)) {
          throw searchErr;
        }
        console.warn('Google Search grounding unavailable/rate-limited; using live openFDA recall data + Gemini Lite.');
        const fdaData = await fdaPromise;
        const fdaSummaryText = fdaData
          ? fdaData.recalls.length > 0
            ? `openFDA Food Enforcement Database (${fdaData.totalMatches} total match(es) for "${fdaData.searchTerm}"${fdaData.lastUpdated ? `, dataset updated ${fdaData.lastUpdated}` : ''}). Latest records: ${JSON.stringify(fdaData.recalls)}`
            : `openFDA Food Enforcement Database returned 0 recall matches for "${fdaData.searchTerm}"${fdaData.lastUpdated ? ` (dataset updated ${fdaData.lastUpdated})` : ''}.`
          : 'openFDA lookup was temporarily unreachable.';

        const synthResponse = await ai.models.generateContent({
          model: LITE_MODEL,
          contents: [
            `Food item: ${itemName} (${category || 'fresh food'}).`,
            `Live FDA Recall Database query result: ${fdaSummaryText}`,
            `Write 3 short, easy-to-understand bullet points in ${targetLanguage} covering: (1) Whether there are any active food recalls based strictly on the openFDA result above (and remind the user to check brand labels on packaging), (2) Common dirt/germ risks to watch out for, and (3) Simple washing and fridge storage tips. ${PLAIN_LANGUAGE_RULE} Use plain text with "• " bullets only — do NOT use Markdown syntax such as **, ###, or [link](url).`,
          ].join('\n\n'),
          config: {
            systemInstruction: `You are a friendly food safety guide. ${PLAIN_LANGUAGE_RULE} Write all text in ${targetLanguage}. Output clean plain text only (no Markdown asterisks or hash headers).`,
          },
        });

        const summary = (synthResponse.text ?? '').trim();
        if (!summary) {
          res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
          return;
        }

        const sources: { title: string; uri: string }[] = [
          {
            title: `openFDA Food Enforcement Records (${fdaData?.searchTerm || itemName})`,
            uri: `https://api.fda.gov/food/enforcement.json?search=${encodeURIComponent(`product_description:${fdaData?.searchTerm || itemName}`)}&sort=report_date:desc&limit=5`,
          },
          {
            title: 'FDA Recalls, Market Withdrawals, & Safety Alerts',
            uri: 'https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts',
          },
          {
            title: 'USDA FSIS Food Recalls & Public Health Alerts',
            uri: 'https://www.fsis.usda.gov/recalls',
          },
        ];

        res.json({
          summary,
          sources,
          modelUsed: `${LITE_MODEL} + openFDA`,
        });
      }
    } catch (error) {
      if (isApiUnavailableError(error)) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }
      console.warn('Safety-search fallback triggered:', (error as Error)?.message || 'unknown');
      res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
    }
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const { text, language } = req.body as { text?: string; language?: string };
      const cleaned = String(text || '').trim().slice(0, 1200);
      if (!cleaned) {
        res.status(400).json({ error: 'Text is required for speech generation.' });
        return;
      }

      const ai = getOptionalGeminiClient();
      if (!ai) {
        res.json({ audioBase64: null, useBrowserSpeech: true });
        return;
      }
      const targetLanguage = getLanguageLabel(language);
      const response = await withTimeout(
        ai.models.generateContent({
          model: TTS_MODEL,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Read this warmly, clearly, and slowly in ${targetLanguage}: ${cleaned}`,
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
          },
        }),
        8000,
        TTS_MODEL
      );

      const audioBase64 =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!audioBase64) {
        res.json({ audioBase64: null, useBrowserSpeech: true });
        return;
      }

      res.json({ audioBase64, mimeType: 'audio/wav' });
    } catch (error) {
      res.json({ audioBase64: null, useBrowserSpeech: true });
    }
  });

  app.post('/api/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType, language } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        language?: string;
      };
      if (!audioBase64 || !mimeType) {
        res.status(400).json({ error: 'Audio data and mimeType are required.' });
        return;
      }

      const cleanBase64 = audioBase64.replace(/^data:[^;]+;base64,/, '');
      if (cleanBase64.length < 32 || cleanBase64.length > MAX_BASE64_AUDIO_CHARS) {
        res.status(400).json({ error: 'Audio recording is too large or empty.' });
        return;
      }
      if (!String(mimeType).toLowerCase().startsWith('audio/')) {
        res.status(400).json({ error: 'Invalid audio format.' });
        return;
      }
      const ai = getOptionalGeminiClient();
      if (!ai) {
        res.json({ fallbackToEdge: true, reason: 'API_UNAVAILABLE' });
        return;
      }
      const targetLanguage = getLanguageLabel(language);
      const audioPart = {
        inlineData: {
          mimeType,
          data: cleanBase64,
        },
      };
      const promptPart = {
        text: `Transcribe what the user spoke accurately in ${targetLanguage}. Return only the spoken words as plain text.`,
      };

      let transcript = '';
      try {
        const resp = await withTimeout(
          ai.models.generateContent({
            model: TRANSCRIBE_MODEL,
            contents: { parts: [audioPart, promptPart] },
          }),
          9000,
          TRANSCRIBE_MODEL
        );
        transcript = (resp.text ?? '').trim();
      } catch (primaryErr) {
        if (!shouldFallbackFromPrimary(primaryErr)) {
          throw primaryErr;
        }
        const fallbackResp = await ai.models.generateContent({
          model: LITE_MODEL,
          contents: { parts: [audioPart, promptPart] },
        });
        transcript = (fallbackResp.text ?? '').trim();
      }

      res.json({ transcript });
    } catch (error) {
      console.error('Gemini transcribe error:', error);
      const { status, message } = extractReadableError(error, 'Could not understand audio recording.');
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/newsletter', (req, res) => {
    const { email, language } = req.body as { email?: string; language?: string };
    const cleanedEmail = String(email || '').trim().toLowerCase();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanedEmail) && cleanedEmail.length <= 160;
    if (!emailOk) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    res.json({
      ok: true,
      email: cleanedEmail,
      language: language || 'en',
    });
  });

  app.post('/api/feedback', (req, res) => {
    const { rating, comment, itemName } = req.body as {
      rating?: string;
      comment?: string;
      itemName?: string;
    };
    if (rating !== 'helpful' && rating !== 'needs_work') {
      res.status(400).json({ error: 'Feedback rating must be helpful or needs_work.' });
      return;
    }
    const cleanComment = String(comment || '').trim().slice(0, 400);
    const cleanItem = String(itemName || '').trim().slice(0, 120);
    res.json({ ok: true, rating, comment: cleanComment, itemName: cleanItem });
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl =
      process.env.APP_URL ||
      `${req.headers['x-forwarded-proto'] || req.protocol}://${req.headers['x-forwarded-host'] || req.get('host')}`;
    res.type('text/plain').send(
      ['User-agent: *', 'Allow: /', 'Disallow: /api/', '', `Sitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml`].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = (
      process.env.APP_URL ||
      `${req.headers['x-forwarded-proto'] || req.protocol}://${req.headers['x-forwarded-host'] || req.get('host')}`
    ).replace(/\/$/, '');
    const lastmod = new Date().toISOString().slice(0, 10);
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      `  <url><loc>${baseUrl}/</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
      '</urlset>',
    ].join('\n');
    res.type('application/xml').send(xml);
  });

  const distPath = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Food Quality Identifier server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Food Quality Identifier server:', err);
  process.exit(1);
});
