import React, { useEffect, useState } from 'react';
import {
  Barcode,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Database,
  ExternalLink,
  FlaskConical,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  AppPage,
  OpenFoodFactsProduct,
  PantryItem,
  ScanHistoryEntry,
  StorageCondition,
} from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { searchProductsByName } from '../services/openFoodFacts';
import { estimateItemWeightAndValue } from '../data/samples';
import { buildDegradationCurve } from '../services/edgeAiAnalyzer';
import { analyzeIngredients } from '../data/ingredientKnowledge';
import { computePackagedQualityIndicators } from '../utils/qualityIndicators';
import { getLocalDateYmd, resolveReminderTimezone } from '../../shared/expiryReminders';
import { isSafeHttpUrl } from '../utils/security';
import { ProduceImage } from './ProduceImage';
import { IngredientLabView } from './IngredientLabView';

interface ExploreFoodsViewProps {
  language: SupportedLanguage;
  isSignedIn: boolean;
  timezone?: string;
  storageCondition: StorageCondition;
  onRequireSignIn: () => void;
  onNavigatePage: (page: AppPage) => void;
  onSaveProductToPantry: (item: PantryItem) => void;
  onRecordScanHistory?: (entry: ScanHistoryEntry) => void;
  onOpenInBarcodeScanner?: (barcode: string) => void;
}

const EXPLORE_PRESETS = [
  'Oats',
  'Nutella',
  'Paneer',
  'Dark Chocolate',
  'Peanut Butter',
  'Greek Yogurt',
  'Noodles',
  'Biscuits',
];

export const ExploreFoodsView: React.FC<ExploreFoodsViewProps> = ({
  language,
  isSignedIn,
  timezone,
  storageCondition,
  onRequireSignIn,
  onNavigatePage,
  onSaveProductToPantry,
  onRecordScanHistory,
  onOpenInBarcodeScanner,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'search' | 'additives'>('search');
  const [query, setQuery] = useState('Oats');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [results, setResults] = useState<OpenFoodFactsProduct[]>([]);
  const [selected, setSelected] = useState<OpenFoodFactsProduct | null>(null);
  const [savedCode, setSavedCode] = useState<string | null>(null);
  const [copiedFssai, setCopiedFssai] = useState(false);

  const resolvedTz = resolveReminderTimezone(timezone);

  const runSearch = async (termOverride?: string) => {
    const q = (termOverride ?? query).trim();
    if (termOverride !== undefined) {
      setQuery(termOverride);
    }
    if (q.length < 2) {
      setErrorMsg('Please enter at least 2 characters to search foods.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setSavedCode(null);
    try {
      const res = await searchProductsByName(q);
      setResults(res.results);
      if (res.results.length > 0) {
        setSelected((prev) =>
          prev && res.results.some((r) => r.barcode === prev.barcode)
            ? prev
            : res.results[0]
        );
      } else {
        setSelected(null);
        setErrorMsg(
          res.sourceError ||
            'No matching products found across open food catalogs. Try another brand or food name.'
        );
      }
    } catch {
      setErrorMsg('Could not reach Open Food Facts or USDA search right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runSearch('Oats');
  }, []);

  const handleSaveSelectedToPantry = (product: OpenFoodFactsProduct) => {
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    const nowIso = new Date().toISOString();
    const { weightKg, valueUsd } = estimateItemWeightAndValue(product.categories);
    const item: PantryItem = {
      id: `explore-${product.barcode}-${Date.now()}`,
      imageUrl: product.imageUrl || '/src/assets/images/sample_fresh_avocado_1795155816625.jpg',
      scannedAt: nowIso,
      storageCondition,
      status: 'active',
      isLiveAiScan: true,
      analysisEngine: 'edge-offline',
      estimatedWeightKg: weightKg,
      estimatedValueUsd: valueUsd,
      purchaseDate: getLocalDateYmd(resolvedTz),
      quantity: 1,
      unit: product.quantity || 'pack',
      storageZone: storageCondition.includes('Countertop') ? 'pantry' : 'fridge',
      barcode: product.barcode,
      brand: product.brand || product.manufacturer,
      nutriScore: product.nutriScore,
      novaGroup: product.novaGroup ?? undefined,
      allergens: product.allergens,
      checkIns: [
        {
          timestamp: nowIso,
          freshnessScore: 90,
          note: `Added from Explore Foods (#${product.barcode})`,
        },
      ],
      diagnostic: {
        itemName: product.productName,
        category: product.categories || 'Packaged Food',
        freshnessScore: 90,
        verdict: 'Peak Freshness',
        verdictAction: product.nutriScore ? `Nutri-Score ${product.nutriScore}` : 'Packaged Item',
        confidence: 95,
        shelfLifeEstimate: 'Check printed Best-Before / Use-By date on package',
        nutritionalRetention:
          product.nutriments.energyKcal100g !== undefined
            ? `${product.nutriments.energyKcal100g} kcal / 100g`
            : 'See physical nutrition label',
        microbialRisk: 'Low',
        microbialSummary: 'Verify physical package seal and expiry date before eating.',
        surfaceTextureScore: 90,
        surfaceTextureNote: 'Catalog entry — verify physical packaging condition.',
        browningIndexScore: 90,
        browningIndexNote: product.brand ? `Brand: ${product.brand}` : 'Open food catalog item.',
        moistureLevelScore: 90,
        moistureLevelNote: product.allergens.length
          ? `Allergens: ${product.allergens.join(', ')}`
          : 'Check label for allergen disclosures.',
        spoilageFlags: [],
        storageRecommendation: 'Follow storage instructions on the package label.',
        degradationCurve: buildDegradationCurve(90, storageCondition),
      },
    };
    onSaveProductToPantry(item);
    onRecordScanHistory?.({
      id: `hist-explore-${Date.now()}`,
      itemName: product.productName,
      category: product.categories || 'Packaged Food',
      scanType: 'barcode',
      engineUsed: product.dataSource || 'explore-search',
      scannedAt: nowIso,
    });
    setSavedCode(product.barcode);
  };

  const handleCopyFssai = async (licenseNumber: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(licenseNumber);
        setCopiedFssai(true);
        setTimeout(() => setCopiedFssai(false), 2200);
      }
    } catch {
      // Clipboard unavailable
    }
  };

  const selectedIngredients = selected
    ? analyzeIngredients(selected.ingredientsText, selected.additives)
    : null;
  const selectedIndicators = selected
    ? computePackagedQualityIndicators(selected, selectedIngredients || undefined)
    : null;

  return (
    <div className="space-y-6">
      {/* Sub-navigation between Catalog Search & Ingredient/Additive Lab */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="fqi-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 bg-gradient-to-br from-white via-[#FAF9F5] to-[#ECFDF5]/60 dark:from-[#111C17] dark:via-[#111C17] dark:to-[#16261E]/70">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>Multi-Registry Food Explorer</span>
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F7F4]">
              Explore Foods, Ingredients &amp; Nutrition
            </h1>
            <p className="text-xs sm:text-sm text-[#526056] dark:text-[#9EB3A6] leading-relaxed">
              Search real packaged foods by product or brand name across Open Food Facts India, Open Food Facts Global, and USDA FoodData Central—or decode any ingredient panel in the Additive Lab.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#ECFDF5] dark:bg-[#16261E] border border-[#D1FAE5] dark:border-[#22352C] self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveSubTab('search')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeSubTab === 'search'
                  ? 'bg-white dark:bg-[#111C17] text-[#047857] dark:text-[#34D399] shadow-xs'
                  : 'text-[#526056] dark:text-[#9EB3A6]'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search Foods by Name</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('additives')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeSubTab === 'additives'
                  ? 'bg-white dark:bg-[#111C17] text-[#047857] dark:text-[#34D399] shadow-xs'
                  : 'text-[#526056] dark:text-[#9EB3A6]'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Ingredient &amp; Additive Lab</span>
            </button>
          </div>
        </div>
      </section>

      {activeSubTab === 'additives' ? (
        <IngredientLabView
          language={language}
          isSignedIn={isSignedIn}
          onRequireSignIn={onRequireSignIn}
          onNavigatePage={onNavigatePage}
        />
      ) : (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 space-y-6">
          {/* Search Bar & Presets */}
          <div className="fqi-card p-5 sm:p-6 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runSearch();
              }}
              className="flex flex-wrap sm:flex-nowrap items-center gap-2.5"
            >
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#526056] dark:text-[#9EB3A6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter product or brand name (e.g., Quaker Oats, Nutella, Amul Paneer)..."
                  aria-label="Search packaged foods by product name"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-[#FAF9F5] dark:bg-[#0B120F] border border-[#DCE7E0] dark:border-[#22352C] text-sm text-[#18201B] dark:text-[#F2F7F4] focus:outline-none focus:border-[#059669] dark:focus:border-[#34D399]"
                />
              </div>
              <button
                type="submit"
                disabled={loading || query.trim().length < 2}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#FEF3C7]" />}
                <span>Search Foods</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#526056] dark:text-[#9EB3A6]">
                Popular searches:
              </span>
              {EXPLORE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => void runSearch(preset)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    query.toLowerCase() === preset.toLowerCase()
                      ? 'bg-[#059669] text-white border-[#059669]'
                      : 'bg-[#ECFDF5] dark:bg-[#16261E] border-[#D1FAE5] dark:border-[#22352C] text-[#047857] dark:text-[#34D399] hover:bg-[#D1FAE5]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs font-medium text-[#B45309] dark:text-amber-300">
                {errorMsg}
              </p>
            )}
          </div>

          {/* Results List + Selected Food Detail */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 fqi-card p-4 space-y-2.5">
              <div className="flex items-center justify-between px-1 pb-2 border-b border-[#E7F0EA] dark:border-[#192921]">
                <span className="text-xs font-semibold text-[#18201B] dark:text-[#F2F7F4] inline-flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
                  <span>Catalog Matches ({results.length})</span>
                </span>
                <span className="text-[11px] text-[#526056] dark:text-[#9EB3A6]">
                  OFF India · Global · USDA
                </span>
              </div>

              {loading && results.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#526056] dark:text-[#9EB3A6] flex flex-col items-center gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-[#059669]" />
                  <span>Searching open food registries...</span>
                </div>
              ) : results.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#526056] dark:text-[#9EB3A6]">
                  Enter a product or brand name above to explore real packaged foods.
                </div>
              ) : (
                <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                  {results.map((item) => {
                    const isSelected = selected?.barcode === item.barcode;
                    return (
                      <button
                        key={`${item.barcode}-${item.productName}`}
                        type="button"
                        onClick={() => {
                          setSelected(item);
                          setSavedCode(null);
                        }}
                        className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-[#ECFDF5] dark:bg-[#10B981]/15 border-[#059669] dark:border-[#34D399]'
                            : 'bg-[#FAF9F5] dark:bg-[#0B120F] border-[#DCE7E0] dark:border-[#22352C] hover:border-[#059669]/50'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-lg bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] overflow-hidden shrink-0">
                          <ProduceImage
                            src={item.imageUrl}
                            alt={item.productName}
                            className="w-full h-full object-contain p-0.5"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-bold text-[#18201B] dark:text-[#F2F7F4] truncate">
                            {item.productName}
                          </p>
                          <p className="text-[11px] text-[#526056] dark:text-[#9EB3A6] truncate">
                            {item.brand || item.dataSource} · #{item.barcode}
                          </p>
                        </div>
                        {item.nutriScore && (
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] text-[#047857] dark:text-[#34D399] shrink-0">
                            {item.nutriScore}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 fqi-card p-5 sm:p-6 space-y-5">
              {!selected ? (
                <div className="py-16 text-center space-y-2">
                  <Compass className="w-8 h-8 text-[#059669] dark:text-[#34D399] mx-auto" />
                  <p className="font-serif text-lg font-semibold text-[#18201B] dark:text-[#F2F7F4]">
                    Select a food item to inspect
                  </p>
                  <p className="text-xs text-[#526056] dark:text-[#9EB3A6]">
                    Inspect nutrition per 100g, allergens, INS additives, and FSSAI details.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 fqi-celebrate-in">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4 pb-4 border-b border-[#E7F0EA] dark:border-[#192921]">
                    <div className="w-24 h-24 rounded-xl bg-[#FAF9F5] dark:bg-[#0B120F] border border-[#DCE7E0] dark:border-[#22352C] overflow-hidden shrink-0">
                      <ProduceImage
                        src={selected.imageUrl}
                        alt={selected.productName}
                        className="w-full h-full object-contain p-1"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[#ECFDF5] dark:bg-[#16261E] text-[#047857] dark:text-[#34D399]">
                          #{selected.barcode}
                        </span>
                        {selected.dataSource && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#FAF9F5] dark:bg-[#0B120F] border border-[#DCE7E0] dark:border-[#22352C] text-[#526056] dark:text-[#9EB3A6]">
                            {selected.dataSource}
                          </span>
                        )}
                        {selected.nutriScore && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#ECFDF5] dark:bg-[#10B981]/20 text-[#047857] dark:text-[#34D399]">
                            Nutri-Score {selected.nutriScore}
                          </span>
                        )}
                        {selected.novaGroup && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#FEF3C7] dark:bg-[#F59E0B]/20 text-[#B45309] dark:text-[#FBBF24]">
                            NOVA {selected.novaGroup}
                          </span>
                        )}
                      </div>
                      <h2 className="font-serif text-xl font-bold text-[#18201B] dark:text-[#F2F7F4]">
                        {selected.productName}
                      </h2>
                      <p className="text-xs text-[#526056] dark:text-[#9EB3A6]">
                        {selected.brand || 'Brand unlisted'} {selected.quantity ? `· ${selected.quantity}` : ''} · {selected.categories}
                      </p>
                    </div>
                  </div>

                  {/* Nutrition Grid */}
                  <div className="space-y-1.5">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#526056] dark:text-[#9EB3A6]">
                      Nutrition Facts (per 100g)
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {[
                        { label: 'Energy', val: selected.nutriments.energyKcal100g, unit: 'kcal' },
                        { label: 'Protein', val: selected.nutriments.proteins100g, unit: 'g' },
                        { label: 'Carbs', val: selected.nutriments.carbs100g, unit: 'g' },
                        { label: 'Sugars', val: selected.nutriments.sugars100g, unit: 'g' },
                        { label: 'Fat', val: selected.nutriments.fat100g, unit: 'g' },
                        { label: 'Salt', val: selected.nutriments.salt100g, unit: 'g' },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="rounded-xl bg-[#FAF9F5] dark:bg-[#0B120F] border border-[#DCE7E0] dark:border-[#22352C] p-2.5"
                        >
                          <p className="text-[10px] text-[#526056] dark:text-[#9EB3A6]">{row.label}</p>
                          <p className="font-mono text-xs font-bold text-[#18201B] dark:text-[#F2F7F4] mt-0.5 tabular-nums">
                            {row.val !== undefined ? `${row.val}${row.unit}` : '—'}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Allergens */}
                  {selected.allergens.length > 0 && (
                    <div className="rounded-xl bg-[#FEF3C7]/70 dark:bg-amber-950/40 border border-[#FCD34D]/70 dark:border-amber-500/35 px-3.5 py-2.5 text-xs text-[#78350F] dark:text-amber-200 flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Disclosed Allergens: </span>
                        <span className="capitalize">{selected.allergens.join(', ')}</span>
                      </div>
                    </div>
                  )}

                  {/* Ingredients & Matched Additives */}
                  {selected.ingredientsText && (
                    <div className="rounded-xl bg-[#FAF9F5] dark:bg-[#0B120F] border border-[#DCE7E0] dark:border-[#22352C] p-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#18201B] dark:text-[#F2F7F4] inline-flex items-center gap-1.5">
                          <FlaskConical className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
                          <span>Ingredients &amp; Additive Signals</span>
                        </span>
                        {selectedIngredients && (
                          <span className="font-mono text-[10px] font-semibold text-[#047857] dark:text-[#34D399]">
                            {selectedIngredients.matched.length} additives matched
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#526056] dark:text-[#9EB3A6] leading-relaxed">
                        {selected.ingredientsText}
                      </p>
                      {selectedIngredients && selectedIngredients.matched.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {selectedIngredients.matched.slice(0, 8).map((entry) => (
                            <span
                              key={entry.id}
                              className="text-[11px] font-medium px-2 py-0.5 rounded-lg bg-[#ECFDF5] dark:bg-[#16261E] border border-[#D1FAE5] dark:border-[#22352C] text-[#047857] dark:text-[#34D399]"
                            >
                              {entry.canonicalName}
                              {entry.insOrENumber ? ` (${entry.insOrENumber})` : ''}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* FSSAI & FoSCoS Verification Assistant if available */}
                  {selected.fssaiInfo && (
                    <div className="rounded-xl bg-[#FEF3C7]/60 dark:bg-amber-950/35 border border-[#FCD34D]/60 dark:border-amber-500/35 p-3.5 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#B45309] dark:text-[#FBBF24] inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <span>FSSAI &amp; FoSCoS Verification Helper</span>
                        </span>
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-white dark:bg-[#111C17] border border-[#FCD34D]">
                          #{selected.fssaiInfo.licenseNumber}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#78350F] dark:text-amber-200">
                        {selected.fssaiInfo.licenseType} · {selected.fssaiInfo.stateName} · Reg. Year {selected.fssaiInfo.registrationYear} (Preliminary format check — confirm active status on FoSCoS).
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyFssai(selected.fssaiInfo!.licenseNumber)}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] text-[11px] font-semibold text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedFssai ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedFssai ? 'Copied 14-Digit No.' : 'Copy 14-Digit No.'}</span>
                        </button>
                        {isSafeHttpUrl(selected.fssaiInfo.foscosVerifyUrl) && (
                          <a
                            href={selected.fssaiInfo.foscosVerifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[34px] px-3 py-1 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-semibold inline-flex items-center gap-1.5"
                          >
                            <span>Open Official FoSCoS Portal</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {selectedIndicators && (
                    <div className="rounded-xl bg-[#ECFDF5]/60 dark:bg-[#16261E]/60 border border-[#D1FAE5] dark:border-[#22352C] p-3 text-[11px] text-[#526056] dark:text-[#9EB3A6] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0" />
                      <span>{selectedIndicators.screeningNotice}</span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#E7F0EA] dark:border-[#192921]">
                    <button
                      type="button"
                      onClick={() => handleSaveSelectedToPantry(selected)}
                      className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      {savedCode === selected.barcode ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                      <span>{savedCode === selected.barcode ? 'Saved to Pantry' : 'Add to Smart Pantry'}</span>
                    </button>

                    {onOpenInBarcodeScanner && (
                      <button
                        type="button"
                        onClick={() => onOpenInBarcodeScanner(selected.barcode)}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-[#ECFDF5] dark:bg-[#16261E] hover:bg-[#D1FAE5] text-xs font-semibold text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Barcode className="w-3.5 h-3.5" />
                        <span>Open in Scanner</span>
                      </button>
                    )}

                    {isSafeHttpUrl(selected.sourceUrl) && (
                      <a
                        href={selected.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#DCE7E0] dark:border-[#22352C] bg-white dark:bg-[#111C17] text-xs font-semibold text-[#18201B] dark:text-[#F2F7F4] inline-flex items-center gap-1.5"
                      >
                        <span>Source Record</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
