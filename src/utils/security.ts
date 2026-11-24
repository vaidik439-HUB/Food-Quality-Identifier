let cachedCsrfToken: string | null = null;
let pendingTokenPromise: Promise<string | null> | null = null;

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
      const data = (await resp.json()) as { csrfToken?: string };
      if (data.csrfToken) {
        cachedCsrfToken = data.csrfToken;
        return cachedCsrfToken;
      }
      return null;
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
