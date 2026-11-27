import React from 'react';
import { ArrowRight, ScanLine, ShieldCheck, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { PantryItem } from '../types/bioveritas';
import {
  localizeItemForView,
  type SupportedLanguage,
} from '../i18n/translations';
import { LANDING_STRINGS } from '../i18n/landingStrings';

interface HeroSectionProps {
  language: SupportedLanguage;
  activeItem: PantryItem;
  onAnalyzeClick: () => void;
  onExploreFeaturesClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  language,
  activeItem,
  onAnalyzeClick,
  onExploreFeaturesClick,
}) => {
  const copy = LANDING_STRINGS[language].hero;
  const shouldReduceMotion = useReducedMotion();
  const localizedActive = localizeItemForView(activeItem, language);
  const diag = localizedActive.diagnostic;

  return (
    <section id="home" className="relative pt-8 pb-10 sm:pt-12 sm:pb-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <motion.div
            initial={shouldReduceMotion ? undefined : { opacity: 0, y: 14 }}
            animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <h1 className="text-[clamp(2.25rem,4.4vw,3.75rem)] font-extrabold tracking-tight text-[#1F2937] dark:text-white leading-[1.08]">
              {copy.headline}
            </h1>

            <p className="text-base sm:text-lg text-[#4B5563] dark:text-slate-300 leading-relaxed max-w-xl">
              {copy.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={onAnalyzeClick}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white font-semibold text-sm sm:text-base inline-flex items-center gap-2 shadow-[0_10px_24px_-8px_rgba(8,127,91,0.55)] transition-all duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
              >
                <ScanLine className="w-4 h-4 shrink-0" />
                <span>{copy.primaryCta}</span>
              </button>

              <button
                type="button"
                onClick={onExploreFeaturesClick}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#1F2937] dark:text-slate-100 font-semibold text-sm sm:text-base inline-flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
              >
                <span>{copy.secondaryCta}</span>
                <ArrowRight className="w-4 h-4 text-[#087F5B] dark:text-[#22C55E]" />
              </button>
            </div>

            <p className="text-xs sm:text-sm font-medium text-[#4B5563] dark:text-slate-400 pt-1">
              {copy.capabilityLine}
            </p>
          </motion.div>

          <motion.div
            initial={shouldReduceMotion ? undefined : { opacity: 0, y: 18 }}
            animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-[24px] overflow-hidden border border-slate-200/90 dark:border-slate-700/80 bg-[#101828] shadow-[0_24px_60px_-20px_rgba(16,24,40,0.38)] aspect-[16/10] w-full">
              <img
                src="/src/assets/images/hero_food_inspection_1795682470131.jpg"
                alt="Fresh avocados, tomatoes, strawberries, and leafy greens prepared for AI optical food quality inspection"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />

              {/* Subtle scanning sweep across the visual frame */}
              {!shouldReduceMotion && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent via-[#22C55E]/25 to-[#BEF264]/35 border-b border-[#BEF264]/70 bv-scan-beam"
                />
              )}

              {/* Subtle optical corner reticles */}
              <div className="pointer-events-none absolute inset-4 sm:inset-5" aria-hidden="true">
                <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#BEF264]/80 rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-[#BEF264]/80 rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-[#BEF264]/80 rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#BEF264]/80 rounded-br-lg" />
              </div>

              {/* Clean bottom glass preview synced strictly to real activeItem state */}
              <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4">
                <div className="rounded-2xl bg-[#101828]/88 backdrop-blur-md border border-white/15 px-4 py-3 flex items-center justify-between gap-4 text-white">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#BEF264]">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span className="truncate">{copy.activePreviewLabel}</span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-white truncate mt-0.5">
                      {diag.itemName} · {diag.verdictAction}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
                    <span className="font-mono text-sm sm:text-base font-bold tabular-nums text-white">
                      {diag.freshnessScore}/100
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2.5 text-center sm:text-left">
              {copy.visualCaption}
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
