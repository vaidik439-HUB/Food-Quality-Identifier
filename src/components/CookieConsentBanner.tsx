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
      <div className="bg-[var(--fqi-surface)]/95 backdrop-blur-md border border-[var(--fqi-border)] rounded-2xl shadow-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <ShieldCheck className="w-5 h-5 text-[#12382A] dark:text-[#34D399] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h2 className="font-serif text-sm font-semibold text-[var(--fqi-ink)]">{s.title}</h2>
            <p className="text-xs text-[var(--fqi-ink-muted)] mt-0.5 leading-snug">
              {s.description}{' '}
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="text-[#15803D] dark:text-[#34D399] font-semibold underline cursor-pointer"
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
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--fqi-surface-subtle)] hover:bg-[#E6EFE8] border border-[var(--fqi-border)] text-[var(--fqi-ink)] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {s.essentialOnly}
          </button>
          <button
            type="button"
            onClick={onAcceptAll}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {s.acceptAll}
          </button>
        </div>
      </div>
    </aside>
  );
};
