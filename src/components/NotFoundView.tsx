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
      <div className="bv-card rounded-2xl p-8 space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-[#EA7317] flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            404
          </p>
          <h1 className="text-2xl font-extrabold text-[#1F2937] dark:text-slate-100">
            {copy.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">{copy.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigatePage('landing')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{copy.backHomeBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage('scanner')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <ScanLine className="w-4 h-4" />
            <span>{copy.openScannerBtn}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
