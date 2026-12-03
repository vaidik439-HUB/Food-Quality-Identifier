import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Barcode,
  Camera,
  Compass,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { AppPage, PantryItem } from '../types/bioveritas';
import { localizeItemForView, type SupportedLanguage } from '../i18n/translations';
import { LANDING_STRINGS } from '../i18n/landingStrings';
import heroFoodInspectionImg from '../assets/images/hero_food_inspection_1795682470131.jpg';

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
    <section id="home" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-9">
      <div className="fqi-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Copy + Action Zone */}
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-7">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] dark:bg-[#16261E] border border-[#D1FAE5] dark:border-[#22352C] text-[11px] font-semibold text-[#047857] dark:text-[#34D399]">
              <Sparkles className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
              <span>AI Food Intelligence · Multi-Registry Verification</span>
            </div>

            <h1 className="font-serif text-[clamp(2rem,3.8vw,3.25rem)] font-semibold text-[#18201B] dark:text-[#F2F7F4] leading-[1.07] tracking-tight">
              Know Your Food.{' '}
              <span className="text-[#059669] dark:text-[#34D399]">Protect Your Health.</span>
            </h1>

            <p className="text-sm sm:text-base text-[#526056] dark:text-[#9EB3A6] leading-relaxed max-w-xl">
              Discover what&apos;s inside your food. Understand ingredients, check quality and make smarter food choices with AI.
            </p>

            {/* Primary & Secondary Consumer CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onAnalyzeClick}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-[0_10px_24px_-10px_rgba(5,150,105,0.6)] transition-all"
              >
                <ScanLine className="w-4 h-4 text-[#FEF3C7] shrink-0" />
                <span>Scan Your Food</span>
              </button>

              <button
                type="button"
                onClick={onExploreFeaturesClick}
                className="min-h-[46px] px-4.5 py-2.5 rounded-xl bg-[#FEF3C7]/70 dark:bg-[#F59E0B]/15 hover:bg-[#FEF3C7] dark:hover:bg-[#F59E0B]/25 border border-[#FCD34D]/60 dark:border-[#F59E0B]/30 text-[#92400E] dark:text-[#FBBF24] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>Explore Features</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              {onNavigatePage && (
                <button
                  type="button"
                  onClick={() => onNavigatePage('explore')}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] hover:bg-[#ECFDF5] dark:hover:bg-[#16261E] text-[#18201B] dark:text-[#F2F7F4] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Compass className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0" />
                  <span>Explore Foods</span>
                </button>
              )}
            </div>
          </div>

          {/* Interactive Drag & Drop Quick Upload + Barcode Strip */}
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
            className={`rounded-2xl p-4 sm:p-4.5 border-2 border-dashed transition-all space-y-3 ${
              dragging
                ? 'border-[#059669] bg-[#ECFDF5] dark:border-[#34D399] dark:bg-[#10B981]/10 scale-[1.005]'
                : 'border-[#DCE7E0] dark:border-[#22352C] bg-[#FAF9F5] dark:bg-[#0B120F]/80 hover:border-[#059669]/60 dark:hover:border-[#34D399]/60'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] hover:border-[#059669] dark:hover:border-[#34D399] text-[#18201B] dark:text-[#F2F7F4] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399] shrink-0" />
                  <span>Upload Food Photo</span>
                </button>

                <button
                  type="button"
                  onClick={onBarcodeClick || onAnalyzeClick}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] hover:border-[#059669] dark:hover:border-[#34D399] text-[#18201B] dark:text-[#F2F7F4] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Barcode className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399] shrink-0" />
                  <span>Barcode / FSSAI / Product Name</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onAnalyzeClick}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] dark:text-[#34D399] hover:underline cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Live Camera</span>
              </button>
            </div>

            <p className="text-xs text-[#526056] dark:text-[#9EB3A6]">
              Drag &amp; drop a fruit, cooked dish, or package label photo here to crop and screen in seconds.
            </p>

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
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-[#526056] dark:text-[#9EB3A6] pt-1 border-t border-[#E7F0EA] dark:border-[#192921]">
            <span className="inline-flex items-center gap-1 text-[#047857] dark:text-[#34D399] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Evidence-Grounded Screening</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Open Food Facts &amp; USDA FoodData Central</span>
            <span aria-hidden="true">·</span>
            <span>FSSAI &amp; FoSCoS Helper</span>
            <span aria-hidden="true">·</span>
            <span>6 Languages</span>
          </div>
        </div>

        {/* Right Photography Showcase Panel */}
        <div className="lg:col-span-5 relative min-h-[330px] lg:min-h-[440px] bg-[#0B120F] overflow-hidden">
          <img
            src={heroFoodInspectionImg}
            alt="Vibrant fresh fruits and vegetables prepared for optical food quality inspection"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B120F]/92 via-[#0B120F]/20 to-[#0B120F]/20"
          />

          <div className="pointer-events-none absolute inset-4">
            <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#34D399]/80 rounded-tl-md" />
            <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-[#FBBF24]/80 rounded-tr-md" />
          </div>

          <div className="absolute top-5 left-5 right-5 flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em] text-[#ECFDF5]">
            <span className="bg-[#0B120F]/70 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-white/15">
              Optical Specimen Frame
            </span>
            <span className="bg-[#0B120F]/70 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-white/15 tabular-nums text-[#FDE68A]">
              {diag.confidence.toFixed(0)}% Conf.
            </span>
          </div>

          <button
            type="button"
            onClick={onAnalyzeClick}
            className="absolute bottom-4 left-4 right-4 rounded-xl bg-[#0B120F]/88 hover:bg-[#0B120F]/95 backdrop-blur-md border border-white/15 px-4 py-3 flex items-center justify-between gap-3 text-left text-white cursor-pointer transition-colors group"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#6EE7B7] inline-flex items-center gap-1.5">
                <ScanLine className="w-3 h-3" />
                <span>{copy.activePreviewLabel}</span>
              </p>
              <p className="text-xs sm:text-sm font-semibold truncate mt-0.5">
                {diag.itemName} · {diag.verdictAction}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-sm font-bold tabular-nums text-[#34D399]">
                {diag.freshnessScore}/100
              </span>
              <ArrowRight className="w-4 h-4 text-[#FDE68A] group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        </div>
      </div>
    </section>
  );
};
