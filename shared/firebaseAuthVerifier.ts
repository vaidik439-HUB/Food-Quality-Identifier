/**
 * Runtime-agnostic Firebase ID Token verifier using Web Standard Crypto (`RSASSA-PKCS1-v1_5` + SHA-256).
 * Works identically in Node.js (Express) and Cloudflare Workers without needing `firebase-admin`.
 */

const GOOGLE_SECURETOKEN_JWK_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

const DEFAULT_FIREBASE_PROJECT_ID = 'fine-dispatch-10z9n';

export interface FirebaseIdTokenClaims {
  aud: string;
  iss: string;
  sub: string;
  user_id?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  auth_time?: number;
  iat: number;
  exp: number;
  firebase?: {
    sign_in_provider?: string;
  };
  [key: string]: unknown;
}

export interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
  name?: string;
  claims: FirebaseIdTokenClaims;
}

export class FirebaseAuthError extends Error {
  readonly status: 401 | 403;
  readonly code: string;

  constructor(status: 401 | 403, code: string, message: string) {
    super(message);
    this.name = 'FirebaseAuthError';
    this.status = status;
    this.code = code;
  }
}

interface JwkCacheState {
  keysByKid: Map<string, JsonWebKey>;
  expiresAtMs: number;
  lastRefreshMs: number;
}

const jwkCache: JwkCacheState = {
  keysByKid: new Map(),
  expiresAtMs: 0,
  lastRefreshMs: 0,
};

const importedCryptoKeyCache = new Map<string, CryptoKey>();

export function resolveFirebaseProjectId(
  env?: Record<string, string | undefined>
): string {
  const fromEnv =
    env?.FIREBASE_PROJECT_ID ||
    env?.VITE_FIREBASE_PROJECT_ID ||
    env?.GCLOUD_PROJECT ||
    (typeof process !== 'undefined'
      ? process.env?.FIREBASE_PROJECT_ID ||
        process.env?.VITE_FIREBASE_PROJECT_ID ||
        process.env?.GCLOUD_PROJECT
      : undefined);

  const trimmed = String(fromEnv || '').trim();
  return trimmed || DEFAULT_FIREBASE_PROJECT_ID;
}

export function extractBearerToken(
  authorizationHeader?: string | null
): { token: string | null; headerPresent: boolean; malformed: boolean } {
  if (!authorizationHeader) {
    return { token: null, headerPresent: false, malformed: false };
  }
  const trimmed = authorizationHeader.trim();
  if (!trimmed) {
    return { token: null, headerPresent: false, malformed: false };
  }
  const match = /^Bearer\s+([^\s]+)$/i.exec(trimmed);
  if (!match || !match[1]) {
    return { token: null, headerPresent: true, malformed: true };
  }
  return { token: match[1], headerPresent: true, malformed: false };
}

function base64UrlToUint8Array(input: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) {
    throw new FirebaseAuthError(401, 'INVALID_TOKEN_FORMAT', 'Invalid authentication token.');
  }
  const padLen = (4 - (input.length % 4)) % 4;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const bytes = base64UrlToUint8Array(segment);
  const text = new TextDecoder().decode(bytes);
  return JSON.parse(text) as T;
}

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = /max-age=(\d+)/i.exec(cacheControl);
  if (!match) return 3600;
  const parsed = Number(match[1]);
  if (!Number.isFinite(parsed)) return 3600;
  return Math.max(60, Math.min(21600, parsed));
}

async function fetchGoogleSecureTokenJwks(
  forceRefresh: boolean,
  fetchFn: typeof fetch = fetch
): Promise<Map<string, JsonWebKey>> {
  const nowMs = Date.now();
  if (!forceRefresh && jwkCache.keysByKid.size > 0 && nowMs < jwkCache.expiresAtMs) {
    return jwkCache.keysByKid;
  }

  // Throttle forced refresh on unknown `kid`s to prevent JWK endpoint DoS
  if (forceRefresh && nowMs - jwkCache.lastRefreshMs < 15_000 && jwkCache.keysByKid.size > 0) {
    return jwkCache.keysByKid;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const resp = await fetchFn(GOOGLE_SECURETOKEN_JWK_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!resp.ok) {
      throw new Error(`Google JWK endpoint returned HTTP ${resp.status}`);
    }
    const data = (await resp.json()) as {
      keys?: Array<JsonWebKey & { kid?: string }>;
    };
    const nextMap = new Map<string, JsonWebKey>();
    for (const jwk of data.keys || []) {
      if (jwk.kid && jwk.kty === 'RSA') {
        nextMap.set(jwk.kid, jwk);
      }
    }
    if (nextMap.size === 0) {
      throw new Error('Google JWK endpoint returned zero RSA signing keys.');
    }

    const maxAgeSec = parseMaxAgeSeconds(resp.headers.get('cache-control'));
    jwkCache.keysByKid = nextMap;
    jwkCache.expiresAtMs = nowMs + maxAgeSec * 1000;
    jwkCache.lastRefreshMs = nowMs;
    importedCryptoKeyCache.clear();
    return nextMap;
  } catch (err) {
    if (jwkCache.keysByKid.size > 0 && nowMs < jwkCache.expiresAtMs + 300_000) {
      return jwkCache.keysByKid;
    }
    throw new FirebaseAuthError(
      401,
      'AUTH_VERIFIER_UNAVAILABLE',
      err instanceof Error && err.message.includes('returned HTTP')
        ? 'Could not verify authentication key.'
        : 'Authentication verification service temporarily unavailable.'
    );
  } finally {
    clearTimeout(timer);
  }
}

async function importRsaVerifyKey(kid: string, jwk: JsonWebKey, useCache: boolean): Promise<CryptoKey> {
  if (useCache) {
    const cached = importedCryptoKeyCache.get(kid);
    if (cached) return cached;
  }
  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  if (useCache) {
    importedCryptoKeyCache.set(kid, key);
  }
  return key;
}

export interface VerifyFirebaseTokenOptions {
  projectId?: string;
  nowSec?: number;
  requireEmailVerified?: boolean;
  jwksOverride?: Record<string, JsonWebKey>;
  fetchFn?: typeof fetch;
}

export async function verifyFirebaseIdToken(
  token: string,
  options: VerifyFirebaseTokenOptions = {}
): Promise<VerifiedFirebaseUser> {
  const projectId = (options.projectId || resolveFirebaseProjectId()).trim();
  const nowSec = options.nowSec ?? Math.floor(Date.now() / 1000);
  const requireEmailVerified = options.requireEmailVerified ?? true;

  if (!token || typeof token !== 'string' || token.length > 8192) {
    throw new FirebaseAuthError(401, 'INVALID_TOKEN', 'Invalid authentication token.');
  }

  const segments = token.split('.');
  if (segments.length !== 3) {
    throw new FirebaseAuthError(401, 'INVALID_TOKEN', 'Malformed authentication token.');
  }

  const [headerSeg, payloadSeg, signatureSeg] = segments;

  let header: { alg?: string; kid?: string; typ?: string };
  let claims: FirebaseIdTokenClaims;
  try {
    header = decodeBase64UrlJson<{ alg?: string; kid?: string; typ?: string }>(headerSeg);
    claims = decodeBase64UrlJson<FirebaseIdTokenClaims>(payloadSeg);
  } catch {
    throw new FirebaseAuthError(401, 'INVALID_TOKEN', 'Malformed authentication token payload.');
  }

  if (header?.alg !== 'RS256' || typeof header?.kid !== 'string' || !header.kid.trim()) {
    throw new FirebaseAuthError(401, 'UNSUPPORTED_JWT_ALG', 'Unsupported or missing token signing key.');
  }

  let jwk: JsonWebKey | undefined;
  const usingOverride = Boolean(options.jwksOverride);
  if (options.jwksOverride) {
    jwk = options.jwksOverride[header.kid];
  } else {
    let keyMap = await fetchGoogleSecureTokenJwks(false, options.fetchFn);
    jwk = keyMap.get(header.kid);
    if (!jwk) {
      keyMap = await fetchGoogleSecureTokenJwks(true, options.fetchFn);
      jwk = keyMap.get(header.kid);
    }
  }

  if (!jwk) {
    throw new FirebaseAuthError(401, 'UNKNOWN_KID', 'Authentication token key ID is unrecognized.');
  }

  let verifiedSig = false;
  try {
    const verifyKey = await importRsaVerifyKey(header.kid, jwk, !usingOverride);
    const sigBytes = base64UrlToUint8Array(signatureSeg);
    const signingBytes = new TextEncoder().encode(`${headerSeg}.${payloadSeg}`);
    verifiedSig = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      verifyKey,
      sigBytes as unknown as BufferSource,
      signingBytes as unknown as BufferSource
    );
  } catch {
    verifiedSig = false;
  }

  if (!verifiedSig) {
    throw new FirebaseAuthError(401, 'INVALID_SIGNATURE', 'Authentication token signature check failed.');
  }

  // Standard Firebase ID token claim checks
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  if (claims.aud !== projectId) {
    throw new FirebaseAuthError(401, 'INVALID_AUDIENCE', 'Authentication token audience mismatch.');
  }
  if (claims.iss !== expectedIssuer) {
    throw new FirebaseAuthError(401, 'INVALID_ISSUER', 'Authentication token issuer mismatch.');
  }
  if (typeof claims.exp !== 'number' || !Number.isFinite(claims.exp) || claims.exp <= nowSec) {
    throw new FirebaseAuthError(401, 'TOKEN_EXPIRED', 'Authentication session expired. Please sign in again.');
  }
  if (typeof claims.iat !== 'number' || !Number.isFinite(claims.iat) || claims.iat > nowSec + 60) {
    throw new FirebaseAuthError(401, 'INVALID_IAT', 'Authentication token issued-at time is invalid.');
  }
  if (
    claims.auth_time !== undefined &&
    (typeof claims.auth_time !== 'number' || !Number.isFinite(claims.auth_time) || claims.auth_time > nowSec + 60)
  ) {
    throw new FirebaseAuthError(401, 'INVALID_AUTH_TIME', 'Authentication time claim is invalid.');
  }
  if (typeof claims.sub !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(claims.sub)) {
    throw new FirebaseAuthError(401, 'INVALID_SUBJECT', 'Authentication token subject is invalid.');
  }

  const emailVerified = claims.email_verified === true;
  if (requireEmailVerified && !emailVerified) {
    throw new FirebaseAuthError(
      403,
      'EMAIL_NOT_VERIFIED',
      'A verified email account is required to access AI analysis endpoints.'
    );
  }

  return {
    uid: claims.sub,
    email: typeof claims.email === 'string' ? claims.email : undefined,
    emailVerified,
    name: typeof claims.name === 'string' ? claims.name : undefined,
    claims,
  };
}

export interface AuthenticateRequestOptions extends VerifyFirebaseTokenOptions {
  required: boolean;
}

export async function authenticateBearerHeader(
  authorizationHeader: string | null | undefined,
  options: AuthenticateRequestOptions
): Promise<VerifiedFirebaseUser | null> {
  const { token, headerPresent, malformed } = extractBearerToken(authorizationHeader);
  if (malformed) {
    throw new FirebaseAuthError(401, 'MALFORMED_AUTH_HEADER', 'Malformed Authorization header.');
  }
  if (!headerPresent || !token) {
    if (options.required) {
      throw new FirebaseAuthError(
        401,
        'AUTH_REQUIRED',
        'Please sign in with a verified Google account to use cloud AI features.'
      );
    }
    return null;
  }
  return verifyFirebaseIdToken(token, options);
}

/**
 * Ensures requests cannot read, modify, or impersonate another user's assessments
 * or user-scoped state by passing mismatched `uid`, `userId`, or `ownerId`.
 */
export function assertNoCrossUserAccess(
  body: Record<string, unknown>,
  url: URL,
  verifiedUser: VerifiedFirebaseUser | null
): void {
  const nestedAssessment =
    body.assessment && typeof body.assessment === 'object'
      ? (body.assessment as Record<string, unknown>)
      : null;

  const candidates = [
    body.uid,
    body.userId,
    body.ownerId,
    body.targetUid,
    nestedAssessment?.uid,
    nestedAssessment?.userId,
    nestedAssessment?.ownerId,
    url.searchParams.get('uid'),
    url.searchParams.get('userId'),
    url.searchParams.get('ownerId'),
    url.searchParams.get('targetUid'),
  ]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim());

  if (candidates.length === 0) return;

  if (!verifiedUser) {
    throw new FirebaseAuthError(
      401,
      'AUTH_REQUIRED',
      'Authentication is required when specifying user-scoped fields.'
    );
  }

  for (const claimedUid of candidates) {
    if (claimedUid !== verifiedUser.uid) {
      throw new FirebaseAuthError(
        403,
        'CROSS_USER_FORBIDDEN',
        'Forbidden: you cannot access or modify another user\'s assessments or data.'
      );
    }
  }
}

export function clearJwkCacheForTests(): void {
  jwkCache.keysByKid.clear();
  jwkCache.expiresAtMs = 0;
  jwkCache.lastRefreshMs = 0;
  importedCryptoKeyCache.clear();
}

const DEFAULT_BOOTSTRAP_ADMIN_EMAIL = 'thakorharesh62613@gmail.com';

export function resolveConfiguredAdminEmail(env?: Record<string, string | undefined>): string {
  const raw =
    env?.ADMIN_EMAIL ||
    (typeof process !== 'undefined' ? process.env?.ADMIN_EMAIL : undefined);
  const trimmed = String(raw || '').trim().toLowerCase();
  return trimmed || DEFAULT_BOOTSTRAP_ADMIN_EMAIL;
}

/**
 * Server-verified RBAC check using only RS256-verified Firebase ID token claims.
 * Supports custom claim `admin: true` / `role: 'admin'` or verified primary admin email.
 */
export function isVerifiedAdminUser(
  user: VerifiedFirebaseUser | null | undefined,
  env?: Record<string, string | undefined>
): boolean {
  if (!user || !user.emailVerified) return false;
  if (user.claims?.admin === true || user.claims?.role === 'admin') {
    return true;
  }
  const configuredAdmin = resolveConfiguredAdminEmail(env);
  return Boolean(user.email && user.email.trim().toLowerCase() === configuredAdmin);
}

export function assertAdminUser(
  user: VerifiedFirebaseUser | null | undefined,
  env?: Record<string, string | undefined>
): VerifiedFirebaseUser {
  if (!user) {
    throw new FirebaseAuthError(401, 'AUTH_REQUIRED', 'Authentication is required.');
  }
  if (!isVerifiedAdminUser(user, env)) {
    throw new FirebaseAuthError(
      403,
      'ADMIN_REQUIRED',
      'Administrator privileges are required to access this resource.'
    );
  }
  return user;
}

