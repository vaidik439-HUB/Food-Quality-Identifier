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
  Flashlight,
} from 'lucide-react';
import type { OpenFoodFactsProduct, PantryItem, StorageCondition } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { V2_STRINGS } from '../i18n/v2Strings';
import { lookupOpenFoodFactsBarcode, SAMPLE_BARCODES } from '../services/openFoodFacts';
import { estimateItemWeightAndValue } from '../data/samples';
import { buildDegradationCurve } from '../services/edgeAiAnalyzer';
import { ProduceImage } from './ProduceImage';
import {
  decodeBarcodeFromFile,
  startLiveBarcodeScan,
  type LiveBarcodeSession,
} from '../utils/barcodeDecoder';

interface BarcodeScannerPanelProps {
  language: SupportedLanguage;
  storageCondition: StorageCondition;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onSaveProductToPantry: (item: PantryItem) => void;
  initialBarcode?: string | null;
  onConsumeInitialBarcode?: () => void;
}

export const BarcodeScannerPanel: React.FC<BarcodeScannerPanelProps> = ({
  language,
  storageCondition,
  isSignedIn,
  onRequireSignIn,
  onSaveProductToPantry,
  initialBarcode = null,
  onConsumeInitialBarcode,
}) => {
  const s = V2_STRINGS[language].barcode;
  const safety = V2_STRINGS[language].safety;
  const [manualCode, setManualCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [product, setProduct] = useState<OpenFoodFactsProduct | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  // Quick-save form when a barcode IS scanned cleanly, even if public databases don't list that local item yet
  const [unlistedBarcode, setUnlistedBarcode] = useState<string | null>(null);
  const [quickName, setQuickName] = useState('');
  const [quickBrand, setQuickBrand] = useState('');
  const [quickExpiry, setQuickExpiry] = useState(() =>
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [quickSavedFlag, setQuickSavedFlag] = useState(false);

  const [scanningCamera, setScanningCamera] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const sessionRef = useRef<LiveBarcodeSession | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const stopCameraScan = () => {
    try {
      sessionRef.current?.stop();
    } catch {
      // ignore stop errors
    }
    sessionRef.current = null;
    setHasTorch(false);
    setTorchOn(false);
    setScanningCamera(false);
  };

  useEffect(() => {
    return () => {
      stopCameraScan();
    };
  }, []);

  useEffect(() => {
    if (initialBarcode) {
      setManualCode(initialBarcode);
      void performLookup(initialBarcode);
      onConsumeInitialBarcode?.();
    }
  }, [initialBarcode]);

  const performLookup = async (code: string) => {
    setErrorMsg(null);
    setSavedFlag(false);
    setQuickSavedFlag(false);
    setUnlistedBarcode(null);
    setLoading(true);
    try {
      const res = await lookupOpenFoodFactsBarcode(code);
      if (res.searchedBarcode) {
        setManualCode(res.searchedBarcode);
      }
      if (res.product) {
        setProduct(res.product);
        setFromCache(res.fromCache);
        setManualCode(res.product.barcode);
      } else {
        setProduct(null);
        if (res.errorType === 'invalid') {
          setErrorMsg(s.decodeError);
        } else {
          setUnlistedBarcode(res.searchedBarcode || code.replace(/[^0-9]/g, ''));
          setQuickName('');
          setQuickBrand('');
          setErrorMsg(res.errorType === 'network' ? s.apiError : s.notFound);
        }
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
      await new Promise((r) => setTimeout(r, 80));
      if (!videoRef.current) {
        stopCameraScan();
        return;
      }
      const session = await startLiveBarcodeScan(videoRef.current, (detectedCode) => {
        sessionRef.current = null;
        setHasTorch(false);
        setTorchOn(false);
        setScanningCamera(false);
        void performLookup(detectedCode);
      });
      sessionRef.current = session;
      setHasTorch(session.hasTorch);
    } catch {
      stopCameraScan();
      setErrorMsg(s.decodeError);
    }
  };

  const handleToggleTorch = async () => {
    if (!sessionRef.current) return;
    const nextState = await sessionRef.current.toggleTorch();
    setTorchOn(nextState);
  };

  const handleBarcodeImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    stopCameraScan();
    setErrorMsg(null);
    setLoading(true);
    try {
      const code = await decodeBarcodeFromFile(file);
      if (code) {
        await performLookup(code);
      } else {
        setErrorMsg(s.decodeError);
      }
    } catch {
      setErrorMsg(s.decodeError);
    } finally {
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
          note: `Barcode #${product.barcode} (${product.brand || product.dataSource || 'Open Food Facts'})`,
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
            : 'See product package nutrition label',
        microbialRisk: 'Low',
        microbialSummary: safety.expirySafetyNotice,
        surfaceTextureScore: 90,
        surfaceTextureNote: 'Packaged barcode product — verify seal integrity before consuming.',
        browningIndexScore: 90,
        browningIndexNote: product.brand ? `Brand: ${product.brand}` : 'Verify physical packaging.',
        moistureLevelScore: 90,
        moistureLevelNote: product.allergens.length
          ? `Allergens: ${product.allergens.join(', ')}`
          : 'Check physical package label for allergen warnings.',
        spoilageFlags: [],
        storageRecommendation:
          'Store as instructed on the package label. Refrigerate promptly after opening.',
        degradationCurve: buildDegradationCurve(90, storageCondition),
      },
    };
    onSaveProductToPantry(newItem);
    setSavedFlag(true);
  };

  const handleQuickSaveUnlisted = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlistedBarcode || !quickName.trim()) return;
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }

    const nowIso = new Date().toISOString();
    const { weightKg, valueUsd } = estimateItemWeightAndValue('Packaged Food');
    const customItem: PantryItem = {
      id: `barcode-${unlistedBarcode}-${Date.now()}`,
      imageUrl: '/src/assets/images/sample_fresh_avocado_1795155816625.jpg',
      scannedAt: nowIso,
      storageCondition,
      status: 'active',
      isLiveAiScan: true,
      analysisEngine: 'edge-offline',
      estimatedWeightKg: weightKg,
      estimatedValueUsd: valueUsd,
      purchaseDate: nowIso.slice(0, 10),
      expiryDate: quickExpiry || undefined,
      quantity: 1,
      unit: 'pack',
      storageZone: storageCondition.includes('Countertop') ? 'pantry' : 'fridge',
      barcode: unlistedBarcode,
      brand: quickBrand.trim() || undefined,
      checkIns: [
        {
          timestamp: nowIso,
          freshnessScore: 90,
          note: `Barcode #${unlistedBarcode} added manually`,
        },
      ],
      diagnostic: {
        itemName: quickName.trim(),
        category: 'Packaged Food',
        freshnessScore: 90,
        verdict: 'Peak Freshness',
        verdictAction: 'Packaged Item',
        confidence: 90,
        visualDisclaimer: safety.expirySafetyNotice,
        shelfLifeEstimate: quickExpiry ? `Best before ${quickExpiry}` : 'Check package date',
        nutritionalRetention: 'See physical package label',
        microbialRisk: 'Low',
        microbialSummary: safety.expirySafetyNotice,
        surfaceTextureScore: 90,
        surfaceTextureNote: 'Verify seal and package integrity before use.',
        browningIndexScore: 90,
        browningIndexNote: quickBrand.trim() ? `Brand: ${quickBrand.trim()}` : `Barcode #${unlistedBarcode}`,
        moistureLevelScore: 90,
        moistureLevelNote: 'Check physical package for allergens & ingredients.',
        spoilageFlags: [],
        storageRecommendation: 'Follow storage directions on the package.',
        degradationCurve: buildDegradationCurve(90, storageCondition),
      },
    };

    onSaveProductToPantry(customItem);
    setQuickSavedFlag(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-6 bv-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] dark:text-slate-100 flex items-center gap-2">
            <Barcode className="w-5 h-5 text-[#087F5B] dark:text-emerald-400" />
            <span>{s.title}</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{s.subtitle}</p>
        </div>

        {scanningCamera && (
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video border border-emerald-500/40">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            <div className="pointer-events-none absolute inset-6 border-2 border-emerald-400/80 rounded-xl" />
            <div className="pointer-events-none absolute left-8 right-8 top-1/2 h-0.5 bg-emerald-400/80 shadow-[0_0_8px_#34D399]" />
            {hasTorch && (
              <button
                type="button"
                onClick={() => void handleToggleTorch()}
                className={`absolute top-3 right-3 min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  torchOn
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-black/65 text-white hover:bg-black/80'
                }`}
              >
                <Flashlight className="w-3.5 h-3.5" />
                <span>{torchOn ? s.torchOffBtn : s.torchOnBtn}</span>
              </button>
            )}
            <p className="absolute bottom-2 inset-x-3 text-center text-[11px] font-medium text-white bg-black/60 rounded-lg py-1 px-2">
              {s.scanningHint}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={scanningCamera ? stopCameraScan : () => void startCameraScan()}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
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
              className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 font-mono text-xs sm:text-sm text-[#1E293B] dark:text-slate-100 focus:outline-none focus:border-[#087F5B]"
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
        {unlistedBarcode && !product ? (
          <form onSubmit={handleQuickSaveUnlisted} className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-[#066346] dark:text-emerald-300">
                  #{unlistedBarcode}
                </span>
                <h3 className="text-base font-bold text-[#1E293B] dark:text-slate-100 mt-1.5">
                  {s.quickAddTitle}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {s.quickAddHint}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block sm:col-span-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {s.quickAddNameLabel}
                <input
                  type="text"
                  required
                  value={quickName}
                  onChange={(e) => setQuickName(e.target.value)}
                  placeholder="e.g. Masala Oats 500g"
                  className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1E293B] dark:text-slate-100 focus:outline-none focus:border-[#087F5B]"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {s.quickAddBrandLabel}
                <input
                  type="text"
                  value={quickBrand}
                  onChange={(e) => setQuickBrand(e.target.value)}
                  className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1E293B] dark:text-slate-100 focus:outline-none focus:border-[#087F5B]"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {s.quickAddExpiryLabel}
                <input
                  type="date"
                  value={quickExpiry}
                  onChange={(e) => setQuickExpiry(e.target.value)}
                  className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1E293B] dark:text-slate-100 focus:outline-none focus:border-[#087F5B]"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={!quickName.trim()}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {quickSavedFlag ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{quickSavedFlag ? s.savedToPantry : s.quickAddBtn}</span>
            </button>
          </form>
        ) : !product ? (
          <div className="py-12 text-center space-y-2">
            <Database className="w-8 h-8 text-[#087F5B] dark:text-emerald-400 mx-auto" />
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
                  {product.dataSource && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {product.dataSource}
                    </span>
                  )}
                  {fromCache && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-[#066346] dark:text-emerald-300">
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
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
