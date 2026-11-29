import React from 'react';
import { AlertTriangle, BookOpenCheck, ThermometerSnowflake } from 'lucide-react';
import type { SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';

interface StorageGuideViewProps {
  language: SupportedLanguage;
}

export const StorageGuideView: React.FC<StorageGuideViewProps> = ({ language }) => {
  const copy = APP20_STRINGS[language].storageGuide;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-2.5">
          <BookOpenCheck className="w-6 h-6 text-[#087F5B] dark:text-emerald-400" />
          <span>{copy.title}</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{copy.subtitle}</p>
      </div>

      <div className="rounded-xl bg-amber-50/85 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-500/35 p-4 text-xs sm:text-sm text-[#602A00] dark:text-amber-200 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-[#EA7317] shrink-0 mt-0.5" />
        <span>{copy.safetyRule}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {copy.cards.map((card) => (
          <article key={card.category} className="bv-card rounded-2xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-base font-bold text-[#1F2937] dark:text-slate-100">
                {card.category}
              </h2>
              <ThermometerSnowflake className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-1" />
            </div>
            <div className="text-xs space-y-1.5">
              <p className="font-semibold text-[#066346] dark:text-emerald-300">{card.idealZone}</p>
              <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {card.tempHint}
              </p>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed pt-1">{card.tip}</p>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-[#BA1A1A] dark:text-rose-300">
              <strong>Watch for:</strong> {card.spoilageCue}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
