import type { RateLimitStore } from './rateLimitAndQuota.ts';

export type TelemetryOutcome = 'success' | 'failure' | 'fallback' | 'quota' | 'rate_limit' | 'auth_error' | 'upload_rejected';

export interface SecurityEventRecord {
  id: string;
  timestamp: string;
  category: 'auth_failure' | 'rate_limit' | 'quota_exhausted' | 'upload_rejected' | 'cross_user' | 'admin_access';
  endpoint: string;
  actorHint: string;
  ipMasked: string;
  detail: string;
}

export interface TelemetrySnapshot {
  dateKey: string;
  totalRequests: number;
  aiRequests: number;
  visionRequests: number;
  textRequests: number;
  successCount: number;
  failureCount: number;
  fallbackCount: number;
  quotaExhaustedCount: number;
  rateLimitBlockedCount: number;
  authFailureCount: number;
  uploadRejectedCount: number;
  adminRequestCount: number;
  avgLatencyMs: number;
  maxLatencyMs: number;
  modelUsage: {
    primary: number;
    liteFallback: number;
  };
  recentSecurityEvents: SecurityEventRecord[];
}

function todayKey(nowMs = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export function maskIpForTelemetry(ip: string): string {
  const clean = String(ip || '').trim();
  if (!clean || clean === 'local' || clean === 'edge-unknown') return clean || 'unknown';
  if (clean.includes('.')) {
    const parts = clean.split('.');
    return parts.length === 4 ? `${parts[0]}.${parts[1]}.x.x` : 'ipv4-masked';
  }
  if (clean.includes(':')) {
    const parts = clean.split(':').filter(Boolean);
    return `${parts.slice(0, 2).join(':')}:xxxx`;
  }
  return 'masked';
}

interface DailyMetricsPayload {
  totalRequests: number;
  aiRequests: number;
  visionRequests: number;
  textRequests: number;
  successCount: number;
  failureCount: number;
  fallbackCount: number;
  quotaExhaustedCount: number;
  rateLimitBlockedCount: number;
  authFailureCount: number;
  uploadRejectedCount: number;
  adminRequestCount: number;
  latencySumMs: number;
  latencySamples: number;
  maxLatencyMs: number;
  primaryModelCount: number;
  liteModelCount: number;
}

const EMPTY_METRICS: DailyMetricsPayload = {
  totalRequests: 0,
  aiRequests: 0,
  visionRequests: 0,
  textRequests: 0,
  successCount: 0,
  failureCount: 0,
  fallbackCount: 0,
  quotaExhaustedCount: 0,
  rateLimitBlockedCount: 0,
  authFailureCount: 0,
  uploadRejectedCount: 0,
  adminRequestCount: 0,
  latencySumMs: 0,
  latencySamples: 0,
  maxLatencyMs: 0,
  primaryModelCount: 0,
  liteModelCount: 0,
};

const TTL_24H_SEC = 48 * 60 * 60;

async function readMetrics(store: RateLimitStore, dateKey: string): Promise<DailyMetricsPayload> {
  try {
    const raw = await store.get(`telemetry:daily:${dateKey}`);
    if (!raw) return { ...EMPTY_METRICS };
    const parsed = JSON.parse(raw) as Partial<DailyMetricsPayload>;
    return { ...EMPTY_METRICS, ...parsed };
  } catch {
    return { ...EMPTY_METRICS };
  }
}

async function writeMetrics(
  store: RateLimitStore,
  dateKey: string,
  payload: DailyMetricsPayload
): Promise<void> {
  try {
    await store.set(`telemetry:daily:${dateKey}`, JSON.stringify(payload), TTL_24H_SEC);
  } catch {
    // Telemetry must never crash API requests
  }
}

export async function recordApiTelemetry(
  store: RateLimitStore,
  event: {
    endpoint: string;
    tier: 'public' | 'ai-text' | 'ai-vision' | 'barcode' | 'admin';
    outcome: TelemetryOutcome;
    latencyMs?: number;
    modelUsed?: string;
    usedFallback?: boolean;
  },
  nowMs = Date.now()
): Promise<void> {
  const dateKey = todayKey(nowMs);
  const current = await readMetrics(store, dateKey);

  current.totalRequests += 1;
  if (event.tier === 'ai-vision' || event.tier === 'ai-text') {
    current.aiRequests += 1;
  }
  if (event.tier === 'ai-vision') current.visionRequests += 1;
  if (event.tier === 'ai-text') current.textRequests += 1;
  if (event.tier === 'admin') current.adminRequestCount += 1;

  if (event.outcome === 'success') current.successCount += 1;
  if (event.outcome === 'failure') current.failureCount += 1;
  if (event.outcome === 'fallback') current.fallbackCount += 1;
  if (event.outcome === 'quota') current.quotaExhaustedCount += 1;
  if (event.outcome === 'rate_limit') current.rateLimitBlockedCount += 1;
  if (event.outcome === 'auth_error') current.authFailureCount += 1;
  if (event.outcome === 'upload_rejected') current.uploadRejectedCount += 1;

  if (event.usedFallback) {
    current.fallbackCount += 1;
  }

  if (typeof event.latencyMs === 'number' && Number.isFinite(event.latencyMs) && event.latencyMs >= 0) {
    const clamped = Math.min(120_000, Math.round(event.latencyMs));
    current.latencySumMs += clamped;
    current.latencySamples += 1;
    if (clamped > current.maxLatencyMs) {
      current.maxLatencyMs = clamped;
    }
  }

  if (event.modelUsed) {
    if (event.modelUsed.includes('lite')) {
      current.liteModelCount += 1;
    } else if (event.modelUsed.includes('gemini')) {
      current.primaryModelCount += 1;
    }
  }

  await writeMetrics(store, dateKey, current);
}

export async function recordSecurityEvent(
  store: RateLimitStore,
  input: {
    category: SecurityEventRecord['category'];
    endpoint: string;
    actorHint?: string | null;
    ip: string;
    detail: string;
  },
  nowMs = Date.now()
): Promise<void> {
  try {
    const raw = await store.get('telemetry:security_events');
    const existing: SecurityEventRecord[] = raw ? (JSON.parse(raw) as SecurityEventRecord[]) : [];
    const safeActor = input.actorHint
      ? `${String(input.actorHint).slice(0, 8)}***`
      : 'anonymous';
    const nextRecord: SecurityEventRecord = {
      id: `sec-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date(nowMs).toISOString(),
      category: input.category,
      endpoint: String(input.endpoint).slice(0, 80),
      actorHint: safeActor,
      ipMasked: maskIpForTelemetry(input.ip),
      detail: String(input.detail).slice(0, 180),
    };
    const updated = [nextRecord, ...(Array.isArray(existing) ? existing : [])].slice(0, 40);
    await store.set('telemetry:security_events', JSON.stringify(updated), TTL_24H_SEC);
  } catch {
    // Telemetry must never break request flow
  }
}

export async function getTelemetrySnapshot(
  store: RateLimitStore,
  nowMs = Date.now()
): Promise<TelemetrySnapshot> {
  const dateKey = todayKey(nowMs);
  const m = await readMetrics(store, dateKey);
  let events: SecurityEventRecord[] = [];
  try {
    const raw = await store.get('telemetry:security_events');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) events = parsed as SecurityEventRecord[];
    }
  } catch {
    events = [];
  }

  return {
    dateKey,
    totalRequests: m.totalRequests,
    aiRequests: m.aiRequests,
    visionRequests: m.visionRequests,
    textRequests: m.textRequests,
    successCount: m.successCount,
    failureCount: m.failureCount,
    fallbackCount: m.fallbackCount,
    quotaExhaustedCount: m.quotaExhaustedCount,
    rateLimitBlockedCount: m.rateLimitBlockedCount,
    authFailureCount: m.authFailureCount,
    uploadRejectedCount: m.uploadRejectedCount,
    adminRequestCount: m.adminRequestCount,
    avgLatencyMs: m.latencySamples > 0 ? Math.round(m.latencySumMs / m.latencySamples) : 0,
    maxLatencyMs: m.maxLatencyMs,
    modelUsage: {
      primary: m.primaryModelCount,
      liteFallback: m.liteModelCount,
    },
    recentSecurityEvents: events,
  };
}
