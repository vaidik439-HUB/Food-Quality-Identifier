import React, { useEffect } from 'react';
import {
  X,
  Microscope,
  Camera,
  Barcode,
  FlaskConical,
  Clock,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import type { SupportedLanguage } from '../i18n/translations';
import { isSafeHttpUrl } from '../utils/security';

interface MethodologyModalProps {
  open: boolean;
  language: SupportedLanguage;
  onClose: () => void;
}

const VERIFIED_AGENCIES = [
  {
    name: 'FSSAI — Food Safety and Standards Authority of India (FoSCoS)',
    scope: '14-digit food business license verification & Indian food additive regulations',
    url: 'https://foscos.fssai.gov.in/',
  },
  {
    name: 'ICMR-NIN — National Institute of Nutrition (India)',
    scope: 'Dietary Guidelines for Indians & household food handling evidence',
    url: 'https://www.nin.res.in/',
  },
  {
    name: 'FAO / WHO Codex Alimentarius GSFA',
    scope: 'International General Standard for Food Additives (INS numbers & ADIs)',
    url: 'https://www.fao.org/gsfaonline/index.html',
  },
  {
    name: 'USDA FoodKeeper & FSIS Cold Storage Guidance',
    scope: 'Refrigerator (<= 4°C), freezer, and pantry storage temperature & leftover windows',
    url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation',
  },
  {
    name: 'US FDA openFDA Food Enforcement API & GRAS',
    scope: 'Public recall alerts & generally recognized as safe ingredient notices',
    url: 'https://open.fda.gov/apis/food/enforcement/',
  },
  {
    name: 'EFSA — European Food Safety Authority',
    scope: 'E-number toxicological re-evaluations and Acceptable Daily Intake (ADI) opinions',
    url: 'https://www.efsa.europa.eu/',
  },
  {
    name: 'Open Food Facts & Open Products Facts',
    scope: 'Open-license community nutrition, ingredient, and barcode catalog',
    url: 'https://world.openfoodfacts.org/',
  },
];

export const MethodologyModal: React.FC<MethodologyModalProps> = ({
  open,
  language,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isHi = language === 'hi';
  const isGu = language === 'gu';

  const heading = isHi
    ? 'वैज्ञानिक पद्धति, सीमाएं और स्रोत'
    : isGu
      ? 'વૈજ્ઞાનિક પદ્ધતિ, મર્યાદાઓ અને સ્ત્રોતો'
      : 'Methodology, Scientific Limits & Verified Sources';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B110E]/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="methodology-modal-title"
      onClick={onClose}
    >
      <div
        className="fqi-card w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl p-5 sm:p-7 space-y-5 text-[#565E59] dark:text-[#9CA8A1]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E3E6DF] dark:border-[#26352D]">
          <div className="flex items-center gap-2.5">
            <Microscope className="w-5 h-5 text-[#15803D] dark:text-[#34D399] shrink-0" />
            <h2
              id="methodology-modal-title"
              className="font-serif text-lg sm:text-xl font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]"
            >
              {heading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close methodology dialog"
            className="min-h-[38px] min-w-[38px] rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] inline-flex items-center justify-center text-[#565E59] dark:text-[#9CA8A1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-500/35 p-3.5 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Screening & Educational Tool Only:</strong> Food Quality Identifier assists household food awareness using photos, open barcode catalogs, and printed-date reminders. It does not perform laboratory microbiological, chemical, or heavy-metal testing and does not replace medical or food-safety authority guidance.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620]/70 border border-[#E3E6DF] dark:border-[#26352D] p-4 space-y-1.5">
            <h3 className="font-bold text-[#1B1E1C] dark:text-[#F2F5F2] inline-flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" />
              <span>1. Visual Photo Screening Limits</span>
            </h3>
            <p className="leading-relaxed">
              Camera AI inspects visible cues only (surface texture, color/browning, surface wetness, obvious visible mold). It cannot detect invisible pathogens (<em>Salmonella</em>, <em>Listeria</em>, <em>Campylobacter</em>), pesticide residues, mycotoxins inside bulk foods, or chemical adulterants. Local unverified TensorFlow weights are intentionally disabled.
            </p>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620]/70 border border-[#E3E6DF] dark:border-[#26352D] p-4 space-y-1.5">
            <h3 className="font-bold text-[#1B1E1C] dark:text-[#F2F5F2] inline-flex items-center gap-1.5">
              <Barcode className="w-4 h-4 text-[#12382A] dark:text-[#34D399]" />
              <span>2. Barcode, GS1 & Preliminary FSSAI Formats</span>
            </h3>
            <p className="leading-relaxed">
              Multi-format decoding (EAN-13/8, UPC-A/E, Code 128/93/39, ITF, Data Matrix, GS1 Digital Link) runs locally; external promotional URLs in QR codes without a product/FSSAI identifier are blocked for safety. GS1 Mod-10 check digits and 14-digit FSSAI prefix/state/year decoding perform preliminary structure checks only — active licence status and business ownership must be verified on the official{' '}
              <a
                href="https://foscos.fssai.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-[#12382A] dark:text-[#34D399]"
              >
                FSSAI FoSCoS Portal
              </a>
              .
            </p>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620]/70 border border-[#E3E6DF] dark:border-[#26352D] p-4 space-y-1.5">
            <h3 className="font-bold text-[#1B1E1C] dark:text-[#F2F5F2] inline-flex items-center gap-1.5">
              <FlaskConical className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" />
              <span>3. Ingredient & Additive Matching</span>
            </h3>
            <p className="leading-relaxed">
              Ingredient intelligence matches recognized entries from our curated INS/E-number reference library. Chemical names alone do not mean harm (e.g., INS 300 is Vitamin C; INS 322 is Lecithin). Guidance distinguishes theoretical hazard from dietary exposure risk/ADI, and explicitly reports unmatched tokens instead of guessing.
            </p>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620]/70 border border-[#E3E6DF] dark:border-[#26352D] p-4 space-y-1.5">
            <h3 className="font-bold text-[#1B1E1C] dark:text-[#F2F5F2] inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#B45309] dark:text-amber-400" />
              <span>4. Timezone Reminders & Channels</span>
            </h3>
            <p className="leading-relaxed">
              Expiry windows evaluate midnight calendar boundaries in your saved IANA timezone (default <code>Asia/Kolkata</code>). Active today: <strong>In-App Notification Centre</strong> and <strong>Active-Session Browser Alerts</strong> while the website stays open. Closed-tab background Web Push and email reminders are planned as <strong>Future Features</strong> and are not active in this build.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-mono uppercase tracking-wider font-bold text-[#565E59] dark:text-[#9CA8A1]">
            Verified Public Reference Agencies & Open Catalogs
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {VERIFIED_AGENCIES.filter((src) => isSafeHttpUrl(src.url)).map((src) => (
              <a
                key={src.url}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620]/75 hover:bg-[#EEF3EE] dark:hover:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] p-3 flex items-start justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1B1E1C] dark:text-[#F2F5F2]">{src.name}</p>
                  <p className="text-[11px] text-[#565E59] dark:text-[#9CA8A1] mt-0.5 leading-snug">
                    {src.scope}
                  </p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399] shrink-0 mt-0.5" />
              </a>
            ))}
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] dark:hover:bg-[#166534] text-white text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
