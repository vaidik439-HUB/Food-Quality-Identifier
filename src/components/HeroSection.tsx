import React, { useRef, useState } from 'react';
import { ArrowRight, Barcode, FlaskConical, ScanLine, Upload } from 'lucide-react';
import type { AppPage, PantryItem } from '../types/bioveritas';
import {
  localizeItemForView,
  type SupportedLanguage,
} from '../i18n/translations';
import { LANDING_STRINGS } from '../i18n/landingStrings';
import { APP20_STRINGS } from '../i18n/app20Strings';

interface HeroSectionProps {
  language: SupportedLanguage;
  activeItem: PantryItem;
  onAnalyzeClick: () => void;
  onBarcodeClick?: () => void;
  onQuickScanFile?: (file: File) => void;
  onNavigatePage?: (page: AppPage) => void;
  onExploreFeaturesClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  language,
  activeItem,
  onAnalyzeClick,
  onBarcodeClick,
  onQuickScanFile,
  onNavigatePage,
  onExploreFeaturesClick,
}) => {
  const copy = LANDING_STRINGS[language].hero;
  const routes = APP20_STRINGS[language].routes;
  const localizedActive = localizeItemForView(activeItem, language);
  const diag = localizedActive.diagnostic;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFilePick = (file?: File | null) => {
    if (!file) return;
    if (onQuickScanFile) {
      onQuickScanFile(file);
    } else {
      onAnalyzeClick();
    }
  };

  return (
    <section
      id="home"
      className="relative pt-8 pb-10 sm:pt-12 sm:pb-14 border-b border-slate-200 dark:border-slate-800/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#087F5B] dark:text-emerald-400">
              <span>Computer Vision Screening</span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span>GS1 &amp; FSSAI Barcode Lookup</span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span>Additive Science</span>
            </div>

            <h1 className="text-[clamp(2.25rem,4.1vw,3.5rem)] font-extrabold tracking-tight text-[#0F172A] dark:text-white leading-[1.08] max-w-2xl">
              {copy.headline}
            </h1>

            <p className="text-base sm:text-lg text-[#475569] dark:text-slate-300 leading-relaxed max-w-xl">
              {copy.subtitle}
            </p>

            {/* Quick Scan Launcher Bar */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFilePick(e.dataTransfer.files?.[0]);
              }}
              className={`rounded-xl bg-white dark:bg-[#0F172A] border p-3 sm:p-4 space-y-3 transition-colors ${
                dragging
                  ? 'border-[#087F5B] bg-[#087F5B]/5 dark:bg-emerald-500/10'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#087F5B] hover:bg-[#066346] text-white font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>{copy.primaryCta}</span>
                </button>

                <button
                  type="button"
                  onClick={onBarcodeClick || onAnalyzeClick}
                  className="min-h-[44px] px-4 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#0F172A] dark:text-slate-100 font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
                >
                  <Barcode className="w-4 h-4 text-[#2563EB] dark:text-sky-400 shrink-0" />
                  <span>Lookup Barcode / Label</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onNavigatePage ? onNavigatePage('ingredients') : onExploreFeaturesClick()
                  }
                  className="min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#087F5B] dark:hover:border-emerald-400/60 text-[#0F172A] dark:text-slate-200 font-medium text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <FlaskConical className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0" />
                  <span>{routes.ingredients}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  handleFilePick(file);
                }}
                className="hidden"
                aria-label={copy.primaryCta}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                <span>Drop a food photo here or select a sample inside the workspace</span>
                <button
                  type="button"
                  onClick={onAnalyzeClick}
                  className="inline-flex items-center gap-1 font-semibold text-[#087F5B] dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Open Full Scanner</span>
                </button>
              </div>
            </div>

            <p className="text-xs sm:text-sm font-medium text-[#475569] dark:text-slate-400">
              {copy.capabilityLine}
            </p>
          </div>

          <div className="lg:col-span-6 flex flex-col">
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0F172A] lg:h-full min-h-[300px] sm:min-h-[360px]">
              <img
                src="/src/assets/images/hero_food_inspection_1795682470131.jpg"
                alt="Fresh produce arranged for optical food freshness and surface quality screening"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07090E]/90 via-[#07090E]/20 to-transparent"
              />

              {/* Crisp static calibration corners */}
              <div className="pointer-events-none absolute inset-4 sm:inset-5" aria-hidden="true">
                <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#BEF264]/80 rounded-tl-md" />
                <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-[#BEF264]/80 rounded-tr-md" />
                <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-[#BEF264]/80 rounded-bl-md" />
                <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#BEF264]/80 rounded-br-md" />
              </div>

              {/* Clean bottom specimen readout synced to activeItem */}
              <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4">
                <div className="rounded-xl bg-[#07090E]/92 border border-white/15 px-4 py-3 flex items-center justify-between gap-4 text-white">
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#BEF264]">
                      {copy.activePreviewLabel}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-white truncate mt-0.5">
                      {diag.itemName} · {diag.verdictAction}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-base sm:text-lg font-bold tabular-nums text-white">
                      {diag.freshnessScore}/100
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2.5 text-center sm:text-left">
              {copy.visualCaption}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
