import React from 'react';
import {
  ArrowRight,
  Barcode,
  Database,
  ExternalLink,
  FlaskConical,
  Leaf,
  Lock,
  Microscope,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';
import type { AppPage } from '../types/bioveritas';
import heroBotanicalLabImg from '../assets/images/hero_botanical_lab_1796216902288.jpg';

interface AboutUsViewProps {
  onNavigatePage: (page: AppPage) => void;
  onOpenMethodology?: () => void;
}

const DATA_PARTNERS = [
  {
    name: 'Open Food Facts (India, US & Global)',
    description:
      'Open-source collaborative database providing packaged food barcodes, ingredients, Nutri-Score, and NOVA classifications.',
  },
  {
    name: 'USDA FoodData Central',
    description:
      'Public nutrition reference database supporting branded product name searches and standardized nutrient metrics per 100g.',
  },
  {
    name: 'FSSAI & FoSCoS Portal',
    description:
      'Local structural decoder for 14-digit Indian FSSAI registration/licence numbers paired with direct FoSCoS portal verification links.',
  },
  {
    name: 'Codex GSFA & ICMR-NIN',
    description:
      'Reference standards for INS/E-number food additives, Acceptable Daily Intake (ADI) context, and 4°C cold-chain food safety.',
  },
];

export const AboutUsView: React.FC<AboutUsViewProps> = ({
  onNavigatePage,
  onOpenMethodology,
}) => {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-8">
      {/* Hero Overview */}
      <div className="fqi-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-4 flex flex-col justify-center">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#059669] dark:text-[#34D399]">
            About Food Quality Identifier
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#18201B] dark:text-[#F2F7F4] leading-tight">
            Honest, Science-First Food Transparency for Everyday Households
          </h1>
          <p className="text-sm sm:text-base text-[#526056] dark:text-[#9EB3A6] leading-relaxed">
            Food Quality Identifier began during our GTU Engineering Design Thinking research with a crucial observation: a fruit or packaged food can look completely fresh in a photograph while hiding artificial ripening agents, microbial contamination, or ultra-processed additives.
          </p>
          <p className="text-sm text-[#526056] dark:text-[#9EB3A6] leading-relaxed">
            Instead of exaggerating what a smartphone camera can prove, we combine optical surface screening, multi-database barcode &amp; product name lookup, INS additive decoding, FSSAI FoSCoS verification helpers, and transparent scientific boundaries in one welcoming workspace.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigatePage('scanner')}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <ScanLine className="w-4 h-4 text-[#FEF3C7]" />
              <span>Try Food Scanner</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('research')}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#ECFDF5] dark:bg-[#16261E] border border-[#D1FAE5] dark:border-[#22352C] text-[#047857] dark:text-[#34D399] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Microscope className="w-4 h-4" />
              <span>Read Safety Research</span>
            </button>
            {onOpenMethodology && (
              <button
                type="button"
                onClick={onOpenMethodology}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] text-[#18201B] dark:text-[#F2F7F4] text-xs sm:text-sm font-medium cursor-pointer"
              >
                Methodology &amp; Sources
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[260px] bg-[#0B120F] relative">
          <img
            src={heroBotanicalLabImg}
            alt="Fresh heirloom tomatoes, figs, lemons, basil, and optical specimen inspection setup"
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B120F]/70 via-transparent to-transparent"
          />
        </div>
      </div>

      {/* Scientific Honesty: Camera vs Laboratory */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="fqi-card p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] dark:bg-[#10B981]/15 flex items-center justify-center">
            <Leaf className="w-5 h-5 text-[#059669] dark:text-[#34D399]" />
          </div>
          <h2 className="font-serif text-xl font-semibold text-[#18201B] dark:text-[#F2F7F4]">
            What Visual AI &amp; Labels Can Check
          </h2>
          <ul className="space-y-2 text-xs sm:text-sm text-[#526056] dark:text-[#9EB3A6]">
            <li>· Surface ripeness color gradients, bruising, and wilting hydration on produce.</li>
            <li>· Visible fungal colonies or surface moisture breakdown indicating rapid spoilage.</li>
            <li>· Printed package barcodes (EAN/UPC/QR), nutrition tables, and INS/E-number additives.</li>
            <li>· Preliminary structural decoding of 14-digit Indian FSSAI licence numbers.</li>
          </ul>
        </div>

        <div className="fqi-card p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] dark:bg-[#F59E0B]/20 flex items-center justify-center">
            <Microscope className="w-5 h-5 text-[#B45309] dark:text-[#FBBF24]" />
          </div>
          <h2 className="font-serif text-xl font-semibold text-[#18201B] dark:text-[#F2F7F4]">
            What Always Requires Laboratory Testing
          </h2>
          <ul className="space-y-2 text-xs sm:text-sm text-[#526056] dark:text-[#9EB3A6]">
            <li>· Detecting artificial calcium carbide ripening vs. regulated ethylene treatment.</li>
            <li>· Measuring microscopic bacteria (Salmonella, E. coli, Listeria) or invisible mycotoxins.</li>
            <li>· Quantifying pesticide residues, heavy metals, or chemical milk adulterants.</li>
            <li>· Official legal verification of an active FBO licence (confirmed directly via FoSCoS).</li>
          </ul>
        </div>
      </div>

      {/* Connected Open Data Sources */}
      <div className="fqi-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" />
              <span>Open Food &amp; Regulatory Sources</span>
            </p>
            <h2 className="font-serif text-2xl font-semibold text-[#18201B] dark:text-[#F2F7F4] mt-0.5">
              Grounded in Public Registries &amp; Research
            </h2>
          </div>
          <a
            href="https://foscos.fssai.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <span>Open Official FoSCoS Portal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {DATA_PARTNERS.map((partner) => (
            <div key={partner.name} className="fqi-surface-subtle rounded-2xl p-4 space-y-1.5">
              <p className="text-sm font-bold text-[#18201B] dark:text-[#F2F7F4]">{partner.name}</p>
              <p className="text-xs text-[#526056] dark:text-[#9EB3A6] leading-relaxed">
                {partner.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Privacy, Open Source & Quick Links */}
      <div className="fqi-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <p className="text-xs font-semibold text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Privacy-First &amp; Open Engineering</span>
          </p>
          <h3 className="text-lg font-bold text-[#18201B] dark:text-[#F2F7F4]">
            Your photos are compressed locally &amp; stripped of EXIF metadata
          </h3>
          <p className="text-xs sm:text-sm text-[#526056] dark:text-[#9EB3A6] leading-relaxed">
            Images are resized in-browser prior to inspection, and saved pantry history stays under your authenticated account or local browser session. Explore our source code or inspect our privacy and terms policies anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigatePage('explore')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#ECFDF5] dark:bg-[#16261E] border border-[#D1FAE5] dark:border-[#22352C] text-xs font-semibold text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Barcode className="w-3.5 h-3.5" />
            <span>Explore Foods</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage('ingredients')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#ECFDF5] dark:bg-[#16261E] border border-[#D1FAE5] dark:border-[#22352C] text-xs font-semibold text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Additive Lab</span>
          </button>
          <a
            href="https://github.com/vaidik439-HUB/Food-Quality-Identifier"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-4 py-2 rounded-xl border border-[#DCE7E0] dark:border-[#22352C] bg-white dark:bg-[#111C17] text-xs font-semibold text-[#18201B] dark:text-[#F2F7F4] inline-flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
            <span>GitHub Repository</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
};
