import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean(nav.standalone)
  );
}

export function isIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  return /iphone|ipad|ipod/i.test(ua);
}

let deferredPromptGlobal: BeforeInstallPromptEvent | null = null;
const installListeners = new Set<() => void>();

export function initPwaRuntime(): void {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredPromptGlobal = e as BeforeInstallPromptEvent;
    installListeners.forEach((fn) => fn());
  });

  window.addEventListener('appinstalled', () => {
    deferredPromptGlobal = null;
    installListeners.forEach((fn) => fn());
  });

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch(() => {
          // Registration errors degrade silently without blocking the app
        });
    });
  }
}

export function usePwaInstallState() {
  const [installed, setInstalled] = useState<boolean>(() => isStandalonePwa());
  const [canPrompt, setCanPrompt] = useState<boolean>(() => Boolean(deferredPromptGlobal));
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    const sync = () => {
      setInstalled(isStandalonePwa());
      setCanPrompt(Boolean(deferredPromptGlobal));
    };
    installListeners.add(sync);

    const media = window.matchMedia('(display-mode: standalone)');
    const onMedia = () => sync();
    media.addEventListener?.('change', onMedia);

    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (!reg) return;
        if (reg.waiting) setUpdateAvailable(true);
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              setUpdateAvailable(true);
            }
          });
        });
      }).catch(() => {});
    }

    return () => {
      installListeners.delete(sync);
      media.removeEventListener?.('change', onMedia);
    };
  }, []);

  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPromptGlobal) return 'unavailable';
    try {
      await deferredPromptGlobal.prompt();
      const choice = await deferredPromptGlobal.userChoice;
      if (choice.outcome === 'accepted') {
        deferredPromptGlobal = null;
        setCanPrompt(false);
        setInstalled(true);
      }
      return choice.outcome;
    } catch {
      return 'unavailable';
    }
  };

  const applyUpdate = () => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      window.location.reload();
    }).catch(() => window.location.reload());
  };

  return {
    installed,
    canPrompt,
    isIos: isIosDevice(),
    updateAvailable,
    promptInstall,
    applyUpdate,
  };
}
