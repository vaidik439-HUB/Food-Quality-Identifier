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
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Building2,
  Globe,
  ChevronDown,
  ChevronUp,
  Clock,
  FlaskConical,
  Gauge,
  Info,
  Copy,
  CheckCircle2,
} from 'lucide-react';
import type {
  FoodDateType,
  FssaiLicenseInfo,
  Gs1Metadata,
  OpenFoodFactsProduct,
  PantryItem,
  ScanHistoryEntry,
  StorageCondition,
} from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { V2_STRINGS } from '../i18n/v2Strings';
import { APP20_STRINGS } from '../i18n/app20Strings';
import {
  lookupOpenFoodFactsBarcode,
  readPackageWithVisionApi,
  SAMPLE_BARCODES,
  searchProductsByName,
  type VisionBarcodeExtraction,
} from '../services/openFoodFacts';
import { estimateItemWeightAndValue } from '../data/samples';
import { buildDegradationCurve } from '../services/edgeAiAnalyzer';
import { ProduceImage } from './ProduceImage';
import {
  decodeBarcodeDetailsFromFile,
  extractBarcodeCandidate,
  startLiveBarcodeScan,
  type DecodedBarcodeInspection,
  type LiveBarcodeSession,
} from '../utils/barcodeDecoder';
import { fileToCompressedBase64 } from '../utils/imageHelpers';
import { parseFssaiLicense } from '../../shared/backendCore';
import { getLocalDateYmd, resolveReminderTimezone } from '../../shared/expiryReminders';
import { isSafeHttpUrl } from '../utils/security';
import { analyzeIngredients } from '../data/ingredientKnowledge';
import { computePackagedQualityIndicators } from '../utils/qualityIndicators';

interface BarcodeScannerPanelProps {
  language: SupportedLanguage;
  storageCondition: StorageCondition;
  isSignedIn: boolean;
  isCloudSignedIn?: boolean;
  timezone?: string;
  onRequireSignIn: () => void;
  onSaveProductToPantry: (item: PantryItem) => void;
  onRecordScanHistory?: (entry: ScanHistoryEntry) => void;
  initialBarcode?: string | null;
  onConsumeInitialBarcode?: () => void;
}

export const BarcodeScannerPanel: React.FC<BarcodeScannerPanelProps> = ({
  language,
  storageCondition,
  isSignedIn,
  isCloudSignedIn = false,
  timezone,
  onRequireSignIn,
  onSaveProductToPantry,
  onRecordScanHistory,
  initialBarcode = null,
  onConsumeInitialBarcode,
}) => {
  const resolvedTz = resolveReminderTimezone(timezone);
  const s = V2_STRINGS[language].barcode;
  const safety = V2_STRINGS[language].safety;
  const dateConfirmCopy = APP20_STRINGS[language].barcodeConfirm;
  const dateTypesCopy = APP20_STRINGS[language].dateTypes;
  const [lookupTab, setLookupTab] = useState<'code' | 'name'>('code');
  const [manualCode, setManualCode] = useState('');
  const [nameQuery, setNameQuery] = useState('');
  const [nameResults, setNameResults] = useState<OpenFoodFactsProduct[]>([]);
  const [nameSearching, setNameSearching] = useState(false);
  const [nameSearchError, setNameSearchError] = useState<string | null>(null);
  const [copiedFssai, setCopiedFssai] = useState(false);
  const [loading, setLoading] = useState(false);
  const [aiReading, setAiReading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [product, setProduct] = useState<OpenFoodFactsProduct | null>(null);
  const [lastGs1Info, setLastGs1Info] = useState<Gs1Metadata | null>(null);
  const [lastFssaiInfo, setLastFssaiInfo] = useState<FssaiLicenseInfo | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [detectedSymbology, setDetectedSymbology] = useState<string | null>(null);
  const [expandedIngredientId, setExpandedIngredientId] = useState<string | null>(null);
  const [showFormulaBreakdown, setShowFormulaBreakdown] = useState(false);

  // Packaging date confirmation state (for AI/OCR label reads)
  const [rawExpiryText, setRawExpiryText] = useState<string>('');
  const [confirmExpiryDate, setConfirmExpiryDate] = useState<string>('');
  const [confirmDateType, setConfirmDateType] = useState<FoodDateType>('best_before');
  const [dateAmbiguousNotice, setDateAmbiguousNotice] = useState<boolean>(false);
  const [userDateConfirmed, setUserDateConfirmed] = useState<boolean>(false);

  // Quick-save form when a barcode IS scanned cleanly, even if public databases don't list that local item yet
  const [unlistedBarcode, setUnlistedBarcode] = useState<string | null>(null);
  const [quickName, setQuickName] = useState('');
  const [quickBrand, setQuickBrand] = useState('');
  const [quickExpiry, setQuickExpiry] = useState(() =>
    getLocalDateYmd(resolvedTz, Date.now() + 7 * 24 * 60 * 60 * 1000)
  );
  const [quickSavedFlag, setQuickSavedFlag] = useState(false);

  const [scanningCamera, setScanningCamera] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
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

  const cleanInputDigits = manualCode.replace(/[^0-9]/g, '').trim();
  const looksLikeFssaiInput = /^[12]\d{13}$/.test(cleanInputDigits);

  const buildProductFromVision = (
    vision: VisionBarcodeExtraction,
    fallbackCode?: string
  ): OpenFoodFactsProduct => {
    const code =
      extractBarcodeCandidate(vision.barcodeNumber || '') ||
      extractBarcodeCandidate(vision.fssaiLicenseNumber || '') ||
      fallbackCode ||
      'LABEL-SCAN';
    const parsedFssai = vision.fssaiLicenseNumber
      ? parseFssaiLicense(vision.fssaiLicenseNumber)
      : null;

    return {
      barcode: code,
      productName: (vision.productName || '').trim() || (vision.brand ? `${vision.brand} Product` : `Packaged Food (${code})`),
      brand: (vision.brand || '').trim(),
      manufacturer: (vision.manufacturer || '').trim() || undefined,
      quantity: (vision.quantity || '').trim(),
      categories: (vision.categories || 'Packaged Food').trim(),
      imageUrl: '',
      ingredientsText: (vision.ingredientsText || '').trim(),
      allergens: Array.isArray(vision.allergens) ? vision.allergens.filter(Boolean) : [],
      additives: [],
      labels: parsedFssai ? [parsedFssai.licenseType, parsedFssai.stateName] : [],
      nutriScore: '',
      novaGroup: null,
      nutriments: {},
      missingFields: ['Nutrition per 100g'],
      sourceUrl: parsedFssai
        ? parsedFssai.foscosVerifyUrl
        : `https://world.openfoodfacts.org/product/${encodeURIComponent(code)}`,
      dataSource: 'Package Label AI Reader',
      ...(parsedFssai ? { fssaiInfo: parsedFssai } : {}),
      fetchedAt: new Date().toISOString(),
    };
  };

  const handleCopyFssai = async (licenseNumber: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(licenseNumber);
        setCopiedFssai(true);
        setTimeout(() => setCopiedFssai(false), 2200);
      }
    } catch {
      // Clipboard write unavailable
    }
  };

  const handleNameSearch = async (queryOverride?: string) => {
    const q = (queryOverride ?? nameQuery).trim();
    if (queryOverride !== undefined) {
      setNameQuery(queryOverride);
    }
    if (q.length < 2) {
      setNameSearchError('Enter at least 2 characters to search foods by name.');
      return;
    }
    setNameSearchError(null);
    setNameSearching(true);
    try {
      const res = await searchProductsByName(q);
      setNameResults(res.results);
      if (res.results.length === 0) {
        setNameSearchError(
          res.sourceError || 'No matching food products found. Try a broader brand or product name.'
        );
      }
    } catch {
      setNameSearchError('Unable to reach food search registries right now.');
    } finally {
      setNameSearching(false);
    }
  };

  const handleSelectNamedProduct = (chosen: OpenFoodFactsProduct) => {
    setErrorMsg(null);
    setUnlistedBarcode(null);
    setSavedFlag(false);
    setFromCache(false);
    setDetectedSymbology('Name Search');
    setProduct(chosen);
    setLastGs1Info(chosen.gs1Info || null);
    setLastFssaiInfo(chosen.fssaiInfo || null);
    setManualCode(chosen.barcode);
    onRecordScanHistory?.({
      id: `hist-name-${Date.now()}`,
      itemName: chosen.productName,
      category: chosen.categories || 'Packaged Food',
      scanType: 'barcode',
      engineUsed: chosen.dataSource || 'food-name-search',
      scannedAt: new Date().toISOString(),
    });
  };

  const formatRetrievalTime = (iso?: string): string | null => {
    if (!iso) return null;
    try {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return null;
      return new Intl.DateTimeFormat(undefined, {
        timeZone: resolvedTz,
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
    } catch {
      return null;
    }
  };

  const performLookup = async (
    code: string,
    opts?: { forceFssai?: boolean; visionFallback?: VisionBarcodeExtraction | null; keepSymbology?: boolean }
  ) => {
    setErrorMsg(null);
    setSavedFlag(false);
    setQuickSavedFlag(false);
    setUnlistedBarcode(null);
    setExpandedIngredientId(null);
    setShowFormulaBreakdown(false);
    if (!opts?.keepSymbology) {
      setDetectedSymbology(null);
    }
    setLoading(true);
    try {
      const res = await lookupOpenFoodFactsBarcode(code, { forceFssai: opts?.forceFssai });
      if (res.searchedBarcode) {
        setManualCode(res.searchedBarcode);
      }
      setLastGs1Info(res.gs1Info || null);

      const visionFssai = opts?.visionFallback?.fssaiLicenseNumber
        ? parseFssaiLicense(opts.visionFallback.fssaiLicenseNumber)
        : null;
      const mergedFssai = res.product?.fssaiInfo || res.fssaiInfo || visionFssai || null;
      setLastFssaiInfo(mergedFssai);

      if (res.product) {
        const enrichedProduct: OpenFoodFactsProduct = {
          ...res.product,
          manufacturer:
            res.product.manufacturer || opts?.visionFallback?.manufacturer?.trim() || undefined,
          fssaiInfo: res.product.fssaiInfo || mergedFssai || undefined,
        };
        setProduct(enrichedProduct);
        setFromCache(res.fromCache);
        setManualCode(enrichedProduct.barcode);
        onRecordScanHistory?.({
          id: `hist-bar-${Date.now()}`,
          itemName: enrichedProduct.productName,
          category: enrichedProduct.categories || 'Packaged Food',
          scanType: 'barcode',
          engineUsed: enrichedProduct.dataSource || 'barcode-waterfall',
          scannedAt: new Date().toISOString(),
        });
      } else if (opts?.visionFallback && (opts.visionFallback.productName || opts.visionFallback.brand)) {
        const visionProduct = buildProductFromVision(
          opts.visionFallback,
          res.searchedBarcode || code
        );
        if (res.gs1Info) visionProduct.gs1Info = res.gs1Info;
        if (mergedFssai) visionProduct.fssaiInfo = mergedFssai;
        setProduct(visionProduct);
        setFromCache(false);
        onRecordScanHistory?.({
          id: `hist-bar-${Date.now()}`,
          itemName: visionProduct.productName,
          category: visionProduct.categories || 'Packaged Food',
          scanType: 'barcode',
          engineUsed: 'gemini-vision-label',
          scannedAt: new Date().toISOString(),
        });
      } else {
        setProduct(null);
        if (res.errorType === 'invalid') {
          setErrorMsg(s.decodeError);
        } else {
          setUnlistedBarcode(res.searchedBarcode || code.replace(/[^0-9]/g, ''));
          setQuickName(opts?.visionFallback?.productName?.trim() || '');
          setQuickBrand(
            (opts?.visionFallback?.brand || opts?.visionFallback?.manufacturer || '').trim()
          );
          setErrorMsg(res.errorType === 'network' ? s.apiError : s.notFound);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const resolveFromVisionExtraction = async (vision: VisionBarcodeExtraction | null) => {
    if (!vision) {
      setErrorMsg(s.decodeError);
      return;
    }
    setRawExpiryText(vision.expiryDateText || '');
    setConfirmExpiryDate(vision.extractedExpiryDateIso || '');
    setConfirmDateType(vision.detectedDateType || 'best_before');
    setDateAmbiguousNotice(Boolean(vision.dateAmbiguous));
    setUserDateConfirmed(false);
    if (vision.extractedExpiryDateIso) {
      setQuickExpiry(vision.extractedExpiryDateIso);
    }

    const visionBarcode = extractBarcodeCandidate(vision.barcodeNumber || '');
    const visionFssai = extractBarcodeCandidate(vision.fssaiLicenseNumber || '');

    if (visionBarcode) {
      await performLookup(visionBarcode, { visionFallback: vision });
      return;
    }
    if (visionFssai) {
      await performLookup(visionFssai, { forceFssai: true, visionFallback: vision });
      return;
    }
    if (vision.productName || vision.brand || vision.ingredientsText) {
      const labelProduct = buildProductFromVision(vision);
      setLastGs1Info(null);
      setLastFssaiInfo(labelProduct.fssaiInfo || null);
      setProduct(labelProduct);
      setFromCache(false);
      setErrorMsg(null);
      onRecordScanHistory?.({
        id: `hist-bar-${Date.now()}`,
        itemName: labelProduct.productName,
        category: labelProduct.categories || 'Packaged Food',
        scanType: 'barcode',
        engineUsed: 'gemini-vision-label',
        scannedAt: new Date().toISOString(),
      });
      return;
    }
    setErrorMsg(s.decodeError);
  };

  const startCameraScan = async (requestedFacing: 'environment' | 'user' = facingMode) => {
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
      const session = await startLiveBarcodeScan(
        videoRef.current,
        (detectedCode) => {
          sessionRef.current = null;
          setHasTorch(false);
          setTorchOn(false);
          setScanningCamera(false);
          void performLookup(detectedCode, { keepSymbology: true });
        },
        {
          facingMode: requestedFacing,
          onInspection: (inspection: DecodedBarcodeInspection) => {
            if (inspection.blockedExternalUrl && !inspection.code) {
              stopCameraScan();
              setDetectedSymbology(inspection.formatLabel);
              setErrorMsg(
                `Scanned ${inspection.formatLabel || '2D Code'} points to an external link without a food product or FSSAI number. External links are blocked for your safety.`
              );
              return;
            }
            if (inspection.code) {
              setDetectedSymbology(inspection.formatLabel);
            }
          },
        }
      );
      sessionRef.current = session;
      setHasTorch(session.hasTorch);
    } catch {
      stopCameraScan();
      setErrorMsg(s.decodeError);
    }
  };

  const handleFlipCamera = async () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    if (scanningCamera) {
      stopCameraScan();
      await startCameraScan(nextFacing);
    }
  };

  const handleCaptureAndAiRead = async () => {
    const frame = sessionRef.current?.captureFrameAsBase64();
    if (!frame) return;
    stopCameraScan();
    if (!isCloudSignedIn) {
      setErrorMsg('Please sign in with a verified account (Google or Email/Password) to run AI label reading.');
      return;
    }
    setErrorMsg(null);
    setAiReading(true);
    setLoading(true);
    try {
      const vision = await readPackageWithVisionApi(frame.base64, frame.mimeType, language);
      await resolveFromVisionExtraction(vision);
    } catch (err) {
      setErrorMsg(err instanceof Error && err.message ? err.message : s.decodeError);
    } finally {
      setAiReading(false);
      setLoading(false);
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
    setDetectedSymbology(null);
    setLoading(true);
    try {
      const inspection = await decodeBarcodeDetailsFromFile(file);
      if (inspection?.blockedExternalUrl && !inspection.code) {
        setDetectedSymbology(inspection.formatLabel);
        setErrorMsg(
          `Uploaded ${inspection.formatLabel || '2D Code'} contains an external link without a food barcode or FSSAI license. External links are blocked for your safety.`
        );
        return;
      }
      if (inspection?.code) {
        setDetectedSymbology(inspection.formatLabel);
        await performLookup(inspection.code, { keepSymbology: true });
        return;
      }
      if (!isCloudSignedIn) {
        setErrorMsg(
          `${s.decodeError} Tip: Sign in with Google or Email to also run the AI Package & FSSAI Label Reader on blurry or curved labels.`
        );
        return;
      }
      // Seamless AI package & FSSAI reader fallback when optical barcode bars are curved/glared or user photographed FSSAI label text
      setAiReading(true);
      const compressed = await fileToCompressedBase64(file, language);
      const vision = await readPackageWithVisionApi(
        compressed.base64,
        compressed.mimeType,
        language
      );
      await resolveFromVisionExtraction(vision);
    } catch (err) {
      setErrorMsg(err instanceof Error && err.message ? err.message : s.decodeError);
    } finally {
      setAiReading(false);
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
    const chosenExpiry = confirmExpiryDate.trim() || undefined;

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
      purchaseDate: getLocalDateYmd(resolvedTz),
      expiryDate: chosenExpiry,
      dateType: confirmDateType,
      dateConfirmed: Boolean(chosenExpiry && userDateConfirmed),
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
          note: `Barcode #${product.barcode}${product.fssaiInfo ? ` · FSSAI ${product.fssaiInfo.licenseNumber}` : ''} (${product.brand || product.dataSource || 'Open Food Facts'})`,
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
        shelfLifeEstimate: chosenExpiry
          ? `${dateTypesCopy[confirmDateType]}: ${chosenExpiry}${userDateConfirmed ? '' : ` (${dateConfirmCopy.needsConfirmTag})`}`
          : 'Check printed Best-Before / Use-By date on package',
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
      purchaseDate: getLocalDateYmd(resolvedTz),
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
        browningIndexNote: quickBrand.trim()
          ? `Brand: ${quickBrand.trim()}`
          : `Barcode #${unlistedBarcode}`,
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

  const activeGs1 = product?.gs1Info || lastGs1Info;
  const activeFssai = product?.fssaiInfo || lastFssaiInfo;
  const retrievedTimeLabel = product ? formatRetrievalTime(product.fetchedAt) : null;
  const ingredientAnalysis = product
    ? analyzeIngredients(product.ingredientsText, product.additives)
    : null;
  const packagedIndicators = product
    ? computePackagedQualityIndicators(product, ingredientAnalysis || undefined)
    : null;

  const renderRegistryCard = (gs1: Gs1Metadata | null, fssai: FssaiLicenseInfo | null) => {
    if (!gs1 && !fssai) return null;
    return (
      <div className="rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] p-3.5 space-y-3 text-xs">
        {gs1 && (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#12382A] dark:text-[#34D399] inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                <span>{s.gs1RegistryLabel}</span>
              </span>
              {gs1.isValidCheckDigit !== null && (
                <span
                  className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                    gs1.isValidCheckDigit
                      ? 'bg-[#12382A]/10 dark:bg-[#34D399]/15 text-[#12382A] dark:text-[#34D399]'
                      : 'bg-amber-100 dark:bg-amber-900/50 text-[#B45309] dark:text-amber-300'
                  }`}
                >
                  {gs1.isValidCheckDigit ? s.checkDigitValid : s.checkDigitInvalid}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#565E59] dark:text-[#9CAE9E]">
              <span className="font-mono px-2 py-0.5 rounded bg-white dark:bg-[#121B16] border border-[#E3E6DF] dark:border-[#26352D]">
                {gs1.formatLabel}
              </span>
              <span className="font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">{gs1.countryRegistry}</span>
            </div>
          </div>
        )}

        {fssai && (
          <div className={gs1 ? 'pt-3 border-t border-[#DCE7E0] dark:border-[#22352C] space-y-2.5' : 'space-y-2.5'}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#B45309] dark:text-[#FBBF24] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>FSSAI &amp; FoSCoS Verification Assistant</span>
              </span>
              <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-white dark:bg-[#111C17] border border-[#FCD34D] dark:border-[#F59E0B]/40 text-[#18201B] dark:text-amber-200">
                14-Digit No. {fssai.licenseNumber}
              </span>
            </div>

            <div className="rounded-xl bg-[#FEF3C7]/75 dark:bg-amber-950/40 border border-[#FCD34D]/70 dark:border-amber-500/35 px-3 py-2 text-[11px] text-[#78350F] dark:text-amber-200 leading-relaxed">
              Preliminary structural check only — decodes licence tier, state/UT code, and registration year locally. It does{' '}
              <strong>not</strong> confirm active status or ownership. Verify live status in 3 steps on the official FoSCoS portal below.
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-xl bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] p-2">
                <p className="text-[10px] text-[#526056] dark:text-[#9EB3A6]">{s.licenseTypeLabel}</p>
                <p className="font-semibold text-[11px] text-[#18201B] dark:text-[#F2F7F4] mt-0.5 truncate">
                  {fssai.licenseType}
                </p>
              </div>
              <div className="rounded-xl bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] p-2">
                <p className="text-[10px] text-[#526056] dark:text-[#9EB3A6]">{s.stateLabel}</p>
                <p className="font-semibold text-[11px] text-[#18201B] dark:text-[#F2F7F4] mt-0.5 truncate">
                  {fssai.stateName}
                </p>
              </div>
              <div className="rounded-xl bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] p-2">
                <p className="text-[10px] text-[#526056] dark:text-[#9EB3A6]">{s.yearLabel}</p>
                <p className="font-mono font-bold text-[11px] text-[#18201B] dark:text-[#F2F7F4] mt-0.5">
                  {fssai.registrationYear}
                </p>
              </div>
              <div className="rounded-xl bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] p-2">
                <p className="text-[10px] text-[#526056] dark:text-[#9EB3A6]">{s.fboSerialLabel}</p>
                <p className="font-mono font-bold text-[11px] text-[#18201B] dark:text-[#F2F7F4] mt-0.5">
                  #{fssai.fboSerial}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white/85 dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] p-2.5 space-y-2">
              <p className="text-[11px] text-[#526056] dark:text-[#9EB3A6]">
                <strong className="text-[#18201B] dark:text-[#F2F7F4]">3-Step FoSCoS Check:</strong>{' '}
                1. Copy the 14-digit number · 2. Open FoSCoS &amp; select FBO Search · 3. Confirm Active status &amp; business name.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyFssai(fssai.licenseNumber)}
                  className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#ECFDF5] dark:bg-[#10B981]/15 border border-[#D1FAE5] dark:border-[#34D399]/30 hover:bg-[#D1FAE5] text-[#047857] dark:text-[#34D399] text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copiedFssai ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedFssai ? 'Copied 14-Digit No.' : 'Copy 14-Digit No.'}</span>
                </button>
                {isSafeHttpUrl(fssai.foscosVerifyUrl) && (
                  <a
                    href={fssai.foscosVerifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-semibold transition-colors"
                  >
                    <span>Open Official FoSCoS Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-6 fqi-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#18201B] dark:text-[#F2F7F4] flex items-center gap-2">
              <Barcode className="w-5 h-5 text-[#059669] dark:text-[#34D399]" />
              <span>{s.title}</span>
            </h2>
            <p className="text-xs text-[#526056] dark:text-[#9EB3A6] mt-1">{s.subtitle}</p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#ECFDF5] dark:bg-[#16261E] border border-[#D1FAE5] dark:border-[#22352C]">
            <button
              type="button"
              onClick={() => setLookupTab('code')}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                lookupTab === 'code'
                  ? 'bg-white dark:bg-[#111C17] text-[#047857] dark:text-[#34D399] shadow-xs'
                  : 'text-[#526056] dark:text-[#9EB3A6]'
              }`}
            >
              Barcode / FSSAI
            </button>
            <button
              type="button"
              onClick={() => {
                stopCameraScan();
                setLookupTab('name');
              }}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                lookupTab === 'name'
                  ? 'bg-white dark:bg-[#111C17] text-[#047857] dark:text-[#34D399] shadow-xs'
                  : 'text-[#526056] dark:text-[#9EB3A6]'
              }`}
            >
              Search Food Name
            </button>
          </div>
        </div>

        {lookupTab === 'name' ? (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleNameSearch();
              }}
              className="space-y-2"
            >
              <label
                htmlFor="food-name-search-input"
                className="block text-xs font-semibold text-[#526056] dark:text-[#9EB3A6]"
              >
                Enter Packaged Food or Brand Name
              </label>
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <input
                  id="food-name-search-input"
                  type="text"
                  value={nameQuery}
                  onChange={(e) => setNameQuery(e.target.value)}
                  placeholder="e.g. Quaker Oats, Nutella, Amul Butter, Oreo..."
                  className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FAF9F5] dark:bg-[#0B120F] border border-[#DCE7E0] dark:border-[#22352C] text-xs sm:text-sm text-[#18201B] dark:text-[#F2F7F4] focus:outline-none focus:border-[#059669] dark:focus:border-[#34D399]"
                />
                <button
                  type="submit"
                  disabled={nameSearching || nameQuery.trim().length < 2}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {nameSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>Search</span>
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#526056] dark:text-[#9EB3A6]">
                Try:
              </span>
              {['Nutella', 'Quaker Oats', 'Amul Butter', 'Maggi Noodles'].map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => void handleNameSearch(term)}
                  className="px-2.5 py-1 rounded-lg bg-[#ECFDF5] dark:bg-[#16261E] hover:bg-[#D1FAE5] dark:hover:bg-[#1E3328] border border-[#D1FAE5] dark:border-[#22352C] text-[11px] font-medium text-[#047857] dark:text-[#34D399] cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>

            {nameSearchError && (
              <p role="alert" className="text-xs font-medium text-[#B45309] dark:text-amber-300">
                {nameSearchError}
              </p>
            )}

            {nameResults.length > 0 && (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {nameResults.map((item) => (
                  <button
                    key={`${item.barcode}-${item.productName}`}
                    type="button"
                    onClick={() => handleSelectNamedProduct(item)}
                    className="w-full p-2.5 rounded-xl bg-[#FAF9F5] dark:bg-[#0B120F] hover:bg-[#ECFDF5] dark:hover:bg-[#16261E] border border-[#DCE7E0] dark:border-[#22352C] flex items-center gap-3 text-left cursor-pointer transition-colors"
                  >
                    <div className="w-11 h-11 rounded-lg bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] overflow-hidden shrink-0">
                      <ProduceImage
                        src={item.imageUrl}
                        alt={item.productName}
                        className="w-full h-full object-contain p-0.5"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#18201B] dark:text-[#F2F7F4] truncate">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-[#526056] dark:text-[#9EB3A6] truncate">
                        {item.brand || item.dataSource} · #{item.barcode}
                      </p>
                    </div>
                    {item.nutriScore && (
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#ECFDF5] dark:bg-[#10B981]/20 text-[#047857] dark:text-[#34D399] shrink-0">
                        {item.nutriScore}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            {scanningCamera && (
              <div className="space-y-2.5">
                <div className="relative rounded-2xl overflow-hidden bg-[#0B120F] aspect-video border border-[#059669]/40">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  <div className="pointer-events-none absolute inset-6 border-2 border-[#34D399]/80 rounded-xl" />
                  <div className="pointer-events-none absolute left-8 right-8 top-1/2 h-0.5 bg-[#34D399]/80 shadow-[0_0_8px_#34D399]" />

                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleFlipCamera()}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 bg-black/65 text-white hover:bg-black/80 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{s.flipCameraBtn}</span>
                    </button>
                    {hasTorch && (
                      <button
                        type="button"
                        onClick={() => void handleToggleTorch()}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                          torchOn
                            ? 'bg-amber-400 text-[#18201B]'
                            : 'bg-black/65 text-white hover:bg-black/80'
                        }`}
                      >
                        <Flashlight className="w-3.5 h-3.5" />
                        <span>{torchOn ? s.torchOffBtn : s.torchOnBtn}</span>
                      </button>
                    )}
                  </div>

                  <p className="absolute bottom-2 inset-x-3 text-center text-[11px] font-medium text-white bg-black/60 rounded-lg py-1 px-2">
                    {s.scanningHint}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCaptureAndAiRead()}
                  disabled={loading || aiReading}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#FEF3C7]" />
                  <span>{s.captureDeepScanBtn}</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={scanningCamera ? stopCameraScan : () => void startCameraScan()}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {scanningCamera ? <VideoOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                <span>{scanningCamera ? s.stopScan : s.startScan}</span>
              </button>

              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                disabled={loading}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#111C17] hover:bg-[#ECFDF5] dark:hover:bg-[#16261E] border border-[#DCE7E0] dark:border-[#22352C] text-[#18201B] dark:text-[#F2F7F4] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
              >
                {aiReading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#059669] dark:text-[#34D399]" />
                ) : (
                  <Upload className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
                )}
                <span>{aiReading ? s.aiReadingLabel : s.uploadBarcodePhoto}</span>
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
                if (manualCode.trim()) void performLookup(manualCode, { forceFssai: looksLikeFssaiInput });
              }}
              className="space-y-2 pt-2 border-t border-[#DCE7E0] dark:border-[#22352C]"
            >
              <label
                htmlFor="manual-barcode-input"
                className="block text-xs font-semibold text-[#526056] dark:text-[#9EB3A6]"
              >
                {s.manualLabel}
              </label>
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <input
                  id="manual-barcode-input"
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder={s.manualPlaceholder}
                  className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FAF9F5] dark:bg-[#0B120F] border border-[#DCE7E0] dark:border-[#22352C] font-mono text-xs sm:text-sm text-[#18201B] dark:text-[#F2F7F4] focus:outline-none focus:border-[#059669] dark:focus:border-[#34D399]"
                />
                <button
                  type="submit"
                  disabled={loading || !manualCode.trim()}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>{looksLikeFssaiInput ? s.fssaiLookupBtn : s.lookupBtn}</span>
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-semibold text-[#526056] dark:text-[#9EB3A6]">
                {s.sampleLabel}
              </span>
              {SAMPLE_BARCODES.map((sample) => (
                <button
                  key={sample.code}
                  type="button"
                  onClick={() => void performLookup(sample.code)}
                  className="px-2.5 py-1 rounded-lg bg-[#ECFDF5] dark:bg-[#16261E] hover:bg-[#D1FAE5] dark:hover:bg-[#1E3328] border border-[#D1FAE5] dark:border-[#22352C] text-[11px] font-medium text-[#047857] dark:text-[#34D399] cursor-pointer"
                >
                  {sample.label} ({sample.code})
                </button>
              ))}
            </div>
          </>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-[#DC2626] dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="pt-3 border-t border-[#DCE7E0] dark:border-[#22352C] space-y-1.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#526056] dark:text-[#9EB3A6]">
            Connected Databases &amp; Registries
          </p>
          <p className="text-[11px] text-[#526056] dark:text-[#9EB3A6] leading-relaxed">
            Open Food Facts Global · Open Food Facts India &amp; US · USDA FoodData Central · Open Products, Beauty &amp; Pet Facts · UPCitemdb · Wikidata GTIN · Local 14-digit FSSAI Format Check &amp; FoSCoS Helper{isCloudSignedIn ? ' · Gemini Web Search' : ''}
          </p>
        </div>
      </div>

      <div className="lg:col-span-6 fqi-card rounded-2xl p-5 sm:p-6 space-y-4">
        {unlistedBarcode && !product ? (
          <div className="space-y-4">
            {renderRegistryCard(activeGs1, activeFssai)}

            <form onSubmit={handleQuickSaveUnlisted} className="space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[#EEF3EE] dark:bg-[#1A2620] text-[#12382A] dark:text-[#34D399]">
                    #{unlistedBarcode}
                  </span>
                  <h3 className="font-serif text-base font-bold text-[#1B1E1C] dark:text-[#F2F5F2] mt-1.5">
                    {s.quickAddTitle}
                  </h3>
                  <p className="text-xs text-[#565E59] dark:text-[#9CAE9E] mt-0.5">
                    {s.quickAddHint}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block sm:col-span-2 text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E]">
                  {s.quickAddNameLabel}
                  <input
                    type="text"
                    required
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder="e.g. Masala Oats 500g"
                    className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                  />
                </label>

                <label className="block text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E]">
                  {s.quickAddBrandLabel}
                  <input
                    type="text"
                    value={quickBrand}
                    onChange={(e) => setQuickBrand(e.target.value)}
                    className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                  />
                </label>

                <label className="block text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E]">
                  {s.quickAddExpiryLabel}
                  <input
                    type="date"
                    value={quickExpiry}
                    onChange={(e) => setQuickExpiry(e.target.value)}
                    className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={!quickName.trim()}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {quickSavedFlag ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{quickSavedFlag ? s.savedToPantry : s.quickAddBtn}</span>
              </button>
            </form>
          </div>
        ) : !product ? (
          <div className="py-12 text-center space-y-2">
            <Database className="w-8 h-8 text-[#12382A] dark:text-[#34D399] mx-auto" />
            <p className="font-serif text-base font-bold text-[#1B1E1C] dark:text-[#F2F5F2]">{s.title}</p>
            <p className="text-xs text-[#565E59] dark:text-[#9CAE9E] max-w-md mx-auto">
              {s.communitySourceNote}
            </p>
          </div>
        ) : (
          <div className="space-y-4 fqi-celebrate-in">
            <div className="rounded-xl bg-[#ECFDF5] dark:bg-[#10B981]/12 border border-[#D1FAE5] dark:border-[#34D399]/30 px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-[#047857] dark:text-[#34D399]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Product details loaded from {product.dataSource || 'open food registry'}</span>
              </span>
            </div>
            <div className="flex items-start gap-4 pb-4 border-b border-[#DCE7E0] dark:border-[#22352C]">
              <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#EEF3EE] dark:bg-[#1A2620] shrink-0">
                <ProduceImage
                  src={product.imageUrl}
                  alt={product.productName}
                  className="w-full h-full object-contain p-1"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[#EEF3EE] dark:bg-[#1A2620] text-[#1B1E1C] dark:text-[#F2F5F2]">
                    #{product.barcode}
                  </span>
                  {detectedSymbology && (
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[#EEF3EE] dark:bg-[#1A2620] text-[#12382A] dark:text-[#34D399]">
                      {detectedSymbology}
                    </span>
                  )}
                  {product.dataSource && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] text-[#565E59] dark:text-[#9CAE9E]">
                      {product.dataSource}
                    </span>
                  )}
                  {fromCache && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#EEF3EE] dark:bg-[#1A2620] text-[#15803D] dark:text-[#34D399]">
                      {s.cachedBadge}
                    </span>
                  )}
                  {product.nutriScore && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#EEF3EE] dark:bg-[#1A2620] text-[#12382A] dark:text-[#34D399]">
                      {s.nutriScore}: {product.nutriScore}
                    </span>
                  )}
                  {product.novaGroup && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-[#B45309] dark:text-amber-300">
                      {s.novaGroup} {product.novaGroup}
                    </span>
                  )}
                </div>
                <h3 className="font-serif text-lg font-bold text-[#1B1E1C] dark:text-[#F2F5F2] truncate">
                  {product.productName}
                </h3>
                <p className="text-xs text-[#565E59] dark:text-[#9CAE9E]">
                  {product.brand || '—'} {product.quantity ? `· ${product.quantity}` : ''} ·{' '}
                  {product.categories}
                </p>
                {product.manufacturer && (
                  <p className="text-[11px] text-[#565E59] dark:text-[#9CAE9E] mt-0.5">
                    {s.manufacturerLabel}: {product.manufacturer}
                  </p>
                )}
                {retrievedTimeLabel && (
                  <p className="text-[11px] font-mono text-[#565E59] dark:text-[#9CAE9E] mt-0.5 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>
                      Retrieved: {retrievedTimeLabel} ({resolvedTz})
                    </span>
                  </p>
                )}
              </div>
            </div>

            {renderRegistryCard(activeGs1, activeFssai)}

            {product.allergens.length > 0 && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-500/35 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-200">
                <p className="font-bold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#B45309]" />
                  <span>{s.allergensTitle}:</span>
                </p>
                <p className="mt-1 font-medium capitalize">{product.allergens.join(', ')}</p>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#565E59] dark:text-[#9CAE9E]">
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
                      className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] p-2"
                    >
                      <p className="text-[10px] text-[#565E59] dark:text-[#9CAE9E] truncate">{row.k}</p>
                      <p className="font-mono font-bold text-[#1B1E1C] dark:text-[#F2F5F2] mt-0.5">
                        {row.v !== undefined ? `${row.v}${row.u}` : '—'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {product.ingredientsText && (
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#565E59] dark:text-[#9CAE9E] mb-1">
                    {s.ingredientsTitle}
                  </p>
                  <p className="text-[#1B1E1C] dark:text-[#F2F5F2] leading-relaxed">
                    {product.ingredientsText}
                  </p>
                </div>
              )}

              {product.additives.length > 0 && (
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#565E59] dark:text-[#9CAE9E] mb-1">
                    {s.additivesTitle}
                  </p>
                  <p className="font-mono text-[11px] text-[#565E59] dark:text-[#9CAE9E]">
                    {product.additives.join(', ')}
                  </p>
                </div>
              )}

              {product.groundingSources &&
                product.groundingSources.filter((src) => isSafeHttpUrl(src.uri)).length > 0 && (
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#565E59] dark:text-[#9CAE9E] mb-1">
                    {s.groundingSourcesTitle}
                  </p>
                  <ul className="space-y-1">
                    {product.groundingSources
                      .filter((src) => isSafeHttpUrl(src.uri))
                      .map((src) => (
                        <li key={src.uri}>
                          <a
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#12382A] dark:text-[#34D399] hover:underline break-all"
                          >
                            <span>{src.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </li>
                      ))}
                  </ul>
                </div>
              )}

              {product.missingFields.length > 0 && (
                <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-500/35 p-3 space-y-1.5">
                  <p className="text-[11px] font-bold text-[#B45309] dark:text-amber-200 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    <span>{s.missingDataNote}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {product.missingFields.map((field) => (
                      <span
                        key={field}
                        className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-white dark:bg-[#121B16] border border-amber-200 dark:border-amber-700/50 text-[#B45309] dark:text-amber-200"
                      >
                        {field}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Ingredient & Additive Intelligence */}
              {ingredientAnalysis && (ingredientAnalysis.matched.length > 0 || ingredientAnalysis.unmatchedCount > 0) && (
                <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#1B1E1C] dark:text-[#F2F5F2] inline-flex items-center gap-1.5">
                      <FlaskConical className="w-4 h-4 text-[#12382A] dark:text-[#34D399]" />
                      <span>Ingredient &amp; Additive Intelligence</span>
                    </span>
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white dark:bg-[#121B16] border border-[#E3E6DF] dark:border-[#26352D] text-[#565E59] dark:text-[#9CAE9E]">
                      {ingredientAnalysis.matched.length} recognized · {ingredientAnalysis.coveragePercent}% matched
                    </span>
                  </div>

                  <p className="text-[11px] text-[#565E59] dark:text-[#9CAE9E] leading-relaxed">
                    {ingredientAnalysis.educationalNotice}
                  </p>

                  {ingredientAnalysis.matched.length > 0 && (
                    <div className="space-y-1.5">
                      {ingredientAnalysis.matched.map((entry) => {
                        const isExpanded = expandedIngredientId === entry.id;
                        return (
                          <div
                            key={entry.id}
                            className="rounded-lg bg-white dark:bg-[#121B16] border border-[#E3E6DF] dark:border-[#26352D] overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedIngredientId(isExpanded ? null : entry.id)
                              }
                              className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#EEF3EE] dark:hover:bg-[#1A2620]"
                            >
                              <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-xs text-[#1B1E1C] dark:text-[#F2F5F2]">
                                  {entry.canonicalName}
                                </span>
                                {entry.insOrENumber && (
                                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#EEF3EE] dark:bg-[#1A2620] text-[#12382A] dark:text-[#34D399]">
                                    {entry.insOrENumber}
                                  </span>
                                )}
                                <span className="text-[10px] text-[#565E59] dark:text-[#9CAE9E]">
                                  · {entry.category}
                                </span>
                              </div>
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 text-[#565E59] shrink-0" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-[#565E59] shrink-0" />
                              )}
                            </button>

                            {isExpanded && (
                              <div className="px-3 pb-3 pt-1.5 border-t border-[#E3E6DF] dark:border-[#26352D] space-y-1.5 text-[11px] text-[#565E59] dark:text-[#9CAE9E]">
                                <p>
                                  <strong className="text-[#1B1E1C] dark:text-[#F2F5F2]">Common names:</strong>{' '}
                                  {entry.commonNames.join(', ')}
                                </p>
                                <p>
                                  <strong className="text-[#1B1E1C] dark:text-[#F2F5F2]">Functional purpose:</strong>{' '}
                                  {entry.purpose}
                                </p>
                                <p>
                                  <strong className="text-[#1B1E1C] dark:text-[#F2F5F2]">Evidence summary:</strong>{' '}
                                  {entry.evidenceSummary}
                                </p>
                                <p>
                                  <strong className="text-[#1B1E1C] dark:text-[#F2F5F2]">Hazard vs. ADI / Exposure:</strong>{' '}
                                  {entry.hazardVsRiskNote}
                                </p>
                                <p>
                                  <strong className="text-[#1B1E1C] dark:text-[#F2F5F2]">Regulatory context:</strong>{' '}
                                  {entry.regulatoryStatus}
                                </p>
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                  <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-[#EEF3EE] dark:bg-[#1A2620] text-[#1B1E1C] dark:text-[#F2F5F2]">
                                    {entry.confidence}
                                  </span>
                                  {isSafeHttpUrl(entry.sourceUrl) && (
                                    <a
                                      href={entry.sourceUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#12382A] dark:text-[#34D399] hover:underline"
                                    >
                                      <span>{entry.sourceTitle}</span>
                                      <ExternalLink className="w-3 h-3 shrink-0" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {ingredientAnalysis.unmatchedCount > 0 && (
                    <p className="text-[11px] text-[#565E59] dark:text-[#9CAE9E]">
                      Unmatched whole-food / proprietary terms ({ingredientAnalysis.unmatchedCount} shown as-is without guessing):{' '}
                      <span className="font-mono">
                        {ingredientAnalysis.unmatchedTerms.slice(0, 8).join(', ')}
                        {ingredientAnalysis.unmatchedTerms.length > 8 ? '…' : ''}
                      </span>
                    </p>
                  )}
                </div>
              )}

              {/* Transparent Multi-Factor Quality Indicators */}
              {packagedIndicators && (
                <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#1B1E1C] dark:text-[#F2F5F2] inline-flex items-center gap-1.5">
                      <Gauge className="w-4 h-4 text-[#12382A] dark:text-[#34D399]" />
                      <span>{packagedIndicators.heading}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowFormulaBreakdown((v) => !v)}
                      className="text-[11px] font-semibold text-[#12382A] dark:text-[#34D399] hover:underline cursor-pointer"
                    >
                      {showFormulaBreakdown ? 'Hide formulas' : 'How calculated'}
                    </button>
                  </div>

                  <div className="space-y-2">
                    {packagedIndicators.indicators.map((ind) => (
                      <div key={ind.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">
                            {ind.label}
                          </span>
                          <span className="font-mono font-bold text-[#565E59] dark:text-[#9CAE9E]">
                            {ind.valueLabel}
                          </span>
                        </div>
                        {ind.score !== null && (
                          <div className="h-1.5 rounded-full bg-[#E3E6DF] dark:bg-[#26352D] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                ind.tone === 'emerald'
                                  ? 'bg-[#15803D]'
                                  : ind.tone === 'amber'
                                    ? 'bg-[#B45309]'
                                    : ind.tone === 'rose'
                                      ? 'bg-[#B91C1C]'
                                      : ind.tone === 'blue'
                                        ? 'bg-[#12382A]'
                                        : 'bg-[#565E59]'
                              }`}
                              style={{ width: `${Math.max(4, Math.min(100, ind.score))}%` }}
                            />
                          </div>
                        )}
                        {showFormulaBreakdown && (
                          <div className="text-[10px] text-[#565E59] dark:text-[#9CAE9E] space-y-0.5">
                            <p className="font-mono">Formula: {ind.formula}</p>
                            <p>{ind.explanation}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <p className="text-[11px] text-[#B45309] dark:text-amber-300">
                    {packagedIndicators.screeningNotice}
                  </p>
                </div>
              )}

              <p className="text-[11px] text-[#565E59] dark:text-[#9CAE9E]">{s.communitySourceNote}</p>
            </div>

            {/* Printed Package Date Review & Confirmation Banner */}
            <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] p-3.5 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#1B1E1C] dark:text-[#F2F5F2]">
                  {dateConfirmCopy.bannerTitle}
                </span>
                <span
                  className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                    userDateConfirmed
                      ? 'bg-[#EEF3EE] dark:bg-[#121B16] text-[#15803D] dark:text-[#34D399]'
                      : 'bg-amber-100 dark:bg-amber-900/60 text-[#B45309] dark:text-amber-300'
                  }`}
                >
                  {userDateConfirmed ? dateConfirmCopy.confirmedTag : dateConfirmCopy.needsConfirmTag}
                </span>
              </div>
              <p className="text-[11px] text-[#565E59] dark:text-[#9CAE9E]">{dateConfirmCopy.bannerHint}</p>
              {rawExpiryText && (
                <p className="font-mono text-[11px] text-[#1B1E1C] dark:text-[#F2F5F2]">
                  {dateConfirmCopy.detectedTextLabel}: &ldquo;{rawExpiryText}&rdquo;
                </p>
              )}
              {dateAmbiguousNotice && (
                <p className="text-[11px] font-semibold text-[#B45309] dark:text-amber-300">
                  DD/MM vs MM/DD could be ambiguous for this printed date — please confirm the exact day and month below.
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block text-[11px] font-semibold text-[#565E59] dark:text-[#9CAE9E]">
                  {dateConfirmCopy.dateTypeLabel}
                  <select
                    value={confirmDateType}
                    onChange={(e) => setConfirmDateType(e.target.value as FoodDateType)}
                    className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#121B16] border border-[#E3E6DF] dark:border-[#26352D] text-xs text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                  >
                    <option value="best_before">{dateTypesCopy.best_before}</option>
                    <option value="expiry">{dateTypesCopy.expiry}</option>
                    <option value="use_by">{dateTypesCopy.use_by}</option>
                  </select>
                </label>
                <label className="block text-[11px] font-semibold text-[#565E59] dark:text-[#9CAE9E]">
                  {dateConfirmCopy.dateValueLabel}
                  <input
                    type="date"
                    value={confirmExpiryDate}
                    onChange={(e) => setConfirmExpiryDate(e.target.value)}
                    className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#121B16] border border-[#E3E6DF] dark:border-[#26352D] text-xs text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-[11px] font-medium text-[#1B1E1C] dark:text-[#F2F5F2]">
                <input
                  type="checkbox"
                  checked={userDateConfirmed}
                  onChange={(e) => setUserDateConfirmed(e.target.checked)}
                  className="w-4 h-4 accent-[#12382A]"
                />
                <span>{dateConfirmCopy.confirmCheckboxLabel}</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#E3E6DF] dark:border-[#26352D]">
              <button
                type="button"
                onClick={handleSaveToPantry}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                {savedFlag ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{savedFlag ? s.savedToPantry : s.saveToPantry}</span>
              </button>
              {isSafeHttpUrl(product.sourceUrl) && (
                <a
                  href={product.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#ECFDF5] dark:bg-[#16261E] hover:bg-[#D1FAE5] dark:hover:bg-[#1E3328] text-xs font-semibold text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1.5"
                >
                  <span>{s.viewOnOff}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

