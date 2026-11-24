import React, { useEffect, useRef, useState } from 'react';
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
} from 'lucide-react';
import type {
  AnalysisEngine,
  EnginePreference,
  GroundingSource,
  PantryItem,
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
import { useSpeechPlayer } from '../utils/voice';
import { FreshnessRing } from './FreshnessRing';
import { SegmentedMeter } from './SegmentedMeter';
import { ProduceImage } from './ProduceImage';
import { SignInGateCard } from './SignInGateCard';
import { MagneticTiltCard } from './MagneticTiltCard';
import {
  canvasToFastScanPayloads,
  computeSha256Hex,
  fileToCompressedBase64,
  imageUrlToBase64,
} from '../utils/imageHelpers';
import {
  buildScanCacheKey,
  getCachedScanResult,
  setCachedScanResult,
} from '../utils/scanCache';
import {
  analyzeProduceWithEdgeAi,
  runClientOpenFdaFallback,
} from '../services/edgeAiAnalyzer';
import { apiFetch } from '../utils/security';
import { trackEvent } from '../utils/analytics';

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
  pantryIds: Set<string>;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onGuestSignIn?: () => void;
  onSubmitFeedbackToCloud?: (
    rating: 'helpful' | 'needs_work',
    itemName: string,
    comment: string
  ) => Promise<void>;
  language: SupportedLanguage;
}

const STORAGE_OPTIONS: StorageCondition[] = [
  'Refrigerated (4°C)',
  'Crisper Drawer (2°C)',
  'Countertop (21°C)',
];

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
  pantryIds,
  isSignedIn,
  onRequireSignIn,
  onGuestSignIn,
  onSubmitFeedbackToCloud,
  language,
}) => {
  const t = TRANSLATIONS[language];
  const extra = EXTRA_STRINGS[language].scannerConversion;
  const adminStr = ADMIN_STRINGS[language];
  const upg = UPGRADE_STRINGS[language];
  const viewItem = localizeItemForView(activeItem, language);

  const [spectralMode, setSpectralMode] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [storageCondition, setStorageCondition] = useState<StorageCondition>(
    activeItem.storageCondition
  );
  const [enginePreference, setEnginePreference] = useState<EnginePreference>('auto');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loaderStep, setLoaderStep] = useState(0);
  const [cacheHitNotice, setCacheHitNotice] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showFlagModal, setShowFlagModal] = useState(false);
  const [justLoggedId, setJustLoggedId] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [feedbackChoice, setFeedbackChoice] = useState<'helpful' | 'needs_work' | null>(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [gatePrompt, setGatePrompt] = useState<'recalls' | 'saveFood' | 'feedback' | null>(null);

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
    if (isSignedIn) {
      setGatePrompt(null);
    }
  }, [isSignedIn]);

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

    // 0ms SHA-256 + language cache lookup
    const imageSha = await computeSha256Hex(base64);
    const cacheKey = buildScanCacheKey(
      imageSha,
      language,
      storageCondition,
      enginePreference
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

    setIsAnalyzing(true);
    setLoaderStep(0);
    trackEvent('scan_started', { language, hasHint: Boolean(itemHint), enginePreference });

    try {
      let diagnostic: PantryItem['diagnostic'] | null = null;
      let engineUsed: AnalysisEngine = 'edge-offline';

      if (enginePreference === 'auto') {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 11000);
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
              language,
            }),
          });
          const rawBody = await response.text();
          if (response.ok && rawBody) {
            const parsed = JSON.parse(rawBody) as {
              diagnostic?: PantryItem['diagnostic'];
              fallbackToEdge?: boolean;
              engineUsed?: AnalysisEngine;
            };
            if (!parsed.fallbackToEdge && parsed.diagnostic) {
              diagnostic = parsed.diagnostic;
              engineUsed = parsed.engineUsed || 'gemini-vision';
            }
          }
        } catch {
          // Gracefully degrade to browser Edge AI
        } finally {
          clearTimeout(timeoutId);
        }
      }

      if (!diagnostic) {
        diagnostic = await analyzeProduceWithEdgeAi({
          base64,
          mimeType,
          storageCondition,
          language,
          itemHint,
        });
        engineUsed = 'edge-offline';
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
      onScanComplete(scannedItem);
    } catch (err) {
      const message = err instanceof Error ? err.message : upg.errors.readSampleFailed;
      setErrorMessage(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeActiveOrCamera = async () => {
    if (isCameraActive && videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 960;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const { base64, mimeType, firestoreThumbnailUrl } =
        await canvasToFastScanPayloads(canvas);

      stopCamera();
      await runDualEngineInspection(base64, mimeType, firestoreThumbnailUrl);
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
    if (!file) return;
    stopCamera();
    try {
      const { base64, mimeType, firestoreThumbnailUrl } = await fileToCompressedBase64(
        file,
        language
      );
      await runDualEngineInspection(base64, mimeType, firestoreThumbnailUrl);
    } catch (err) {
      const message = err instanceof Error ? err.message : upg.errors.uploadFailed;
      setErrorMessage(message);
    } finally {
      e.target.value = '';
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    stopCamera();
    try {
      const { base64, mimeType, firestoreThumbnailUrl } = await fileToCompressedBase64(
        file,
        language
      );
      await runDualEngineInspection(base64, mimeType, firestoreThumbnailUrl);
    } catch (err) {
      const message = err instanceof Error ? err.message : upg.errors.dropFailed;
      setErrorMessage(message);
    }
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
      const rawBody = await response.text();
      let data: {
        summary?: string;
        sources?: GroundingSource[];
        fallbackToEdge?: boolean;
        error?: string;
      } = {};
      try {
        data = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        data = { fallbackToEdge: true };
      }

      if (!response.ok || data.fallbackToEdge || !data.summary?.trim()) {
        const fda = await runClientOpenFdaFallback(viewItem.diagnostic.itemName, language);
        setSafetySummary(fda.summary);
        setSafetySources(fda.sources);
        return;
      }

      setSafetySummary(data.summary);
      setSafetySources(data.sources || []);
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
  const isSpoiled = diag.verdict === 'Spoiled / Unsafe' || diag.freshnessScore < 50;
  const isWarning = !isSpoiled && (diag.verdict === 'Consume Soon' || diag.freshnessScore < 85);
  const verdictLabel = isSpoiled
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
      // Keep UI acknowledgment non-blocking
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

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E293B] dark:text-slate-100">
            {t.scanner.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{t.scanner.subtitle}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{extra.trustLine}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="ai-engine-mode" className="text-xs font-medium text-slate-600 dark:text-slate-300 inline-flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-[#0D9F6E] dark:text-emerald-400" />
              <span>{upg.engine.modeLabel}:</span>
            </label>
            <select
              id="ai-engine-mode"
              disabled={isAnalyzing}
              value={enginePreference}
              onChange={(e) => setEnginePreference(e.target.value as EnginePreference)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-[#1E293B] dark:text-slate-100 focus:outline-none focus:border-[#0D9F6E] focus:ring-3 focus:ring-[#0D9F6E]/15 disabled:opacity-60"
            >
              <option value="auto">{upg.engine.autoOption}</option>
              <option value="force-edge">{upg.engine.forceEdgeOption}</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="storage-condition" className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.scanner.storageLabel}
            </label>
            <select
              id="storage-condition"
              disabled={isRecalibrating}
              value={storageCondition}
              onChange={(e) => handleStorageChange(e.target.value as StorageCondition)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-[#1E293B] dark:text-slate-100 focus:outline-none focus:border-[#0D9F6E] focus:ring-3 focus:ring-[#0D9F6E]/15 disabled:opacity-60"
            >
              {STORAGE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {translateStorageLabel(opt, language)}
                </option>
              ))}
            </select>
            {isRecalibrating && (
              <Loader2 className="w-4 h-4 text-[#0D9F6E] dark:text-emerald-400 animate-spin" aria-label={t.scanner.updating} />
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Camera / Photo Viewfinder & Examples */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className={`relative rounded-[24px] overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-sm aspect-[4/3] w-full ${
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
                src={activeItem.imageUrl}
                alt={diag.itemName}
                isScanning={isAnalyzing}
                className={`w-full h-full object-cover transition-all duration-200 ${
                  spectralMode ? 'contrast-125 saturate-150 brightness-105' : ''
                }`}
              />
            )}

            <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
              <div className="bv-glass-panel bv-float-slow rounded-full px-3 py-1.5 flex items-center gap-2 text-xs font-medium text-[#1E293B] dark:text-slate-100">
                <span className="font-mono font-semibold text-[#006947] dark:text-emerald-300 tabular-nums">
                  {isCameraActive
                    ? t.scanner.liveFeed
                    : activeItem.isLiveAiScan
                      ? t.scanner.aiChecked
                      : t.scanner.sampleTag}
                </span>
                <span className="text-slate-400 dark:text-slate-500" aria-hidden="true">·</span>
                <span className="truncate max-w-[140px] sm:max-w-xs">
                  {isCameraActive ? t.scanner.readyToSnap : diag.itemName}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSpectralMode((v) => !v)}
                  aria-pressed={spectralMode}
                  className={`min-h-[36px] px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    spectralMode
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-white/90 dark:bg-slate-900/90 text-[#1E293B] dark:text-slate-100 dark:border dark:border-white/15 hover:bg-white dark:hover:bg-slate-800'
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
                  className={`min-h-[36px] min-w-[36px] px-2.5 rounded-full text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer ${
                    showGrid
                      ? 'bg-[#1E293B]/85 dark:bg-emerald-500/20 dark:border dark:border-emerald-400/40 text-white dark:text-emerald-200'
                      : 'bg-white/90 dark:bg-slate-900/90 text-[#1E293B] dark:text-slate-100 dark:border dark:border-white/15 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {showGrid && (
              <div className="pointer-events-none absolute inset-5 sm:inset-8 rounded-[20px]">
                <div className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-[#0D9F6E] rounded-tl-2xl" />
                <div className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-[#0D9F6E] rounded-tr-2xl" />
                <div className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-[#0D9F6E] rounded-bl-2xl" />
                <div className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-[#0D9F6E] rounded-br-2xl" />
              </div>
            )}

            {isAnalyzing && (
              <div className="absolute inset-0 bg-[#090D16]/45 backdrop-blur-[2px] flex flex-col items-center justify-center z-20 p-4">
                <div className="bv-glass-panel rounded-2xl px-5 py-4 max-w-sm w-full shadow-lg space-y-2.5">
                  <div className="flex items-center gap-3">
                    <Loader2 className="w-5 h-5 text-[#006947] dark:text-emerald-400 animate-spin shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-[#1E293B] dark:text-slate-100">{t.scanner.analyzingTitle}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{loaderMessages[loaderStep]}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {loaderMessages.map((msg, idx) => (
                      <div
                        key={msg}
                        className={`h-1.5 rounded-full transition-colors duration-300 ${
                          idx <= loaderStep ? 'bg-[#0D9F6E]' : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {!isAnalyzing && (
              <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-3">
                <div className="bv-glass-panel rounded-2xl px-3.5 py-2 flex items-center justify-between gap-4 w-full">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1E293B] dark:text-slate-100 truncate">
                      {isCameraActive
                        ? t.scanner.cameraPrompt
                        : `${diag.itemName} · ${diag.shelfLifeEstimate}`}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      {isCameraActive ? t.scanner.cameraHint : t.scanner.dropHint}
                    </p>
                  </div>
                  {!isCameraActive && (
                    <span className="font-mono text-xs font-bold tabular-nums text-[#006947] dark:text-emerald-300 shrink-0">
                      {diag.freshnessScore}/100
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {(errorMessage || cameraError) && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 px-4 py-3 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-[#E11D48] dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMessage || cameraError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={handleAnalyzeActiveOrCamera}
              className="sm:col-span-6 min-h-[48px] px-5 py-3 rounded-xl bg-[#0D9F6E] hover:bg-[#006947] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9F6E]"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isCameraActive ? t.scanner.snapAndCheck : t.scanner.analyzeWithAi}</span>
            </button>

            <button
              type="button"
              onClick={isCameraActive ? stopCamera : startCamera}
              className="sm:col-span-3 min-h-[48px] px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-[#1E293B] dark:text-slate-100 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {isCameraActive ? (
                <VideoOff className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              ) : (
                <Camera className="w-4 h-4 text-[#0D9F6E] dark:text-emerald-400" />
              )}
              <span>{isCameraActive ? t.scanner.stopCamera : t.scanner.liveCamera}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputTriggerRef.current?.click()}
              className="sm:col-span-3 min-h-[48px] px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-[#1E293B] dark:text-slate-100 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#2563EB] dark:text-sky-400" />
              <span>{t.scanner.uploadPhoto}</span>
            </button>

            <input
              ref={fileInputTriggerRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileUpload}
              className="hidden"
              aria-label={t.scanner.uploadPhoto}
            />
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-[#0D9F6E] dark:text-emerald-400 shrink-0" />
            <span>{extra.photoPrivacyNote}</span>
          </p>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.scanner.examplesHeading}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">{t.scanner.examplesHint}</span>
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
                  <MagneticTiltCard
                    key={rawSample.id}
                    glowTone={sample.diagnostic.freshnessScore < 50 ? 'rose' : 'emerald'}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        setErrorMessage(null);
                        setCacheHitNotice(false);
                        onSelectSample(rawSample);
                      }}
                      className={`w-full group text-left rounded-xl p-2 border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-white dark:bg-slate-900/95 border-[#0D9F6E] dark:border-emerald-400 ring-2 ring-[#0D9F6E]/15 dark:ring-emerald-500/25'
                          : 'bg-white dark:bg-slate-900/75 border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="aspect-[4/3] rounded-lg overflow-hidden mb-2 bg-slate-100 dark:bg-slate-800">
                        <ProduceImage
                          src={sample.imageUrl}
                          alt={sample.diagnostic.itemName}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                        />
                      </div>
                      <p className="text-xs font-semibold text-[#1E293B] dark:text-slate-100 truncate">
                        {sample.diagnostic.itemName}
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {sample.diagnostic.freshnessScore}% · {sampleVerdict}
                      </p>
                    </button>
                  </MagneticTiltCard>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Simple Result Card & Listen Button */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {isSpoiled && (
            <div
              role="alert"
              className="rounded-2xl bg-[#FEF2F2] dark:bg-rose-950/45 border border-[#FECDD3] dark:border-rose-500/35 p-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-[#E11D48] dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#1E293B] dark:text-rose-100">
                      {t.scanner.spoilageAlertTitle}
                    </h2>
                    <span className="font-mono text-[11px] font-semibold text-[#BA1A1A] dark:text-rose-300 uppercase">
                      {t.scanner.highRisk}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-rose-200/90 mt-1 leading-relaxed">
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
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900/90 hover:bg-rose-100/60 dark:hover:bg-slate-800 border border-rose-200 dark:border-rose-500/35 text-xs font-semibold text-[#1E293B] dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Recycle className="w-3.5 h-3.5 text-[#0D9F6E] dark:text-emerald-400" />
                      <span>{t.scanner.markComposted}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveSpoilage(activeItem.id, 'discarded')}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BA1A1A] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t.scanner.throwAwaySafely}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <MagneticTiltCard
            maxTilt={2}
            glowTone={isSpoiled ? 'rose' : isWarning ? 'amber' : 'emerald'}
            className="flex-1 flex flex-col"
          >
            <div className="bv-card rounded-2xl p-5 sm:p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-3">
                  <div className="flex items-center gap-2 truncate">
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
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
                        ? 'bg-[#1E293B] dark:bg-emerald-500 text-white'
                        : 'bg-[#0D9F6E]/10 dark:bg-emerald-500/15 hover:bg-[#0D9F6E]/20 dark:hover:bg-emerald-500/25 text-[#006947] dark:text-emerald-300'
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
                        ? 'bg-amber-50 dark:bg-amber-950/50 text-[#9A4600] dark:text-amber-300 border border-amber-200 dark:border-amber-500/35'
                        : activeItem.isLiveAiScan
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#006947] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35'
                          : 'bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Cpu className="w-3 h-3 shrink-0" />
                    <span>{engineBadgeLabel}</span>
                  </span>
                  {cacheHitNotice && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 dark:bg-sky-950/50 text-[#003EA8] dark:text-sky-300 border border-blue-200 dark:border-sky-500/35">
                      <Zap className="w-3 h-3 shrink-0" />
                      <span>{upg.engine.cachedInstant}</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-5 pb-5 border-b border-slate-100 dark:border-slate-800">
                  <FreshnessRing score={diag.freshnessScore} size={96} strokeWidth={8} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-1">
                      {isSpoiled ? (
                        <ShieldAlert className="w-4 h-4 text-[#E11D48] dark:text-rose-400 shrink-0" />
                      ) : isWarning ? (
                        <Clock className="w-4 h-4 text-[#EA7317] dark:text-amber-400 shrink-0" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 text-[#0D9F6E] dark:text-emerald-400 shrink-0" />
                      )}
                      <span
                        className={`text-xs font-bold uppercase tracking-wide font-mono ${
                          isSpoiled
                            ? 'text-[#BA1A1A] dark:text-rose-400'
                            : isWarning
                              ? 'text-[#9A4600] dark:text-amber-300'
                              : 'text-[#006947] dark:text-emerald-400'
                        }`}
                      >
                        {diag.verdictAction}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E293B] dark:text-slate-100 leading-tight">
                      {verdictLabel}
                    </h2>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mt-0.5 truncate">
                      {diag.itemName}
                    </p>
                  </div>
                </div>

                <div className="py-4 border-b border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t.scanner.shelfLifeLabel}
                    </p>
                    <p className="text-sm font-semibold text-[#1E293B] dark:text-slate-100 mt-0.5">
                      {isRecalibrating ? t.scanner.updating : diag.shelfLifeEstimate}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t.scanner.vitaminsLabel}
                    </p>
                    <p className="text-sm font-semibold text-[#1E293B] dark:text-slate-100 mt-0.5">
                      {diag.nutritionalRetention}
                    </p>
                  </div>
                </div>

                <div className="py-4 border-b border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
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

                <div className="py-4 space-y-3">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      {t.scanner.bestStorageLabel} ({translateStorageLabel(storageCondition, language)})
                    </p>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {diag.storageRecommendation}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isWarning && diag.spoilageFlags.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowFlagModal((v) => !v)}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EA7317]/10 dark:bg-amber-500/15 border-[1.5px] border-[#EA7317] dark:border-amber-400/70 text-xs font-semibold text-[#9A4600] dark:text-amber-300 hover:bg-[#EA7317]/15 dark:hover:bg-amber-500/25 transition-colors cursor-pointer"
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
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0D9F6E]/10 dark:bg-emerald-500/15 hover:bg-[#0D9F6E]/20 dark:hover:bg-emerald-500/25 text-xs font-semibold text-[#006947] dark:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Utensils className="w-3.5 h-3.5" />
                        <span>{t.scanner.findRecipes}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={safetyLoading}
                      onClick={() => void handleSafetySearch()}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#2563EB]/10 dark:bg-sky-500/15 hover:bg-[#2563EB]/15 dark:hover:bg-sky-500/25 disabled:opacity-60 text-xs font-semibold text-[#003EA8] dark:text-sky-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
                    <ul className="space-y-1.5 text-xs text-[#602A00] dark:text-amber-200 bg-amber-50/70 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-500/35 rounded-xl p-3">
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
                        <AlertTriangle className="w-4 h-4 text-[#E11D48] dark:text-rose-400 shrink-0 mt-0.5" />
                        <span>{safetyError}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSafetySearch()}
                        className="font-semibold text-[#BA1A1A] dark:text-rose-300 hover:underline shrink-0 cursor-pointer"
                      >
                        {t.scanner.retry}
                      </button>
                    </div>
                  )}

                  {safetySummary && (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700/80 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#2563EB] dark:text-sky-400 font-semibold">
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
                              ? 'bg-[#1E293B] dark:bg-sky-500 text-white'
                              : 'bg-[#2563EB]/10 dark:bg-sky-500/15 hover:bg-[#2563EB]/20 dark:hover:bg-sky-500/25 text-[#003EA8] dark:text-sky-300'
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
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {safetySummary}
                      </p>
                      {safetySources.length > 0 && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-700/80 flex flex-col gap-1">
                          {safetySources.map((src, i) => (
                            <a
                              key={`${src.uri}-${i}`}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#2563EB] dark:text-sky-400 hover:underline truncate"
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
                    className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#0D9F6E] hover:bg-[#006947] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] cursor-pointer"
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
                    className="min-h-[48px] px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800/85 hover:bg-slate-200/80 dark:hover:bg-slate-700/85 text-[#1E293B] dark:text-slate-100 text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>{t.scanner.moreDetails}</span>
                    <ArrowRight className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => void handleShareResult()}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/85 hover:bg-slate-200/80 dark:hover:bg-slate-700/85 text-[#1E293B] dark:text-slate-100 font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {shareCopied ? (
                        <Check className="w-3.5 h-3.5 text-[#0D9F6E] dark:text-emerald-400" />
                      ) : (
                        <Share2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-sky-400" />
                      )}
                      <span>{shareCopied ? extra.shareCopied : extra.shareBtn}</span>
                    </button>

                    {feedbackSent ? (
                      <span className="text-[#006947] dark:text-emerald-400 font-semibold inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        <span>{extra.feedbackThanks}</span>
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{extra.feedbackQuestion}</span>
                        <button
                          type="button"
                          onClick={() => handleSelectFeedbackRating('helpful')}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            feedbackChoice === 'helpful'
                              ? 'bg-[#0D9F6E] text-white'
                              : 'bg-slate-100 dark:bg-slate-800 hover:bg-[#0D9F6E]/15 dark:hover:bg-emerald-500/20 hover:text-[#006947] dark:hover:text-emerald-300 text-slate-700 dark:text-slate-300'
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
                              ? 'bg-[#EA7317] text-white'
                              : 'bg-slate-100 dark:bg-slate-800 hover:bg-amber-100/70 dark:hover:bg-amber-500/20 hover:text-[#9A4600] dark:hover:text-amber-300 text-slate-700 dark:text-slate-300'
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
                        className="flex-1 min-h-[36px] px-3 py-1 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0D9F6E]"
                      />
                      <button
                        type="submit"
                        className="min-h-[36px] px-3.5 py-1 rounded-xl bg-[#0D9F6E] hover:bg-[#006947] text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        {adminStr.feedbackSendBtn}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </MagneticTiltCard>
        </div>
      </div>
    </section>
  );
};
