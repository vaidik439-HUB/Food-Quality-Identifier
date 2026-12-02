import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Info,
  Loader2,
  Lock,
  Search,
  Sparkles,
} from 'lucide-react';
import type { AppPage } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import {
  analyzeIngredients,
  INGREDIENT_EDUCATIONAL_NOTICE,
  KNOWLEDGE_ENTRIES,
  type IngredientCategory,
} from '../data/ingredientKnowledge';
import { readPackageWithVisionApi } from '../services/openFoodFacts';
import { fileToCompressedBase64 } from '../utils/imageHelpers';
import { isSafeHttpUrl } from '../utils/security';
import ingredientMacroImg from '../assets/images/ingredient_botanical_macro_1796216903680.jpg';

interface IngredientLabViewProps {
  language: SupportedLanguage;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onNavigatePage: (page: AppPage) => void;
}

const CATEGORY_FILTERS: Array<'All' | IngredientCategory> = [
  'All',
  'Preservative',
  'Sweetener',
  'Emulsifier / Thickener',
  'Color',
  'Flavor Enhancer',
  'Antioxidant / Acidity',
  'Base Oil / Fat / Carbohydrate',
];

const SAMPLE_LABELS = [
  {
    name: 'Masala Wafer Chips',
    text: 'Potato, Palmolein Oil, Sugar, Acidity Regulators (INS 330, INS 296), Flavour Enhancer (INS 621, INS 635), Maltodextrin, Antioxidant (INS 319)',
  },
  {
    name: 'Fruit Yogurt Drink',
    text: 'Toned Milk, Sugar, Strawberry Pulp, Thickener (INS 440, INS 415), Acidity Regulator (330), Preservative (INS 202), Colour (INS 160a)',
  },
  {
    name: 'Zero-Sugar Cola',
    text: 'Carbonated Water, Caramel Colour (INS 150d), Acidulant (INS 338), Sweeteners (INS 951, INS 950), Preservative (INS 211), Caffeine',
  },
];

export const IngredientLabView: React.FC<IngredientLabViewProps> = ({
  language,
  isSignedIn,
  onRequireSignIn,
  onNavigatePage,
}) => {
  const [labelInput, setLabelInput] = useState(SAMPLE_LABELS[0].text);
  const [catalogQuery, setCatalogQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | IngredientCategory>('All');
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const analysis = useMemo(() => analyzeIngredients(labelInput, []), [labelInput]);

  const filteredCatalog = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    return KNOWLEDGE_ENTRIES.filter((entry) => {
      if (activeCategory !== 'All' && entry.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        entry.canonicalName.toLowerCase().includes(q) ||
        (entry.insOrENumber || '').toLowerCase().includes(q) ||
        entry.commonNames.some((n) => n.toLowerCase().includes(q)) ||
        entry.aliases.some((a) => a.includes(q)) ||
        entry.purpose.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, catalogQuery]);

  const handleLabelPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }

    setOcrLoading(true);
    setOcrError(null);
    try {
      const { base64, mimeType } = await fileToCompressedBase64(file, language);
      const extraction = await readPackageWithVisionApi(base64, mimeType, language);
      if (extraction && extraction.ingredientsText.trim()) {
        setLabelInput(extraction.ingredientsText.trim());
      } else {
        setOcrError('No clear ingredient list could be read from this image. Try zooming onto the Ingredients panel.');
      }
    } catch (err) {
      setOcrError(err instanceof Error ? err.message : 'Unable to extract ingredients from photo.');
    } finally {
      setOcrLoading(false);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header Banner with Botanical Specimen Visual */}
      <div className="fqi-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 p-6 space-y-3 flex flex-col justify-center">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#14532D] dark:text-[#34D399]">
            Additive &amp; Label Science
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F5F2]">
            Ingredient Lab &amp; INS Additive Reference
          </h1>
          <p className="text-sm text-[#526056] dark:text-[#9CAE9E] leading-relaxed max-w-2xl">
            Paste any packaged food ingredient statement or scan a nutrition label to inspect INS/E-number functions,
            evidence levels, Acceptable Daily Intake (ADI) boundaries, and regulatory sources.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigatePage('research')}
              className="min-h-[38px] px-4 py-1.5 rounded-[10px] bg-white dark:bg-[#121B16] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Safety &amp; Ripening Research</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#14532D] dark:text-[#34D399]" />
            </button>
          </div>
        </div>
        <div className="lg:col-span-4 min-h-[180px] bg-[#121B16]">
          <img
            src={ingredientMacroImg}
            alt="Botanical extracts, citrus peel, sea salt crystals, and laboratory petri dish"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Scientific Honesty Banner */}
      <div className="rounded-[12px] fqi-surface-subtle p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#14532D] dark:text-[#34D399] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-[#526056] dark:text-[#9CAE9E] leading-relaxed">
          {INGREDIENT_EDUCATIONAL_NOTICE}
        </p>
      </div>

      {/* Interactive Ingredient Statement Analyzer */}
      <div className="fqi-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#18201B] dark:text-[#F2F5F2] flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-[#14532D] dark:text-[#34D399]" />
              <span>Ingredient List Analyzer</span>
            </h2>
            <p className="text-xs text-[#526056] dark:text-[#9CAE9E] mt-0.5">
              Works locally for instant INS/E-number matching, or extract directly from a label photo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={ocrLoading}
              onClick={() => {
                if (!isSignedIn) {
                  onRequireSignIn();
                  return;
                }
                fileInputRef.current?.click();
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] bg-[#14532D] hover:bg-[#0F3F22] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {ocrLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : !isSignedIn ? (
                <Lock className="w-3.5 h-3.5" />
              ) : (
                <Camera className="w-3.5 h-3.5" />
              )}
              <span>{ocrLoading ? 'Reading Label...' : 'Scan Label Photo'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleLabelPhotoUpload}
              className="hidden"
              aria-label="Scan packaged ingredient label photo"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#526056] dark:text-[#9CAE9E] font-medium">Sample labels:</span>
          {SAMPLE_LABELS.map((sample) => (
            <button
              key={sample.name}
              type="button"
              onClick={() => setLabelInput(sample.text)}
              className={`min-h-[32px] px-2.5 py-1 rounded-[8px] border text-xs font-medium transition-colors cursor-pointer ${
                labelInput === sample.text
                  ? 'bg-[#E8F3EC] dark:bg-[#34D399]/15 border-[#14532D] dark:border-[#34D399]/50 text-[#14532D] dark:text-[#34D399]'
                  : 'bg-[#F7F8F5] dark:bg-[#0B110E] border-[#DCE2D8] dark:border-[#26352D] text-[#526056] dark:text-[#9CAE9E] hover:border-[#14532D]/40'
              }`}
            >
              {sample.name}
            </button>
          ))}
        </div>

        <div>
          <label
            htmlFor="ingredient-lab-input"
            className="block text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] mb-1.5"
          >
            Ingredients Statement
          </label>
          <textarea
            id="ingredient-lab-input"
            rows={3}
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            placeholder="e.g. Water, Sugar, Acidity Regulator (INS 330), Emulsifier (INS 322), Preservative (INS 211)..."
            className="w-full px-3.5 py-2.5 rounded-[10px] bg-[#F7F8F5] dark:bg-[#0B110E] border border-[#DCE2D8] dark:border-[#26352D] text-sm text-[#18201B] dark:text-[#F2F5F2] placeholder:text-[#526056] focus:outline-none focus:border-[#14532D] dark:focus:border-[#34D399]"
          />
        </div>

        {ocrError && (
          <p role="alert" className="text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">
            {ocrError}
          </p>
        )}

        {/* Analysis Output Summary */}
        <div className="pt-4 border-t border-[#E8EDE5] dark:border-[#1C2922] space-y-4">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums text-[#18201B] dark:text-[#F2F5F2]">
            <span>
              Parsed tokens: <strong>{analysis.totalParsedTokens}</strong>
            </span>
            <span aria-hidden="true" className="text-[#526056]">·</span>
            <span className="text-[#14532D] dark:text-[#34D399]">
              Matched additives/bases: <strong>{analysis.matched.length}</strong>
            </span>
            <span aria-hidden="true" className="text-[#526056]">·</span>
            <span>
              Knowledge coverage: <strong>{analysis.coveragePercent}%</strong>
            </span>
          </div>

          {analysis.matched.length === 0 ? (
            <div className="rounded-[12px] fqi-surface-subtle p-4 text-xs text-[#526056] dark:text-[#9CAE9E]">
              Enter comma-separated ingredients or INS/E codes above (for example, <code className="font-mono">INS 330</code>, <code className="font-mono">E322</code>, <code className="font-mono">Palm Oil</code>) to inspect regulatory context.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {analysis.matched.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[12px] fqi-surface-subtle p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2]">
                        {item.canonicalName}
                      </h3>
                      <p className="text-[11px] font-mono text-[#526056] dark:text-[#9CAE9E] mt-0.5">
                        {item.insOrENumber || 'Base Ingredient'} · {item.category}
                      </p>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-[#14532D] dark:text-[#34D399] shrink-0 mt-0.5" />
                  </div>

                  <p className="text-xs text-[#526056] dark:text-[#9CAE9E] leading-relaxed">
                    <strong className="text-[#18201B] dark:text-[#F2F5F2]">Function:</strong> {item.purpose}
                  </p>
                  <p className="text-xs text-[#526056] dark:text-[#9CAE9E] leading-relaxed">
                    <strong className="text-[#18201B] dark:text-[#F2F5F2]">Evidence &amp; Risk:</strong> {item.hazardVsRiskNote}
                  </p>

                  <div className="pt-2 border-t border-[#E8EDE5] dark:border-[#1C2922] flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#526056] dark:text-[#9CAE9E] truncate">
                      {item.confidence}
                    </span>
                    {isSafeHttpUrl(item.sourceUrl) && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#14532D] dark:text-[#34D399] hover:underline shrink-0"
                      >
                        <span>{item.sourceTitle}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {analysis.unmatchedTerms.length > 0 && (
            <div className="text-xs text-[#526056] dark:text-[#9CAE9E] pt-1">
              <span className="font-semibold text-[#18201B] dark:text-[#F2F5F2]">
                Standard whole/culinary ingredients not flagged as additives:{' '}
              </span>
              <span>{analysis.unmatchedTerms.join(' · ')}</span>
            </div>
          )}
        </div>
      </div>

      {/* Full Searchable INS / E-Number Reference Catalog */}
      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-[#18201B] dark:text-[#F2F5F2]">
              Additives &amp; Ingredient Reference Library ({filteredCatalog.length})
            </h2>
            <p className="text-xs text-[#526056] dark:text-[#9CAE9E] mt-0.5">
              Peer-reviewed consensus summaries citing FAO/WHO Codex GSFA, EFSA, FSSAI, and US FDA.
            </p>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#526056] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={catalogQuery}
              onChange={(e) => setCatalogQuery(e.target.value)}
              placeholder="Search INS 330, Aspartame, Lecithin..."
              aria-label="Search additive catalog"
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-[10px] bg-white dark:bg-[#121B16] border border-[#DCE2D8] dark:border-[#26352D] text-xs text-[#18201B] dark:text-[#F2F5F2] placeholder:text-[#526056] focus:outline-none focus:border-[#14532D] dark:focus:border-[#34D399]"
            />
          </div>
        </div>

        {/* Category Segmented Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter additives by category">
          {CATEGORY_FILTERS.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`min-h-[34px] px-3 py-1.5 rounded-[8px] text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#14532D] text-white font-semibold'
                    : 'bg-white dark:bg-[#121B16] border border-[#DCE2D8] dark:border-[#26352D] text-[#526056] dark:text-[#9CAE9E] hover:text-[#18201B] dark:hover:text-[#F2F5F2]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {filteredCatalog.length === 0 ? (
          <div className="fqi-card p-8 text-center space-y-2">
            <Sparkles className="w-6 h-6 text-[#526056] mx-auto" />
            <p className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2]">
              No additives matched your filter
            </p>
            <button
              type="button"
              onClick={() => {
                setCatalogQuery('');
                setActiveCategory('All');
              }}
              className="text-xs font-semibold text-[#14532D] dark:text-[#34D399] hover:underline cursor-pointer"
            >
              Reset search filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCatalog.map((entry) => (
              <article
                key={entry.id}
                className="fqi-card p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div>
                    <p className="text-[11px] font-mono text-[#14532D] dark:text-[#34D399]">
                      {entry.insOrENumber || 'Common Ingredient'} · {entry.category}
                    </p>
                    <h3 className="text-base font-semibold text-[#18201B] dark:text-[#F2F5F2] mt-0.5">
                      {entry.canonicalName}
                    </h3>
                  </div>

                  <p className="text-xs text-[#526056] dark:text-[#9CAE9E] leading-relaxed">
                    {entry.evidenceSummary}
                  </p>

                  <div className="pt-2 border-t border-[#E8EDE5] dark:border-[#1C2922] space-y-1 text-[11px] text-[#526056] dark:text-[#9CAE9E]">
                    <p>
                      <strong className="text-[#18201B] dark:text-[#F2F5F2]">Exposure note:</strong>{' '}
                      {entry.hazardVsRiskNote}
                    </p>
                    <p>
                      <strong className="text-[#18201B] dark:text-[#F2F5F2]">Status:</strong>{' '}
                      {entry.regulatoryStatus}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E8EDE5] dark:border-[#1C2922] flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#526056] dark:text-[#9CAE9E] truncate">
                    {entry.confidence}
                  </span>
                  {isSafeHttpUrl(entry.sourceUrl) && (
                    <a
                      href={entry.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#14532D] dark:text-[#34D399] hover:underline shrink-0"
                    >
                      <span>Reference</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
