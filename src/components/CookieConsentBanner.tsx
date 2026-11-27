import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { SupportedLanguage } from '../i18n/translations';
import { EXTRA_STRINGS } from '../i18n/extraStrings';

interface CookieConsentBannerProps {
  visible: boolean;
  language: SupportedLanguage;
  onAcceptAll: () => void;
  onEssentialOnly: () => void;
  onOpenPrivacy: () => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  visible,
  language,
  onAcceptAll,
  onEssentialOnly,
  onOpenPrivacy,
}) => {
  if (!visible) return null;

  const s = EXTRA_STRINGS[language].cookieBanner;

  return (
    <aside
      role="region"
      aria-label={s.title}
      className="fixed bottom-[72px] md:bottom-4 left-3 right-3 md:left-6 md:right-6 z-40 max-w-4xl mx-auto"
    >
      <div className="bg-white/95 dark:bg-[#0D1422]/95 backdrop-blur-md border border-slate-200 dark:border-emerald-500/25 rounded-2xl shadow-lg p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <ShieldCheck className="w-5 h-5 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-[#1E293B] dark:text-slate-100">{s.title}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
              {s.description}{' '}
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="text-[#066346] dark:text-emerald-400 font-semibold underline cursor-pointer"
              >
                {s.learnMore}
              </button>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onEssentialOnly}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#1E293B] dark:text-slate-200 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {s.essentialOnly}
          </button>
          <button
            type="button"
            onClick={onAcceptAll}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {s.acceptAll}
          </button>
        </div>
      </div>
    </aside>
  );
};
