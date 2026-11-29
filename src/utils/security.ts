import { auth } from '../firebase';
import { isSafeHttpUrl } from '../../shared/backendCore';

export { isSafeHttpUrl };

let cachedCsrfToken: string | null = null;
let pendingTokenPromise: Promise<string | null> | null = null;

export interface SafeJsonResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  isHtml: boolean;
}

/**
 * Safely reads any Fetch Response without throwing SyntaxError when a static CDN
 * or SPA fallback returns HTML (e.g., index.html on *.workers.dev without backend).
 */
export async function safeParseJsonResponse<T>(resp: Response): Promise<SafeJsonResult<T>> {
  const contentType = (resp.headers.get('content-type') || '').toLowerCase();
  const rawBody = await resp.text();
  const trimmed = rawBody.trim();
  const looksLikeHtml =
    contentType.includes('text/html') ||
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<');

  if (looksLikeHtml || !trimmed) {
    return {
      ok: resp.ok,
      status: resp.status,
      data: null,
      isHtml: looksLikeHtml,
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as T;
    return {
      ok: resp.ok,
      status: resp.status,
      data: parsed,
      isHtml: false,
    };
  } catch {
    return {
      ok: resp.ok,
      status: resp.status,
      data: null,
      isHtml: false,
    };
  }
}

export async function ensureCsrfToken(forceRefresh = false): Promise<string | null> {
  if (cachedCsrfToken && !forceRefresh) {
    return cachedCsrfToken;
  }
  if (pendingTokenPromise && !forceRefresh) {
    return pendingTokenPromise;
  }

  pendingTokenPromise = (async () => {
    try {
      const resp = await fetch('/api/csrf-token', {
        method: 'GET',
        credentials: 'same-origin',
      });
      if (!resp.ok) return null;
      const parsed = await safeParseJsonResponse<{ csrfToken?: string }>(resp);
      if (parsed.isHtml || !parsed.data?.csrfToken) {
        return null;
      }
      cachedCsrfToken = parsed.data.csrfToken;
      return cachedCsrfToken;
    } catch {
      return null;
    } finally {
      pendingTokenPromise = null;
    }
  })();

  return pendingTokenPromise;
}

async function attachFirebaseBearerToken(headers: Headers, forceRefresh = false): Promise<boolean> {
  if (headers.has('Authorization')) {
    return false;
  }
  const currentUser = auth.currentUser;
  if (!currentUser) {
    return false;
  }
  try {
    const idToken = await currentUser.getIdToken(forceRefresh);
    if (idToken) {
      headers.set('Authorization', `Bearer ${idToken}`);
      return true;
    }
  } catch {
    // Ignore client token lookup errors; server enforces auth status cleanly
  }
  return false;
}

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers || {});

  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const token = await ensureCsrfToken();
    if (token && !headers.has('X-CSRF-Token')) {
      headers.set('X-CSRF-Token', token);
    }
  }

  await attachFirebaseBearerToken(headers, false);

  let response = await fetch(input, {
    ...init,
    headers,
    credentials: 'same-origin',
  });

  // Retry once with a fresh Firebase ID token if a cached token just expired or rotated
  if (response.status === 401 && auth.currentUser) {
    const retryHeaders = new Headers(init.headers || {});
    if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      const csrf = await ensureCsrfToken();
      if (csrf && !retryHeaders.has('X-CSRF-Token')) {
        retryHeaders.set('X-CSRF-Token', csrf);
      }
    }
    const attachedFresh = await attachFirebaseBearerToken(retryHeaders, true);
    if (attachedFresh) {
      response = await fetch(input, {
        ...init,
        headers: retryHeaders,
        credentials: 'same-origin',
      });
    }
  }

  // Retry once cleanly if the server rotated or expired the CSRF token
  if (response.status === 403 && method !== 'GET') {
    const refreshed = await ensureCsrfToken(true);
    if (refreshed) {
      headers.set('X-CSRF-Token', refreshed);
      return fetch(input, {
        ...init,
        headers,
        credentials: 'same-origin',
      });
    }
  }

  return response;
}
