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

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers || {});

  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const token = await ensureCsrfToken();
    if (token && !headers.has('X-CSRF-Token')) {
      headers.set('X-CSRF-Token', token);
    }
  }

  const response = await fetch(input, {
    ...init,
    headers,
    credentials: 'same-origin',
  });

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
