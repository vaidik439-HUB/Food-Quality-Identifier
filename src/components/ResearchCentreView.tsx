import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Microscope,
  ShieldCheck,
  Thermometer,
} from 'lucide-react';
import type { AppPage } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';

interface ResearchCentreViewProps {
  language: SupportedLanguage;
  onNavigatePage: (page: AppPage) => void;
  onOpenMethodology?: () => void;
}

interface ResearchDossier {
  id: string;
  title: string;
  category: string;
  summary: string;
  visualCanObserve: string;
  labRequired: string;
  keyTakeaways: string[];
  authorityName: string;
  authorityUrl: string;
}

const RESEARCH_DOSSIERS: ResearchDossier[] = [
  {
    id: 'artificial-ripening',
    title: 'Artificial Ripening: Permitted Ethylene vs. Banned Calcium Carbide',
    category: 'Fruit Ripening Chemistry',
    summary:
      'Under FSSAI regulations in India, calcium carbide (CaC2, commonly known as masala) is strictly prohibited for fruit ripening because industrial-grade calcium carbide contains toxic arsenic and phosphorus hydride traces. Controlled ethylene gas chambers (up to 100 ppm concentration) are permitted because ethylene is a natural plant hormone.',
    visualCanObserve:
      'Uniform canary-yellow peel with green stems or blotchy patchy chlorosis on mangoes, bananas, and papayas can serve only as an informal heuristic trigger to wash produce carefully and check vendor sourcing.',
    labRequired:
      'Camera images cannot detect arsenic, phosphine residue, or distinguish ethylene-chamber ripening from calcium carbide exposure. Only chemical surface swab assays or ICP-MS laboratory spectroscopy confirm adulterant residues.',
    keyTakeaways: [
      'Calcium carbide is banned under Food Safety and Standards (Prohibition and Restrictions on Sales) Regulations.',
      'Ethylene gas at <= 100 ppm concentration in enclosed chambers is permitted by FSSAI.',
      'Wash mangoes and bananas thoroughly under running water before peeling and discard damaged blossom ends.',
    ],
    authorityName: 'FSSAI Guidance Note — Artificial Ripening of Fruits',
    authorityUrl: 'https://www.fssai.gov.in/',
  },
  {
    id: 'adulteration-limits',
    title: 'Food Adulteration Screening: What Cameras Cannot Detect',
    category: 'Analytical Chemistry Limits',
    summary:
      'Common adulteration concerns in households include urea or detergent in milk, metanil yellow or lead chromate in turmeric, and Sudan dyes in chilli powder. These chemical risks alter risk profiles internally or microscopically without reliable photographic signatures.',
    visualCanObserve:
      'A camera can spot visible foreign particulates, insect infestation in whole grains, clumping from moisture ingress, or abnormal surface separation in stored oils.',
    labRequired:
      'Detergent/urea in dairy, heavy metals, pesticide residues, mycotoxins (aflatoxins in nuts/grains), and synthetic dyes require wet-chemistry test kits (such as FSSAI DART rapid tests) or NABL-accredited laboratory chromatography.',
    keyTakeaways: [
      'Never rely on an AI photo score to certify milk, spices, or cooking oil as adulteration-free.',
      'Check sealed packaging for valid 14-digit FSSAI licence format and verify active status on the official FoSCoS portal.',
      'Use official FSSAI DART (Detect Adulteration with Rapid Test) physical household tests where chemical screening is needed.',
    ],
    authorityName: 'FSSAI FoSCoS Portal',
    authorityUrl: 'https://foscos.fssai.gov.in/',
  },
  {
    id: 'cold-chain-microbiology',
    title: 'Cold-Chain Thresholds (4°C) & Microbial Risk Boundaries',
    category: 'Food Microbiology',
    summary:
      'Refrigeration at or below 4°C (40°F) slows the growth rate of spoilage bacteria and inhibits many foodborne pathogens. Between 5°C and 60°C lies the microbial Danger Zone, where pathogens can double rapidly in moist, protein-rich cooked foods, dairy, seafood, and cut produce.',
    visualCanObserve:
      'Optical inspection detects secondary signs of storage abuse such as exudate pooling, dulling chlorophyll, slimy biofilm gloss, or visible fungal mycelia.',
    labRequired:
      'Pathogenic bacteria (Salmonella spp., Listeria monocytogenes, E. coli, Staphylococcus aureus enterotoxins) do not visibly change food appearance at infectious doses.',
    keyTakeaways: [
      'Refrigerate cut fruits, dairy, cooked rice/curries, and meat within 2 hours (1 hour if ambient temperature > 32°C).',
      'Distinguish legally distinct "Use By" (safety deadline for perishables) from "Best Before" (peak quality guidance).',
      'Discard swollen, leaking, or foul-smelling containers regardless of printed date or photo score.',
    ],
    authorityName: 'USDA FSIS — Safe Food Handling & Refrigeration',
    authorityUrl: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation',
  },
  {
    id: 'additives-adi',
    title: 'INS / E-Numbers, Hazard vs. Exposure Risk & ADI Science',
    category: 'Toxicology & Labeling',
    summary:
      'Every regulated food additive carries an International Numbering System (INS) or European E-number solely for cross-language transparency. Everyday nutrients carry numbers too—Vitamin C is INS 300 and sunflower/soy lecithin is INS 322.',
    visualCanObserve:
      'Ingredient label OCR and GS1 barcode lookups help parse printed INS codes quickly and highlight potential allergens or sugar/sodium profiles.',
    labRequired:
      'Actual milligram dose per serving is rarely printed for minor additives; safety compliance is evaluated against JECFA/EFSA Acceptable Daily Intake (ADI) limits under good manufacturing practice.',
    keyTakeaways: [
      'A chemical name or INS code does not equal toxicity; dose and overall diet balance determine risk.',
      'Prioritize sodium, added sugars, trans/saturated fat, and declared allergens when comparing packaged foods.',
      'Consult the Ingredient Lab to review regulatory consensus and source citations per INS code.',
    ],
    authorityName: 'FAO / WHO Codex Alimentarius GSFA',
    authorityUrl: 'https://www.fao.org/fao-who-codexalimentarius/en/',
  },
  {
    id: 'cv-uncertainty',
    title: 'Computer Vision Screening: Confidence Calibration & Limits',
    category: 'AI Safety Engineering',
    summary:
      'Vision-language models evaluate pixel-level texture, color gradients, and surface defects under the lighting conditions captured by a smartphone or webcam. Shadowing, harsh kitchen glare, low resolution, or motion blur can distort brightness and color estimates.',
    visualCanObserve:
      'Relative surface freshness bands, bruising contrast, wilting leaf posture, stem drying, and printed date text when photographed clearly in soft daylight.',
    labRequired:
      'Unvalidated single-frame AI confidence numbers are NOT calibrated statistical probabilities of clinical safety. Always corroborate with odor, texture touch, and storage history.',
    keyTakeaways: [
      'When image confidence drops below threshold or lighting fails, the platform flags the scan as Inconclusive rather than guessing safe.',
      'Formula indicators transparently show pigment, texture, and moisture component weights.',
      'Recalibrate expected shelf life whenever moving food between Countertop (21°C), Fridge (4°C), and Crisper (2°C).',
    ],
    authorityName: 'ICMR-NIN Dietary & Food Handling Guidelines',
    authorityUrl: 'https://www.nin.res.in/',
  },
];

export const ResearchCentreView: React.FC<ResearchCentreViewProps> = ({
  onNavigatePage,
  onOpenMethodology,
}) => {
  const [selectedId, setSelectedId] = useState<string>(RESEARCH_DOSSIERS[0].id);
  const activeDossier =
    RESEARCH_DOSSIERS.find((d) => d.id === selectedId) || RESEARCH_DOSSIERS[0];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#087F5B] dark:text-emerald-400">
            Scientific Standards &amp; Boundaries
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
            Food Safety &amp; Analytical Research Centre
          </h1>
          <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
            Evidence-based documentation explaining what optical food screening can reliably indicate, where laboratory microbiology or chemical testing is mandatory, and how public food safety agencies regulate ripening and packaging.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigatePage('storage-guide')}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-[#087F5B] text-xs font-semibold text-[#0F172A] dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#087F5B] dark:text-emerald-400" />
            <span>Cold-Chain Storage Guide</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage('ingredients')}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Open Ingredient Lab</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Topic Selector Tabs + Detailed Dossier Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-2" role="tablist" aria-label="Research Dossiers">
          {RESEARCH_DOSSIERS.map((dossier, idx) => {
            const active = dossier.id === activeDossier.id;
            return (
              <button
                key={dossier.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedId(dossier.id)}
                className={`w-full text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#087F5B]/8 dark:bg-emerald-500/12 border-[#087F5B] dark:border-emerald-400/60'
                    : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <p className="font-mono text-[11px] font-semibold text-[#087F5B] dark:text-emerald-400">
                  0{idx + 1}. {dossier.category}
                </p>
                <p className="text-sm font-bold text-[#0F172A] dark:text-white mt-1 leading-snug">
                  {dossier.title}
                </p>
              </button>
            );
          })}
        </div>

        <article className="lg:col-span-8 bv-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#087F5B] dark:text-emerald-400">
              {activeDossier.category}
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-white">
              {activeDossier.title}
            </h2>
            <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed pt-1">
              {activeDossier.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-50 dark:bg-[#07090E] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#066346] dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Visual Screening Scope</span>
              </p>
              <p className="text-xs sm:text-sm text-[#334155] dark:text-slate-300 leading-relaxed">
                {activeDossier.visualCanObserve}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#07090E] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                <Microscope className="w-4 h-4 shrink-0" />
                <span>Laboratory Testing Boundary</span>
              </p>
              <p className="text-xs sm:text-sm text-[#334155] dark:text-slate-300 leading-relaxed">
                {activeDossier.labRequired}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
              Practical Food Safety Takeaways
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-[#475569] dark:text-slate-300">
              {activeDossier.keyTakeaways.map((tip) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <a
              href={activeDossier.authorityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#2563EB] dark:text-sky-400 hover:underline"
            >
              <span>{activeDossier.authorityName}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            {onOpenMethodology && (
              <button
                type="button"
                onClick={onOpenMethodology}
                className="font-semibold text-[#087F5B] dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Open Full Verification &amp; Methodology Modal
              </button>
            )}
          </div>
        </article>
      </div>

      {/* Quick Verification Portals Strip */}
      <div className="bv-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
              Official Regulatory Verification Portals
            </h2>
            <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
              Always verify live business licences, recall notices, and laboratory rules through official government portals.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
            <Thermometer className="w-4 h-4 text-[#087F5B]" />
            <span>Fridge standard: 4°C</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              title: 'FSSAI FoSCoS Licence Search',
              desc: 'Official 14-digit Indian FBO active licence registry.',
              url: 'https://foscos.fssai.gov.in/',
            },
            {
              title: 'US FDA Recall Enforcement',
              desc: 'Public recall alerts and undeclared allergen notices.',
              url: 'https://open.fda.gov/',
            },
            {
              title: 'FAO / WHO Codex GSFA',
              desc: 'International additive functional classes & ADI tables.',
              url: 'https://www.fao.org/gsfaonline/index.html',
            },
            {
              title: 'USDA FSIS Cold Storage',
              desc: 'Refrigeration, freezing, and leftover safe windows.',
              url: 'https://www.fsis.usda.gov/',
            },
          ].map((portal) => (
            <a
              key={portal.title}
              href={portal.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-slate-50 dark:bg-[#07090E] border border-slate-200 dark:border-slate-800 hover:border-[#087F5B] dark:hover:border-emerald-400/50 p-4 space-y-1 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0F172A] dark:text-white">{portal.title}</p>
                <ExternalLink className="w-3.5 h-3.5 text-[#2563EB] dark:text-sky-400 shrink-0" />
              </div>
              <p className="text-[11px] text-[#475569] dark:text-slate-400 leading-relaxed">
                {portal.desc}
              </p>
            </a>
          ))}
        </div>

        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-500/30 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
          <span>
            This platform never claims to perform microbiological testing, pesticide chromatography, or official FSSAI FBO registry lookups directly; it provides preliminary screening, label format checks, and direct authoritative links.
          </span>
        </div>
      </div>
    </section>
  );
};
