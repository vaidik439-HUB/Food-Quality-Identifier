import React, { useEffect, useState } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import type { SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';
import { usePwaInstallState } from '../utils/pwa';

interface OfflineBannerProps {
  language: SupportedLanguage;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({ language }) => {
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const { updateAvailable, applyUpdate } = usePwaInstallState();
  const copy = APP20_STRINGS[language].pwa;

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (online && !updateAvailable) return null;

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3 space-y-2">
      {!online && (
        <div
          role="status"
          className="rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-500/35 px-4 py-2.5 text-xs text-[#602A00] dark:text-amber-200 flex items-center gap-2.5"
        >
          <WifiOff className="w-4 h-4 shrink-0 text-[#EA7317] dark:text-amber-400" />
          <span>{copy.offlineNotice}</span>
        </div>
      )}

      {updateAvailable && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 dark:bg-emerald-950/55 border border-emerald-200 dark:border-emerald-500/35 px-4 py-2.5 text-xs text-[#066346] dark:text-emerald-200 flex items-center justify-between gap-3"
        >
          <span className="font-medium">{copy.updateReadyNotice}</span>
          <button
            type="button"
            onClick={applyUpdate}
            className="min-h-[34px] px-3 py-1 rounded-lg bg-[#087F5B] text-white font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{copy.updateBtn}</span>
          </button>
        </div>
      )}
    </div>
  );
};
