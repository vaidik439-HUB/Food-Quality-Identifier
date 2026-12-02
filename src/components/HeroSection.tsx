import React, { useRef, useState } from 'react';
import { ArrowRight, Barcode, FlaskConical, ScanLine, Upload } from 'lucide-react';
import type { AppPage, PantryItem } from '../types/bioveritas';
import { localizeItemForView, type SupportedLanguage } from '../i18n/translations';
import { LANDING_STRINGS } from '../i18n/landingStrings';
import { APP20_STRINGS } from '../i18n/app20Strings';
import heroBotanicalLabImg from '../assets/images/hero_botanical_lab_1796216902288.jpg';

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
    <section id="home" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
      <div className="fqi-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#14532D] dark:text-[#34D399]">
              Food Intelligence Workspace
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold text-[#18201B] dark:text-[#F2F5F2] leading-[1.12]">
              {copy.headline}
            </h1>
            <p className="text-sm sm:text-base text-[#526056] dark:text-[#9CAE9E] leading-relaxed max-w-xl">
              {copy.subtitle}
            </p>
          </div>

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
            className={`rounded-[12px] p-4 border transition-colors space-y-3 ${
              dragging
                ? 'border-[#14532D] bg-[#E8F3EC] dark:bg-[#34D399]/10'
                : 'border-[#E8EDE5] dark:border-[#1C2922] bg-[#F7F8F5] dark:bg-[#0B110E]'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[42px] px-4 py-2 rounded-[10px] bg-[#14532D] hover:bg-[#0F3F22] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>Quick Food Scan</span>
              </button>

              <button
                type="button"
                onClick={onBarcodeClick || onAnalyzeClick}
                className="min-h-[42px] px-4 py-2 rounded-[10px] bg-white dark:bg-[#121B16] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-[#18201B] dark:text-[#F2F5F2] text-xs sm:text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Barcode className="w-4 h-4 text-[#14532D] dark:text-[#34D399] shrink-0" />
                <span>Lookup Barcode</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onNavigatePage ? onNavigatePage('ingredients') : onExploreFeaturesClick()
                }
                className="min-h-[42px] px-3.5 py-2 rounded-[10px] border border-[#DCE2D8] dark:border-[#26352D] bg-white dark:bg-[#121B16] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-[#18201B] dark:text-[#F2F5F2] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <FlaskConical className="w-4 h-4 text-[#14532D] dark:text-[#34D399] shrink-0" />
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

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526056] dark:text-[#9CAE9E]">
              <span>Drop a photo directly here or open the full Optical &amp; Barcode Scanner.</span>
              <button
                type="button"
                onClick={onAnalyzeClick}
                className="inline-flex items-center gap-1 font-semibold text-[#14532D] dark:text-[#34D399] hover:underline cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" />
                <span>Open Scanner</span>
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[260px] bg-[#121B16]">
          <img
            src={heroBotanicalLabImg}
            alt="Heirloom tomatoes, figs, lemons, basil, and optical inspection prism on limestone"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B110E]/90 via-[#0B110E]/15 to-transparent"
          />
          <div className="absolute bottom-3 left-3 right-3 rounded-[10px] bg-[#0B110E]/92 border border-white/15 px-3.5 py-2.5 flex items-center justify-between gap-3 text-white">
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#A7F3D0]">
                {copy.activePreviewLabel}
              </p>
              <p className="text-xs font-semibold truncate mt-0.5">
                {diag.itemName} · {diag.verdictAction}
              </p>
            </div>
            <span className="font-mono text-sm font-semibold tabular-nums shrink-0">
              {diag.freshnessScore}/100
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
