import React, { useEffect, useRef, useState } from 'react';
import {
  Barcode,
  Camera,
  Upload,
  Search,
  Loader2,
  AlertTriangle,
  ExternalLink,
  Check,
  Plus,
  VideoOff,
  Database,
  ShieldAlert,
} from 'lucide-react';
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';
import type { OpenFoodFactsProduct, PantryItem, StorageCondition } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { V2_STRINGS } from '../i18n/v2Strings';
import { lookupOpenFoodFactsBarcode, SAMPLE_BARCODES } from '../services/openFoodFacts';
import { estimateItemWeightAndValue } from '../data/samples';
import { buildDegradationCurve } from '../services/edgeAiAnalyzer';
import { ProduceImage } from './ProduceImage';

interface BarcodeScannerPanelProps {
  language: SupportedLanguage;
  storageCondition: StorageCondition;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onSaveProductToPantry: (item: PantryItem) => void;
}

export const BarcodeScannerPanel: React.FC<BarcodeScannerPanelProps> = ({
  language,
  storageCondition,
  isSignedIn,
  onRequireSignIn,
  onSaveProductToPantry,
}) => {
  const s = V2_STRINGS[language].barcode;
  const safety = V2_STRINGS[language].safety;
  const [manualCode, setManualCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [product, setProduct] = useState<OpenFoodFactsProduct | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const [scanningCamera, setScanningCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const stopCameraScan = () => {
    try {
      controlsRef.current?.stop();
    } catch {
      // ignore stop errors
    }
    controlsRef.current = null;
    setScanningCamera(false);
  };

  useEffect(() => {
    return () => {
      stopCameraScan();
    };
  }, []);

  const performLookup = async (code: string) => {
    setErrorMsg(null);
    setSavedFlag(false);
    setLoading(true);
    try {
      const res = await lookupOpenFoodFactsBarcode(code);
      if (res.product) {
        setProduct(res.product);
        setFromCache(res.fromCache);
        setManualCode(res.product.barcode);
      } else {
        setProduct(null);
        setErrorMsg(res.errorType === 'network' ? s.apiError : s.notFound);
      }
    } finally {
      setLoading(false);
    }
  };

  const startCameraScan = async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg(s.apiError);
      return;
    }
    setScanningCamera(true);
    try {
      const reader = new BrowserMultiFormatReader();
      await new Promise((r) => setTimeout(r, 60));
      if (!videoRef.current) {
        stopCameraScan();
        return;
      }
      const controls = await reader.decodeFromConstraints(
        { video: { facingMode: 'environment' } },
        videoRef.current,
        (result) => {
          if (result) {
            const text = result.getText();
            if (text) {
              stopCameraScan();
              void performLookup(text);
            }
          }
        }
      );
      controlsRef.current = controls;
    } catch {
      stopCameraScan();
      setErrorMsg(s.decodeError);
    }
  };

  const handleBarcodeImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    stopCameraScan();
    setErrorMsg(null);
    setLoading(true);
    const objectUrl = URL.createObjectURL(file);
    try {
      const reader = new BrowserMultiFormatReader();
      const result = await reader.decodeFromImageUrl(objectUrl);
      const code = result?.getText();
      if (code) {
        await performLookup(code);
      } else {
        setErrorMsg(s.decodeError);
      }
    } catch {
      setErrorMsg(s.decodeError);
    } finally {
      URL.revokeObjectURL(objectUrl);
      setLoading(false);
    }
  };

  const handleSaveToPantry = () => {
    if (!product) return;
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    const { weightKg, valueUsd } = estimateItemWeightAndValue(product.categories);
    const nowIso = new Date().toISOString();
    const defaultExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const newItem: PantryItem = {
      id: `barcode-${product.barcode}-${Date.now()}`,
      imageUrl: product.imageUrl || '/src/assets/images/sample_fresh_avocado_1795155816625.jpg',
      scannedAt: nowIso,
      storageCondition,
      status: 'active',
      isLiveAiScan: true,
      analysisEngine: 'edge-offline',
      estimatedWeightKg: weightKg,
      estimatedValueUsd: valueUsd,
      purchaseDate: nowIso.slice(0, 10),
      expiryDate: defaultExpiry,
      quantity: 1,
      unit: product.quantity || 'pack',
      storageZone: storageCondition.includes('Countertop') ? 'pantry' : 'fridge',
      barcode: product.barcode,
      brand: product.brand,
      nutriScore: product.nutriScore,
      novaGroup: product.novaGroup ?? undefined,
      allergens: product.allergens,
      checkIns: [
        {
          timestamp: nowIso,
          freshnessScore: 90,
          note: `Barcode #${product.barcode} (${product.brand || 'Open Food Facts'})`,
        },
      ],
      diagnostic: {
        itemName: product.productName,
        category: product.categories,
        freshnessScore: 90,
        verdict: 'Peak Freshness',
        verdictAction: product.nutriScore ? `Nutri-Score ${product.nutriScore}` : 'Packaged Item',
        confidence: 95,
        visualDisclaimer: safety.expirySafetyNotice,
        shelfLifeEstimate: 'Check printed Best-Before / Use-By date on package',
        nutritionalRetention:
          product.nutriments.energyKcal100g !== undefined
            ? `${product.nutriments.energyKcal100g} kcal / 100g`
            : 'See Open Food Facts label',
        microbialRisk: 'Low',
        microbialSummary: safety.expirySafetyNotice,
        surfaceTextureScore: 90,
        surfaceTextureNote: 'Packaged barcode product — verify seal integrity before consuming.',
        browningIndexScore: 90,
        browningIndexNote: product.brand ? `Brand: ${product.brand}` : 'Verify physical packaging.',
        moistureLevelScore: 90,
        moistureLevelNote: product.allergens.length
          ? `Allergens: ${product.allergens.join(', ')}`
          : 'No allergens listed on Open Food Facts.',
        spoilageFlags: [],
        storageRecommendation:
          'Store as instructed on the package label. Refrigerate promptly after opening.',
        degradationCurve: buildDegradationCurve(90, storageCondition),
      },
    };
    onSaveProductToPantry(newItem);
    setSavedFlag(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-6 bv-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] dark:text-slate-100 flex items-center gap-2">
            <Barcode className="w-5 h-5 text-[#0D9F6E] dark:text-emerald-400" />
            <span>{s.title}</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{s.subtitle}</p>
        </div>

        {scanningCamera && (
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video border border-emerald-500/40">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            <div className="pointer-events-none absolute inset-6 border-2 border-emerald-400/80 rounded-xl" />
            <p className="absolute bottom-2 inset-x-3 text-center text-[11px] font-medium text-white bg-black/60 rounded-lg py-1 px-2">
              {s.scanningHint}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={scanningCamera ? stopCameraScan : () => void startCameraScan()}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0D9F6E] hover:bg-[#006947] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            {scanningCamera ? <VideoOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
            <span>{scanningCamera ? s.stopScan : s.startScan}</span>
          </button>

          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#1E293B] dark:text-slate-100 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#2563EB] dark:text-sky-400" />
            <span>{s.uploadBarcodePhoto}</span>
          </button>
          <input
            ref={uploadInputRef}
            type="file"
            accept="image/*"
            onChange={handleBarcodeImageUpload}
            className="hidden"
          />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (manualCode.trim()) void performLookup(manualCode);
          }}
          className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800"
        >
          <label
            htmlFor="manual-barcode-input"
            className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            {s.manualLabel}
          </label>
          <div className="flex items-center gap-2">
            <input
              id="manual-barcode-input"
              type="text"
              inputMode="numeric"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder={s.manualPlaceholder}
              className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 font-mono text-xs sm:text-sm text-[#1E293B] dark:text-slate-100 focus:outline-none focus:border-[#0D9F6E]"
            />
            <button
              type="submit"
              disabled={loading || !manualCode.trim()}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>{s.lookupBtn}</span>
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {s.sampleLabel}
          </span>
          {SAMPLE_BARCODES.map((sample) => (
            <button
              key={sample.code}
              type="button"
              onClick={() => void performLookup(sample.code)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-[#1E293B] dark:text-slate-200 cursor-pointer"
            >
              {sample.label} ({sample.code})
            </button>
          ))}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-[#E11D48] dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      <div className="lg:col-span-6 bv-card rounded-2xl p-5 sm:p-6 space-y-4">
        {!product ? (
          <div className="py-12 text-center space-y-2">
            <Database className="w-8 h-8 text-[#0D9F6E] dark:text-emerald-400 mx-auto" />
            <p className="text-sm font-semibold text-[#1E293B] dark:text-slate-100">{s.title}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {s.communitySourceNote}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-start gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                <ProduceImage
                  src={product.imageUrl}
                  alt={product.productName}
                  className="w-full h-full object-contain p-1"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    #{product.barcode}
                  </span>
                  {fromCache && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-[#006947] dark:text-emerald-300">
                      {s.cachedBadge}
                    </span>
                  )}
                  {product.nutriScore && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-sky-950/60 text-[#003EA8] dark:text-sky-300">
                      {s.nutriScore}: {product.nutriScore}
                    </span>
                  )}
                  {product.novaGroup && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-[#9A4600] dark:text-amber-300">
                      {s.novaGroup} {product.novaGroup}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-extrabold text-[#1E293B] dark:text-slate-100 truncate">
                  {product.productName}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {product.brand || '—'} {product.quantity ? `· ${product.quantity}` : ''} ·{' '}
                  {product.categories}
                </p>
              </div>
            </div>

            {product.allergens.length > 0 && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-500/35 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-200">
                <p className="font-bold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#EA7317]" />
                  <span>{s.allergensTitle}:</span>
                </p>
                <p className="mt-1 font-medium capitalize">{product.allergens.join(', ')}</p>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {s.nutritionTitle} ({s.per100g})
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-1.5">
                  {[
                    { k: s.calories, v: product.nutriments.energyKcal100g, u: 'kcal' },
                    { k: s.protein, v: product.nutriments.proteins100g, u: 'g' },
                    { k: s.carbs, v: product.nutriments.carbs100g, u: 'g' },
                    { k: s.sugars, v: product.nutriments.sugars100g, u: 'g' },
                    { k: s.fat, v: product.nutriments.fat100g, u: 'g' },
                    { k: s.salt, v: product.nutriments.salt100g, u: 'g' },
                  ].map((row) => (
                    <div
                      key={row.k}
                      className="rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-100 dark:border-slate-800 p-2"
                    >
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{row.k}</p>
                      <p className="font-mono font-bold text-[#1E293B] dark:text-slate-100 mt-0.5">
                        {row.v !== undefined ? `${row.v}${row.u}` : '—'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {product.ingredientsText && (
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    {s.ingredientsTitle}
                  </p>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {product.ingredientsText}
                  </p>
                </div>
              )}

              {product.additives.length > 0 && (
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    {s.additivesTitle}
                  </p>
                  <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    {product.additives.join(', ')}
                  </p>
                </div>
              )}

              {product.missingFields.length > 0 && (
                <p className="text-[11px] text-amber-800 dark:text-amber-300">
                  {s.missingDataNote} {product.missingFields.join(', ')}
                </p>
              )}

              <p className="text-[11px] text-slate-500 dark:text-slate-400">{s.communitySourceNote}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleSaveToPantry}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#0D9F6E] hover:bg-[#006947] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {savedFlag ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{savedFlag ? s.savedToPantry : s.saveToPantry}</span>
              </button>
              <a
                href={product.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-[#2563EB] dark:text-sky-400 inline-flex items-center gap-1.5"
              >
                <span>{s.viewOnOff}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
