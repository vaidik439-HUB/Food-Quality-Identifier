import React from 'react';
import { Home, ScanLine, ShieldAlert } from 'lucide-react';
import type { AppPage } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';

interface NotFoundViewProps {
  language: SupportedLanguage;
  onNavigatePage: (page: AppPage) => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({ language, onNavigatePage }) => {
  const copy = APP20_STRINGS[language].notFound;

  return (
    <section className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center">
      <div className="fqi-card p-8 sm:p-10 space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-[var(--fqi-surface-subtle)] border border-[var(--fqi-border)] text-[#B45309] dark:text-amber-400 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--fqi-ink-muted)]">
            404
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--fqi-ink)]">
            {copy.title}
          </h1>
          <p className="text-sm text-[var(--fqi-ink-muted)] leading-relaxed">{copy.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigatePage('landing')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--fqi-surface)] border border-[var(--fqi-border)] hover:border-[#12382A] text-xs sm:text-sm font-semibold text-[var(--fqi-ink)] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{copy.backHomeBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage('scanner')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ScanLine className="w-4 h-4" />
            <span>{copy.openScannerBtn}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
