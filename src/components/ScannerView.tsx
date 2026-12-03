import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Upload,
  Sparkles,
  ShieldCheck,
  Clock,
  ShieldAlert,
  SlidersHorizontal,
  Grid3X3,
  Check,
  ArrowRight,
  VideoOff,
  Recycle,
  Trash2,
  AlertTriangle,
  Loader2,
  Utensils,
  Globe,
  ExternalLink,
  Volume2,
  Square,
  Share2,
  ThumbsUp,
  ThumbsDown,
  Lock,
  Cpu,
  Zap,
  Barcode,
  ScanLine,
  HelpCircle,
  Download,
  Microscope,
  CheckCircle2,
} from 'lucide-react';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../utils/motionPresets';
import scannerProduceImg from '../assets/images/scanner_produce_specimen_1796216902301.jpg';
import type {
  AnalysisEngine,
  EnginePreference,
  GroundingSource,
  PantryItem,
  ScanHistoryEntry,
  StorageCondition,
} from '../types/bioveritas';
import { estimateItemWeightAndValue } from '../data/samples';
import {
  TRANSLATIONS,
  localizeItemForView,
  translateStorageLabel,
  type SupportedLanguage,
} from '../i18n/translations';
import { EXTRA_STRINGS } from '../i18n/extraStrings';
import { ADMIN_STRINGS } from '../i18n/adminStrings';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';
import { V2_STRINGS } from '../i18n/v2Strings';
import { LANDING_STRINGS } from '../i18n/landingStrings';
import { useSpeechPlayer } from '../utils/voice';
import { FreshnessRing } from './FreshnessRing';
import { SegmentedMeter } from './SegmentedMeter';
import { ProduceImage } from './ProduceImage';
import { SignInGateCard } from './SignInGateCard';
import { ImageCropModal } from './ImageCropModal';
import { BarcodeScannerPanel } from './BarcodeScannerPanel';
import { exportSingleDiagnosticPdf } from '../utils/pdfReport';
import {
  canvasToFastScanPayloads,
  computeSha256Hex,
  fileToCompressedBase64,
  fileToEditableDataUrl,
  imageUrlToBase64,
  isProbablyImageFile,
} from '../utils/imageHelpers';
import {
  buildScanCacheKey,
  getCachedScanResult,
  setCachedScanResult,
} from '../utils/scanCache';
import {
  runClientOpenFdaFallback,
} from '../services/edgeAiAnalyzer';
import { auth } from '../firebase';
import { apiFetch, isSafeHttpUrl, safeParseJsonResponse } from '../utils/security';
import { trackEvent } from '../utils/analytics';
import { decodeBarcodeFromFile } from '../utils/barcodeDecoder';
import { computeVisualScreeningIndicators } from '../utils/qualityIndicators';

interface ScannerViewProps {
  samples: PantryItem[];
  activeItem: PantryItem;
  onSelectSample: (item: PantryItem) => void;
  onScanComplete: (newItem: PantryItem) => void;
  onLogToPantry: (item: PantryItem) => void;
  onResolveSpoilage: (id: string, resolution: 'composted' | 'discarded') => void;
  onRecalibrateStorage: (item: PantryItem, targetStorage: StorageCondition) => Promise<void>;
  isRecalibrating: boolean;
  onOpenDetails: () => void;
  onOpenRescueRecipes: () => void;
  fileInputTriggerRef: React.MutableRefObject<HTMLInputElement | null>;
  pendingUploadFile?: File | null;
  onClearPendingUploadFile?: () => void;
  pantryIds: Set<string>;
  isSignedIn: boolean;
  isCloudSignedIn?: boolean;
  userUid?: string | null;
  timezone?: string;
  onRequireSignIn: () => void;
  onGuestSignIn?: () => void;
  onSubmitFeedbackToCloud?: (
    rating: 'helpful' | 'needs_work',
    itemName: string,
    comment: string
  ) => Promise<void>;
  onRecordScanHistory?: (entry: ScanHistoryEntry) => void;
  language: SupportedLanguage;
  requestedScannerMode?: { mode: 'photo' | 'barcode'; nonce: number } | null;
}

const STORAGE_OPTIONS: StorageCondition[] = [
  'Refrigerated (4°C)',
  'Crisper Drawer (2°C)',
  'Countertop (21°C)',
];

const FOOD_CATEGORY_OPTIONS = [
  'Auto-Detect',
  'Fruits',
  'Vegetables',
  'Grains & Pulses',
  'Dairy',
  'Meat & Poultry',
  'Fish & Seafood',
  'Packaged Foods',
  'Cooked Leftovers',
] as const;

export const ScannerView: React.FC<ScannerViewProps> = ({
  samples,
  activeItem,
  onSelectSample,
  onScanComplete,
  onLogToPantry,
  onResolveSpoilage,
  onRecalibrateStorage,
  isRecalibrating,
  onOpenDetails,
  onOpenRescueRecipes,
  fileInputTriggerRef,
  pendingUploadFile = null,
  onClearPendingUploadFile,
  pantryIds,
  isSignedIn,
  isCloudSignedIn = false,
  userUid = null,
  timezone,
  onRequireSignIn,
  onGuestSignIn,
  onSubmitFeedbackToCloud,
  onRecordScanHistory,
  language,
  requestedScannerMode = null,
}) => {
  const t = TRANSLATIONS[language];
  const extra = EXTRA_STRINGS[language].scannerConversion;
  const adminStr = ADMIN_STRINGS[language];
  const upg = UPGRADE_STRINGS[language];
  const v2 = V2_STRINGS[language];
  const wsStrings = LANDING_STRINGS[language].scannerWorkspace;
  const viewItem = localizeItemForView(activeItem, language);

  const [scannerMode, setScannerMode] = useState<'photo' | 'barcode'>('photo');
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [spectralMode, setSpectralMode] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [storageCondition, setStorageCondition] = useState<StorageCondition>(
    activeItem.storageCondition
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('Auto-Detect');
  const enginePreference: EnginePreference = 'auto';

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loaderStep, setLoaderStep] = useState(0);
  const [cacheHitNotice, setCacheHitNotice] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showFlagModal, setShowFlagModal] = useState(false);
  const [justLoggedId, setJustLoggedId] = useState<string | null>(null);
  const [scanSuccessName, setScanSuccessName] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [feedbackChoice, setFeedbackChoice] = useState<'helpful' | 'needs_work' | null>(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [gatePrompt, setGatePrompt] = useState<'recalls' | 'saveFood' | 'feedback' | null>(null);

  // Crop modal state, uploaded preview draft & auto-detected barcode from uploaded photo
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [uploadedPhotoDraft, setUploadedPhotoDraft] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);
  const [analysisAuthNeeded, setAnalysisAuthNeeded] = useState(false);
  const [detectedPhotoBarcode, setDetectedPhotoBarcode] = useState<string | null>(null);
  const [handoffBarcode, setHandoffBarcode] = useState<string | null>(null);

  // Safety & recall check state
  const [safetyLoading, setSafetyLoading] = useState(false);
  const [safetySummary, setSafetySummary] = useState<string | null>(null);
  const [safetySources, setSafetySources] = useState<GroundingSource[]>([]);
  const [safetyError, setSafetyError] = useState<string | null>(null);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const { speakingKey, loadingKey, speak, stop } = useSpeechPlayer();

  useEffect(() => {
    setStorageCondition(activeItem.storageCondition);
    setShowFlagModal(false);
    setSafetySummary(null);
    setSafetySources([]);
    setSafetyError(null);
    setShareCopied(false);
    setFeedbackChoice(null);
    setFeedbackComment('');
    setFeedbackSent(false);
    setGatePrompt(null);
    stop();
  }, [activeItem.id, activeItem.storageCondition, language, stop]);

  useEffect(() => {
    if (requestedScannerMode) {
      if (requestedScannerMode.mode === 'barcode') {
        stopCamera();
      }
      setScannerMode(requestedScannerMode.mode);
    }
  }, [requestedScannerMode]);

  useEffect(() => {
    if (isSignedIn) {
      setGatePrompt(null);
    }
    if (isCloudSignedIn) {
      setAnalysisAuthNeeded(false);
      setErrorMessage((prev) =>
        prev && prev.toLowerCase().includes('sign in') ? null : prev
      );
    }
  }, [isSignedIn, isCloudSignedIn]);

  useEffect(() => {
    if (!isAnalyzing) {
      setLoaderStep(0);
      return;
    }
    const timer1 = setTimeout(() => setLoaderStep(1), 350);
    const timer2 = setTimeout(() => setLoaderStep(2), 1100);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [isAnalyzing]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
      stop();
    };
  }, [stop]);

  const openFileForCropOrScan = async (file: File) => {
    setScannerMode('photo');
    setErrorMessage(null);
    setAnalysisAuthNeeded(false);
    setDetectedPhotoBarcode(null);
    stopCamera();

    if (!isProbablyImageFile(file)) {
      setErrorMessage(upg.errors.photoFormat);
      return;
    }

    // Non-blocking background barcode check in case the user uploaded a packaged food barcode photo
    void decodeBarcodeFromFile(file)
      .then((foundCode) => {
        if (foundCode) {
          setDetectedPhotoBarcode(foundCode);
        }
      })
      .catch(() => {});

    try {
      const editableDataUrl = await fileToEditableDataUrl(file, language);
      setCropImageSrc(editableDataUrl);
    } catch {
      try {
        const { base64, mimeType, previewUrl } = await fileToCompressedBase64(file, language);
        setUploadedPhotoDraft({ base64, mimeType, previewUrl });
        await runDualEngineInspection(base64, mimeType, previewUrl);
      } catch (err) {
        const message = err instanceof Error ? err.message : upg.errors.uploadFailed;
        setErrorMessage(message);
      }
    }
  };

  useEffect(() => {
    if (pendingUploadFile) {
      void openFileForCropOrScan(pendingUploadFile).finally(() => {
        onClearPendingUploadFile?.();
      });
    }
  }, [pendingUploadFile]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    setErrorMessage(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(upg.errors.cameraUnavailable);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraError(upg.errors.cameraBlocked);
    }
  };

  const runDualEngineInspection = async (
    base64: string,
    mimeType: string,
    storedImageUrl: string,
    itemHint?: string
  ) => {
    stop();
    setErrorMessage(null);
    setCacheHitNotice(false);

    const userScope = userUid || (isCloudSignedIn ? 'cloud' : isSignedIn ? 'guest' : 'anon');
    const imageSha = await computeSha256Hex(base64);
    const cacheKey = buildScanCacheKey(
      imageSha,
      language,
      storageCondition,
      enginePreference,
      userScope
    );
    const cached = getCachedScanResult(cacheKey);
    if (cached) {
      setCacheHitNotice(true);
      onScanComplete({
        ...cached,
        id: `scan-${Date.now()}`,
        imageUrl: storedImageUrl,
      });
      return;
    }

    const hasVerifiedCloudAuth = isCloudSignedIn || Boolean(auth.currentUser?.emailVerified);
    if (!hasVerifiedCloudAuth) {
      setAnalysisAuthNeeded(true);
      setErrorMessage(
        'Please sign in with a verified Google account (or verified Email) to run Cloud Gemini Vision analysis.'
      );
      return;
    }

    setIsAnalyzing(true);
    setLoaderStep(0);
    trackEvent('scan_started', { language, hasHint: Boolean(itemHint), enginePreference });

    try {
      let diagnostic: PantryItem['diagnostic'] | null = null;
      let engineUsed: AnalysisEngine = 'gemini-vision';

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30_000);
      let analyzeErrorMsg: string | null = null;

      try {
        const response = await apiFetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            imageBase64: base64,
            mimeType,
            storageCondition,
            itemHint,
            categoryHint: selectedCategory !== 'Auto-Detect' ? selectedCategory : undefined,
            language,
          }),
        });
        const parsedResp = await safeParseJsonResponse<{
          error?: string;
          code?: string;
          diagnostic?: PantryItem['diagnostic'];
          fallbackToEdge?: boolean;
          engineUsed?: AnalysisEngine;
        }>(response);

        if (
          !parsedResp.isHtml &&
          parsedResp.ok &&
          parsedResp.data &&
          !parsedResp.data.fallbackToEdge &&
          parsedResp.data.diagnostic
        ) {
          diagnostic = parsedResp.data.diagnostic;
          engineUsed = parsedResp.data.engineUsed || 'gemini-vision';
        } else if (response.status === 401 || response.status === 403) {
          setAnalysisAuthNeeded(true);
          analyzeErrorMsg =
            parsedResp.data?.error ||
            'Please sign in with a verified Google account (or verified Email) to run Cloud Gemini Vision analysis.';
        } else if (response.status === 429) {
          analyzeErrorMsg =
            parsedResp.data?.error ||
            'AI rate limit or daily quota reached. Please wait a moment and try again.';
        } else if (response.status === 400 || response.status === 413) {
          analyzeErrorMsg = parsedResp.data?.error || upg.errors.photoFormat;
        } else if (parsedResp.isHtml) {
          analyzeErrorMsg =
            'Cloud AI backend is unavailable on this static host. Please open the full-stack app URL or use Barcode, FSSAI & Food Search.';
        } else {
          analyzeErrorMsg =
            parsedResp.data?.error ||
            'Cloud Gemini Vision is temporarily unavailable. Please try again in a moment.';
        }
      } catch (fetchErr) {
        if (fetchErr instanceof DOMException && fetchErr.name === 'AbortError') {
          analyzeErrorMsg =
            'Cloud Gemini Vision analysis timed out. Please try again with a clearer, well-lit food photo.';
        } else {
          analyzeErrorMsg =
            'Could not reach Cloud Gemini Vision right now. Please check your connection and try again.';
        }
      } finally {
        clearTimeout(timeoutId);
      }

      if (!diagnostic) {
        setErrorMessage(
          analyzeErrorMsg ||
            'Cloud Gemini Vision is temporarily unavailable. Please try again in a moment.'
        );
        return;
      }

      setUploadedPhotoDraft(null);
      setAnalysisAuthNeeded(false);
      if (!diagnostic.visualDisclaimer) {
        diagnostic = { ...diagnostic, visualDisclaimer: v2.safety.visualDisclaimer };
      }

      const { weightKg, valueUsd } = estimateItemWeightAndValue(diagnostic.category || '');
      const nowIso = new Date().toISOString();
      const scannedItem: PantryItem = {
        id: `scan-${Date.now()}`,
        imageUrl: storedImageUrl,
        scannedAt: nowIso,
        storageCondition,
        status: 'active',
        isLiveAiScan: true,
        analysisEngine: engineUsed,
        estimatedWeightKg: weightKg,
        estimatedValueUsd: valueUsd,
        checkIns: [
          {
            timestamp: nowIso,
            freshnessScore: diagnostic.freshnessScore,
            note: `${diagnostic.itemName} (${diagnostic.freshnessScore}%)`,
          },
        ],
        diagnostic,
      };

      setCachedScanResult(cacheKey, scannedItem);
      trackEvent('scan_completed', {
        language,
        category: diagnostic.category,
        freshnessScore: diagnostic.freshnessScore,
        engineUsed,
      });
      setScanSuccessName(diagnostic.itemName);
      onScanComplete(scannedItem);
    } catch (err) {
      const message = err instanceof Error ? err.message : upg.errors.readSampleFailed;
      setErrorMessage(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeActiveOrCamera = async () => {
    setAnalysisAuthNeeded(false);
    if (isCameraActive && videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 960;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const { previewUrl } = await canvasToFastScanPayloads(canvas);
      stopCamera();
      setCropImageSrc(previewUrl);
      return;
    }

    if (uploadedPhotoDraft) {
      await runDualEngineInspection(
        uploadedPhotoDraft.base64,
        uploadedPhotoDraft.mimeType,
        uploadedPhotoDraft.previewUrl
      );
      return;
    }

    try {
      const { base64, mimeType } = await imageUrlToBase64(activeItem.imageUrl);
      await runDualEngineInspection(
        base64,
        mimeType,
        activeItem.imageUrl,
        viewItem.diagnostic.itemName
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : upg.errors.readSampleFailed;
      setErrorMessage(message);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await openFileForCropOrScan(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file || !isProbablyImageFile(file)) {
      setErrorMessage(upg.errors.photoFormat);
      return;
    }
    await openFileForCropOrScan(file);
  };

  const handleStorageChange = async (nextStorage: StorageCondition) => {
    setStorageCondition(nextStorage);
    setErrorMessage(null);
    try {
      await onRecalibrateStorage(activeItem, nextStorage);
    } catch (err) {
      const message = err instanceof Error ? err.message : upg.errors.storageUpdateFailed;
      setErrorMessage(message);
    }
  };

  const handleSafetySearch = async () => {
    if (!isSignedIn) {
      setGatePrompt('recalls');
      return;
    }
    setGatePrompt(null);
    setSafetyLoading(true);
    setSafetyError(null);
    setSafetySummary(null);
    setSafetySources([]);
    trackEvent('safety_check_run', { language, category: viewItem.diagnostic.category });
    try {
      const response = await apiFetch('/api/safety-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemName: viewItem.diagnostic.itemName,
          category: viewItem.diagnostic.category,
          language,
        }),
      });
      const parsed = await safeParseJsonResponse<{
        error?: string;
        summary?: string;
        sources?: GroundingSource[];
        fallbackToEdge?: boolean;
      }>(response);

      if (response.status === 401 || response.status === 403 || response.status === 429) {
        setSafetyError(
          parsed.data?.error ||
            (response.status === 429
              ? 'AI rate limit or daily quota reached. Please wait a moment and try again.'
              : 'Please sign in with a verified account (Google or Email/Password) to use AI recall synthesis.')
        );
        return;
      }

      if (parsed.isHtml || !parsed.ok || !parsed.data || parsed.data.fallbackToEdge || !parsed.data.summary?.trim()) {
        const fda = await runClientOpenFdaFallback(viewItem.diagnostic.itemName, language);
        setSafetySummary(fda.summary);
        setSafetySources(fda.sources);
        return;
      }

      setSafetySummary(parsed.data.summary);
      setSafetySources(parsed.data.sources || []);
    } catch {
      try {
        const fda = await runClientOpenFdaFallback(viewItem.diagnostic.itemName, language);
        setSafetySummary(fda.summary);
        setSafetySources(fda.sources);
      } catch {
        setSafetyError(upg.errors.recallFailed);
      }
    } finally {
      setSafetyLoading(false);
    }
  };

  const diag = viewItem.diagnostic;
  const isInconclusive = Boolean(diag.isInconclusive || (diag.confidence > 0 && diag.confidence < 35));
  const isSpoiled = !isInconclusive && (diag.verdict === 'Spoiled / Unsafe' || diag.freshnessScore < 50);
  const isWarning = !isInconclusive && !isSpoiled && (diag.verdict === 'Consume Soon' || diag.freshnessScore < 85);
  const verdictLabel = isInconclusive
    ? v2.safety.inconclusiveTitle
    : isSpoiled
      ? t.scanner.verdictSpoiled
      : isWarning
        ? t.scanner.verdictSoon
        : t.scanner.verdictFresh;
  const isLoggedInPantry = pantryIds.has(activeItem.id);

  const engineBadgeLabel = !activeItem.isLiveAiScan
    ? upg.engine.badgeSample
    : activeItem.analysisEngine === 'edge-offline'
      ? upg.engine.badgeEdge
      : upg.engine.badgeGemini;

  const loaderMessages = [upg.loader.step1, upg.loader.step2, upg.loader.step3];

  const handleLogClick = () => {
    if (!isSignedIn) {
      setGatePrompt('saveFood');
      return;
    }
    setGatePrompt(null);
    onLogToPantry(activeItem);
    setJustLoggedId(activeItem.id);
    trackEvent('pantry_item_saved', { language, category: diag.category });
    setTimeout(() => setJustLoggedId(null), 2200);
  };

  const handleShareResult = async () => {
    const shareText = `${diag.itemName}: ${verdictLabel} (${diag.freshnessScore}%) — ${diag.shelfLifeEstimate}.`;
    trackEvent('share_clicked', { language, category: diag.category });
    try {
      if (navigator.share) {
        await navigator.share({
          title: t.appName,
          text: shareText,
          url: window.location.origin,
        });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText} ${window.location.origin}`);
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2400);
      }
    } catch {
      // Ignore cancelled share sheet
    }
  };

  const handleSelectFeedbackRating = (rating: 'helpful' | 'needs_work') => {
    if (!isSignedIn) {
      setGatePrompt('feedback');
      return;
    }
    setGatePrompt(null);
    setFeedbackChoice(rating);
  };

  const handleSubmitFeedback = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!feedbackChoice || !isSignedIn) return;
    setFeedbackSent(true);
    trackEvent('feedback_submitted', { rating: feedbackChoice, language });
    try {
      await apiFetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: feedbackChoice,
          itemName: diag.itemName,
          comment: feedbackComment.trim(),
          language,
        }),
      });
      if (onSubmitFeedbackToCloud) {
        await onSubmitFeedbackToCloud(feedbackChoice, diag.itemName, feedbackComment.trim());
      }
    } catch {
      // Non-blocking
    }
  };

  const resultSpeechText = [
    `${diag.itemName}.`,
    `${verdictLabel}. ${diag.verdictAction}.`,
    `${diag.freshnessScore}%.`,
    `${t.scanner.shelfLifeLabel}: ${diag.shelfLifeEstimate}.`,
    isSpoiled ? diag.microbialSummary : '',
    `${t.scanner.bestStorageLabel}: ${diag.storageRecommendation}`,
  ]
    .filter(Boolean)
    .join(' ');

  const isResultSpeaking = speakingKey === 'scan-result';
  const isResultLoading = loadingKey === 'scan-result';
  const isSafetySpeaking = speakingKey === 'safety-result';
  const isSafetyLoading = loadingKey === 'safety-result';

  const defectTitleMap: Record<string, string> = {
    bruising: v2.defects.bruising,
    discoloration: v2.defects.discoloration,
    mold_like: v2.defects.moldLike,
    physical_damage: v2.defects.physicalDamage,
  };

  const defectLevelLabel = (lvl: string) => {
    if (lvl === 'severe') return v2.defects.severe;
    if (lvl === 'moderate') return v2.defects.moderate;
    if (lvl === 'mild') return v2.defects.mild;
    return v2.defects.none;
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
      <div className="fqi-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#059669] dark:text-[#34D399]">
              Optical &amp; Label Screening
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#18201B] dark:text-[#F2F7F4] mt-1">
              {t.scanner.title}
            </h1>
            <p className="text-sm text-[#526056] dark:text-[#9EB3A6] mt-1">{t.scanner.subtitle}</p>
            <p className="text-xs text-[#526056] dark:text-[#9EB3A6] mt-1">{extra.trustLine}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Scanner Mode Tabs: Food Photo AI vs Barcode, FSSAI & Name Search */}
            <div className="flex items-center gap-1 p-1 bg-[#ECFDF5] dark:bg-[#16261E] border border-[#D1FAE5] dark:border-[#22352C] rounded-xl">
              <button
                type="button"
                onClick={() => setScannerMode('photo')}
                className={`relative min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  scannerMode === 'photo'
                    ? 'bg-white dark:bg-[#111C17] text-[#047857] dark:text-[#34D399] shadow-xs'
                    : 'text-[#526056] dark:text-[#9EB3A6] hover:text-[#18201B] dark:hover:text-[#F2F7F4]'
                }`}
              >
                <ScanLine className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
                <span>{v2.scannerModes.photoTab}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setScannerMode('barcode');
                }}
                className={`relative min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  scannerMode === 'barcode'
                    ? 'bg-white dark:bg-[#111C17] text-[#047857] dark:text-[#34D399] shadow-xs'
                    : 'text-[#526056] dark:text-[#9EB3A6] hover:text-[#18201B] dark:hover:text-[#F2F7F4]'
                }`}
              >
                <Barcode className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
                <span>Barcode, FSSAI &amp; Food Search</span>
              </button>
            </div>

            <div className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-xl bg-[#FEF3C7]/75 dark:bg-[#F59E0B]/15 border border-[#FCD34D]/60 dark:border-[#F59E0B]/30 text-xs font-semibold text-[#92400E] dark:text-[#FBBF24]">
              <Cpu className="w-3.5 h-3.5 shrink-0" />
              <span>{upg.engine.badgeGemini}</span>
            </div>
          </div>

          <p className="text-[11px] font-medium text-[#526056] dark:text-[#9EB3A6]">
            Quick photo tips: Use bright natural light · Center the food item · Crop tightly before checking.
          </p>
        </div>

        <div className="lg:col-span-4 min-h-[160px] bg-[#121B16]">
          <img
            src={scannerProduceImg}
            alt="Fresh mango, green apple, and blueberries arranged for surface quality inspection"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="food-category-hint" className="text-xs font-medium text-[#565E59] dark:text-[#9CAE9E]">
                Category
              </label>
              <select
                id="food-category-hint"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#121B16] border border-[#E3E6DF] dark:border-[#26352D] text-xs font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A] dark:focus:border-[#34D399]"
              >
                {FOOD_CATEGORY_OPTIONS.map((catOpt) => (
                  <option key={catOpt} value={catOpt}>
                    {catOpt}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="storage-condition" className="text-xs font-medium text-[#565E59] dark:text-[#9CAE9E]">
                {t.scanner.storageLabel}
              </label>
              <select
                id="storage-condition"
                disabled={isRecalibrating}
                value={storageCondition}
                onChange={(e) => handleStorageChange(e.target.value as StorageCondition)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#121B16] border border-[#E3E6DF] dark:border-[#26352D] text-xs font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A] dark:focus:border-[#34D399] disabled:opacity-60"
              >
                {STORAGE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {translateStorageLabel(opt, language)}
                  </option>
                ))}
              </select>
              {isRecalibrating && (
                <Loader2 className="w-4 h-4 text-[#12382A] dark:text-[#34D399] animate-spin" aria-label={t.scanner.updating} />
              )}
            </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {scannerMode === 'barcode' ? (
          <motion.div
            key="barcode-panel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          >
            <BarcodeScannerPanel
              language={language}
              storageCondition={storageCondition}
              isSignedIn={isSignedIn}
              isCloudSignedIn={isCloudSignedIn}
              timezone={timezone}
              onRequireSignIn={onRequireSignIn}
              onRecordScanHistory={onRecordScanHistory}
              initialBarcode={handoffBarcode}
              onConsumeInitialBarcode={() => setHandoffBarcode(null)}
              onSaveProductToPantry={(item) => {
                onLogToPantry(item);
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="photo-panel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          >
          {/* Left: Drag-and-Drop Food Upload Zone, Preview & Controls */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={(e) => {
                setIsDraggingOver(false);
                handleDrop(e);
              }}
              onClick={() => fileInputTriggerRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputTriggerRef.current?.click();
                }
              }}
              aria-label={wsStrings.dropzoneTitle}
              className={`rounded-2xl border-2 border-dashed px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all cursor-pointer ${
                isDraggingOver
                  ? 'border-[#12382A] bg-[#12382A]/10 dark:bg-[#34D399]/15 scale-[1.005]'
                  : 'border-[#E3E6DF] dark:border-[#26352D] bg-white dark:bg-[#121B16] hover:border-[#12382A] dark:hover:border-[#34D399]'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] dark:bg-[#10B981]/15 flex items-center justify-center shrink-0">
                  <Upload className="w-5 h-5 text-[#059669] dark:text-[#34D399]" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#18201B] dark:text-[#F2F7F4] truncate">
                    {wsStrings.dropzoneTitle}
                  </p>
                  <p className="text-xs text-[#526056] dark:text-[#9EB3A6] truncate">
                    {wsStrings.dropzoneHint}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => fileInputTriggerRef.current?.click()}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{wsStrings.dropzoneBrowse}</span>
                </button>
                <button
                  type="button"
                  onClick={isCameraActive ? stopCamera : startCamera}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#ECFDF5] dark:bg-[#16261E] hover:bg-[#D1FAE5] dark:hover:bg-[#1E3328] text-[#047857] dark:text-[#34D399] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{wsStrings.dropzoneCamera}</span>
                </button>
              </div>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={(e) => {
                setIsDraggingOver(false);
                handleDrop(e);
              }}
              className={`relative rounded-[20px] overflow-hidden bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] shadow-sm aspect-[4/3] w-full ${
                spectralMode ? 'cursor-crosshair' : ''
              }`}
            >
              {isCameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    spectralMode ? 'contrast-125 saturate-150 hue-rotate-15' : ''
                  }`}
                />
              ) : (
                <ProduceImage
                  src={uploadedPhotoDraft?.previewUrl || activeItem.imageUrl}
                  alt={uploadedPhotoDraft ? 'Uploaded food photo preview' : diag.itemName}
                  isScanning={isAnalyzing}
                  className={`w-full h-full object-cover transition-all duration-200 ${
                    spectralMode ? 'contrast-125 saturate-150 brightness-105' : ''
                  }`}
                />
              )}

              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
                <div className="bv-glass-panel rounded-lg px-3 py-1.5 flex items-center gap-2 text-xs font-medium text-[#1B1E1C] dark:text-[#F2F5F2]">
                  <span className="font-mono font-semibold text-[#12382A] dark:text-[#34D399] tabular-nums">
                    {isCameraActive
                      ? t.scanner.liveFeed
                      : uploadedPhotoDraft
                        ? 'Uploaded Photo'
                        : activeItem.isLiveAiScan
                          ? t.scanner.aiChecked
                          : t.scanner.sampleTag}
                  </span>
                  <span className="text-[#565E59] dark:text-[#9CAE9E]" aria-hidden="true">·</span>
                  <span className="truncate max-w-[140px] sm:max-w-xs">
                    {isCameraActive
                      ? t.scanner.readyToSnap
                      : uploadedPhotoDraft
                        ? 'Ready for inspection'
                        : diag.itemName}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSpectralMode((v) => !v)}
                    aria-pressed={spectralMode}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      spectralMode
                        ? 'bg-[#12382A] text-white'
                        : 'bg-white/95 dark:bg-[#121B16]/95 text-[#1B1E1C] dark:text-[#F2F5F2] border border-[#E3E6DF] dark:border-[#26352D] hover:bg-white dark:hover:bg-[#1A2620]'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t.scanner.clearView}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGrid((v) => !v)}
                    aria-pressed={showGrid}
                    aria-label={t.scanner.toggleGrid}
                    className={`min-h-[36px] min-w-[36px] px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer ${
                      showGrid
                        ? 'bg-[#12382A] dark:bg-[#34D399]/20 border border-[#12382A] dark:border-[#34D399]/40 text-white dark:text-[#34D399]'
                        : 'bg-white/95 dark:bg-[#121B16]/95 text-[#1B1E1C] dark:text-[#F2F5F2] border border-[#E3E6DF] dark:border-[#26352D] hover:bg-white dark:hover:bg-[#1A2620]'
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {showGrid && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="pointer-events-none absolute inset-5 sm:inset-8"
                  >
                    <div className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-[#12382A] dark:border-[#34D399] rounded-tl-xl" />
                    <div className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-[#12382A] dark:border-[#34D399] rounded-tr-xl" />
                    <div className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-[#12382A] dark:border-[#34D399] rounded-bl-xl" />
                    <div className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-[#12382A] dark:border-[#34D399] rounded-br-xl" />
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {isAnalyzing && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="absolute inset-0 bg-[#0B110E]/50 backdrop-blur-[2px] flex flex-col items-center justify-center z-20 p-4"
                  >
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={SPRING_SNAPPY}
                      className="bv-glass-panel rounded-2xl px-5 py-4 max-w-sm w-full shadow-lg space-y-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative w-8 h-8 flex items-center justify-center shrink-0">
                          <motion.span
                            aria-hidden="true"
                            animate={{ scale: [1, 1.35, 1], opacity: [0.45, 0, 0.45] }}
                            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                            className="absolute inset-0 rounded-full border border-[#12382A] dark:border-[#34D399]"
                          />
                          <Loader2 className="w-5 h-5 text-[#12382A] dark:text-[#34D399] animate-spin" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#1B1E1C] dark:text-[#F2F5F2]">{t.scanner.analyzingTitle}</p>
                          <AnimatePresence mode="wait">
                            <motion.p
                              key={loaderStep}
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.18 }}
                              className="text-xs text-[#565E59] dark:text-[#9CAE9E] truncate"
                            >
                              {loaderMessages[loaderStep]}
                            </motion.p>
                          </AnimatePresence>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        {loaderMessages.map((msg, idx) => (
                          <div
                            key={msg}
                            className={`h-1.5 rounded-full transition-colors duration-300 ${
                              idx <= loaderStep ? 'bg-[#12382A] dark:bg-[#34D399]' : 'bg-[#E3E6DF] dark:bg-[#26352D]'
                            }`}
                          />
                        ))}
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {!isAnalyzing && (
                <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-3">
                  <div className="bv-glass-panel rounded-2xl px-3.5 py-2 flex items-center justify-between gap-4 w-full">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] truncate">
                        {isCameraActive
                          ? t.scanner.cameraPrompt
                          : `${diag.itemName} · ${diag.shelfLifeEstimate}`}
                      </p>
                      <p className="text-[11px] text-[#565E59] dark:text-[#9CAE9E] truncate">
                        {isCameraActive ? t.scanner.cameraHint : t.scanner.dropHint}
                      </p>
                    </div>
                    {!isCameraActive && (
                      <span className="font-mono text-xs font-bold tabular-nums text-[#12382A] dark:text-[#34D399] shrink-0">
                        {diag.freshnessScore}/100
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {detectedPhotoBarcode && (
              <div className="rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#12382A] dark:text-[#34D399]">
                  <Barcode className="w-4 h-4 shrink-0" />
                  <span>#{detectedPhotoBarcode}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setHandoffBarcode(detectedPhotoBarcode);
                    setScannerMode('barcode');
                  }}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[#12382A] hover:bg-[#0B261C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{v2.barcode.lookupBtn}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {(errorMessage || cameraError) && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 px-4 py-3 text-xs text-rose-900 dark:text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#B91C1C] dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMessage || cameraError}</span>
                </div>
                {analysisAuthNeeded && (
                  <button
                    type="button"
                    onClick={onRequireSignIn}
                    className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#12382A] hover:bg-[#0B261C] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{t.auth.signIn}</span>
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <motion.button
                type="button"
                whileHover={isAnalyzing ? undefined : { y: -1 }}
                whileTap={isAnalyzing ? undefined : { scale: 0.985 }}
                transition={SPRING_SNAPPY}
                disabled={isAnalyzing}
                onClick={handleAnalyzeActiveOrCamera}
                className="bv-btn-sheen sm:col-span-6 min-h-[48px] px-5 py-3 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(5,150,105,0.45)] transition-colors duration-150 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#BEF264]" />
                <span>{isCameraActive ? t.scanner.snapAndCheck : t.scanner.analyzeWithAi}</span>
              </motion.button>

              <button
                type="button"
                onClick={isCameraActive ? stopCamera : startCamera}
                className="sm:col-span-3 min-h-[48px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#121B16] hover:bg-[#EEF3EE] dark:hover:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] text-[#1B1E1C] dark:text-[#F2F5F2] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isCameraActive ? (
                  <VideoOff className="w-4 h-4 text-[#565E59] dark:text-[#9CAE9E]" />
                ) : (
                  <Camera className="w-4 h-4 text-[#12382A] dark:text-[#34D399]" />
                )}
                <span>{isCameraActive ? t.scanner.stopCamera : t.scanner.liveCamera}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputTriggerRef.current?.click()}
                className="sm:col-span-3 min-h-[48px] px-4 py-2.5 rounded-xl bg-white dark:bg-[#121B16] hover:bg-[#EEF3EE] dark:hover:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] text-[#1B1E1C] dark:text-[#F2F5F2] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" />
                <span>{t.scanner.uploadPhoto}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#565E59] dark:text-[#9CAE9E]">
              <p className="inline-flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-[#12382A] dark:text-[#34D399] shrink-0" />
                <span>{extra.photoPrivacyNote}</span>
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E]">
                  {t.scanner.examplesHeading}
                </span>
                <span className="text-xs text-[#565E59] dark:text-[#9CAE9E]">{t.scanner.examplesHint}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {samples.map((rawSample) => {
                  const sample = localizeItemForView(rawSample, language);
                  const isSelected = activeItem.id === rawSample.id && !isCameraActive;
                  const sampleVerdict =
                    sample.diagnostic.freshnessScore < 50
                      ? t.scanner.verdictSpoiled
                      : sample.diagnostic.freshnessScore < 85
                        ? t.scanner.verdictSoon
                        : t.scanner.verdictFresh;
                  return (
                    <button
                      key={rawSample.id}
                      type="button"
                      onClick={() => {
                        stopCamera();
                        setUploadedPhotoDraft(null);
                        setAnalysisAuthNeeded(false);
                        setErrorMessage(null);
                        setCacheHitNotice(false);
                        onSelectSample(rawSample);
                      }}
                      className={`w-full group text-left rounded-xl p-2 border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-white dark:bg-[#121B16] border-[#12382A] dark:border-[#34D399] ring-1 ring-[#12382A]/25 dark:ring-[#34D399]/25'
                          : 'bg-white dark:bg-[#121B16] border-[#E3E6DF] dark:border-[#26352D] hover:border-[#12382A]/40 dark:hover:border-[#34D399]/40'
                      }`}
                    >
                      <div className="aspect-[4/3] rounded-lg overflow-hidden mb-2 bg-[#EEF3EE] dark:bg-[#1A2620]">
                        <ProduceImage
                          src={sample.imageUrl}
                          alt={sample.diagnostic.itemName}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                        />
                      </div>
                      <p className="text-xs font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] truncate">
                        {sample.diagnostic.itemName}
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-[#565E59] dark:text-[#9CAE9E] mt-0.5 truncate">
                        {sample.diagnostic.freshnessScore}% · {sampleVerdict}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Result Card, Defect Signals & Safety Notice */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {scanSuccessName && (
              <div
                role="status"
                className="fqi-celebrate-in rounded-xl bg-[#ECFDF5] dark:bg-[#10B981]/15 border border-[#A7F3D0] dark:border-[#34D399]/35 px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-[#047857] dark:text-[#34D399]"
              >
                <span className="inline-flex items-center gap-2 font-semibold truncate">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">Screening complete for {scanSuccessName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setScanSuccessName(null)}
                  className="text-[11px] font-semibold underline shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}
            {isInconclusive && (
              <div
                role="status"
                className="rounded-2xl bg-amber-50 dark:bg-amber-950/45 border border-amber-300 dark:border-amber-500/40 p-4 shadow-sm flex items-start gap-3"
              >
                <HelpCircle className="w-5 h-5 text-[#B45309] dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-bold text-[#78350F] dark:text-amber-100">
                    {v2.safety.inconclusiveTitle}
                  </h2>
                  <p className="text-xs text-[#78350F] dark:text-amber-200/90 mt-1 leading-relaxed">
                    {diag.inconclusiveReason || v2.safety.inconclusiveHint}
                  </p>
                </div>
              </div>
            )}

            {isSpoiled && (
              <div
                role="alert"
                className="rounded-2xl bg-[#FEF2F2] dark:bg-rose-950/45 border border-[#FECDD3] dark:border-rose-500/35 p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-[#B91C1C] dark:text-rose-400 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-[#1B1E1C] dark:text-rose-100">
                        {t.scanner.spoilageAlertTitle}
                      </h2>
                      <span className="font-mono text-[11px] font-semibold text-[#B91C1C] dark:text-rose-300 uppercase">
                        {t.scanner.highRisk}
                      </span>
                    </div>
                    <p className="text-xs text-[#565E59] dark:text-rose-200/90 mt-1 leading-relaxed">
                      {diag.microbialSummary}
                    </p>
                    {diag.spoilageFlags.length > 0 && (
                      <ul className="mt-2 space-y-1 text-xs text-rose-900 dark:text-rose-200">
                        {diag.spoilageFlags.map((flag, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span aria-hidden="true">•</span>
                            <span>{flag}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onResolveSpoilage(activeItem.id, 'composted')}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#121B16] hover:bg-rose-100/60 dark:hover:bg-[#1A2620] border border-rose-200 dark:border-rose-500/35 text-xs font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Recycle className="w-3.5 h-3.5 text-[#12382A] dark:text-[#34D399]" />
                        <span>{t.scanner.markComposted}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveSpoilage(activeItem.id, 'discarded')}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.scanner.throwAwaySafely}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="fqi-card rounded-2xl p-5 sm:p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#565E59] dark:text-[#9CAE9E] mb-3">
                    <div className="flex items-center gap-2 truncate">
                      <span
                        title={v2.safety.uncalibratedNote}
                        className="font-mono font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] tabular-nums"
                      >
                        {diag.confidence.toFixed(0)}% {t.scanner.confidence}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{diag.category}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        trackEvent('voice_listen', { target: 'scan_result', language });
                        void speak(resultSpeechText, language, 'scan-result');
                      }}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                        isResultSpeaking
                          ? 'bg-[#12382A] dark:bg-[#34D399] text-white dark:text-[#0B110E]'
                          : 'bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-[#12382A] dark:text-[#34D399]'
                      }`}
                    >
                      {isResultLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isResultSpeaking ? (
                        <Square className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isResultLoading
                          ? t.scanner.loadingVoice
                          : isResultSpeaking
                            ? t.scanner.stopVoice
                            : t.scanner.listenResult}
                      </span>
                    </button>
                  </div>

                  {/* Engine attribution & 0ms cache badge */}
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                        activeItem.analysisEngine === 'edge-offline'
                          ? 'bg-amber-50 dark:bg-amber-950/50 text-[#B45309] dark:text-amber-300 border border-amber-200 dark:border-amber-500/35'
                          : activeItem.isLiveAiScan
                            ? 'bg-[#EEF3EE] dark:bg-[#1A2620] text-[#12382A] dark:text-[#34D399] border border-[#E3E6DF] dark:border-[#26352D]'
                            : 'bg-[#FAF8F4] dark:bg-[#1A2620] text-[#565E59] dark:text-[#9CAE9E] border border-[#E3E6DF] dark:border-[#26352D]'
                      }`}
                    >
                      <Cpu className="w-3 h-3 shrink-0" />
                      <span>{engineBadgeLabel}</span>
                    </span>
                    {cacheHitNotice && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#EEF3EE] dark:bg-[#1A2620] text-[#15803D] dark:text-[#34D399] border border-[#E3E6DF] dark:border-[#26352D]">
                        <Zap className="w-3 h-3 shrink-0" />
                        <span>{upg.engine.cachedInstant}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-5 pb-5 border-b border-[#E3E6DF] dark:border-[#26352D]">
                    <FreshnessRing score={diag.freshnessScore} size={96} strokeWidth={8} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 mb-1">
                        {isInconclusive ? (
                          <HelpCircle className="w-4 h-4 text-[#B45309] dark:text-amber-400 shrink-0" />
                        ) : isSpoiled ? (
                          <ShieldAlert className="w-4 h-4 text-[#B91C1C] dark:text-rose-400 shrink-0" />
                        ) : isWarning ? (
                          <Clock className="w-4 h-4 text-[#B45309] dark:text-amber-400 shrink-0" />
                        ) : (
                          <ShieldCheck className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0" />
                        )}
                        <span
                          className={`text-xs font-bold uppercase tracking-wide font-mono ${
                            isInconclusive
                              ? 'text-[#B45309] dark:text-amber-300'
                              : isSpoiled
                                ? 'text-[#B91C1C] dark:text-rose-400'
                                : isWarning
                                  ? 'text-[#B45309] dark:text-amber-300'
                                  : 'text-[#15803D] dark:text-[#34D399]'
                          }`}
                        >
                          {diag.verdictAction}
                        </span>
                      </div>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#1B1E1C] dark:text-[#F2F5F2] leading-tight">
                        {verdictLabel}
                      </h2>
                      <p className="text-sm font-semibold text-[#565E59] dark:text-[#9CAE9E] mt-0.5 truncate">
                        {diag.itemName}
                      </p>
                    </div>
                  </div>

                  <div className="py-4 border-b border-[#E3E6DF] dark:border-[#26352D] grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-[#565E59] dark:text-[#9CAE9E]">
                        {t.scanner.shelfLifeLabel}
                      </p>
                      <p className="text-sm font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] mt-0.5">
                        {isRecalibrating ? t.scanner.updating : diag.shelfLifeEstimate}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-[#565E59] dark:text-[#9CAE9E]">
                        {t.scanner.vitaminsLabel}
                      </p>
                      <p className="text-sm font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] mt-0.5">
                        {diag.nutritionalRetention}
                      </p>
                    </div>
                  </div>

                  <div className="py-4 border-b border-[#E3E6DF] dark:border-[#26352D] divide-y divide-[#E3E6DF] dark:divide-[#26352D]">
                    <SegmentedMeter
                      label={t.scanner.firmnessLabel}
                      score={diag.surfaceTextureScore}
                      note={diag.surfaceTextureNote}
                    />
                    <SegmentedMeter
                      label={t.scanner.colorLabel}
                      score={diag.browningIndexScore}
                      note={diag.browningIndexNote}
                    />
                    <SegmentedMeter
                      label={t.scanner.moistureLabel}
                      score={diag.moistureLevelScore}
                      note={diag.moistureLevelNote}
                    />
                  </div>

                  {diag.defectIndicators && diag.defectIndicators.length > 0 && (
                    <div className="py-3.5 border-b border-[#E3E6DF] dark:border-[#26352D] space-y-2">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-[#565E59] dark:text-[#9CAE9E]">
                        {v2.defects.heading}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {diag.defectIndicators.map((ind) => (
                          <div
                            key={ind.type}
                            className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] px-2.5 py-2 text-xs"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] truncate">
                                {defectTitleMap[ind.type] || ind.type}
                              </span>
                              <span
                                className={`font-mono text-[10px] font-bold uppercase ${
                                  ind.level === 'severe'
                                    ? 'text-[#B91C1C] dark:text-rose-400'
                                    : ind.level === 'moderate' || ind.level === 'mild'
                                      ? 'text-[#B45309] dark:text-amber-300'
                                      : 'text-[#15803D] dark:text-[#34D399]'
                                }`}
                              >
                                {defectLevelLabel(ind.level)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="py-4 space-y-3">
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-[#565E59] dark:text-[#9CAE9E] mb-1">
                        {t.scanner.bestStorageLabel} ({translateStorageLabel(storageCondition, language)})
                      </p>
                      <p className="text-xs sm:text-sm text-[#1B1E1C] dark:text-[#F2F5F2] leading-relaxed">
                        {diag.storageRecommendation}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] px-3 py-2 text-[11px] text-[#565E59] dark:text-[#9CAE9E] flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>{diag.visualDisclaimer || v2.safety.visualDisclaimer}</span>
                    </div>

                    {(() => {
                      const visualReport = computeVisualScreeningIndicators(viewItem);
                      return (
                        <details className="rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] px-3 py-2 text-xs group">
                          <summary className="cursor-pointer font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] flex items-center justify-between gap-2 list-none">
                            <span>{visualReport.heading} · How indicators are calculated</span>
                            <span className="font-mono text-[10px] text-[#12382A] dark:text-[#34D399]">
                              View formulas
                            </span>
                          </summary>
                          <div className="pt-2.5 mt-2 border-t border-[#E3E6DF] dark:border-[#26352D] space-y-2">
                            {visualReport.indicators.map((ind) => (
                              <div key={ind.id} className="space-y-0.5 text-[11px]">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">
                                    {ind.label}
                                  </span>
                                  <span className="font-mono font-bold tabular-nums text-[#565E59] dark:text-[#9CAE9E]">
                                    {ind.valueLabel}
                                  </span>
                                </div>
                                <p className="font-mono text-[10px] text-[#565E59] dark:text-[#9CAE9E]">
                                  {ind.formula}
                                </p>
                              </div>
                            ))}
                            <p className="text-[11px] text-[#B45309] dark:text-amber-300 pt-1">
                              {visualReport.screeningNotice}
                            </p>
                          </div>
                        </details>
                      );
                    })()}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                      <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] p-3 space-y-1">
                        <p className="font-mono font-semibold uppercase tracking-wider text-[#12382A] dark:text-[#34D399]">
                          Observable Surface Cues
                        </p>
                        <p className="text-[#565E59] dark:text-[#9CAE9E] leading-relaxed">
                          Pigment maturity, surface bruising, wilt hydration, visible fungal spores, and printed label OCR.
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] p-3 space-y-1">
                        <p className="font-mono font-semibold uppercase tracking-wider text-[#B45309] dark:text-amber-300 flex items-center gap-1">
                          <Microscope className="w-3 h-3 shrink-0" />
                          <span>Requires Lab Testing</span>
                        </p>
                        <p className="text-[#565E59] dark:text-[#9CAE9E] leading-relaxed">
                          Bacteria (Salmonella/Listeria), pesticides, aflatoxins, heavy metals, and chemical adulterants cannot be measured by photo.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isWarning && diag.spoilageFlags.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowFlagModal((v) => !v)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-[#B45309]/40 dark:border-amber-400/70 text-xs font-semibold text-[#B45309] dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-amber-500/25 transition-colors cursor-pointer"
                        >
                          {showFlagModal
                            ? t.scanner.hideProblemSpots
                            : `${t.scanner.seeProblemSpots} (${diag.spoilageFlags.length})`}
                        </button>
                      )}

                      {isWarning && (
                        <button
                          type="button"
                          onClick={onOpenRescueRecipes}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-xs font-semibold text-[#12382A] dark:text-[#34D399] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Utensils className="w-3.5 h-3.5" />
                          <span>{t.scanner.findRecipes}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={safetyLoading}
                        onClick={() => void handleSafetySearch()}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] disabled:opacity-60 text-xs font-semibold text-[#12382A] dark:text-[#34D399] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {safetyLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : !isSignedIn ? (
                          <Lock className="w-3.5 h-3.5" />
                        ) : (
                          <Globe className="w-3.5 h-3.5" />
                        )}
                        <span>{safetyLoading ? t.scanner.checkingRecalls : t.scanner.checkRecalls}</span>
                      </button>
                    </div>

                    {!isSignedIn && gatePrompt && (
                      <SignInGateCard
                        compact
                        title={
                          gatePrompt === 'recalls'
                            ? adminStr.gates.recallsTitle
                            : gatePrompt === 'saveFood'
                              ? adminStr.gates.saveFoodTitle
                              : adminStr.gates.feedbackSignInHint
                        }
                        description={
                          gatePrompt === 'recalls'
                            ? adminStr.gates.recallsDesc
                            : gatePrompt === 'saveFood'
                              ? adminStr.gates.saveFoodDesc
                              : adminStr.gates.supportDesc
                        }
                        language={language}
                        onSignIn={onRequireSignIn}
                        onGuestSignIn={onGuestSignIn}
                      />
                    )}

                    {isWarning && showFlagModal && diag.spoilageFlags.length > 0 && (
                      <ul className="space-y-1.5 text-xs text-[#78350F] dark:text-amber-200 bg-amber-50/70 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-500/35 rounded-xl p-3">
                        {diag.spoilageFlags.map((flag, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span aria-hidden="true">•</span>
                            <span>{flag}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {safetyError && (
                              <div
                        role="alert"
                        className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-900 dark:text-rose-200 flex items-start justify-between gap-2.5"
                      >
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-[#B91C1C] dark:text-rose-400 shrink-0 mt-0.5" />
                          <span>{safetyError}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleSafetySearch()}
                          className="font-semibold text-[#B91C1C] dark:text-rose-300 hover:underline shrink-0 cursor-pointer"
                        >
                          {t.scanner.retry}
                        </button>
                      </div>
                    )}

                    {safetySummary && (
                      <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[#12382A] dark:text-[#34D399] font-semibold">
                            {t.scanner.recallHeading} · {diag.itemName}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              trackEvent('voice_listen', { target: 'safety_result', language });
                              void speak(safetySummary, language, 'safety-result');
                            }}
                            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                              isSafetySpeaking
                                ? 'bg-[#12382A] dark:bg-[#34D399] text-white dark:text-[#0B110E]'
                                : 'bg-[#EEF3EE] dark:bg-[#121B16] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-[#12382A] dark:text-[#34D399]'
                            }`}
                          >
                            {isSafetyLoading ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : isSafetySpeaking ? (
                              <Square className="w-3 h-3" />
                            ) : (
                              <Volume2 className="w-3 h-3" />
                            )}
                            <span>
                              {isSafetySpeaking ? t.scanner.stopVoice : t.scanner.listenSafety}
                            </span>
                          </button>
                        </div>
                        <p className="text-xs text-[#1B1E1C] dark:text-[#F2F5F2] leading-relaxed whitespace-pre-wrap">
                          {safetySummary}
                        </p>
                        {safetySources.filter((src) => isSafeHttpUrl(src.uri)).length > 0 && (
                          <div className="pt-2 border-t border-[#E3E6DF] dark:border-[#26352D] flex flex-col gap-1">
                            {safetySources
                              .filter((src) => isSafeHttpUrl(src.uri))
                              .map((src, i) => (
                                <a
                                  key={`${src.uri}-${i}`}
                                  href={src.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#12382A] dark:text-[#34D399] hover:underline truncate"
                                >
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{src.title || src.uri}</span>
                                </a>
                              ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={handleLogClick}
                      className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#12382A] hover:bg-[#0B261C] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      {justLoggedId === activeItem.id || (isSignedIn && isLoggedInPantry) ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>
                            {justLoggedId === activeItem.id ? t.scanner.savedNow : t.scanner.alreadySaved}
                          </span>
                        </>
                      ) : (
                        <>
                          {!isSignedIn && <Lock className="w-4 h-4" />}
                          <span>{t.scanner.saveToMyFood}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onOpenDetails}
                      className="min-h-[48px] px-4 py-3 rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-[#1B1E1C] dark:text-[#F2F5F2] text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>{t.scanner.moreDetails}</span>
                      <ArrowRight className="w-4 h-4 text-[#565E59] dark:text-[#9CAE9E]" />
                    </button>
                  </div>

                  <div className="pt-3 border-t border-[#E3E6DF] dark:border-[#26352D] space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleShareResult()}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-[#1B1E1C] dark:text-[#F2F5F2] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          {shareCopied ? (
                            <Check className="w-3.5 h-3.5 text-[#12382A] dark:text-[#34D399]" />
                          ) : (
                            <Share2 className="w-3.5 h-3.5 text-[#12382A] dark:text-[#34D399]" />
                          )}
                          <span>{shareCopied ? extra.shareCopied : extra.shareBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => exportSingleDiagnosticPdf(viewItem)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-[#1B1E1C] dark:text-[#F2F5F2] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#12382A] dark:text-[#34D399]" />
                          <span>Export PDF</span>
                        </button>
                      </div>

                      {feedbackSent ? (
                        <span className="text-[#15803D] dark:text-[#34D399] font-semibold inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>{extra.feedbackThanks}</span>
                        </span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[#565E59] dark:text-[#9CAE9E]">{extra.feedbackQuestion}</span>
                          <button
                            type="button"
                            onClick={() => handleSelectFeedbackRating('helpful')}
                            className={`min-h-[34px] px-2.5 py-1 rounded-lg font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                              feedbackChoice === 'helpful'
                                ? 'bg-[#12382A] text-white'
                                : 'bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#12382A]/15 dark:hover:bg-[#34D399]/20 hover:text-[#12382A] dark:hover:text-[#34D399] text-[#565E59] dark:text-[#9CAE9E]'
                            }`}
                          >
                            <ThumbsUp className="w-3 h-3" />
                            <span>{extra.helpfulYes}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectFeedbackRating('needs_work')}
                            className={`min-h-[34px] px-2.5 py-1 rounded-lg font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                              feedbackChoice === 'needs_work'
                                ? 'bg-[#B45309] text-white'
                                : 'bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-amber-100/70 dark:hover:bg-amber-500/20 hover:text-[#B45309] dark:hover:text-amber-300 text-[#565E59] dark:text-[#9CAE9E]'
                            }`}
                          >
                            <ThumbsDown className="w-3 h-3" />
                            <span>{extra.helpfulNo}</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {feedbackChoice && !feedbackSent && isSignedIn && (
                      <form onSubmit={handleSubmitFeedback} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                          placeholder={adminStr.feedbackCommentPlaceholder}
                          aria-label={adminStr.feedbackCommentPlaceholder}
                          className="flex-1 min-h-[36px] px-3 py-1 rounded-lg bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-xs text-[#1B1E1C] dark:text-[#F2F5F2] placeholder:text-[#565E59] dark:placeholder:text-[#9CAE9E] focus:outline-none focus:border-[#12382A] dark:focus:border-[#34D399]"
                        />
                        <button
                          type="submit"
                          className="min-h-[36px] px-3.5 py-1 rounded-lg bg-[#12382A] hover:bg-[#0B261C] text-white text-xs font-semibold shrink-0 cursor-pointer"
                        >
                          {adminStr.feedbackSendBtn}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </div>
          </div>
        </motion.div>
        )}
      </AnimatePresence>

      <input
        ref={fileInputTriggerRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
        aria-label={t.scanner.uploadPhoto}
      />

      <ImageCropModal
        open={Boolean(cropImageSrc)}
        imageSrc={cropImageSrc}
        language={language}
        onCancel={() => setCropImageSrc(null)}
        onRetakeOrReplace={() => {
          setCropImageSrc(null);
          fileInputTriggerRef.current?.click();
        }}
        onConfirm={({ base64, mimeType, previewUrl }) => {
          setCropImageSrc(null);
          setUploadedPhotoDraft({ base64, mimeType, previewUrl });
          void runDualEngineInspection(base64, mimeType, previewUrl);
        }}
      />
    </section>
  );
};
