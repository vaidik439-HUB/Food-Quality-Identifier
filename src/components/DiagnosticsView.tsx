import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ShieldCheck,
  Clock,
  ShieldAlert,
  ArrowLeft,
  ThermometerSnowflake,
  Plus,
  Loader2,
  History,
  Volume2,
  Square,
} from 'lucide-react';
import { EASE_OUT_EXPO } from '../utils/motionPresets';
import { AnimatedNumber } from './AnimatedNumber';
import type { PantryItem, StorageCondition } from '../types/bioveritas';
import {
  TRANSLATIONS,
  localizeItemForView,
  translateStorageLabel,
  type SupportedLanguage,
} from '../i18n/translations';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';
import { useSpeechPlayer } from '../utils/voice';
import { FreshnessRing } from './FreshnessRing';
import { ProduceImage } from './ProduceImage';
import { formatRelativeTime } from '../utils/imageHelpers';
import { computeVisualScreeningIndicators } from '../utils/qualityIndicators';

interface DiagnosticsViewProps {
  items: PantryItem[];
  activeItem: PantryItem;
  onSelectActiveItem: (item: PantryItem) => void;
  onRecalibrateStorage: (item: PantryItem, targetStorage: StorageCondition) => Promise<void>;
  isRecalibrating: boolean;
  onLogCheckIn: (id: string, score: number, note: string) => void;
  onBackToScanner: () => void;
  language: SupportedLanguage;
}

const STORAGE_OPTIONS: StorageCondition[] = [
  'Refrigerated (4°C)',
  'Crisper Drawer (2°C)',
  'Countertop (21°C)',
];

export const DiagnosticsView: React.FC<DiagnosticsViewProps> = ({
  items,
  activeItem,
  onSelectActiveItem,
  onRecalibrateStorage,
  isRecalibrating,
  onLogCheckIn,
  onBackToScanner,
  language,
}) => {
  const t = TRANSLATIONS[language];
  const defaultCompare = items.find((it) => it.id !== activeItem.id) || activeItem;
  const [compareId, setCompareId] = useState<string>(defaultCompare.id);
  const [hoveredIdx, setHoveredIdx] = useState<number>(2);
  const [checkInScore, setCheckInScore] = useState<number>(
    Math.max(0, activeItem.diagnostic.freshnessScore - 5)
  );
  const [checkInNote, setCheckInNote] = useState<string>('');
  const [recalibrateError, setRecalibrateError] = useState<string | null>(null);

  const { speakingKey, loadingKey, speak, stop } = useSpeechPlayer();

  useEffect(() => {
    stop();
  }, [activeItem.id, language, stop]);

  const rawCompareItem = items.find((it) => it.id === compareId) || defaultCompare;
  const viewActiveItem = localizeItemForView(activeItem, language);
  const viewCompareItem = localizeItemForView(rawCompareItem, language);

  const diag = viewActiveItem.diagnostic;
  const compareDiag = viewCompareItem.diagnostic;
  const curve = diag.degradationCurve;

  const chartW = 640;
  const chartH = 240;
  const padL = 44;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const getX = (index: number) =>
    padL + (curve.length > 1 ? (index / (curve.length - 1)) * plotW : 0);
  const getY = (score: number) =>
    padT + ((100 - Math.max(0, Math.min(100, score))) / 100) * plotH;

  const optimalPath = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.optimalScore).toFixed(1)}`)
    .join(' ');

  const ambientPath = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.ambientScore).toFixed(1)}`)
    .join(' ');

  const safeIdx = Math.min(Math.max(0, hoveredIdx), Math.max(0, curve.length - 1));
  const activePoint = curve[safeIdx] || {
    day: 0,
    optimalScore: diag.freshnessScore,
    ambientScore: diag.freshnessScore,
  };

  const handleStorageSwitch = async (next: StorageCondition) => {
    setRecalibrateError(null);
    try {
      await onRecalibrateStorage(activeItem, next);
    } catch (err) {
      setRecalibrateError(
        err instanceof Error ? err.message : UPGRADE_STRINGS[language].errors.storageUpdateFailed
      );
    }
  };

  const handleAddCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedNote = checkInNote.trim() || `${diag.itemName} (${checkInScore}%)`;
    onLogCheckIn(activeItem.id, checkInScore, cleanedNote);
    setCheckInNote('');
  };

  const renderRiskGlyph = (risk: string) => {
    if (risk === 'High') {
      return (
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#BA1A1A] dark:text-rose-400">
          <ShieldAlert className="w-3.5 h-3.5 text-[#E11D48] dark:text-rose-400" />
          <span>{t.diagnostics.riskHigh}</span>
        </span>
      );
    }
    if (risk === 'Moderate') {
      return (
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#9A4600] dark:text-amber-300">
          <Clock className="w-3.5 h-3.5 text-[#EA7317] dark:text-amber-400" />
          <span>{t.diagnostics.riskModerate}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#066346] dark:text-emerald-400">
        <ShieldCheck className="w-3.5 h-3.5 text-[#087F5B] dark:text-emerald-400" />
        <span>{t.diagnostics.riskLow}</span>
      </span>
    );
  };

  const summarySpeechText = [
    `${diag.itemName}.`,
    `${diag.shelfLifeEstimate}.`,
    `${t.diagnostics.germRiskTitle}: ${diag.microbialSummary}`,
    `${t.diagnostics.storageTipTitle}: ${diag.storageRecommendation}`,
  ].join(' ');

  const isSpeaking = speakingKey === 'diag-summary';
  const isVoiceLoading = loadingKey === 'diag-summary';

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToScanner}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#066346] dark:text-emerald-400 hover:underline mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.diagnostics.backToScanner}</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E293B] dark:text-slate-100">
            {t.diagnostics.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{t.diagnostics.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="primary-specimen" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
              {t.diagnostics.primaryFood}
            </label>
            <select
              id="primary-specimen"
              value={activeItem.id}
              onChange={(e) => {
                const found = items.find((it) => it.id === e.target.value);
                if (found) {
                  onSelectActiveItem(found);
                  setCheckInScore(Math.max(0, found.diagnostic.freshnessScore - 5));
                }
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-[#1E293B] dark:text-slate-100 focus:outline-none focus:border-[#087F5B] focus:ring-3 focus:ring-[#087F5B]/15"
            >
              {items.map((rawIt) => {
                const it = localizeItemForView(rawIt, language);
                return (
                  <option key={rawIt.id} value={rawIt.id}>
                    {it.diagnostic.itemName} ({it.diagnostic.freshnessScore}%)
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label htmlFor="diag-storage" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
              {t.diagnostics.whereStored}
            </label>
            <div className="flex items-center gap-2">
              <select
                id="diag-storage"
                disabled={isRecalibrating}
                value={activeItem.storageCondition}
                onChange={(e) => handleStorageSwitch(e.target.value as StorageCondition)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-[#1E293B] dark:text-slate-100 focus:outline-none focus:border-[#087F5B] focus:ring-3 focus:ring-[#087F5B]/15 disabled:opacity-60"
              >
                {STORAGE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {translateStorageLabel(opt, language)}
                  </option>
                ))}
              </select>
              {isRecalibrating && <Loader2 className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 animate-spin" />}
            </div>
          </div>

          <div>
            <label htmlFor="compare-specimen" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
              {t.diagnostics.compareWith}
            </label>
            <select
              id="compare-specimen"
              value={rawCompareItem.id}
              onChange={(e) => setCompareId(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-[#1E293B] dark:text-slate-100 focus:outline-none focus:border-[#2563EB] focus:ring-3 focus:ring-[#2563EB]/15"
            >
              {items.map((rawIt) => {
                const it = localizeItemForView(rawIt, language);
                return (
                  <option key={rawIt.id} value={rawIt.id}>
                    {it.diagnostic.itemName} ({it.diagnostic.freshnessScore}%)
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </div>

      {recalibrateError && (
        <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 px-4 py-3 text-xs text-rose-900 dark:text-rose-200">
          {recalibrateError}
        </div>
      )}

      {/* Main Split: 7-Day Freshness Chart + Germ & Storage Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bv-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#1E293B] dark:text-slate-100">
                {t.diagnostics.chartTitle} — {diag.itemName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.diagnostics.currentStorage}: {translateStorageLabel(activeItem.storageCondition, language)} ·{' '}
                {diag.shelfLifeEstimate}
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-300 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-[#087F5B] inline-block" aria-hidden="true" />
                <span>{t.diagnostics.fridgeLine}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 border-t-2 border-dashed border-[#EA7317] inline-block" aria-hidden="true" />
                <span>{t.diagnostics.roomLine}</span>
              </span>
            </div>
          </div>

          <div className="relative w-full">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto overflow-visible select-none"
              role="img"
              aria-label={`${t.diagnostics.chartTitle} ${diag.itemName}`}
            >
              {[0, 25, 50, 75, 100].map((val) => {
                const y = getY(val);
                return (
                  <g key={val}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      className="stroke-slate-200 dark:stroke-slate-800"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono tabular-nums"
                    >
                      {val}%
                    </text>
                  </g>
                );
              })}

              <motion.line
                animate={{ x1: getX(safeIdx), x2: getX(safeIdx) }}
                transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                y1={padT}
                y2={chartH - padB}
                stroke="#2563EB"
                strokeWidth="1"
                strokeDasharray="3 3"
              />

              <motion.path
                key={`amb-${activeItem.id}-${activeItem.storageCondition}`}
                d={ambientPath}
                fill="none"
                stroke="#EA7317"
                strokeWidth="2.5"
                strokeDasharray="6 4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.75, ease: EASE_OUT_EXPO }}
              />

              <motion.path
                key={`opt-${activeItem.id}-${activeItem.storageCondition}`}
                d={optimalPath}
                fill="none"
                stroke="#087F5B"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.85, delay: 0.08, ease: EASE_OUT_EXPO }}
              />

              {curve.map((pt, idx) => {
                const cx = getX(idx);
                const cyOpt = getY(pt.optimalScore);
                const cyAmb = getY(pt.ambientScore);
                const isActive = idx === safeIdx;
                return (
                  <g
                    key={pt.day}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onClick={() => setHoveredIdx(idx)}
                  >
                    <rect
                      x={cx - 28}
                      y={padT}
                      width={56}
                      height={plotH + 24}
                      fill="transparent"
                    />
                    <circle
                      cx={cx}
                      cy={cyAmb}
                      r={isActive ? 5.5 : 4}
                      className="fill-white dark:fill-slate-900"
                      stroke="#EA7317"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx={cx}
                      cy={cyOpt}
                      r={isActive ? 6 : 4}
                      className={isActive ? 'fill-[#087F5B]' : 'fill-white dark:fill-slate-900'}
                      stroke="#087F5B"
                      strokeWidth="2.5"
                    />
                    <text
                      x={cx}
                      y={chartH - 10}
                      textAnchor="middle"
                      className={`text-[11px] font-mono tabular-nums ${
                        isActive
                          ? 'fill-[#1E293B] dark:fill-slate-100 font-bold'
                          : 'fill-slate-500 dark:fill-slate-400'
                      }`}
                    >
                      {t.diagnostics.dayLabel} {pt.day}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-4">
            <div>
              <p className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">{t.diagnostics.dayLabel}</p>
              <p className="font-mono text-lg font-bold tabular-nums text-[#1E293B] dark:text-slate-100">
                {t.diagnostics.dayLabel} {activePoint.day}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">{t.diagnostics.fridgeLine}</p>
              <p className="font-mono text-lg font-bold tabular-nums text-[#066346] dark:text-emerald-400">
                <AnimatedNumber value={activePoint.optimalScore} suffix="%" />
              </p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">{t.diagnostics.roomLine}</p>
              <p className="font-mono text-lg font-bold tabular-nums text-[#9A4600] dark:text-amber-300">
                <AnimatedNumber value={activePoint.ambientScore} suffix="%" />
              </p>
            </div>
          </div>
        </div>

        {/* Right: Germ Check & Storage Advice with Voice Listen */}
        <div className="lg:col-span-4 bv-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="font-mono text-xs font-semibold uppercase tracking-wide text-[#2563EB] dark:text-sky-400">
                {t.diagnostics.germRiskTitle}
              </span>
              <div className="flex items-center gap-2">
                {renderRiskGlyph(diag.microbialRisk)}
                <button
                  type="button"
                  onClick={() => void speak(summarySpeechText, language, 'diag-summary')}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    isSpeaking
                      ? 'bg-[#1E293B] dark:bg-emerald-500 text-white'
                      : 'bg-[#087F5B]/10 dark:bg-emerald-500/15 hover:bg-[#087F5B]/20 dark:hover:bg-emerald-500/25 text-[#066346] dark:text-emerald-300'
                  }`}
                >
                  {isVoiceLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : isSpeaking ? (
                    <Square className="w-3 h-3" />
                  ) : (
                    <Volume2 className="w-3 h-3" />
                  )}
                  <span>{isSpeaking ? t.scanner.stopVoice : t.diagnostics.listenSummary}</span>
                </button>
              </div>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
              {diag.microbialSummary}
            </p>

            <div className="py-4 border-y border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-start gap-2.5">
                <ThermometerSnowflake className="w-4 h-4 text-[#2563EB] dark:text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#1E293B] dark:text-slate-100">{t.diagnostics.whyFridgeTitle}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {t.diagnostics.whyFridgePrefix}{' '}
                    <span className="font-mono font-semibold tabular-nums text-[#066346] dark:text-emerald-400">
                      +{Math.max(0, activePoint.optimalScore - activePoint.ambientScore)}%
                    </span>{' '}
                    {t.diagnostics.whyFridgeMiddle} {activePoint.day} {t.diagnostics.whyFridgeSuffix}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4">
              <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                {t.diagnostics.storageTipTitle}
              </p>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {diag.storageRecommendation}
              </p>
            </div>

            {(() => {
              const visualReport = computeVisualScreeningIndicators(viewActiveItem);
              return (
                <details className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs">
                  <summary className="cursor-pointer font-semibold text-[#1E293B] dark:text-slate-200 flex items-center justify-between gap-2 list-none">
                    <span>How reliability indicators are calculated</span>
                    <span className="font-mono text-[10px] text-[#087F5B] dark:text-emerald-400">
                      Formulas
                    </span>
                  </summary>
                  <div className="pt-2 mt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
                    {visualReport.indicators.map((ind) => (
                      <div key={ind.id} className="text-[11px] space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#1E293B] dark:text-slate-200">
                            {ind.label}
                          </span>
                          <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                            {ind.valueLabel}
                          </span>
                        </div>
                        <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          {ind.formula}
                        </p>
                      </div>
                    ))}
                  </div>
                </details>
              );
            })()}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {t.diagnostics.checkedLabel} {formatRelativeTime(activeItem.scannedAt, language)}
            </span>
            <span className="font-mono tabular-nums">
              {diag.confidence.toFixed(0)}% {t.diagnostics.confShort}
            </span>
          </div>
        </div>
      </div>

      {/* Past Checks + Side-by-Side Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bv-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#087F5B] dark:text-emerald-400" />
              <h2 className="text-base font-bold text-[#1E293B] dark:text-slate-100">{t.diagnostics.historyTitle}</h2>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {viewActiveItem.checkIns.length} {t.diagnostics.logsSuffix}
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
            {viewActiveItem.checkIns.map((entry, idx) => (
              <div key={`${entry.timestamp}-${idx}`} className="py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#1E293B] dark:text-slate-100">{entry.note}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {formatRelativeTime(entry.timestamp, language)}
                  </p>
                </div>
                <span
                  className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                    entry.freshnessScore >= 85
                      ? 'text-[#066346] dark:text-emerald-400'
                      : entry.freshnessScore >= 50
                        ? 'text-[#9A4600] dark:text-amber-300'
                        : 'text-[#BA1A1A] dark:text-rose-400'
                  }`}
                >
                  {entry.freshnessScore}%
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddCheckIn} className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.diagnostics.addCheckTitle}
            </p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={100}
                value={checkInScore}
                onChange={(e) => setCheckInScore(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                aria-label={t.diagnostics.addCheckTitle}
                className="w-20 min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 font-mono text-xs font-bold tabular-nums text-[#1E293B] dark:text-slate-100 focus:outline-none focus:border-[#087F5B]"
              />
              <input
                type="text"
                value={checkInNote}
                onChange={(e) => setCheckInNote(e.target.value)}
                placeholder={t.diagnostics.notePlaceholder}
                aria-label={t.diagnostics.notePlaceholder}
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#087F5B]"
              />
              <button
                type="submit"
                className="min-h-[40px] px-3 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.diagnostics.saveBtn}</span>
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-7 bv-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base sm:text-lg font-bold text-[#1E293B] dark:text-slate-100">
              {t.diagnostics.compareTitle}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {diag.itemName} {t.diagnostics.vsWord} {compareDiag.itemName}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5">
            {[viewActiveItem, viewCompareItem].map((sample, idx) => (
              <div
                key={`${sample.id}-${idx}`}
                className={`space-y-4 ${idx === 1 ? 'md:border-l md:border-slate-100 dark:md:border-slate-800 md:pl-6' : ''}`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-20 h-16 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                    <ProduceImage
                      src={sample.imageUrl}
                      alt={sample.diagnostic.itemName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-mono uppercase text-slate-500 dark:text-slate-400">
                      {idx === 0 ? t.diagnostics.firstFood : t.diagnostics.secondFood}
                    </p>
                    <h3 className="text-base font-bold text-[#1E293B] dark:text-slate-100 truncate">
                      {sample.diagnostic.itemName}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {sample.diagnostic.verdictAction} ·{' '}
                      {translateStorageLabel(sample.storageCondition, language)}
                    </p>
                  </div>
                  <FreshnessRing score={sample.diagnostic.freshnessScore} size={56} strokeWidth={6} />
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.diagnostics.firmnessShort}</p>
                    <p className="font-mono text-sm font-bold tabular-nums text-[#1E293B] dark:text-slate-100">
                      {sample.diagnostic.surfaceTextureScore}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.diagnostics.colorShort}</p>
                    <p className="font-mono text-sm font-bold tabular-nums text-[#1E293B] dark:text-slate-100">
                      {sample.diagnostic.browningIndexScore}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.diagnostics.moistureShort}</p>
                    <p className="font-mono text-sm font-bold tabular-nums text-[#1E293B] dark:text-slate-100">
                      {sample.diagnostic.moistureLevelScore}%
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
