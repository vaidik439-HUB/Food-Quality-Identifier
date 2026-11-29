/**
 * Runtime-agnostic rate limiting, daily free-tier user quotas, and Gemini upstream
 * 429 cooldown circuit breaker.
 *
 * Designed for Cloudflare Workers (`RATE_LIMIT_KV` KVNamespace when bound, with
 * Cloudflare Cache API `caches.default` + isolate fallback) and Node.js Express.
 */

export interface KvLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export interface RateLimitStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
}

interface MemoryEntry {
  value: string;
  expiresAtMs: number;
}

export class InMemoryRateLimitStore implements RateLimitStore {
  private readonly buckets = new Map<string, MemoryEntry>();

  async get(key: string): Promise<string | null> {
    const entry = this.buckets.get(key);
    if (!entry) return null;
    if (Date.now() >= entry.expiresAtMs) {
      this.buckets.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    const now = Date.now();
    this.buckets.set(key, {
      value,
      expiresAtMs: now + Math.max(1, ttlSeconds) * 1000,
    });
    if (this.buckets.size > 5000) {
      for (const [k, v] of this.buckets.entries()) {
        if (now >= v.expiresAtMs) {
          this.buckets.delete(k);
        }
      }
    }
  }

  clear(): void {
    this.buckets.clear();
  }
}

export class CloudflareKvRateLimitStore implements RateLimitStore {
  constructor(private readonly kv: KvLike) {}

  async get(key: string): Promise<string | null> {
    return this.kv.get(key);
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    await this.kv.put(key, value, {
      // Cloudflare KV requires expirationTtl >= 60
      expirationTtl: Math.max(60, Math.ceil(ttlSeconds)),
    });
  }
}

/**
 * Cloudflare Cache API fallback when no KV namespace is configured yet.
 * Scoped per Cloudflare edge PoP and avoids importing Node-only packages.
 */
export class CloudflareEdgeCacheRateLimitStore implements RateLimitStore {
  constructor(
    private readonly fallbackMemory: InMemoryRateLimitStore,
    private readonly waitUntil?: (promise: Promise<unknown>) => void
  ) {}

  private toCacheUrl(key: string): string {
    return `https://rate-limit.internal/${encodeURIComponent(key)}`;
  }

  async get(key: string): Promise<string | null> {
    const memHit = await this.fallbackMemory.get(key);
    if (memHit !== null) return memHit;

    try {
      const cacheStorage = (globalThis as { caches?: { default?: Cache } }).caches;
      const cache = cacheStorage?.default;
      if (!cache) return null;
      const match = await cache.match(this.toCacheUrl(key));
      if (!match) return null;
      const raw = await match.text();
      return raw || null;
    } catch {
      return null;
    }
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    await this.fallbackMemory.set(key, value, ttlSeconds);
    try {
      const cacheStorage = (globalThis as { caches?: { default?: Cache } }).caches;
      const cache = cacheStorage?.default;
      if (!cache) return;
      const putPromise = cache.put(
        this.toCacheUrl(key),
        new Response(value, {
          headers: {
            'Cache-Control': `public, max-age=${Math.max(1, Math.ceil(ttlSeconds))}`,
          },
        })
      );
      if (this.waitUntil) {
        this.waitUntil(putPromise);
      } else {
        await putPromise;
      }
    } catch {
      // Ignore Cache API errors in local tests
    }
  }
}

export const defaultInMemoryRateStore = new InMemoryRateLimitStore();

export function createWorkerRateLimitStore(
  kv?: KvLike | null,
  waitUntil?: (promise: Promise<unknown>) => void
): RateLimitStore {
  if (kv) {
    return new CloudflareKvRateLimitStore(kv);
  }
  const hasCfCache = Boolean((globalThis as { caches?: { default?: Cache } }).caches?.default);
  if (hasCfCache) {
    return new CloudflareEdgeCacheRateLimitStore(defaultInMemoryRateStore, waitUntil);
  }
  return defaultInMemoryRateStore;
}

/**
 * Extracts Cloudflare's authoritative client IP header; never trusts spoofable `x-forwarded-for`.
 */
export function getTrustedWorkerClientIp(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;
  return 'edge-unknown';
}

export type EndpointQuotaTier = 'public' | 'ai-text' | 'ai-vision' | 'barcode';

export function resolveEndpointQuotaTier(pathname: string): EndpointQuotaTier {
  if (
    pathname === '/api/analyze' ||
    pathname === '/api/barcode-vision' ||
    pathname === '/api/transcribe'
  ) {
    return 'ai-vision';
  }
  if (
    pathname === '/api/recalibrate' ||
    pathname === '/api/recipes' ||
    pathname === '/api/assistant' ||
    pathname === '/api/chat' ||
    pathname === '/api/safety-search' ||
    pathname === '/api/tts'
  ) {
    return 'ai-text';
  }
  if (pathname.startsWith('/api/barcode/')) {
    return 'barcode';
  }
  return 'public';
}

export interface QuotaConfig {
  ipPerMinutePublic: number;
  ipPerMinuteBarcode: number;
  ipPerMinuteAiText: number;
  ipPerMinuteAiVision: number;
  userPerMinuteAiText: number;
  userPerMinuteAiVision: number;
  userDailyVisionQuota: number;
  userDailyTotalAiQuota: number;
}

export function resolveQuotaConfig(env?: Record<string, string | undefined>): QuotaConfig {
  const num = (key: string, fallback: number): number => {
    const raw =
      env?.[key] ?? (typeof process !== 'undefined' ? process.env?.[key] : undefined);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
  };

  return {
    ipPerMinutePublic: num('RATE_LIMIT_IP_PUBLIC_PER_MIN', 40),
    ipPerMinuteBarcode: num('RATE_LIMIT_IP_BARCODE_PER_MIN', 30),
    ipPerMinuteAiText: num('RATE_LIMIT_IP_AI_TEXT_PER_MIN', 20),
    ipPerMinuteAiVision: num('RATE_LIMIT_IP_AI_VISION_PER_MIN', 10),
    userPerMinuteAiText: num('RATE_LIMIT_USER_AI_TEXT_PER_MIN', 15),
    userPerMinuteAiVision: num('RATE_LIMIT_USER_AI_VISION_PER_MIN', 6),
    userDailyVisionQuota: num('DAILY_VISION_QUOTA_PER_USER', 25),
    userDailyTotalAiQuota: num('DAILY_AI_QUOTA_PER_USER', 100),
  };
}

interface CounterRecord {
  count: number;
  resetAtMs: number;
}

async function incrementFixedWindow(
  store: RateLimitStore,
  key: string,
  limit: number,
  windowSeconds: number,
  nowMs: number
): Promise<{ allowed: boolean; count: number; limit: number; remaining: number; retryAfterSeconds: number }> {
  const raw = await store.get(key);
  let record: CounterRecord | null = null;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as CounterRecord;
      if (typeof parsed.count === 'number' && typeof parsed.resetAtMs === 'number' && parsed.resetAtMs > nowMs) {
        record = parsed;
      }
    } catch {
      record = null;
    }
  }

  if (!record) {
    record = {
      count: 0,
      resetAtMs: nowMs + windowSeconds * 1000,
    };
  }

  const retryAfterSeconds = Math.max(1, Math.ceil((record.resetAtMs - nowMs) / 1000));
  if (record.count >= limit) {
    return {
      allowed: false,
      count: record.count,
      limit,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  record.count += 1;
  await store.set(key, JSON.stringify(record), retryAfterSeconds);
  return {
    allowed: true,
    count: record.count,
    limit,
    remaining: Math.max(0, limit - record.count),
    retryAfterSeconds,
  };
}

const UPSTREAM_COOLDOWN_KEY = 'gemini:upstream:cooldown';

export async function getUpstreamQuotaCooldownSeconds(
  store: RateLimitStore,
  nowMs = Date.now()
): Promise<number> {
  const raw = await store.get(UPSTREAM_COOLDOWN_KEY);
  if (!raw) return 0;
  try {
    const parsed = JSON.parse(raw) as { untilMs?: number };
    if (typeof parsed.untilMs === 'number' && parsed.untilMs > nowMs) {
      return Math.max(1, Math.ceil((parsed.untilMs - nowMs) / 1000));
    }
  } catch {
    return 0;
  }
  return 0;
}

export async function recordUpstreamQuotaExhaustion(
  store: RateLimitStore,
  cooldownSeconds = 60,
  nowMs = Date.now()
): Promise<number> {
  const clamped = Math.max(10, Math.min(300, Math.floor(cooldownSeconds)));
  const untilMs = nowMs + clamped * 1000;
  await store.set(UPSTREAM_COOLDOWN_KEY, JSON.stringify({ untilMs }), clamped);
  return clamped;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  reason?: 'IP_RATE_LIMIT' | 'USER_RATE_LIMIT' | 'USER_DAILY_QUOTA' | 'UPSTREAM_COOLDOWN';
  message?: string;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

function getSecondsUntilUtcMidnight(nowMs: number): number {
  const d = new Date(nowMs);
  const nextMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0, 0);
  return Math.max(60, Math.ceil((nextMidnight - nowMs) / 1000));
}

export async function enforceRateAndQuota(params: {
  store: RateLimitStore;
  pathname: string;
  clientIp: string;
  uid?: string | null;
  config?: QuotaConfig;
  nowMs?: number;
}): Promise<RateLimitCheckResult> {
  const { store, pathname, clientIp, uid } = params;
  const nowMs = params.nowMs ?? Date.now();
  const cfg = params.config || resolveQuotaConfig();
  const tier = resolveEndpointQuotaTier(pathname);
  const safeIp = clientIp.replace(/[^a-zA-Z0-9.:_-]/g, '_').slice(0, 80) || 'unknown';

  // 1) Respect active Gemini free-tier upstream cooldown on AI tiers
  if (tier === 'ai-text' || tier === 'ai-vision') {
    const cooldownSec = await getUpstreamQuotaCooldownSeconds(store, nowMs);
    if (cooldownSec > 0) {
      return {
        allowed: false,
        reason: 'UPSTREAM_COOLDOWN',
        message: `AI free-tier quota cooldown active. Please try again in ${cooldownSec} seconds.`,
        limit: 0,
        remaining: 0,
        retryAfterSeconds: cooldownSec,
      };
    }
  }

  // 2) Per-IP 1-minute sliding/fixed bucket
  const ipLimit =
    tier === 'ai-vision'
      ? cfg.ipPerMinuteAiVision
      : tier === 'ai-text'
        ? cfg.ipPerMinuteAiText
        : tier === 'barcode'
          ? cfg.ipPerMinuteBarcode
          : cfg.ipPerMinutePublic;

  const ipMinuteBucket = Math.floor(nowMs / 60_000);
  const ipCheck = await incrementFixedWindow(
    store,
    `rl:ip:${tier}:${safeIp}:${ipMinuteBucket}`,
    ipLimit,
    60,
    nowMs
  );
  if (!ipCheck.allowed) {
    return {
      allowed: false,
      reason: 'IP_RATE_LIMIT',
      message: `Too many requests from this network (${ipCheck.limit}/min). Please wait ${ipCheck.retryAfterSeconds}s.`,
      limit: ipCheck.limit,
      remaining: 0,
      retryAfterSeconds: ipCheck.retryAfterSeconds,
    };
  }

  // 3) Per-User burst & daily free-tier quotas (when authenticated)
  if (uid && (tier === 'ai-text' || tier === 'ai-vision')) {
    const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
    const userLimit = tier === 'ai-vision' ? cfg.userPerMinuteAiVision : cfg.userPerMinuteAiText;
    const userBurst = await incrementFixedWindow(
      store,
      `rl:usr:${tier}:${safeUid}:${ipMinuteBucket}`,
      userLimit,
      60,
      nowMs
    );
    if (!userBurst.allowed) {
      return {
        allowed: false,
        reason: 'USER_RATE_LIMIT',
        message: `Rate limit reached for your account (${userBurst.limit}/min). Please wait ${userBurst.retryAfterSeconds}s.`,
        limit: userBurst.limit,
        remaining: 0,
        retryAfterSeconds: userBurst.retryAfterSeconds,
      };
    }

    const dayKey = new Date(nowMs).toISOString().slice(0, 10);
    const ttlUntilMidnight = getSecondsUntilUtcMidnight(nowMs);

    if (tier === 'ai-vision') {
      const dailyVision = await incrementFixedWindow(
        store,
        `quota:usr:vision:${safeUid}:${dayKey}`,
        cfg.userDailyVisionQuota,
        ttlUntilMidnight,
        nowMs
      );
      if (!dailyVision.allowed) {
        return {
          allowed: false,
          reason: 'USER_DAILY_QUOTA',
          message: `Daily photo/audio AI quota reached (${dailyVision.limit}/day) to protect free-tier capacity. Resets at UTC midnight.`,
          limit: dailyVision.limit,
          remaining: 0,
          retryAfterSeconds: dailyVision.retryAfterSeconds,
        };
      }
    }

    const dailyTotal = await incrementFixedWindow(
      store,
      `quota:usr:total:${safeUid}:${dayKey}`,
      cfg.userDailyTotalAiQuota,
      ttlUntilMidnight,
      nowMs
    );
    if (!dailyTotal.allowed) {
      return {
        allowed: false,
        reason: 'USER_DAILY_QUOTA',
        message: `Daily AI request quota reached (${dailyTotal.limit}/day) to protect free-tier capacity. Resets at UTC midnight.`,
        limit: dailyTotal.limit,
        remaining: 0,
        retryAfterSeconds: dailyTotal.retryAfterSeconds,
      };
    }

    return {
      allowed: true,
      limit: dailyTotal.limit,
      remaining: Math.min(userBurst.remaining, dailyTotal.remaining),
      retryAfterSeconds: 0,
    };
  }

  return {
    allowed: true,
    limit: ipCheck.limit,
    remaining: ipCheck.remaining,
    retryAfterSeconds: 0,
  };
}
