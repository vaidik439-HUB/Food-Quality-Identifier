export type ConsentChoice = 'all' | 'essential' | null;

const CONSENT_STORAGE_KEY = 'fqi_cookie_consent_v1';

interface GtagWindow extends Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
}

let gaLoaded = false;

export function getSavedCookieConsent(): ConsentChoice {
  try {
    const val = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'all' || val === 'essential') {
      return val;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

export function saveCookieConsent(choice: Exclude<ConsentChoice, null>): void {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Ignore storage errors
  }
  if (choice === 'all') {
    initAnalyticsIfConsented();
  }
}

export function initAnalyticsIfConsented(): void {
  if (typeof window === 'undefined') return;
  if (getSavedCookieConsent() !== 'all') return;

  const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim();
  if (measurementId && !gaLoaded) {
    gaLoaded = true;
    const win = window as GtagWindow;
    win.dataLayer = win.dataLayer || [];
    win.gtag = function gtag(...args: unknown[]) {
      win.dataLayer?.push(args);
    };
    win.gtag('js', new Date());
    win.gtag('config', measurementId, {
      anonymize_ip: true,
      send_page_view: true,
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }

  observeCoreWebVitals();
}

let vitalsObserved = false;

function observeCoreWebVitals(): void {
  if (vitalsObserved || typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
    return;
  }
  vitalsObserved = true;

  try {
    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (navEntries.length > 0 && navEntries[0].loadEventEnd > 0) {
      trackEvent('page_load_timing', {
        load_ms: Math.round(navEntries[0].loadEventEnd - navEntries[0].startTime),
      });
    }
  } catch {
    // Ignore unsupported navigation timing
  }

  try {
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) {
        trackEvent('web_vital_lcp', { lcp_ms: Math.round(last.startTime) });
      }
    });
    lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {
    // LCP observer unsupported in some browsers
  }
}

export function trackEvent(eventName: string, params: Record<string, string | number | boolean> = {}): void {
  if (typeof window === 'undefined') return;
  if (getSavedCookieConsent() !== 'all') return;

  const win = window as GtagWindow;
  if (typeof win.gtag === 'function') {
    win.gtag('event', eventName, params);
  }
}
