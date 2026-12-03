import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from '@google/genai';
import {
  CSRF_COOKIE_NAME,
  LITE_MODEL,
  PLAIN_LANGUAGE_RULE,
  PRIMARY_MODEL,
  TRANSCRIBE_MODEL,
  TTS_MODEL,
  analyzeGs1Barcode,
  buildAnalyzePrompt,
  buildAssistantSystemInstruction,
  buildBarcodeGroundingPrompt,
  buildBarcodeVisionPrompt,
  buildOpenFdaSources,
  buildRecalibratePrompt,
  buildRecipesPrompt,
  buildSafetySearchPrompts,
  buildSecurityHeaders,
  extractGroundingSources,
  fetchOpenFdaRecalls,
  formatGroundedBarcodeProduct,
  getLanguageLabel,
  isQuotaOrRateLimitError,
  lookupMultiSourceBarcode,
  normalizeLanguageCode,
  parseCookieHeader,
  parseFssaiLicense,
  parseStrictJsonFromModel,
  sanitizeMultilineText,
  sanitizePlainText,
  scrubSecretsFromText,
  searchFoodCatalogByName,
  shouldFallbackFromPrimary,
  validateAnalyzeRequest,
  validateAndNormalizeBarcodeVision,
  validateAndNormalizeDiagnostic,
  validateAndNormalizeRecalibration,
  validateAndNormalizeRecipes,
  validateAssistantRequest,
  validateBarcodeVisionRequest,
  validateRecalibrateRequest,
  validateRecipesRequest,
  validateSafetySearchRequest,
  validateTranscribeRequest,
  validateTtsRequest,
} from './shared/backendCore.ts';
import {
  FirebaseAuthError,
  assertAdminUser,
  assertNoCrossUserAccess,
  authenticateBearerHeader,
  resolveFirebaseProjectId,
  type VerifiedFirebaseUser,
} from './shared/firebaseAuthVerifier.ts';
import {
  InMemoryRateLimitStore,
  enforceRateAndQuota,
  recordUpstreamQuotaExhaustion,
  resolveEndpointQuotaTier,
  resolveQuotaConfig,
  type RateLimitStore,
} from './shared/rateLimitAndQuota.ts';
import {
  getTelemetrySnapshot,
  recordApiTelemetry,
  recordSecurityEvent,
} from './shared/telemetry.ts';
import {
  evaluateExpiryReminders,
  resolveReminderTimezone,
  type FoodDateType,
  type ReminderItemInput,
  type UserReminderPreferences,
} from './shared/expiryReminders.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Per-process fallback CSRF key when CSRF_SECRET isn't injected via environment secrets
const CSRF_SECRET = process.env.CSRF_SECRET || crypto.randomBytes(32).toString('hex');

const AUTH_REQUIRED_AI_PATHS = new Set([
  '/api/analyze',
  '/api/barcode-vision',
  '/api/recalibrate',
  '/api/recipes',
  '/api/assistant',
  '/api/chat',
  '/api/safety-search',
  '/api/tts',
  '/api/transcribe',
]);

const AUTH_REQUIRED_USER_PATHS = new Set([
  '/api/reminders/evaluate',
  '/api/push/subscribe',
  '/api/push/unsubscribe',
]);

function requiresAuthenticatedUser(fullPath: string): boolean {
  return (
    AUTH_REQUIRED_AI_PATHS.has(fullPath) ||
    AUTH_REQUIRED_USER_PATHS.has(fullPath) ||
    fullPath.startsWith('/api/admin/')
  );
}

export interface GeminiChatLike {
  sendMessage(params: { message: string }): Promise<Partial<GenerateContentResponse>>;
}

export interface GeminiClientLike {
  models: {
    generateContent(params: GenerateContentParameters): Promise<Partial<GenerateContentResponse>>;
  };
  chats: {
    create(params: {
      model: string;
      history?: Array<{ role: string; parts: Array<{ text: string }> }>;
      config?: Record<string, unknown>;
    }): GeminiChatLike;
  };
}

export interface ServerRuntimeOptions {
  skipViteMiddleware?: boolean;
  rateStore?: RateLimitStore;
  jwksOverride?: Record<string, JsonWebKey>;
  geminiClientOverride?: GeminiClientLike | null;
  nowMs?: () => number;
  firebaseProjectId?: string;
}

interface RequestWithAuth extends Request {
  verifiedUser?: VerifiedFirebaseUser | null;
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

function normalizeHostValue(raw: string): string {
  return raw
    .split(',')[0]
    .trim()
    .toLowerCase()
    .replace(/:(80|443)$/, '');
}

function isSameOriginOrTrusted(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin || origin === 'null') return true;
  try {
    const originHost = normalizeHostValue(new URL(origin).host);
    const reqHost = normalizeHostValue(String(req.headers['x-forwarded-host'] || req.headers.host || ''));
    if (originHost && reqHost && originHost === reqHost) return true;
    if (process.env.APP_URL) {
      const appHost = normalizeHostValue(new URL(process.env.APP_URL).host);
      if (originHost === appHost) return true;
    }
  } catch {
    return false;
  }
  return false;
}

function getOptionalGeminiClient(options?: ServerRuntimeOptions): GeminiClientLike | null {
  if (options && 'geminiClientOverride' in options) {
    return options.geminiClientOverride ?? null;
  }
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
  }) as unknown as GeminiClientLike;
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

async function generateWithFallback(
  ai: GeminiClientLike,
  params: Omit<GenerateContentParameters, 'model'>,
  rateStore: RateLimitStore,
  nowMs: number,
  useLowThinking = true
): Promise<{
  ok: boolean;
  response?: Partial<GenerateContentResponse>;
  modelUsed: string;
  quotaHit: boolean;
}> {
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
      12_000,
      PRIMARY_MODEL
    );
    return { ok: true, response, modelUsed: PRIMARY_MODEL, quotaHit: false };
  } catch (primaryErr) {
    const primaryMsg = scrubSecretsFromText((primaryErr as Error)?.message || 'unknown');
    if (!shouldFallbackFromPrimary(primaryErr)) {
      const quotaHit = isQuotaOrRateLimitError(primaryErr);
      if (quotaHit) {
        await recordUpstreamQuotaExhaustion(rateStore, 60, nowMs);
      }
      console.warn(`Primary model ${PRIMARY_MODEL} error (no fallback):`, primaryMsg);
      return { ok: false, modelUsed: PRIMARY_MODEL, quotaHit };
    }

    console.warn(
      `Primary model ${PRIMARY_MODEL} unavailable (${primaryMsg}); falling back once to ${LITE_MODEL}.`
    );

    try {
      const response = await withTimeout(
        ai.models.generateContent({
          ...params,
          model: LITE_MODEL,
        }),
        12_000,
        LITE_MODEL
      );
      return { ok: true, response, modelUsed: LITE_MODEL, quotaHit: false };
    } catch (liteErr) {
      const quotaHit = isQuotaOrRateLimitError(liteErr);
      if (quotaHit) {
        await recordUpstreamQuotaExhaustion(rateStore, 60, nowMs);
      }
      console.warn(
        `Fallback model ${LITE_MODEL} failed:`,
        scrubSecretsFromText((liteErr as Error)?.message || 'unknown')
      );
      return { ok: false, modelUsed: LITE_MODEL, quotaHit };
    }
  }
}

const diagnosticSchema = {
  type: Type.OBJECT,
  properties: {
    itemName: { type: Type.STRING },
    category: { type: Type.STRING },
    freshnessScore: { type: Type.INTEGER },
    verdict: { type: Type.STRING },
    verdictAction: { type: Type.STRING },
    confidence: { type: Type.NUMBER },
    isInconclusive: { type: Type.BOOLEAN },
    inconclusiveReason: { type: Type.STRING },
    visualDisclaimer: { type: Type.STRING },
    shelfLifeEstimate: { type: Type.STRING },
    nutritionalRetention: { type: Type.STRING },
    microbialRisk: { type: Type.STRING },
    microbialSummary: { type: Type.STRING },
    surfaceTextureScore: { type: Type.INTEGER },
    surfaceTextureNote: { type: Type.STRING },
    browningIndexScore: { type: Type.INTEGER },
    browningIndexNote: { type: Type.STRING },
    moistureLevelScore: { type: Type.INTEGER },
    moistureLevelNote: { type: Type.STRING },
    spoilageFlags: { type: Type.ARRAY, items: { type: Type.STRING } },
    storageRecommendation: { type: Type.STRING },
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

const recalibrateSchema = {
  type: Type.OBJECT,
  properties: {
    shelfLifeEstimate: { type: Type.STRING },
    storageRecommendation: { type: Type.STRING },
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
    },
  },
  required: ['shelfLifeEstimate', 'storageRecommendation', 'degradationCurve'],
};

const recipesSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      prepMinutes: { type: Type.INTEGER },
      difficulty: { type: Type.STRING },
      usesUrgentItems: { type: Type.ARRAY, items: { type: Type.STRING } },
      pantryIngredients: { type: Type.ARRAY, items: { type: Type.STRING } },
      steps: { type: Type.ARRAY, items: { type: Type.STRING } },
      wasteSavedNote: { type: Type.STRING },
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

export async function createServerApp(options: ServerRuntimeOptions = {}) {
  const app = express();
  app.set('trust proxy', 1);

  const rateStore: RateLimitStore = options.rateStore || new InMemoryRateLimitStore();
  const getNowMs = () => (options.nowMs ? options.nowMs() : Date.now());
  const projectId =
    options.firebaseProjectId ||
    resolveFirebaseProjectId(process.env as Record<string, string | undefined>);

  app.use(express.json({ limit: '8mb' }));

  // Safely handle body-parser oversized / malformed JSON errors without HTML/stack leaks
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!err) {
      next();
      return;
    }
    const secHeaders = buildSecurityHeaders(req.path.startsWith('/api/'));
    for (const [key, val] of Object.entries(secHeaders)) {
      res.setHeader(key, val);
    }
    const typedErr = err as { type?: string; status?: number };
    if (typedErr.type === 'entity.too.large' || typedErr.status === 413) {
      res.status(413).json({ error: 'Request payload exceeds 8 MB limit.' });
      return;
    }
    if (typedErr.type === 'entity.parse.failed' || err instanceof SyntaxError) {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    res.status(400).json({ error: 'Malformed request payload.' });
  });

  // Global security headers middleware synchronized with Cloudflare Worker
  app.use((req, res, next) => {
    const secHeaders = buildSecurityHeaders(req.path.startsWith('/api/'));
    for (const [key, val] of Object.entries(secHeaders)) {
      res.setHeader(key, val);
    }
    next();
  });

  app.get('/api/csrf-token', (req, res) => {
    const cookies = parseCookieHeader(req.headers.cookie);
    const existing = cookies[CSRF_COOKIE_NAME];
    const token = verifySignedCsrfToken(existing) ? existing : createSignedCsrfToken();
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    const cookieFlags = [
      `${CSRF_COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      isHttps ? 'Secure' : '',
    ]
      .filter(Boolean)
      .join('; ');
    res.setHeader('Set-Cookie', cookieFlags);
    res.json({ csrfToken: token });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'bioveritas-food-intelligence',
      aiConfigured: Boolean(getOptionalGeminiClient(options)),
      edgeFreshnessModelAvailable: false,
      defaultTimezone: 'Asia/Kolkata',
    });
  });

  // Centralized Security Middleware on all remaining /api/* endpoints:
  // 1) Firebase ID token verification (mandatory on AI, user-scoped & admin endpoints)
  // 2) Same-origin & double-submit CSRF verification on POST
  // 3) Cross-user access / impersonation check (uid/userId/ownerId/targetUid)
  // 4) Per-IP + per-user rate limit & daily free-tier quota + upstream 429 circuit breaker
  app.use('/api', async (req: RequestWithAuth, res: Response, next: NextFunction) => {
    if (req.path === '/health' || req.path === '/csrf-token') {
      next();
      return;
    }

    const fullPath = `/api${req.path}`;
    const requiresAuth = requiresAuthenticatedUser(fullPath);
    const clientIp = String(req.ip || 'local').trim();

    let verifiedUser: VerifiedFirebaseUser | null = null;
    try {
      verifiedUser = await authenticateBearerHeader(req.headers.authorization, {
        required: requiresAuth,
        projectId,
        requireEmailVerified: true,
        jwksOverride: options.jwksOverride,
        nowSec: Math.floor(getNowMs() / 1000),
      });
    } catch (authErr) {
      await recordApiTelemetry(rateStore, {
        endpoint: fullPath,
        tier: fullPath.startsWith('/api/admin/') ? 'admin' : resolveEndpointQuotaTier(fullPath),
        outcome: 'auth_error',
      });
      await recordSecurityEvent(rateStore, {
        category: 'auth_failure',
        endpoint: fullPath,
        ip: clientIp,
        detail: authErr instanceof FirebaseAuthError ? authErr.code : 'AUTH_VERIFY_FAILED',
      });
      if (authErr instanceof FirebaseAuthError) {
        res.status(authErr.status).json({ error: authErr.message, code: authErr.code });
        return;
      }
      res.status(401).json({ error: 'Authentication verification failed.' });
      return;
    }
    req.verifiedUser = verifiedUser;

    if (req.method === 'POST') {
      if (!isSameOriginOrTrusted(req)) {
        res.status(403).json({ error: 'Cross-site request blocked.' });
        return;
      }
      const cookies = parseCookieHeader(req.headers.cookie);
      const cookieToken = cookies[CSRF_COOKIE_NAME];
      const headerToken = String(req.headers['x-csrf-token'] || '');
      if (cookieToken || req.headers.origin) {
        if (!verifySignedCsrfToken(headerToken) || (cookieToken && headerToken !== cookieToken)) {
          res.status(403).json({ error: 'Security token expired. Please refresh and try again.' });
          return;
        }
      }
    }

    const bodyObj =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const parsedUrl = new URL(req.originalUrl || fullPath, 'http://localhost');
    try {
      assertNoCrossUserAccess(bodyObj, parsedUrl, verifiedUser);
    } catch (crossErr) {
      await recordSecurityEvent(rateStore, {
        category: 'cross_user',
        endpoint: fullPath,
        actorHint: verifiedUser?.uid,
        ip: clientIp,
        detail: 'CROSS_USER_ACCESS_BLOCKED',
      });
      if (crossErr instanceof FirebaseAuthError) {
        res.status(crossErr.status).json({ error: crossErr.message, code: crossErr.code });
        return;
      }
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }

    const quotaConfig = resolveQuotaConfig(process.env as Record<string, string | undefined>);
    const quotaCheck = await enforceRateAndQuota({
      store: rateStore,
      pathname: fullPath,
      clientIp,
      uid: verifiedUser?.uid,
      config: quotaConfig,
      nowMs: getNowMs(),
    });
    if (!quotaCheck.allowed) {
      await recordApiTelemetry(rateStore, {
        endpoint: fullPath,
        tier: resolveEndpointQuotaTier(fullPath),
        outcome: quotaCheck.reason === 'USER_DAILY_QUOTA' || quotaCheck.reason === 'UPSTREAM_COOLDOWN' ? 'quota' : 'rate_limit',
      });
      await recordSecurityEvent(rateStore, {
        category: quotaCheck.reason === 'IP_RATE_LIMIT' || quotaCheck.reason === 'USER_RATE_LIMIT' ? 'rate_limit' : 'quota_exhausted',
        endpoint: fullPath,
        actorHint: verifiedUser?.uid,
        ip: clientIp,
        detail: quotaCheck.reason || 'QUOTA_LIMIT',
      });
      res.setHeader('Retry-After', String(quotaCheck.retryAfterSeconds));
      res.setHeader('X-RateLimit-Limit', String(quotaCheck.limit));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.status(429).json({
        error: quotaCheck.message || 'Rate limit or daily quota reached. Please wait and try again.',
        quotaExhausted: true,
        reason: quotaCheck.reason,
        retryAfterSeconds: quotaCheck.retryAfterSeconds,
      });
      return;
    }

    next();
  });

  // Server-Verified Admin RBAC Routes
  app.use('/api/admin', async (req: RequestWithAuth, res: Response, next: NextFunction) => {
    const clientIp = String(req.ip || 'local').trim();
    try {
      assertAdminUser(req.verifiedUser, process.env as Record<string, string | undefined>);
      await recordApiTelemetry(rateStore, {
        endpoint: `/api/admin${req.path}`,
        tier: 'admin',
        outcome: 'success',
      });
      await recordSecurityEvent(rateStore, {
        category: 'admin_access',
        endpoint: `/api/admin${req.path}`,
        actorHint: req.verifiedUser?.uid,
        ip: clientIp,
        detail: 'ADMIN_API_VIEW',
      });
      next();
    } catch (adminErr) {
      await recordSecurityEvent(rateStore, {
        category: 'auth_failure',
        endpoint: `/api/admin${req.path}`,
        actorHint: req.verifiedUser?.uid,
        ip: clientIp,
        detail: 'NON_ADMIN_REJECTED',
      });
      if (adminErr instanceof FirebaseAuthError) {
        res.status(adminErr.status).json({ error: adminErr.message, code: adminErr.code });
        return;
      }
      res.status(403).json({ error: 'Admin access required.' });
    }
  });

  app.get('/api/admin/overview', async (req: RequestWithAuth, res: Response) => {
    const quotaConfig = resolveQuotaConfig(process.env as Record<string, string | undefined>);
    const telemetry = await getTelemetrySnapshot(rateStore, getNowMs());
    res.json({
      ok: true,
      adminUid: req.verifiedUser?.uid,
      telemetry,
      quotaConfig,
      systemHealth: {
        runtime: 'node-express',
        aiConfigured: Boolean(getOptionalGeminiClient(options)),
        kvBound: false,
        edgeFreshnessModelAvailable: false,
        defaultTimezone: 'Asia/Kolkata',
        cronSchedule: '0 2 * * *',
      },
    });
  });

  app.get('/api/admin/telemetry', async (_req: Request, res: Response) => {
    const quotaConfig = resolveQuotaConfig(process.env as Record<string, string | undefined>);
    const telemetry = await getTelemetrySnapshot(rateStore, getNowMs());
    res.json({ ok: true, telemetry, quotaConfig });
  });

  app.get('/api/admin/security-events', async (_req: Request, res: Response) => {
    const telemetry = await getTelemetrySnapshot(rateStore, getNowMs());
    res.json({ ok: true, events: telemetry.recentSecurityEvents });
  });

  app.get('/api/admin/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      runtime: 'node-express',
      aiConfigured: Boolean(getOptionalGeminiClient(options)),
      kvBound: false,
      edgeFreshnessModelAvailable: false,
      firebaseProjectId: projectId,
      defaultTimezone: 'Asia/Kolkata',
      cronSchedule: '0 2 * * *',
    });
  });

  // Expiry Reminder Evaluation & Push Subscription Routes
  app.post('/api/reminders/evaluate', (req: Request, res: Response) => {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items: ReminderItemInput[] = rawItems.slice(0, 200).map((r) => {
      const obj = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
      return {
        id: sanitizePlainText(obj.id || '', 80) || `item-${Date.now()}`,
        itemName: sanitizePlainText(obj.itemName || 'Food Item', 120),
        status: sanitizePlainText(obj.status || 'active', 24),
        expiryDate: typeof obj.expiryDate === 'string' ? sanitizePlainText(obj.expiryDate, 24) : undefined,
        dateType: (obj.dateType === 'use_by' || obj.dateType === 'expiry' ? obj.dateType : 'best_before') as FoodDateType,
        storageZone: typeof obj.storageZone === 'string' ? sanitizePlainText(obj.storageZone, 24) : undefined,
      };
    });
    const rawPrefs =
      body.preferences && typeof body.preferences === 'object'
        ? (body.preferences as UserReminderPreferences)
        : {};
    const existingKeys = new Set<string>(
      Array.isArray(body.existingDedupeKeys)
        ? body.existingDedupeKeys.slice(0, 500).map((k) => String(k))
        : []
    );
    const notifications = evaluateExpiryReminders({
      items,
      preferences: {
        ...rawPrefs,
        timezone: resolveReminderTimezone(rawPrefs.timezone),
      },
      existingDedupeKeys: existingKeys,
      language: normalizeLanguageCode(body.language),
      nowMs: getNowMs(),
    });
    res.json({
      ok: true,
      timezone: resolveReminderTimezone(rawPrefs.timezone),
      generatedCount: notifications.length,
      notifications,
    });
  });

  app.post('/api/push/subscribe', async (req: RequestWithAuth, res: Response) => {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : '';
    if (!endpoint || !endpoint.startsWith('https://') || endpoint.length > 600) {
      res.status(400).json({ error: 'Valid HTTPS Web Push endpoint is required.' });
      return;
    }
    const timezone = resolveReminderTimezone(typeof body.timezone === 'string' ? body.timezone : undefined);
    await rateStore.set(
      `push:sub:${req.verifiedUser?.uid}`,
      JSON.stringify({ uid: req.verifiedUser?.uid, endpoint, timezone, updatedAt: new Date(getNowMs()).toISOString() }),
      30 * 24 * 60 * 60
    );
    res.json({ ok: true, subscribed: true, timezone });
  });

  app.post('/api/push/unsubscribe', async (req: RequestWithAuth, res: Response) => {
    await rateStore.set(`push:sub:${req.verifiedUser?.uid}`, JSON.stringify({ subscribed: false }), 60);
    res.json({ ok: true, subscribed: false });
  });

  app.post('/api/cron/run-reminders', async (req: RequestWithAuth, res: Response) => {
    const cronHeader = String(req.headers['x-cron-secret'] || '');
    const envSecret = (process.env.CRON_SECRET || '').trim();
    const hasValidCronSecret = Boolean(envSecret && cronHeader && cronHeader === envSecret);
    if (!hasValidCronSecret) {
      try {
        assertAdminUser(req.verifiedUser, process.env as Record<string, string | undefined>);
      } catch (err) {
        if (err instanceof FirebaseAuthError) {
          res.status(err.status).json({ error: err.message, code: err.code });
          return;
        }
        res.status(403).json({ error: 'Forbidden.' });
        return;
      }
    }
    const ranAt = new Date(getNowMs()).toISOString();
    await rateStore.set('cron:reminders:lastRun', ranAt, 7 * 24 * 60 * 60);
    res.json({
      ok: true,
      ranAt,
      defaultTimezone: 'Asia/Kolkata',
      message: 'Reminder evaluation trigger completed.',
    });
  });

  app.get('/api/barcode/:code', async (req: RequestWithAuth, res: Response) => {
    const rawCode = String(req.params.code || '').replace(/[^0-9]/g, '').trim();
    if (rawCode.length < 6 || rawCode.length > 18) {
      res.status(400).json({ error: 'Invalid barcode or FSSAI license number.' });
      return;
    }
    const forceFssai = String(req.query.type || '') === 'fssai';
    const ai = getOptionalGeminiClient(options);
    const verifiedUser = req.verifiedUser || null;

    // Only allow Gemini Google Search grounding when authenticated with verified email
    const groundedLookupFn =
      ai && verifiedUser
        ? async (code: string, isFssai: boolean) => {
            try {
              const gen = await generateWithFallback(
                ai,
                {
                  contents: buildBarcodeGroundingPrompt(code, isFssai),
                  config: { tools: [{ googleSearch: {} }] },
                },
                rateStore,
                getNowMs(),
                true
              );
              if (!gen.ok || !gen.response) return null;
              const sources = extractGroundingSources(gen.response.candidates, [], 5);
              return formatGroundedBarcodeProduct(code, isFssai, gen.response.text || '', sources);
            } catch {
              return null;
            }
          }
        : undefined;

    const product = await lookupMultiSourceBarcode(
      rawCode,
      'FoodQualityIdentifier/2.0 (NodeServer)',
      groundedLookupFn,
      forceFssai,
      process.env.USDA_FDC_API_KEY || 'DEMO_KEY'
    );
    res.json({
      found: Boolean(product),
      barcode: String(product?.barcode || rawCode),
      gs1Info: analyzeGs1Barcode(rawCode),
      fssaiInfo: parseFssaiLicense(rawCode),
      product,
    });
  });

  app.get('/api/food-search', async (req: Request, res: Response) => {
    const rawQuery = sanitizePlainText(req.query.q || '', 100);
    if (rawQuery.length < 2) {
      res.status(400).json({ error: 'Please enter at least 2 characters to search foods.' });
      return;
    }
    const results = await searchFoodCatalogByName(
      rawQuery,
      'FoodQualityIdentifier/2.0 (NodeServer)',
      process.env.USDA_FDC_API_KEY || 'DEMO_KEY'
    );
    res.json({
      query: rawQuery,
      count: results.length,
      results,
    });
  });

  app.post('/api/barcode-vision', async (req, res) => {
    try {
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const v = validateBarcodeVisionRequest(body);
      if (!v.ok) {
        res.status(v.status).json({ error: v.error });
        return;
      }

      const ai = getOptionalGeminiClient(options);
      if (!ai) {
        res.status(503).json({
          error: 'Cloud AI service is not configured on the server.',
          code: 'AI_UNAVAILABLE',
          edgeModelAvailable: false,
        });
        return;
      }

      const gen = await generateWithFallback(
        ai,
        {
          contents: {
            parts: [
              { inlineData: { mimeType: v.data.mimeType, data: v.data.cleanBase64 } },
              { text: buildBarcodeVisionPrompt(v.data.language) },
            ],
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                barcodeNumber: { type: Type.STRING },
                fssaiLicenseNumber: { type: Type.STRING },
                productName: { type: Type.STRING },
                brand: { type: Type.STRING },
                manufacturer: { type: Type.STRING },
                quantity: { type: Type.STRING },
                categories: { type: Type.STRING },
                ingredientsText: { type: Type.STRING },
                allergens: { type: Type.ARRAY, items: { type: Type.STRING } },
                expiryDateText: { type: Type.STRING },
              },
              required: ['barcodeNumber', 'fssaiLicenseNumber', 'productName', 'brand'],
            },
          },
        },
        rateStore,
        getNowMs()
      );

      if (gen.quotaHit) {
        res.setHeader('Retry-After', '60');
        res.status(429).json({
          error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds and try again.',
          quotaExhausted: true,
          retryAfterSeconds: 60,
        });
        return;
      }
      if (!gen.ok || !gen.response) {
        res.status(503).json({
          error: 'Package label reader is temporarily unavailable.',
          code: 'AI_UNAVAILABLE',
        });
        return;
      }

      const normalized = validateAndNormalizeBarcodeVision(
        parseStrictJsonFromModel(gen.response.text || '')
      );
      if (!normalized) {
        res.status(502).json({
          error: 'AI returned an invalid response structure.',
          code: 'AI_INVALID_OUTPUT',
        });
        return;
      }
      res.json({ extracted: normalized, modelUsed: gen.modelUsed });
    } catch (error) {
      console.warn(
        'Barcode vision error:',
        scrubSecretsFromText((error as Error)?.message || 'unknown')
      );
      res.status(503).json({
        error: 'Package label reader is temporarily unavailable.',
        code: 'AI_UNAVAILABLE',
      });
    }
  });

  app.post('/api/analyze', async (req: RequestWithAuth, res) => {
    const startedMs = getNowMs();
    const clientIp = String(req.ip || 'local').trim();
    try {
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const v = validateAnalyzeRequest(body);
      if (!v.ok) {
        await recordApiTelemetry(rateStore, {
          endpoint: '/api/analyze',
          tier: 'ai-vision',
          outcome: 'upload_rejected',
          latencyMs: getNowMs() - startedMs,
        });
        await recordSecurityEvent(rateStore, {
          category: 'upload_rejected',
          endpoint: '/api/analyze',
          actorHint: req.verifiedUser?.uid,
          ip: clientIp,
          detail: v.error.slice(0, 120),
        });
        res.status(v.status).json({ error: v.error });
        return;
      }

      const ai = getOptionalGeminiClient(options);
      if (!ai) {
        res.status(503).json({
          error: 'Cloud AI service is not configured on the server.',
          code: 'AI_UNAVAILABLE',
          edgeModelAvailable: false,
        });
        return;
      }

      const { promptText, systemInstruction } = buildAnalyzePrompt({
        itemHint: v.data.itemHint,
        categoryHint: v.data.categoryHint,
        storageCondition: v.data.storageCondition,
        language: v.data.language,
        includeSchemaHint: false,
      });

      const gen = await generateWithFallback(
        ai,
        {
          contents: {
            parts: [
              { inlineData: { mimeType: v.data.mimeType, data: v.data.cleanBase64 } },
              { text: promptText },
            ],
          },
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: diagnosticSchema,
          },
        },
        rateStore,
        getNowMs()
      );

      if (gen.quotaHit) {
        await recordApiTelemetry(rateStore, {
          endpoint: '/api/analyze',
          tier: 'ai-vision',
          outcome: 'quota',
          latencyMs: getNowMs() - startedMs,
          modelUsed: gen.modelUsed,
        });
        res.setHeader('Retry-After', '60');
        res.status(429).json({
          error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds and try again.',
          quotaExhausted: true,
          retryAfterSeconds: 60,
        });
        return;
      }

      const rawText = (gen.response?.text ?? '').trim();
      if (!gen.ok || !rawText) {
        await recordApiTelemetry(rateStore, {
          endpoint: '/api/analyze',
          tier: 'ai-vision',
          outcome: 'failure',
          latencyMs: getNowMs() - startedMs,
          modelUsed: gen.modelUsed,
        });
        res.status(503).json({
          error:
            'Cloud Gemini Vision is temporarily unavailable. Please try again in a moment or use Barcode & Food Search.',
          code: 'AI_UNAVAILABLE',
          edgeModelAvailable: false,
        });
        return;
      }

      const normalized = validateAndNormalizeDiagnostic(parseStrictJsonFromModel(rawText));
      if (!normalized) {
        await recordApiTelemetry(rateStore, {
          endpoint: '/api/analyze',
          tier: 'ai-vision',
          outcome: 'failure',
          latencyMs: getNowMs() - startedMs,
          modelUsed: gen.modelUsed,
        });
        res.status(502).json({
          error: 'AI response failed output safety validation. Please try again.',
          code: 'AI_INVALID_OUTPUT',
          edgeModelAvailable: false,
        });
        return;
      }

      await recordApiTelemetry(rateStore, {
        endpoint: '/api/analyze',
        tier: 'ai-vision',
        outcome: 'success',
        latencyMs: getNowMs() - startedMs,
        modelUsed: gen.modelUsed,
        usedFallback: gen.modelUsed === LITE_MODEL,
      });
      res.json({ diagnostic: normalized, engineUsed: 'gemini-vision', modelUsed: gen.modelUsed });
    } catch (error) {
      console.warn(
        'Analyze error:',
        scrubSecretsFromText((error as Error)?.message || 'unknown')
      );
      res.status(503).json({
        error:
          'Cloud Gemini Vision is temporarily unavailable and no verified local TensorFlow freshness model is installed.',
        code: 'AI_UNAVAILABLE',
        edgeModelAvailable: false,
      });
    }
  });

  app.post('/api/recalibrate', async (req, res) => {
    try {
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const v = validateRecalibrateRequest(body);
      if (!v.ok) {
        res.status(v.status).json({ error: v.error });
        return;
      }

      const ai = getOptionalGeminiClient(options);
      if (!ai) {
        res.status(503).json({
          error: 'Cloud AI service is not configured on the server.',
          code: 'AI_UNAVAILABLE',
        });
        return;
      }

      const { promptText, systemInstruction } = buildRecalibratePrompt(v.data);
      const gen = await generateWithFallback(
        ai,
        {
          contents: promptText,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: recalibrateSchema,
          },
        },
        rateStore,
        getNowMs()
      );

      if (gen.quotaHit) {
        res.setHeader('Retry-After', '60');
        res.status(429).json({
          error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds.',
          quotaExhausted: true,
          retryAfterSeconds: 60,
        });
        return;
      }

      const rawText = (gen.response?.text ?? '').trim();
      if (!gen.ok || !rawText) {
        res.status(503).json({
          error: 'Storage recalibration service unavailable.',
          code: 'AI_UNAVAILABLE',
        });
        return;
      }

      const normalized = validateAndNormalizeRecalibration(
        parseStrictJsonFromModel(rawText),
        v.data.freshnessScore
      );
      if (!normalized) {
        res.status(502).json({
          error: 'Invalid recalibration response.',
          code: 'AI_INVALID_OUTPUT',
        });
        return;
      }

      res.json({ recalibration: normalized });
    } catch (error) {
      console.warn(
        'Recalibrate error:',
        scrubSecretsFromText((error as Error)?.message || 'unknown')
      );
      res.status(503).json({
        error: 'Storage recalibration service unavailable.',
        code: 'AI_UNAVAILABLE',
      });
    }
  });

  app.post('/api/recipes', async (req, res) => {
    try {
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const v = validateRecipesRequest(body);
      if (!v.ok) {
        res.status(v.status).json({ error: v.error });
        return;
      }

      const ai = getOptionalGeminiClient(options);
      if (!ai) {
        res.status(503).json({
          error: 'Cloud AI service is not configured on the server.',
          code: 'AI_UNAVAILABLE',
        });
        return;
      }

      const { promptText, systemInstruction } = buildRecipesPrompt(v.data);
      const gen = await generateWithFallback(
        ai,
        {
          contents: promptText,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: recipesSchema,
          },
        },
        rateStore,
        getNowMs()
      );

      if (gen.quotaHit) {
        res.setHeader('Retry-After', '60');
        res.status(429).json({
          error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds.',
          quotaExhausted: true,
          retryAfterSeconds: 60,
        });
        return;
      }

      const rawText = (gen.response?.text ?? '').trim();
      if (!gen.ok || !rawText) {
        res.status(503).json({
          error: 'Recipe generator service unavailable.',
          code: 'AI_UNAVAILABLE',
        });
        return;
      }

      const normalized = validateAndNormalizeRecipes(parseStrictJsonFromModel(rawText));
      if (!normalized) {
        res.status(502).json({
          error: 'Invalid recipe response format.',
          code: 'AI_INVALID_OUTPUT',
        });
        return;
      }

      res.json({ recipes: normalized });
    } catch (error) {
      console.warn(
        'Recipes error:',
        scrubSecretsFromText((error as Error)?.message || 'unknown')
      );
      res.status(503).json({
        error: 'Recipe generator service unavailable.',
        code: 'AI_UNAVAILABLE',
      });
    }
  });

  const handleAssistantChat = async (req: Request, res: Response) => {
    try {
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const v = validateAssistantRequest(body);
      if (!v.ok) {
        res.status(v.status).json({ error: v.error });
        return;
      }

      const ai = getOptionalGeminiClient(options);
      if (!ai) {
        res.status(503).json({
          error: 'Cloud AI service is not configured on the server.',
          code: 'AI_UNAVAILABLE',
        });
        return;
      }

      let selectedModel = v.data.mode === 'fast' ? LITE_MODEL : PRIMARY_MODEL;
      const systemInstruction = buildAssistantSystemInstruction({
        language: v.data.language,
        pantryContext: v.data.pantryContext,
      });

      const history = v.data.messages.slice(0, -1).map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));
      const latestMessage = v.data.messages[v.data.messages.length - 1];

      const baseConfig: Record<string, unknown> = { systemInstruction };
      if (v.data.mode === 'search') {
        baseConfig.tools = [{ googleSearch: {} }];
      }

      let response: Partial<GenerateContentResponse>;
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
          chat.sendMessage({ message: latestMessage.text }),
          9000,
          selectedModel
        );
      } catch (primaryErr) {
        if (selectedModel !== PRIMARY_MODEL || !shouldFallbackFromPrimary(primaryErr)) {
          if (isQuotaOrRateLimitError(primaryErr)) {
            await recordUpstreamQuotaExhaustion(rateStore, 60, getNowMs());
            res.setHeader('Retry-After', '60');
            res.status(429).json({
              error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds.',
              quotaExhausted: true,
              retryAfterSeconds: 60,
            });
            return;
          }
          throw primaryErr;
        }
        console.warn(
          `Chat model ${PRIMARY_MODEL} unavailable/rate-limited; falling back once to ${LITE_MODEL}.`
        );
        selectedModel = LITE_MODEL;
        try {
          const fallbackChat = ai.chats.create({
            model: LITE_MODEL,
            history,
            config: baseConfig,
          });
          response = await withTimeout(
            fallbackChat.sendMessage({ message: latestMessage.text }),
            9500,
            LITE_MODEL
          );
        } catch (liteErr) {
          if (v.data.mode === 'search' && isQuotaOrRateLimitError(liteErr)) {
            const fdaData = await fetchOpenFdaRecalls(latestMessage.text).catch(() => null);
            const fdaContext = fdaData?.recalls.length
              ? `Live openFDA Food Enforcement matches for "${fdaData.searchTerm}": ${JSON.stringify(
                  fdaData.recalls
                )}`
              : `No active or historical FDA Food Enforcement matches found in openFDA for "${
                  fdaData?.searchTerm || latestMessage.text
                }".`;
            try {
              const ungroundedChat = ai.chats.create({
                model: LITE_MODEL,
                history,
                config: {
                  systemInstruction: `${systemInstruction} Live FDA Recall Database context: ${fdaContext}`,
                },
              });
              response = await withTimeout(
                ungroundedChat.sendMessage({ message: latestMessage.text }),
                9500,
                LITE_MODEL
              );
              fallbackSources = buildOpenFdaSources(fdaData?.searchTerm || latestMessage.text);
            } catch (fdaErr) {
              if (isQuotaOrRateLimitError(fdaErr)) {
                await recordUpstreamQuotaExhaustion(rateStore, 60, getNowMs());
                res.setHeader('Retry-After', '60');
                res.status(429).json({
                  error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds.',
                  quotaExhausted: true,
                  retryAfterSeconds: 60,
                });
                return;
              }
              throw fdaErr;
            }
          } else {
            if (isQuotaOrRateLimitError(liteErr)) {
              await recordUpstreamQuotaExhaustion(rateStore, 60, getNowMs());
              res.setHeader('Retry-After', '60');
              res.status(429).json({
                error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds.',
                quotaExhausted: true,
                retryAfterSeconds: 60,
              });
              return;
            }
            throw liteErr;
          }
        }
      }

      const replyText = sanitizeMultilineText(response.text ?? '', 3500);
      if (!replyText) {
        res.status(503).json({
          error: 'Assistant service is temporarily unavailable.',
          code: 'AI_UNAVAILABLE',
        });
        return;
      }
      const sources = extractGroundingSources(response.candidates, fallbackSources, 8);
      res.json({
        reply: replyText,
        modelUsed: selectedModel,
        sources: sources.slice(0, 8),
      });
    } catch (error) {
      console.warn(
        'Assistant error:',
        scrubSecretsFromText((error as Error)?.message || 'unknown')
      );
      res.status(503).json({
        error: 'Assistant service is temporarily unavailable.',
        code: 'AI_UNAVAILABLE',
      });
    }
  };

  app.post('/api/chat', handleAssistantChat);
  app.post('/api/assistant', handleAssistantChat);

  app.post('/api/safety-search', async (req, res) => {
    try {
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const v = validateSafetySearchRequest(body);
      if (!v.ok) {
        res.status(v.status).json({ error: v.error });
        return;
      }

      const ai = getOptionalGeminiClient(options);
      if (!ai) {
        res.status(503).json({
          error: 'Cloud AI service is not configured on the server.',
          code: 'AI_UNAVAILABLE',
        });
        return;
      }

      const fdaPromise = fetchOpenFdaRecalls(v.data.itemName).catch(() => null);
      const basePrompts = buildSafetySearchPrompts({
        itemName: v.data.itemName,
        category: v.data.category,
        language: v.data.language,
      });

      const gen = await generateWithFallback(
        ai,
        {
          contents: basePrompts.searchPrompt,
          config: {
            systemInstruction: basePrompts.searchSystemInstruction,
            tools: [{ googleSearch: {} }],
          },
        },
        rateStore,
        getNowMs()
      );

      const searchSummary = sanitizeMultilineText(gen.response?.text ?? '', 2400);
      if (gen.ok && searchSummary) {
        res.json({
          summary: searchSummary,
          sources: extractGroundingSources(gen.response?.candidates, [], 6),
          modelUsed: gen.modelUsed,
        });
        return;
      }

      const fdaData = await fdaPromise;
      const fdaSummaryText = fdaData
        ? fdaData.recalls.length > 0
          ? `openFDA Food Enforcement Database (${fdaData.totalMatches} total match(es) for "${fdaData.searchTerm}"). Latest records: ${JSON.stringify(
              fdaData.recalls
            )}`
          : `openFDA Food Enforcement Database returned 0 recall matches for "${fdaData.searchTerm}".`
        : 'openFDA lookup was temporarily unreachable.';

      const synthPrompts = buildSafetySearchPrompts({
        itemName: v.data.itemName,
        category: v.data.category,
        language: v.data.language,
        fdaSummaryText,
      });

      try {
        const synthResponse = await withTimeout(
          ai.models.generateContent({
            model: LITE_MODEL,
            contents: synthPrompts.synthPrompt,
            config: {
              systemInstruction: synthPrompts.synthSystemInstruction,
            },
          }),
          9500,
          LITE_MODEL
        );
        const synthSummary = sanitizeMultilineText(synthResponse.text ?? '', 2400);
        if (!synthSummary) {
          res.status(503).json({
            error: 'Recall safety search service unavailable.',
            code: 'AI_UNAVAILABLE',
          });
          return;
        }
        res.json({
          summary: synthSummary,
          sources: buildOpenFdaSources(fdaData?.searchTerm || v.data.itemName),
          modelUsed: `${LITE_MODEL} + openFDA`,
        });
      } catch (synthErr) {
        if (isQuotaOrRateLimitError(synthErr)) {
          await recordUpstreamQuotaExhaustion(rateStore, 60, getNowMs());
          res.setHeader('Retry-After', '60');
          res.status(429).json({
            error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds.',
            quotaExhausted: true,
            retryAfterSeconds: 60,
          });
          return;
        }
        res.status(503).json({
          error: 'Recall safety search service unavailable.',
          code: 'AI_UNAVAILABLE',
        });
      }
    } catch (error) {
      console.warn(
        'Safety search error:',
        scrubSecretsFromText((error as Error)?.message || 'unknown')
      );
      res.status(503).json({
        error: 'Recall safety search service unavailable.',
        code: 'AI_UNAVAILABLE',
      });
    }
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const v = validateTtsRequest(body);
      if (!v.ok) {
        res.status(v.status).json({ error: v.error });
        return;
      }

      const ai = getOptionalGeminiClient(options);
      if (!ai) {
        res.json({ audioBase64: null, useBrowserSpeech: true });
        return;
      }

      const targetLanguage = getLanguageLabel(v.data.language);
      const response = await withTimeout(
        ai.models.generateContent({
          model: TTS_MODEL,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Read this warmly, clearly, and slowly in ${targetLanguage}: ${v.data.text}`,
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

      const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!audioBase64) {
        res.json({ audioBase64: null, useBrowserSpeech: true });
        return;
      }
      res.json({ audioBase64, mimeType: 'audio/wav' });
    } catch (error) {
      if (isQuotaOrRateLimitError(error)) {
        await recordUpstreamQuotaExhaustion(rateStore, 60, getNowMs());
        res.setHeader('Retry-After', '60');
        res.status(429).json({
          error: 'AI speech quota reached. Please wait 60 seconds.',
          quotaExhausted: true,
          retryAfterSeconds: 60,
        });
        return;
      }
      res.json({ audioBase64: null, useBrowserSpeech: true });
    }
  });

  app.post('/api/transcribe', async (req, res) => {
    try {
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const v = validateTranscribeRequest(body);
      if (!v.ok) {
        res.status(v.status).json({ error: v.error });
        return;
      }

      const ai = getOptionalGeminiClient(options);
      if (!ai) {
        res.status(503).json({
          error: 'Cloud AI service is not configured on the server.',
          code: 'AI_UNAVAILABLE',
        });
        return;
      }

      const targetLanguage = getLanguageLabel(v.data.language);
      const audioPart = {
        inlineData: {
          mimeType: v.data.mimeType,
          data: v.data.cleanBase64,
        },
      };
      const promptPart = {
        text: `Transcribe what the user spoke accurately in ${targetLanguage}. ${PLAIN_LANGUAGE_RULE} Return only the spoken words as plain text.`,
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
        transcript = sanitizePlainText(resp.text ?? '', 2000);
      } catch (primaryErr) {
        if (!shouldFallbackFromPrimary(primaryErr)) {
          if (isQuotaOrRateLimitError(primaryErr)) {
            await recordUpstreamQuotaExhaustion(rateStore, 60, getNowMs());
            res.setHeader('Retry-After', '60');
            res.status(429).json({
              error: 'AI transcription quota reached. Please wait 60 seconds.',
              quotaExhausted: true,
              retryAfterSeconds: 60,
            });
            return;
          }
          throw primaryErr;
        }
        const fallbackResp = await withTimeout(
          ai.models.generateContent({
            model: LITE_MODEL,
            contents: { parts: [audioPart, promptPart] },
          }),
          9000,
          LITE_MODEL
        );
        transcript = sanitizePlainText(fallbackResp.text ?? '', 2000);
      }

      if (!transcript) {
        res.status(503).json({
          error: 'Could not transcribe audio right now.',
          code: 'AI_UNAVAILABLE',
        });
        return;
      }

      res.json({ transcript });
    } catch (error) {
      if (isQuotaOrRateLimitError(error)) {
        await recordUpstreamQuotaExhaustion(rateStore, 60, getNowMs());
        res.setHeader('Retry-After', '60');
        res.status(429).json({
          error: 'AI transcription quota reached. Please wait 60 seconds.',
          quotaExhausted: true,
          retryAfterSeconds: 60,
        });
        return;
      }
      console.warn(
        'Transcribe error:',
        scrubSecretsFromText((error as Error)?.message || 'unknown')
      );
      res.status(503).json({
        error: 'Could not transcribe audio right now.',
        code: 'AI_UNAVAILABLE',
      });
    }
  });

  app.post('/api/newsletter', (req, res) => {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const cleanedEmail = String(body.email || '').trim().toLowerCase();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanedEmail) && cleanedEmail.length <= 160;
    if (!emailOk) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    res.json({
      ok: true,
      email: cleanedEmail,
      language: normalizeLanguageCode(body.language),
    });
  });

  app.post('/api/feedback', (req, res) => {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const rating = String(body.rating || '');
    if (rating !== 'helpful' && rating !== 'needs_work') {
      res.status(400).json({ error: 'Feedback rating must be helpful or needs_work.' });
      return;
    }
    res.json({
      ok: true,
      rating,
      comment: sanitizePlainText(body.comment || '', 400),
      itemName: sanitizePlainText(body.itemName || '', 120),
    });
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl =
      process.env.APP_URL ||
      `${req.headers['x-forwarded-proto'] || req.protocol}://${req.headers['x-forwarded-host'] || req.get('host')}`;
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        'Disallow: /admin',
        'Disallow: /dashboard',
        'Disallow: /settings',
        'Disallow: /notifications',
        'Disallow: /inventory',
        'Disallow: /calendar',
        'Disallow: /history',
        '',
        `Sitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml`,
      ].join('\n')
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

  if (!options.skipViteMiddleware) {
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
  }

  return app;
}

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = await createServerApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Food Quality Identifier server running on http://0.0.0.0:${PORT}`);
  });
}

let isMainModule = false;
try {
  isMainModule =
    typeof process !== 'undefined' &&
    Array.isArray(process.argv) &&
    Boolean(process.argv[1]) &&
    fs.realpathSync(process.argv[1]) === fs.realpathSync(__filename);
} catch {
  isMainModule = false;
}

if (isMainModule) {
  startServer().catch((err) => {
    console.error('Failed to start Food Quality Identifier server:', err);
    process.exit(1);
  });
}
