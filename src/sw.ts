import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute, setCatchHandler } from 'workbox-routing';
import { CacheFirst, NetworkFirst, NetworkOnly } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

interface SwPushEvent extends Event {
  data?: { json: () => unknown; text: () => string } | null;
  waitUntil: (promise: Promise<unknown>) => void;
}

interface SwNotificationEvent extends Event {
  notification: {
    data?: { url?: string };
    close: () => void;
  };
  waitUntil: (promise: Promise<unknown>) => void;
}

interface SwWindowClient {
  url: string;
  focus: () => Promise<SwWindowClient>;
  navigate?: (url: string) => Promise<SwWindowClient | null>;
}

interface SwScope {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
  registration: {
    showNotification: (title: string, options?: NotificationOptions & Record<string, unknown>) => Promise<void>;
  };
  clients: {
    matchAll: (options?: { type?: string; includeUncontrolled?: boolean }) => Promise<SwWindowClient[]>;
    openWindow: (url: string) => Promise<SwWindowClient | null>;
  };
  location: { origin: string };
  skipWaiting: () => Promise<void>;
  addEventListener: (type: string, listener: (event: never) => void) => void;
}

const sw = self as unknown as SwScope;

cleanupOutdatedCaches();
const wbManifest = (self as unknown as SwScope).__WB_MANIFEST;
precacheAndRoute(Array.isArray(wbManifest) ? wbManifest : []);

// Never cache private API calls, Firebase Auth, Firestore, or mutating requests
registerRoute(
  ({ url, request }) =>
    request.method !== 'GET' ||
    url.pathname.startsWith('/api/') ||
    url.hostname.includes('identitytoolkit.googleapis.com') ||
    url.hostname.includes('securetoken.googleapis.com') ||
    url.hostname.includes('firestore.googleapis.com') ||
    url.hostname.includes('firebaseinstallations.googleapis.com'),
  new NetworkOnly()
);

// Cache safe local & CDN image assets with bounded expiration
registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: 'fqi-images-v1',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 60,
        maxAgeSeconds: 30 * 24 * 60 * 60,
        purgeOnQuotaError: true,
      }),
    ],
  })
);

// App shell navigation strategy with /offline.html fallback
const navigationHandler = new NetworkFirst({
  cacheName: 'fqi-pages-v1',
  networkTimeoutSeconds: 4,
});

registerRoute(
  new NavigationRoute(navigationHandler, {
    denylist: [/^\/api\//, /^\/robots\.txt$/, /^\/sitemap\.xml$/],
  })
);

setCatchHandler(async ({ request }) => {
  if (request.destination === 'document') {
    const offlineResp = await caches.match('/offline.html');
    if (offlineResp) return offlineResp;
  }
  return Response.error();
});

sw.addEventListener('message', (event: { data?: { type?: string } }) => {
  if (event.data?.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
  }
});

sw.addEventListener('push', (event: SwPushEvent) => {
  let payload: { title?: string; body?: string; url?: string } = {};
  try {
    if (event.data) {
      payload = event.data.json() as { title?: string; body?: string; url?: string };
    }
  } catch {
    payload = { body: event.data?.text() || '' };
  }

  const title = payload.title || 'Food Quality Identifier';
  const body =
    payload.body || 'Check your saved food inventory for expiring items before consumption.';
  const url = payload.url || '/notifications';

  event.waitUntil(
    sw.registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: 'fqi-expiry-reminder',
      data: { url },
    })
  );
});

sw.addEventListener('notificationclick', (event: SwNotificationEvent) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/notifications';
  event.waitUntil(
    sw.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clientList) => {
      for (const client of clientList) {
        if ('focus' in client && client.url.startsWith(sw.location.origin)) {
          await client.focus();
          if (client.navigate) {
            await client.navigate(targetUrl);
          }
          return;
        }
      }
      await sw.clients.openWindow(targetUrl);
    })
  );
});
