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
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-2.5">
            <BookOpenCheck className="w-6 h-6 text-[#087F5B] dark:text-emerald-400" />
            <span>{copy.title}</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{copy.subtitle}</p>
        </div>

        {onOpenMethodology && (
          <button
            type="button"
            onClick={onOpenMethodology}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#087F5B] text-xs font-semibold text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Microscope className="w-4 h-4 text-[#087F5B] dark:text-emerald-400" />
            <span>{copy.methodologyBtnLabel}</span>
          </button>
        )}
      </div>

      <div className="rounded-xl bg-amber-50/85 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-500/35 p-4 text-xs sm:text-sm text-[#602A00] dark:text-amber-200 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-[#EA7317] shrink-0 mt-0.5" />
        <span>{copy.safetyRule}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {copy.cards.map((card) => (
          <article key={card.category} className="bv-card rounded-2xl p-5 flex flex-col justify-between gap-3.5">
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-bold text-[#1F2937] dark:text-slate-100">
                  {card.category}
                </h2>
                <ThermometerSnowflake className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-1" />
              </div>

              <div className="text-xs space-y-1">
                <p className="font-semibold text-[#066346] dark:text-emerald-300">{card.idealZone}</p>
                <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {card.tempHint}
                </p>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed pt-1">{card.tip}</p>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-100 dark:border-slate-800 p-3 space-y-2 text-[11px]">
                <div className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                  <Eye className="w-3.5 h-3.5 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-[#1F2937] dark:text-slate-100">
                      {copy.observableLabel}:{' '}
                    </span>
                    <span>{card.observableCues}</span>
                  </div>
                </div>

                <div className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                  <FlaskConical className="w-3.5 h-3.5 text-[#2563EB] dark:text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-[#1F2937] dark:text-slate-100">
                      {copy.labTestingLabel}:{' '}
                    </span>
                    <span>{card.requiresLabTesting}</span>
                  </div>
                </div>

                <div className="flex items-start gap-1.5 text-amber-900 dark:text-amber-200">
                  <Info className="w-3.5 h-3.5 text-[#EA7317] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">{copy.scientificLimitLabel}: </span>
                    <span>{card.scientificNote}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
              <p className="text-[#BA1A1A] dark:text-rose-300">
                <strong>Watch for:</strong> {card.spoilageCue}
              </p>
              <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                {copy.sourceBadgeLabel}: {card.sourceLabel}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
