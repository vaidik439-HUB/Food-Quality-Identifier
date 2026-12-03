import {
  CSRF_COOKIE_NAME,
  LITE_MODEL,
  MAX_JSON_BODY_BYTES,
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
  createWorkerRateLimitStore,
  enforceRateAndQuota,
  getTrustedWorkerClientIp,
  recordUpstreamQuotaExhaustion,
  resolveEndpointQuotaTier,
  resolveQuotaConfig,
  type KvLike,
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

interface CfAssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface CfEnv {
  ASSETS: CfAssetsBinding;
  GEMINI_API_KEY?: string;
  CSRF_SECRET?: string;
  APP_URL?: string;
  FIREBASE_PROJECT_ID?: string;
  ADMIN_EMAIL?: string;
  CRON_SECRET?: string;
  VAPID_PUBLIC_KEY?: string;
  RATE_LIMIT_KV?: KvLike;
  RATE_LIMIT_IP_PUBLIC_PER_MIN?: string;
  RATE_LIMIT_IP_BARCODE_PER_MIN?: string;
  RATE_LIMIT_IP_AI_TEXT_PER_MIN?: string;
  RATE_LIMIT_IP_AI_VISION_PER_MIN?: string;
  RATE_LIMIT_USER_AI_TEXT_PER_MIN?: string;
  RATE_LIMIT_USER_AI_VISION_PER_MIN?: string;
  DAILY_VISION_QUOTA_PER_USER?: string;
  DAILY_AI_QUOTA_PER_USER?: string;
}

export interface WorkerRuntimeOverrides {
  rateStore?: RateLimitStore;
  jwksOverride?: Record<string, JsonWebKey>;
  geminiFetcher?: (model: string, payload: Record<string, unknown>, apiKey: string) => Promise<{
    ok: boolean;
    status: number;
    data: Record<string, unknown> | null;
  }>;
  nowMs?: number;
}

// Per-isolate ephemeral fallback secret when CSRF_SECRET isn't configured in Cloudflare Secrets.
// Setting CSRF_SECRET via `wrangler secret put CSRF_SECRET` is recommended so tokens survive isolate restarts.
//const FALLBACK_RUNTIME_SECRET = crypto.randomUUID() + '-' + crypto.randomUUID();

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...buildSecurityHeaders(true),
      ...extraHeaders,
    },
  });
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
  // Constant-time comparison prevents timing side-channels on HMAC tags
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

async function callGeminiRest(
  apiKey: string,
  model: string,
  payload: Record<string, unknown>,
  timeoutMs = 9500,
  overrides?: WorkerRuntimeOverrides
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null }> {
  if (overrides?.geminiFetcher) {
    return overrides.geminiFetcher(model, payload, apiKey);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      }
    );
    const raw = await resp.text();
    let data: Record<string, unknown> | null = null;
    try {
      data = raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
    } catch {
      data = null;
    }
    return { ok: resp.ok, status: resp.status, data };
  } catch {
    return { ok: false, status: 503, data: null };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Bounded fallback: tries `PRIMARY_MODEL` once with timeout, and falls back to `LITE_MODEL`
 * at most once ONLY on transient 503/504/timeout or 429 rate-limit.
 */
async function callGeminiWithFallback(
  apiKey: string,
  payload: Record<string, unknown>,
  rateStore: RateLimitStore,
  overrides?: WorkerRuntimeOverrides
): Promise<{
  ok: boolean;
  status: number;
  data: Record<string, unknown> | null;
  modelUsed: string;
  quotaHit: boolean;
}> {
  const primaryRes = await callGeminiRest(apiKey, PRIMARY_MODEL, payload, 12000, overrides);
  if (primaryRes.ok) {
    return { ...primaryRes, modelUsed: PRIMARY_MODEL, quotaHit: false };
  }

  const errHint = {
    status: primaryRes.status,
    message: JSON.stringify(primaryRes.data?.error || primaryRes.status),
  };
  if (!shouldFallbackFromPrimary(errHint) && primaryRes.status < 500) {
    const quotaHit = isQuotaOrRateLimitError(errHint);
    if (quotaHit) {
      await recordUpstreamQuotaExhaustion(rateStore, 60, overrides?.nowMs);
    }
    return { ...primaryRes, modelUsed: PRIMARY_MODEL, quotaHit };
  }

  const liteRes = await callGeminiRest(apiKey, LITE_MODEL, payload, 12000, overrides);
  const liteQuota =
    !liteRes.ok &&
    isQuotaOrRateLimitError({
      status: liteRes.status,
      message: JSON.stringify(liteRes.data?.error || liteRes.status),
    });
  if (liteQuota) {
    await recordUpstreamQuotaExhaustion(rateStore, 60, overrides?.nowMs);
  }
  return { ...liteRes, modelUsed: LITE_MODEL, quotaHit: liteQuota };
}

function extractGeminiText(data: Record<string, unknown> | null): string {
  const candidates = data?.candidates as Array<{
    content?: { parts?: Array<{ text?: string }> };
  }> | undefined;
  return (candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
}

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

function requiresAuthenticatedUser(pathname: string): boolean {
  return (
    AUTH_REQUIRED_AI_PATHS.has(pathname) ||
    AUTH_REQUIRED_USER_PATHS.has(pathname) ||
    pathname.startsWith('/api/admin/')
  );
}

async function readSafeJsonBody(
  request: Request
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  const clHeader = request.headers.get('content-length');
  if (clHeader) {
    const cl = Number(clHeader);
    if (Number.isFinite(cl) && cl > MAX_JSON_BODY_BYTES) {
      return { ok: false, status: 413, error: 'Request payload exceeds 8 MB limit.' };
    }
  }

  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return { ok: false, status: 400, error: 'Could not read request body.' };
  }

  if (rawText.length > MAX_JSON_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Request payload exceeds 8 MB limit.' };
  }
  if (!rawText.trim()) {
    return { ok: true, body: {} };
  }

  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'JSON body must be an object.' };
    }
    return { ok: true, body: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON request payload.' };
  }
}

export async function handleWorkerRequest(
  request: Request,
  env: CfEnv,
  ctx?: { waitUntil?: (promise: Promise<unknown>) => void },
  overrides?: WorkerRuntimeOverrides
): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const csrfSecret = (env.CSRF_SECRET || FALLBACK_RUNTIME_SECRET).trim();

  if (pathname === '/robots.txt') {
    const origin = (env.APP_URL || url.origin).replace(/\/$/, '');
    return new Response(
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
        `Sitemap: ${origin}/sitemap.xml`,
      ].join('\n'),
      { headers: { 'Content-Type': 'text/plain; charset=utf-8', ...buildSecurityHeaders(false) } }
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
      headers: { 'Content-Type': 'application/xml; charset=utf-8', ...buildSecurityHeaders(false) },
    });
  }

  if (pathname.startsWith('/api/')) {
    const reqStartedMs = overrides?.nowMs ?? Date.now();
    const rateStore =
      overrides?.rateStore ||
      createWorkerRateLimitStore(env.RATE_LIMIT_KV, ctx?.waitUntil?.bind(ctx));
    const clientIp = getTrustedWorkerClientIp(request);

    if (pathname === '/api/health') {
      return jsonResponse({
        status: 'ok',
        service: 'bioveritas-food-intelligence-worker',
        aiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
        edgeFreshnessModelAvailable: false,
        defaultTimezone: 'Asia/Kolkata',
      });
    }

    if (pathname === '/api/csrf-token') {
      const cookies = parseCookieHeader(request.headers.get('cookie'));
      const existing = cookies[CSRF_COOKIE_NAME];
      const valid = existing ? await verifyCsrfToken(csrfSecret, existing) : false;
      const token = valid && existing ? existing : await createCsrfToken(csrfSecret);
      const isHttps = url.protocol === 'https:';
      const setCookie = [
        `${CSRF_COOKIE_NAME}=${encodeURIComponent(token)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        isHttps ? 'Secure' : '',
      ]
        .filter(Boolean)
        .join('; ');
      return jsonResponse({ csrfToken: token }, 200, { 'Set-Cookie': setCookie });
    }

    // 1) Authenticate Firebase ID token (mandatory on AI, user-scoped & admin routes; validated if supplied on public routes)
    const projectId = resolveFirebaseProjectId(env as unknown as Record<string, string | undefined>);
    const requiresAuth = requiresAuthenticatedUser(pathname);
    let verifiedUser: VerifiedFirebaseUser | null = null;
    try {
      verifiedUser = await authenticateBearerHeader(request.headers.get('authorization'), {
        required: requiresAuth,
        projectId,
        requireEmailVerified: true,
        jwksOverride: overrides?.jwksOverride,
        nowSec: overrides?.nowMs ? Math.floor(overrides.nowMs / 1000) : undefined,
      });
    } catch (authErr) {
      await recordApiTelemetry(rateStore, {
        endpoint: pathname,
        tier: pathname.startsWith('/api/admin/') ? 'admin' : resolveEndpointQuotaTier(pathname),
        outcome: 'auth_error',
        latencyMs: Date.now() - reqStartedMs,
      });
      await recordSecurityEvent(rateStore, {
        category: 'auth_failure',
        endpoint: pathname,
        ip: clientIp,
        detail: authErr instanceof FirebaseAuthError ? authErr.code : 'AUTH_VERIFY_FAILED',
      });
      if (authErr instanceof FirebaseAuthError) {
        return jsonResponse({ error: authErr.message, code: authErr.code }, authErr.status);
      }
      return jsonResponse({ error: 'Authentication verification failed.' }, 401);
    }

    // 2) Enforce Same-Origin & CSRF on state-changing POST requests
    if (request.method === 'POST') {
      if (!isSameOriginRequest(request, env)) {
        return jsonResponse({ error: 'Cross-site request blocked.' }, 403);
      }
      const cookies = parseCookieHeader(request.headers.get('cookie'));
      const cookieToken = cookies[CSRF_COOKIE_NAME];
      const headerToken = request.headers.get('x-csrf-token') || '';
      const origin = request.headers.get('origin');
      if (cookieToken || origin) {
        const okHeader = await verifyCsrfToken(csrfSecret, headerToken);
        if (!okHeader || (cookieToken && headerToken !== cookieToken)) {
          return jsonResponse(
            { error: 'Security token expired. Please refresh and try again.' },
            403
          );
        }
      }
    }

    // 3) Parse JSON body safely with 8 MB cap BEFORE running rate-limit/handlers
    let body: Record<string, unknown> = {};
    if (request.method === 'POST') {
      const parsedBody = await readSafeJsonBody(request);
      if (!parsedBody.ok) {
        return jsonResponse({ error: parsedBody.error }, parsedBody.status);
      }
      body = parsedBody.body;
    }

    // 4) Prevent cross-user access or impersonation via uid/userId/ownerId fields
    try {
      assertNoCrossUserAccess(body, url, verifiedUser);
    } catch (crossErr) {
      await recordSecurityEvent(rateStore, {
        category: 'cross_user',
        endpoint: pathname,
        actorHint: verifiedUser?.uid,
        ip: clientIp,
        detail: 'CROSS_USER_ACCESS_BLOCKED',
      });
      if (crossErr instanceof FirebaseAuthError) {
        return jsonResponse({ error: crossErr.message, code: crossErr.code }, crossErr.status);
      }
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }

    // 5) Enforce Per-IP + Per-User Rate Limits & Daily Free-Tier Quotas
    const quotaConfig = resolveQuotaConfig(env as unknown as Record<string, string | undefined>);
    const quotaCheck = await enforceRateAndQuota({
      store: rateStore,
      pathname,
      clientIp,
      uid: verifiedUser?.uid,
      config: quotaConfig,
      nowMs: overrides?.nowMs,
    });
    if (!quotaCheck.allowed) {
      await recordApiTelemetry(rateStore, {
        endpoint: pathname,
        tier: resolveEndpointQuotaTier(pathname),
        outcome: quotaCheck.reason === 'USER_DAILY_QUOTA' || quotaCheck.reason === 'UPSTREAM_COOLDOWN' ? 'quota' : 'rate_limit',
        latencyMs: Date.now() - reqStartedMs,
      });
      await recordSecurityEvent(rateStore, {
        category: quotaCheck.reason === 'IP_RATE_LIMIT' || quotaCheck.reason === 'USER_RATE_LIMIT' ? 'rate_limit' : 'quota_exhausted',
        endpoint: pathname,
        actorHint: verifiedUser?.uid,
        ip: clientIp,
        detail: quotaCheck.reason || 'QUOTA_LIMIT',
      });
      return jsonResponse(
        {
          error: quotaCheck.message || 'Rate limit or daily quota reached. Please wait and try again.',
          quotaExhausted: true,
          reason: quotaCheck.reason,
          retryAfterSeconds: quotaCheck.retryAfterSeconds,
        },
        429,
        {
          'Retry-After': String(quotaCheck.retryAfterSeconds),
          'X-RateLimit-Limit': String(quotaCheck.limit),
          'X-RateLimit-Remaining': '0',
        }
      );
    }

    // 6) Server-Verified Admin RBAC Routes
    if (pathname.startsWith('/api/admin/')) {
      try {
        assertAdminUser(verifiedUser, env as unknown as Record<string, string | undefined>);
      } catch (adminErr) {
        await recordSecurityEvent(rateStore, {
          category: 'auth_failure',
          endpoint: pathname,
          actorHint: verifiedUser?.uid,
          ip: clientIp,
          detail: 'NON_ADMIN_REJECTED',
        });
        if (adminErr instanceof FirebaseAuthError) {
          return jsonResponse({ error: adminErr.message, code: adminErr.code }, adminErr.status);
        }
        return jsonResponse({ error: 'Admin access required.' }, 403);
      }

      const snapshot = await getTelemetrySnapshot(rateStore, overrides?.nowMs ?? Date.now());
      await recordApiTelemetry(rateStore, {
        endpoint: pathname,
        tier: 'admin',
        outcome: 'success',
        latencyMs: Date.now() - reqStartedMs,
      });
      await recordSecurityEvent(rateStore, {
        category: 'admin_access',
        endpoint: pathname,
        actorHint: verifiedUser?.uid,
        ip: clientIp,
        detail: 'ADMIN_API_VIEW',
      });

      if (pathname === '/api/admin/overview') {
        return jsonResponse({
          ok: true,
          adminUid: verifiedUser?.uid,
          telemetry: snapshot,
          quotaConfig,
          systemHealth: {
            runtime: 'cloudflare-worker',
            aiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
            kvBound: Boolean(env.RATE_LIMIT_KV),
            edgeFreshnessModelAvailable: false,
            defaultTimezone: 'Asia/Kolkata',
            cronSchedule: '0 2 * * *',
          },
        });
      }
      if (pathname === '/api/admin/telemetry') {
        return jsonResponse({ ok: true, telemetry: snapshot, quotaConfig });
      }
      if (pathname === '/api/admin/security-events') {
        return jsonResponse({ ok: true, events: snapshot.recentSecurityEvents });
      }
      if (pathname === '/api/admin/health') {
        return jsonResponse({
          ok: true,
          runtime: 'cloudflare-worker',
          aiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
          kvBound: Boolean(env.RATE_LIMIT_KV),
          edgeFreshnessModelAvailable: false,
          firebaseProjectId: projectId,
          defaultTimezone: 'Asia/Kolkata',
          cronSchedule: '0 2 * * *',
        });
      }
      return jsonResponse({ error: 'Admin endpoint not found.' }, 404);
    }

    // 7) Expiry Reminder Evaluation & Web Push Subscription Routes
    if (pathname === '/api/reminders/evaluate' && request.method === 'POST') {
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
        nowMs: overrides?.nowMs,
      });
      return jsonResponse({
        ok: true,
        timezone: resolveReminderTimezone(rawPrefs.timezone),
        generatedCount: notifications.length,
        notifications,
      });
    }

    if (pathname === '/api/push/subscribe' && request.method === 'POST') {
      const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : '';
      if (!endpoint || !endpoint.startsWith('https://') || endpoint.length > 600) {
        return jsonResponse({ error: 'Valid HTTPS Web Push endpoint is required.' }, 400);
      }
      const key = `push:sub:${verifiedUser?.uid}`;
      const record = {
        uid: verifiedUser?.uid,
        endpoint,
        timezone: resolveReminderTimezone(typeof body.timezone === 'string' ? body.timezone : undefined),
        updatedAt: new Date(overrides?.nowMs ?? Date.now()).toISOString(),
      };
      await rateStore.set(key, JSON.stringify(record), 30 * 24 * 60 * 60);
      return jsonResponse({ ok: true, subscribed: true, timezone: record.timezone });
    }

    if (pathname === '/api/push/unsubscribe' && request.method === 'POST') {
      const key = `push:sub:${verifiedUser?.uid}`;
      await rateStore.set(key, JSON.stringify({ subscribed: false }), 60);
      return jsonResponse({ ok: true, subscribed: false });
    }

    if (pathname === '/api/cron/run-reminders' && request.method === 'POST') {
      const cronHeader = request.headers.get('x-cron-secret') || '';
      const hasValidCronSecret = Boolean(env.CRON_SECRET && cronHeader && cronHeader === env.CRON_SECRET);
      if (!hasValidCronSecret) {
        try {
          assertAdminUser(verifiedUser, env as unknown as Record<string, string | undefined>);
        } catch (err) {
          if (err instanceof FirebaseAuthError) {
            return jsonResponse({ error: err.message, code: err.code }, err.status);
          }
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }
      }
      const runTs = new Date(overrides?.nowMs ?? Date.now()).toISOString();
      await rateStore.set('cron:reminders:lastRun', runTs, 7 * 24 * 60 * 60);
      return jsonResponse({
        ok: true,
        ranAt: runTs,
        defaultTimezone: 'Asia/Kolkata',
        message: 'Reminder evaluation trigger completed.',
      });
    }

    if (pathname === '/api/newsletter') {
      const email = String(body.email || '').trim().toLowerCase();
      const language = normalizeLanguageCode(body.language);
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
        comment: sanitizePlainText(body.comment || '', 400),
        itemName: sanitizePlainText(body.itemName || '', 120),
      });
    }

    if (pathname.startsWith('/api/barcode/')) {
      const rawCode = decodeURIComponent(pathname.slice('/api/barcode/'.length));
      const clean = rawCode.replace(/[^0-9]/g, '').trim();
      if (clean.length < 6 || clean.length > 18) {
        return jsonResponse({ error: 'Invalid barcode or FSSAI license number.' }, 400);
      }
      const forceFssai = url.searchParams.get('type') === 'fssai';
      const apiKey = (env.GEMINI_API_KEY || '').trim();

      // Grounded Gemini web lookup only enabled for verified authenticated users so unauthenticated callers cannot drain Gemini quota
      const groundedLookupFn =
        apiKey && verifiedUser
          ? async (code: string, isFssai: boolean) => {
              const res = await callGeminiWithFallback(
                apiKey,
                {
                  contents: [{ role: 'user', parts: [{ text: buildBarcodeGroundingPrompt(code, isFssai) }] }],
                  tools: [{ googleSearch: {} }],
                },
                rateStore,
                overrides
              );
              if (!res.ok) return null;
              const sources = extractGroundingSources(res.data?.candidates, [], 5);
              return formatGroundedBarcodeProduct(code, isFssai, extractGeminiText(res.data), sources);
            }
          : undefined;

      const product = await lookupMultiSourceBarcode(
        clean,
        'FoodQualityIdentifier/2.0 (CloudflareWorker)',
        groundedLookupFn,
        forceFssai
      );
      return jsonResponse({
        found: Boolean(product),
        barcode: String(product?.barcode || clean),
        gs1Info: analyzeGs1Barcode(clean),
        fssaiInfo: parseFssaiLicense(clean),
        product,
      });
    }

    if (pathname === '/api/food-search' && request.method === 'GET') {
      const rawQuery = sanitizePlainText(url.searchParams.get('q') || '', 100);
      if (rawQuery.length < 2) {
        return jsonResponse(
          { error: 'Please enter at least 2 characters to search foods.' },
          400
        );
      }
      const results = await searchFoodCatalogByName(
        rawQuery,
        'FoodQualityIdentifier/2.0 (CloudflareWorker)',
        'DEMO_KEY'
      );
      return jsonResponse({
        query: rawQuery,
        count: results.length,
        results,
      });
    }

    const apiKey = (env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      if (pathname === '/api/tts') {
        return jsonResponse({ audioBase64: null, useBrowserSpeech: true });
      }
      if (AUTH_REQUIRED_AI_PATHS.has(pathname)) {
        return jsonResponse(
          {
            error: 'Cloud AI service is not configured on the server.',
            code: 'AI_UNAVAILABLE',
            edgeModelAvailable: false,
          },
          503
        );
      }
      return jsonResponse({ error: 'Endpoint not found.' }, 404);
    }

    if (pathname === '/api/barcode-vision') {
      const v = validateBarcodeVisionRequest(body);
      if (!v.ok) {
        return jsonResponse({ error: v.error }, v.status);
      }

      const geminiRes = await callGeminiWithFallback(
        apiKey,
        {
          contents: [
            {
              role: 'user',
              parts: [
                { inlineData: { mimeType: v.data.mimeType, data: v.data.cleanBase64 } },
                { text: buildBarcodeVisionPrompt(v.data.language) },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        },
        rateStore,
        overrides
      );

      if (geminiRes.quotaHit) {
        return jsonResponse(
          {
            error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds and try again.',
            quotaExhausted: true,
            retryAfterSeconds: 60,
          },
          429,
          { 'Retry-After': '60' }
        );
      }
      if (!geminiRes.ok) {
        return jsonResponse(
          { error: 'Package label reader is temporarily unavailable.', code: 'AI_UNAVAILABLE' },
          503
        );
      }
      const parsed = parseStrictJsonFromModel(extractGeminiText(geminiRes.data));
      const normalized = validateAndNormalizeBarcodeVision(parsed);
      if (!normalized) {
        return jsonResponse(
          { error: 'AI returned an invalid response structure.', code: 'AI_INVALID_OUTPUT' },
          502
        );
      }
      return jsonResponse({ extracted: normalized, modelUsed: geminiRes.modelUsed });
    }

    if (pathname === '/api/analyze') {
      const v = validateAnalyzeRequest(body);
      if (!v.ok) {
        await recordApiTelemetry(rateStore, {
          endpoint: pathname,
          tier: 'ai-vision',
          outcome: 'upload_rejected',
          latencyMs: Date.now() - reqStartedMs,
        });
        await recordSecurityEvent(rateStore, {
          category: 'upload_rejected',
          endpoint: pathname,
          actorHint: verifiedUser?.uid,
          ip: clientIp,
          detail: v.error.slice(0, 120),
        });
        return jsonResponse({ error: v.error }, v.status);
      }

      const { promptText, systemInstruction } = buildAnalyzePrompt({
        itemHint: v.data.itemHint,
        categoryHint: v.data.categoryHint,
        storageCondition: v.data.storageCondition,
        language: v.data.language,
        includeSchemaHint: true,
      });

      const geminiRes = await callGeminiWithFallback(
        apiKey,
        {
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [
            {
              parts: [
                { inlineData: { mimeType: v.data.mimeType, data: v.data.cleanBase64 } },
                { text: promptText },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json' },
        },
        rateStore,
        overrides
      );

      if (geminiRes.quotaHit) {
        await recordApiTelemetry(rateStore, {
          endpoint: pathname,
          tier: 'ai-vision',
          outcome: 'quota',
          latencyMs: Date.now() - reqStartedMs,
          modelUsed: geminiRes.modelUsed,
        });
        return jsonResponse(
          {
            error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds and try again.',
            quotaExhausted: true,
            retryAfterSeconds: 60,
          },
          429,
          { 'Retry-After': '60' }
        );
      }

      const rawText = extractGeminiText(geminiRes.data);
      if (!geminiRes.ok || !rawText) {
        await recordApiTelemetry(rateStore, {
          endpoint: pathname,
          tier: 'ai-vision',
          outcome: 'failure',
          latencyMs: Date.now() - reqStartedMs,
          modelUsed: geminiRes.modelUsed,
        });
        console.warn('Worker /api/analyze upstream error:', scrubSecretsFromText(geminiRes.status));
        return jsonResponse(
          {
            error: 'Cloud Gemini Vision is temporarily unavailable. Please try again in a moment or use Barcode & Food Search.',
            code: 'AI_UNAVAILABLE',
            edgeModelAvailable: false,
          },
          503
        );
      }

      const normalized = validateAndNormalizeDiagnostic(parseStrictJsonFromModel(rawText));
      if (!normalized) {
        await recordApiTelemetry(rateStore, {
          endpoint: pathname,
          tier: 'ai-vision',
          outcome: 'failure',
          latencyMs: Date.now() - reqStartedMs,
          modelUsed: geminiRes.modelUsed,
        });
        return jsonResponse(
          {
            error: 'AI response failed output safety validation. Please try again.',
            code: 'AI_INVALID_OUTPUT',
            edgeModelAvailable: false,
          },
          502
        );
      }
      await recordApiTelemetry(rateStore, {
        endpoint: pathname,
        tier: 'ai-vision',
        outcome: 'success',
        latencyMs: Date.now() - reqStartedMs,
        modelUsed: geminiRes.modelUsed,
        usedFallback: geminiRes.modelUsed === LITE_MODEL,
      });
      return jsonResponse({ diagnostic: normalized, engineUsed: 'gemini-vision', modelUsed: geminiRes.modelUsed });
    }

    if (pathname === '/api/recalibrate') {
      const v = validateRecalibrateRequest(body);
      if (!v.ok) {
        return jsonResponse({ error: v.error }, v.status);
      }

      const { promptText, systemInstruction } = buildRecalibratePrompt(v.data);
      const res = await callGeminiWithFallback(
        apiKey,
        {
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: { responseMimeType: 'application/json' },
        },
        rateStore,
        overrides
      );
      if (res.quotaHit) {
        return jsonResponse(
          {
            error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds.',
            quotaExhausted: true,
            retryAfterSeconds: 60,
          },
          429,
          { 'Retry-After': '60' }
        );
      }
      const txt = extractGeminiText(res.data);
      if (!res.ok || !txt) {
        return jsonResponse({ error: 'Storage recalibration service unavailable.', code: 'AI_UNAVAILABLE' }, 503);
      }
      const normalized = validateAndNormalizeRecalibration(
        parseStrictJsonFromModel(txt),
        v.data.freshnessScore
      );
      if (!normalized) {
        return jsonResponse({ error: 'Invalid recalibration response.', code: 'AI_INVALID_OUTPUT' }, 502);
      }
      return jsonResponse({ recalibration: normalized });
    }

    if (pathname === '/api/recipes') {
      const v = validateRecipesRequest(body);
      if (!v.ok) {
        return jsonResponse({ error: v.error }, v.status);
      }

      const { promptText, systemInstruction } = buildRecipesPrompt(v.data);
      const res = await callGeminiWithFallback(
        apiKey,
        {
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: { responseMimeType: 'application/json' },
        },
        rateStore,
        overrides
      );
      if (res.quotaHit) {
        return jsonResponse(
          {
            error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds.',
            quotaExhausted: true,
            retryAfterSeconds: 60,
          },
          429,
          { 'Retry-After': '60' }
        );
      }
      const txt = extractGeminiText(res.data);
      if (!res.ok || !txt) {
        return jsonResponse({ error: 'Recipe generator service unavailable.', code: 'AI_UNAVAILABLE' }, 503);
      }
      const normalized = validateAndNormalizeRecipes(parseStrictJsonFromModel(txt));
      if (!normalized) {
        return jsonResponse({ error: 'Invalid recipe response format.', code: 'AI_INVALID_OUTPUT' }, 502);
      }
      return jsonResponse({ recipes: normalized });
    }

    if (pathname === '/api/chat' || pathname === '/api/assistant') {
      const v = validateAssistantRequest(body);
      if (!v.ok) {
        return jsonResponse({ error: v.error }, v.status);
      }

      const systemInstruction = buildAssistantSystemInstruction({
        language: v.data.language,
        pantryContext: v.data.pantryContext,
      });

      const contents = v.data.messages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));
      const latestText = contents[contents.length - 1]?.parts?.[0]?.text || '';

      const payload: Record<string, unknown> = {
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
      };
      if (v.data.mode === 'search') {
        payload.tools = [{ googleSearch: {} }];
      }

      const res =
        v.data.mode === 'fast'
          ? {
              ...(await callGeminiRest(apiKey, LITE_MODEL, payload, 9500, overrides)),
              modelUsed: LITE_MODEL,
              quotaHit: false,
            }
          : await callGeminiWithFallback(apiKey, payload, rateStore, overrides);

      if (
        !res.ok &&
        v.data.mode === 'fast' &&
        isQuotaOrRateLimitError({ status: res.status, message: JSON.stringify(res.data || '') })
      ) {
        await recordUpstreamQuotaExhaustion(rateStore, 60, overrides?.nowMs);
        return jsonResponse(
          {
            error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds.',
            quotaExhausted: true,
            retryAfterSeconds: 60,
          },
          429,
          { 'Retry-After': '60' }
        );
      }

      let txt = sanitizeMultilineText(extractGeminiText(res.data), 3500);
      let modelUsed = res.modelUsed;
      let sources = extractGroundingSources(res.data?.candidates);

      if (
        (!res.ok || !txt) &&
        v.data.mode === 'search' &&
        isQuotaOrRateLimitError({ status: res.status, message: JSON.stringify(res.data || '') })
      ) {
        const fdaData = await fetchOpenFdaRecalls(latestText).catch(() => null);
        const fdaContext = fdaData?.recalls.length
          ? `Live openFDA Food Enforcement matches for "${fdaData.searchTerm}": ${JSON.stringify(
              fdaData.recalls
            )}`
          : `No active or historical FDA Food Enforcement matches found in openFDA for "${
              fdaData?.searchTerm || latestText
            }".`;
        const fdaRes = await callGeminiRest(
          apiKey,
          LITE_MODEL,
          {
            systemInstruction: {
              parts: [{ text: `${systemInstruction} Live FDA Recall Database context: ${fdaContext}` }],
            },
            contents,
          },
          9500,
          overrides
        );
        if (!fdaRes.ok && isQuotaOrRateLimitError({ status: fdaRes.status, message: JSON.stringify(fdaRes.data || '') })) {
          await recordUpstreamQuotaExhaustion(rateStore, 60, overrides?.nowMs);
          return jsonResponse(
            {
              error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds.',
              quotaExhausted: true,
              retryAfterSeconds: 60,
            },
            429,
            { 'Retry-After': '60' }
          );
        }
        txt = sanitizeMultilineText(extractGeminiText(fdaRes.data), 3500);
        modelUsed = `${LITE_MODEL} + openFDA`;
        sources = buildOpenFdaSources(fdaData?.searchTerm || latestText).slice(0, 8);
      } else if (res.quotaHit) {
        return jsonResponse(
          {
            error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds.',
            quotaExhausted: true,
            retryAfterSeconds: 60,
          },
          429,
          { 'Retry-After': '60' }
        );
      }

      if (!txt) {
        return jsonResponse({ error: 'Assistant service is temporarily unavailable.', code: 'AI_UNAVAILABLE' }, 503);
      }
      return jsonResponse({ reply: txt, modelUsed, sources });
    }

    if (pathname === '/api/safety-search') {
      const v = validateSafetySearchRequest(body);
      if (!v.ok) {
        return jsonResponse({ error: v.error }, v.status);
      }

      const fdaPromise = fetchOpenFdaRecalls(v.data.itemName).catch(() => null);
      const basePrompts = buildSafetySearchPrompts({
        itemName: v.data.itemName,
        category: v.data.category,
        language: v.data.language,
      });

      const searchRes = await callGeminiWithFallback(
        apiKey,
        {
          systemInstruction: {
            parts: [{ text: basePrompts.searchSystemInstruction }],
          },
          contents: [
            {
              parts: [{ text: basePrompts.searchPrompt }],
            },
          ],
          tools: [{ googleSearch: {} }],
        },
        rateStore,
        overrides
      );

      const searchSummary = sanitizeMultilineText(extractGeminiText(searchRes.data), 2400);
      if (searchRes.ok && searchSummary) {
        return jsonResponse({
          summary: searchSummary,
          sources: extractGroundingSources(searchRes.data?.candidates, [], 6),
          modelUsed: searchRes.modelUsed,
        });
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

      const synthRes = await callGeminiRest(
        apiKey,
        LITE_MODEL,
        {
          systemInstruction: {
            parts: [{ text: synthPrompts.synthSystemInstruction }],
          },
          contents: [
            {
              parts: [{ text: synthPrompts.synthPrompt }],
            },
          ],
        },
        9500,
        overrides
      );

      if (!synthRes.ok && isQuotaOrRateLimitError({ status: synthRes.status, message: JSON.stringify(synthRes.data || '') })) {
        await recordUpstreamQuotaExhaustion(rateStore, 60, overrides?.nowMs);
        return jsonResponse(
          {
            error: 'Gemini free-tier quota or rate limit reached. Please wait 60 seconds.',
            quotaExhausted: true,
            retryAfterSeconds: 60,
          },
          429,
          { 'Retry-After': '60' }
        );
      }

      const synthText = sanitizeMultilineText(extractGeminiText(synthRes.data), 2400);
      if (!synthRes.ok || !synthText) {
        return jsonResponse({ error: 'Recall safety search service unavailable.', code: 'AI_UNAVAILABLE' }, 503);
      }
      return jsonResponse({
        summary: synthText,
        sources: buildOpenFdaSources(fdaData?.searchTerm || v.data.itemName),
        modelUsed: `${LITE_MODEL} + openFDA`,
      });
    }

    if (pathname === '/api/tts') {
      const v = validateTtsRequest(body);
      if (!v.ok) {
        return jsonResponse({ error: v.error }, v.status);
      }
      const targetLanguage = getLanguageLabel(v.data.language);
      const res = await callGeminiRest(
        apiKey,
        TTS_MODEL,
        {
          contents: [
            { parts: [{ text: `Read this warmly, clearly, and slowly in ${targetLanguage}: ${v.data.text}` }] },
          ],
          generationConfig: { responseModalities: ['AUDIO'] },
        },
        8000,
        overrides
      );
      if (!res.ok && isQuotaOrRateLimitError({ status: res.status, message: JSON.stringify(res.data || '') })) {
        await recordUpstreamQuotaExhaustion(rateStore, 60, overrides?.nowMs);
        return jsonResponse(
          {
            error: 'AI speech quota reached. Please wait 60 seconds.',
            quotaExhausted: true,
            retryAfterSeconds: 60,
          },
          429,
          { 'Retry-After': '60' }
        );
      }
      const candidates = res.data?.candidates as Array<{
        content?: { parts?: Array<{ inlineData?: { data?: string } }> };
      }> | undefined;
      const audioBase64 = candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!audioBase64) return jsonResponse({ audioBase64: null, useBrowserSpeech: true });
      return jsonResponse({ audioBase64, mimeType: 'audio/wav' });
    }

    if (pathname === '/api/transcribe') {
      const v = validateTranscribeRequest(body);
      if (!v.ok) {
        return jsonResponse({ error: v.error }, v.status);
      }
      const targetLanguage = getLanguageLabel(v.data.language);
      const payload = {
        contents: [
          {
            parts: [
              { inlineData: { mimeType: v.data.mimeType, data: v.data.cleanBase64 } },
              {
                text: `Transcribe what the user spoke accurately in ${targetLanguage}. ${PLAIN_LANGUAGE_RULE} Return only the spoken words as plain text.`,
              },
            ],
          },
        ],
      };
      let res = await callGeminiRest(apiKey, TRANSCRIBE_MODEL, payload, 9000, overrides);
      if (!res.ok && shouldFallbackFromPrimary({ status: res.status, message: JSON.stringify(res.data || '') })) {
        res = await callGeminiRest(apiKey, LITE_MODEL, payload, 9000, overrides);
      }
      if (!res.ok && isQuotaOrRateLimitError({ status: res.status, message: JSON.stringify(res.data || '') })) {
        await recordUpstreamQuotaExhaustion(rateStore, 60, overrides?.nowMs);
        return jsonResponse(
          {
            error: 'AI transcription quota reached. Please wait 60 seconds.',
            quotaExhausted: true,
            retryAfterSeconds: 60,
          },
          429,
          { 'Retry-After': '60' }
        );
      }
      const transcript = sanitizePlainText(extractGeminiText(res.data), 2000);
      if (!res.ok || !transcript) {
        return jsonResponse({ error: 'Could not transcribe audio right now.', code: 'AI_UNAVAILABLE' }, 503);
      }
      return jsonResponse({ transcript });
    }

    return jsonResponse({ error: 'Endpoint not found.' }, 404);
  }

  // Serve static SPA bundle via Cloudflare ASSETS binding with identical CSP/security headers
  const assetResponse = await env.ASSETS.fetch(request);
  const mutable = new Response(assetResponse.body, assetResponse);
  const secHeaders = buildSecurityHeaders(false);
  for (const [k, v] of Object.entries(secHeaders)) {
    mutable.headers.set(k, v);
  }
  return mutable;
}

export default {
  async fetch(
    request: Request,
    env: CfEnv,
    ctx?: { waitUntil?: (promise: Promise<unknown>) => void }
  ): Promise<Response> {
    return handleWorkerRequest(request, env, ctx);
  },
  async scheduled(
    _controller: { scheduledTime?: number; cron?: string },
    env: CfEnv,
    ctx?: { waitUntil?: (promise: Promise<unknown>) => void }
  ): Promise<void> {
    const rateStore = createWorkerRateLimitStore(env.RATE_LIMIT_KV, ctx?.waitUntil?.bind(ctx));
    const nowIso = new Date().toISOString();
    await rateStore.set('cron:reminders:lastRun', nowIso, 7 * 24 * 60 * 60);
  },
};
