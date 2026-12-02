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
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#087F5B] dark:text-emerald-400">
            Additive &amp; Label Science
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
            Ingredient Lab &amp; INS Additive Reference
          </h1>
          <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
            Paste any packaged food ingredient statement or scan a nutrition label to inspect INS/E-number functions,
            evidence levels, Acceptable Daily Intake (ADI) boundaries, and regulatory sources.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigatePage('research')}
          className="self-start md:self-auto min-h-[40px] px-4 py-2 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-[#087F5B] text-xs font-semibold text-[#0F172A] dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Safety &amp; Ripening Research</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#087F5B] dark:text-emerald-400" />
        </button>
      </div>

      {/* Scientific Honesty Banner (zero border-l-4, crisp 1px hairline) */}
      <div className="rounded-xl bg-slate-100/80 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-[#334155] dark:text-slate-300 leading-relaxed">
          {INGREDIENT_EDUCATIONAL_NOTICE}
        </p>
      </div>

      {/* Interactive Ingredient Statement Analyzer */}
      <div className="bv-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-[#087F5B] dark:text-emerald-400" />
              <span>Ingredient List Analyzer</span>
            </h2>
            <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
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
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#087F5B] hover:bg-[#066346] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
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
          <span className="text-slate-500 dark:text-slate-400 font-medium">Sample labels:</span>
          {SAMPLE_LABELS.map((sample) => (
            <button
              key={sample.name}
              type="button"
              onClick={() => setLabelInput(sample.text)}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                labelInput === sample.text
                  ? 'bg-[#087F5B]/10 dark:bg-emerald-500/15 border-[#087F5B] dark:border-emerald-400/50 text-[#066346] dark:text-emerald-300'
                  : 'bg-slate-50 dark:bg-[#07090E] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              {sample.name}
            </button>
          ))}
        </div>

        <div>
          <label
            htmlFor="ingredient-lab-input"
            className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
          >
            Ingredients Statement
          </label>
          <textarea
            id="ingredient-lab-input"
            rows={3}
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            placeholder="e.g. Water, Sugar, Acidity Regulator (INS 330), Emulsifier (INS 322), Preservative (INS 211)..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#07090E] border border-slate-200 dark:border-slate-700 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#087F5B]"
          />
        </div>

        {ocrError && (
          <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
            {ocrError}
          </p>
        )}

        {/* Analysis Output Summary */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-[#0F172A] dark:text-slate-200">
              <span>
                Parsed tokens: <strong>{analysis.totalParsedTokens}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="text-[#087F5B] dark:text-emerald-400">
                Matched additives/bases: <strong>{analysis.matched.length}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span>
                Knowledge coverage: <strong>{analysis.coveragePercent}%</strong>
              </span>
            </div>
          </div>

          {analysis.matched.length === 0 ? (
            <div className="rounded-xl bg-slate-50 dark:bg-[#07090E] border border-slate-200 dark:border-slate-800 p-4 text-xs text-slate-600 dark:text-slate-400">
              Enter comma-separated ingredients or INS/E codes above (for example, <code className="font-mono">INS 330</code>, <code className="font-mono">E322</code>, <code className="font-mono">Palm Oil</code>) to inspect regulatory context.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {analysis.matched.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-slate-50 dark:bg-[#07090E] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                        {item.canonicalName}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.insOrENumber || 'Base Ingredient'} · {item.category}
                      </p>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
                  </div>

                  <p className="text-xs text-[#334155] dark:text-slate-300 leading-relaxed">
                    <strong className="text-[#0F172A] dark:text-white">Function:</strong> {item.purpose}
                  </p>
                  <p className="text-xs text-[#334155] dark:text-slate-300 leading-relaxed">
                    <strong className="text-[#0F172A] dark:text-white">Evidence &amp; Risk:</strong> {item.hazardVsRiskNote}
                  </p>

                  <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      {item.confidence}
                    </span>
                    {isSafeHttpUrl(item.sourceUrl) && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#2563EB] dark:text-sky-400 hover:underline shrink-0"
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
            <div className="text-xs text-slate-600 dark:text-slate-400 pt-1">
              <span className="font-semibold text-[#0F172A] dark:text-slate-200">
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
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
              Additives &amp; Ingredient Reference Library ({filteredCatalog.length})
            </h2>
            <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
              Peer-reviewed consensus summaries citing FAO/WHO Codex GSFA, EFSA, FSSAI, and US FDA.
            </p>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={catalogQuery}
              onChange={(e) => setCatalogQuery(e.target.value)}
              placeholder="Search INS 330, Aspartame, Lecithin..."
              aria-label="Search additive catalog"
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-xs text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#087F5B]"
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
                className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#087F5B] text-white font-semibold'
                    : 'bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {filteredCatalog.length === 0 ? (
          <div className="bv-card rounded-2xl p-8 text-center space-y-2">
            <Sparkles className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
              No additives matched your filter
            </p>
            <button
              type="button"
              onClick={() => {
                setCatalogQuery('');
                setActiveCategory('All');
              }}
              className="text-xs font-semibold text-[#087F5B] dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Reset search filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCatalog.map((entry) => (
              <article
                key={entry.id}
                className="bv-card rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div>
                    <p className="text-[11px] font-mono text-[#087F5B] dark:text-emerald-400">
                      {entry.insOrENumber || 'Common Ingredient'} · {entry.category}
                    </p>
                    <h3 className="text-base font-bold text-[#0F172A] dark:text-white mt-0.5">
                      {entry.canonicalName}
                    </h3>
                  </div>

                  <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                    {entry.evidenceSummary}
                  </p>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                    <p>
                      <strong className="text-[#0F172A] dark:text-slate-200">Exposure note:</strong>{' '}
                      {entry.hazardVsRiskNote}
                    </p>
                    <p>
                      <strong className="text-[#0F172A] dark:text-slate-200">Status:</strong>{' '}
                      {entry.regulatoryStatus}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400 truncate">
                    {entry.confidence}
                  </span>
                  {isSafeHttpUrl(entry.sourceUrl) && (
                    <a
                      href={entry.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#2563EB] dark:text-sky-400 hover:underline shrink-0"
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
