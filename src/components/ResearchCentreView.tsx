import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Microscope,
  Search,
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

const RESEARCH_CATEGORIES = [
  'All',
  'Fruit Ripening Chemistry',
  'Analytical Chemistry Limits',
  'Food Microbiology',
  'Toxicology & Labeling',
  'AI Safety Engineering',
] as const;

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
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string>(RESEARCH_DOSSIERS[0].id);

  const filteredDossiers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return RESEARCH_DOSSIERS.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.keyTakeaways.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, categoryFilter]);

  const activeDossier =
    filteredDossiers.find((d) => d.id === selectedId) ||
    filteredDossiers[0] ||
    RESEARCH_DOSSIERS[0];

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#14532D] dark:text-[#34D399]">
            Scientific Standards &amp; Boundaries
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F5F2]">
            Food Safety &amp; Analytical Research Centre
          </h1>
          <p className="text-sm text-[#526056] dark:text-[#9CAE9E] leading-relaxed">
            Evidence-based documentation explaining what optical food screening can reliably indicate, where laboratory testing is mandatory, and how food safety agencies regulate ripening and labeling.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigatePage('storage-guide')}
            className="min-h-[40px] px-4 py-2 rounded-[10px] bg-white dark:bg-[#121B16] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#14532D] dark:text-[#34D399]" />
            <span>Storage Guide</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage('ingredients')}
            className="min-h-[40px] px-4 py-2 rounded-[10px] bg-[#14532D] hover:bg-[#0F3F22] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Open Ingredient Lab</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Search & Research Category Filter Bar */}
      <div className="fqi-card p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#526056] dark:text-[#9CAE9E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search research dossiers (e.g., calcium carbide, ethylene, 4°C, INS, confidence)..."
            aria-label="Search research dossiers"
            className="w-full min-h-[40px] pl-10 pr-3.5 rounded-[10px] bg-[#F7F8F5] dark:bg-[#0B110E] border border-[#DCE2D8] dark:border-[#26352D] text-xs sm:text-sm text-[#18201B] dark:text-[#F2F5F2] placeholder:text-[#526056] focus:outline-none focus:border-[#14532D] dark:focus:border-[#34D399]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter research topics">
          {RESEARCH_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[34px] px-3 py-1 rounded-[8px] text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#14532D] text-white font-semibold'
                    : 'bg-[#EFF2EC] dark:bg-[#1A2620] text-[#526056] dark:text-[#9CAE9E] hover:text-[#18201B] dark:hover:text-[#F2F5F2]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Topic Selector Tabs + Detailed Dossier Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-2" role="tablist" aria-label="Research Dossiers">
          {filteredDossiers.length === 0 ? (
            <div className="fqi-card p-6 text-center space-y-2">
              <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">
                No research dossiers matched your search.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('All');
                }}
                className="text-xs font-semibold text-[#14532D] dark:text-[#34D399] hover:underline cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredDossiers.map((dossier, idx) => {
              const active = dossier.id === activeDossier.id;
              return (
                <button
                  key={dossier.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(dossier.id)}
                  className={`w-full text-left rounded-[12px] p-4 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E8F3EC] dark:bg-[#34D399]/12 border-[#14532D] dark:border-[#34D399]/60'
                      : 'bg-white dark:bg-[#121B16] border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC]/70 dark:hover:bg-[#1A2620]/70'
                  }`}
                >
                  <p className="font-mono text-[11px] font-semibold text-[#14532D] dark:text-[#34D399]">
                    0{idx + 1}. {dossier.category}
                  </p>
                  <p className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2] mt-1 leading-snug">
                    {dossier.title}
                  </p>
                </button>
              );
            })
          )}
        </div>

        <article className="lg:col-span-8 fqi-card p-6 sm:p-8 space-y-6">
          <div className="space-y-2 pb-4 border-b border-[#E8EDE5] dark:border-[#1C2922]">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#14532D] dark:text-[#34D399]">
              {activeDossier.category}
            </p>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#18201B] dark:text-[#F2F5F2]">
              {activeDossier.title}
            </h2>
            <p className="text-sm text-[#526056] dark:text-[#9CAE9E] leading-relaxed pt-1">
              {activeDossier.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-[12px] fqi-surface-subtle p-4 space-y-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#14532D] dark:text-[#34D399] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Visual Screening Scope</span>
              </p>
              <p className="text-xs sm:text-sm text-[#18201B] dark:text-[#F2F5F2] leading-relaxed">
                {activeDossier.visualCanObserve}
              </p>
            </div>

            <div className="rounded-[12px] fqi-surface-subtle p-4 space-y-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#FBBF24] flex items-center gap-1.5">
                <Microscope className="w-4 h-4 shrink-0" />
                <span>Laboratory Testing Boundary</span>
              </p>
              <p className="text-xs sm:text-sm text-[#18201B] dark:text-[#F2F5F2] leading-relaxed">
                {activeDossier.labRequired}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2]">
              Practical Food Safety Takeaways
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-[#526056] dark:text-[#9CAE9E]">
              {activeDossier.keyTakeaways.map((tip) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#14532D] dark:text-[#34D399] shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-[#E8EDE5] dark:border-[#1C2922] flex flex-wrap items-center justify-between gap-3 text-xs">
            <a
              href={activeDossier.authorityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#14532D] dark:text-[#34D399] hover:underline"
            >
              <span>{activeDossier.authorityName}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            {onOpenMethodology && (
              <button
                type="button"
                onClick={onOpenMethodology}
                className="font-semibold text-[#14532D] dark:text-[#34D399] hover:underline cursor-pointer"
              >
                Open Full Verification &amp; Methodology Modal
              </button>
            )}
          </div>
        </article>
      </div>

      {/* Quick Verification Portals Strip */}
      <div className="fqi-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[#18201B] dark:text-[#F2F5F2]">
              Official Regulatory Verification Portals
            </h2>
            <p className="text-xs text-[#526056] dark:text-[#9CAE9E] mt-0.5">
              Always verify live business licences, recall notices, and laboratory rules through official government portals.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#526056] dark:text-[#9CAE9E]">
            <Thermometer className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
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
              className="rounded-[12px] fqi-surface-subtle hover:border-[#14532D] dark:hover:border-[#34D399]/60 p-4 space-y-1 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2]">{portal.title}</p>
                <ExternalLink className="w-3.5 h-3.5 text-[#14532D] dark:text-[#34D399] shrink-0" />
              </div>
              <p className="text-[11px] text-[#526056] dark:text-[#9CAE9E] leading-relaxed">
                {portal.desc}
              </p>
            </a>
          ))}
        </div>

        <div className="rounded-[12px] bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-500/30 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
          <span>
            This platform never claims to perform microbiological testing, pesticide chromatography, or official FSSAI FBO registry lookups directly; it provides preliminary screening, label format checks, and direct authoritative links.
          </span>
        </div>
      </div>
    </section>
  );
};
