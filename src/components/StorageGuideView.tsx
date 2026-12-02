import React from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  Eye,
  FlaskConical,
  Info,
  Microscope,
  ThermometerSnowflake,
} from 'lucide-react';
import type { SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';

interface StorageGuideViewProps {
  language: SupportedLanguage;
  onOpenMethodology?: () => void;
}

export const StorageGuideView: React.FC<StorageGuideViewProps> = ({
  language,
  onOpenMethodology,
}) => {
  const copy = APP20_STRINGS[language].storageGuide;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="fqi-card p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#15803D] dark:text-[#34D399]">
            <BookOpenCheck className="w-3.5 h-3.5" />
            <span>Preservation Reference Matrix</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--fqi-ink)]">
            {copy.title}
          </h1>
          <p className="text-sm sm:text-base text-[var(--fqi-ink-muted)] leading-relaxed">{copy.subtitle}</p>
        </div>

        {onOpenMethodology && (
          <button
            type="button"
            onClick={onOpenMethodology}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--fqi-surface-subtle)] border border-[var(--fqi-border)] hover:border-[#12382A] dark:hover:border-[#34D399] text-xs font-semibold text-[var(--fqi-ink)] inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer"
          >
            <Microscope className="w-4 h-4 text-[#12382A] dark:text-[#34D399]" />
            <span>{copy.methodologyBtnLabel}</span>
          </button>
        )}
      </div>

      <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200/90 dark:border-amber-500/35 p-4 text-xs sm:text-sm text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-amber-400 shrink-0 mt-0.5" />
        <span className="leading-relaxed">{copy.safetyRule}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {copy.cards.map((card) => (
          <article key={card.category} className="fqi-card p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-serif text-lg font-semibold text-[var(--fqi-ink)] leading-snug">
                  {card.category}
                </h2>
                <span className="w-8 h-8 rounded-lg bg-[var(--fqi-surface-subtle)] border border-[var(--fqi-border)] flex items-center justify-center shrink-0">
                  <ThermometerSnowflake className="w-4 h-4 text-[#12382A] dark:text-[#34D399]" />
                </span>
              </div>

              <div className="text-xs space-y-1.5">
                <p className="font-semibold text-[#15803D] dark:text-[#34D399]">{card.idealZone}</p>
                <p className="font-mono text-[11px] text-[var(--fqi-ink-muted)]">
                  {card.tempHint}
                </p>
                <p className="text-sm text-[var(--fqi-ink)]/90 leading-relaxed pt-1">{card.tip}</p>
              </div>

              <div className="rounded-xl bg-[var(--fqi-surface-subtle)] border border-[var(--fqi-border-subtle)] p-3.5 space-y-2 text-[11.5px]">
                <div className="flex items-start gap-2 text-[var(--fqi-ink)]">
                  <Eye className="w-3.5 h-3.5 text-[#12382A] dark:text-[#34D399] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-[var(--fqi-ink)]">
                      {copy.observableLabel}:{' '}
                    </span>
                    <span className="text-[var(--fqi-ink-muted)]">{card.observableCues}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-[var(--fqi-ink)]">
                  <FlaskConical className="w-3.5 h-3.5 text-[#15803D] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-[var(--fqi-ink)]">
                      {copy.labTestingLabel}:{' '}
                    </span>
                    <span className="text-[var(--fqi-ink-muted)]">{card.requiresLabTesting}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-amber-900 dark:text-amber-200">
                  <Info className="w-3.5 h-3.5 text-[#B45309] dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">{copy.scientificLimitLabel}: </span>
                    <span>{card.scientificNote}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--fqi-border-subtle)] space-y-1.5 text-xs">
              <p className="text-[#B91C1C] dark:text-rose-300 leading-relaxed">
                <strong>Watch for:</strong> {card.spoilageCue}
              </p>
              <p className="font-mono text-[10px] text-[var(--fqi-ink-muted)] uppercase tracking-wide">
                {copy.sourceBadgeLabel}: {card.sourceLabel}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
