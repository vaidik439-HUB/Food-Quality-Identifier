import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Camera,
  CheckCircle2,
  Recycle,
  Trash2,
  ChevronRight,
  ShieldCheck,
  Clock,
  ShieldAlert,
  Download,
} from 'lucide-react';
import type { PantryItem } from '../types/bioveritas';
import {
  TRANSLATIONS,
  localizeItemForView,
  translateStorageLabel,
  type SupportedLanguage,
} from '../i18n/translations';
import { FreshnessRing } from './FreshnessRing';
import { ProduceImage } from './ProduceImage';
import { formatRelativeTime } from '../utils/imageHelpers';
import { ADMIN_STRINGS } from '../i18n/adminStrings';
import { SignInGateCard } from './SignInGateCard';

interface PantryViewProps {
  items: PantryItem[];
  onInspectItem: (item: PantryItem) => void;
  onUpdateStatus: (id: string, status: 'consumed' | 'composted' | 'discarded' | 'active') => void;
  onQuickCameraScan: () => void;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onGuestSignIn?: () => void;
  language: SupportedLanguage;
}

type PantryFilter = 'all' | 'prime' | 'soon' | 'spoiled';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const PantryView: React.FC<PantryViewProps> = ({
  items,
  onInspectItem,
  onUpdateStatus,
  onQuickCameraScan,
  isSignedIn,
  onRequireSignIn,
  onGuestSignIn,
  language,
}) => {
  const t = TRANSLATIONS[language];
  const gateStr = ADMIN_STRINGS[language].gates;
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filter, setFilter] = useState<PantryFilter>('all');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 100);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const stats = useMemo(() => {
    const active = items.filter((i) => i.status === 'active');
    const primeCount = active.filter((i) => i.diagnostic.freshnessScore >= 85).length;
    const consumeSoonCount = active.filter(
      (i) => i.diagnostic.freshnessScore >= 50 && i.diagnostic.freshnessScore < 85
    ).length;
    const resolvedCount = items.filter((i) => i.status !== 'active').length;
    return {
      activeCount: active.length,
      primeCount,
      consumeSoonCount,
      resolvedCount,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((rawItem) => {
      const viewItem = localizeItemForView(rawItem, language);
      const q = debouncedQuery.trim().toLowerCase();
      const storageLabel = translateStorageLabel(rawItem.storageCondition, language).toLowerCase();
      const freshnessLabel =
        rawItem.diagnostic.freshnessScore >= 85
          ? t.pantry.statusPrime
          : rawItem.diagnostic.freshnessScore >= 50
            ? t.pantry.statusSoon
            : t.pantry.statusSpoiled;
      const matchesSearch =
        !q ||
        viewItem.diagnostic.itemName.toLowerCase().includes(q) ||
        viewItem.diagnostic.category.toLowerCase().includes(q) ||
        rawItem.diagnostic.itemName.toLowerCase().includes(q) ||
        rawItem.diagnostic.verdict.toLowerCase().includes(q) ||
        freshnessLabel.toLowerCase().includes(q) ||
        rawItem.storageCondition.toLowerCase().includes(q) ||
        storageLabel.includes(q);
      if (!matchesSearch) return false;

      if (filter === 'prime') {
        return rawItem.status === 'active' && rawItem.diagnostic.freshnessScore >= 85;
      }
      if (filter === 'soon') {
        return (
          rawItem.status === 'active' &&
          rawItem.diagnostic.freshnessScore >= 50 &&
          rawItem.diagnostic.freshnessScore < 85
        );
      }
      if (filter === 'spoiled') {
        return rawItem.status !== 'active' || rawItem.diagnostic.freshnessScore < 50;
      }
      return true;
    });
  }, [items, debouncedQuery, filter, language, t.pantry.statusPrime, t.pantry.statusSoon, t.pantry.statusSpoiled]);

  const handleExportCsv = () => {
    const headers = [
      'Food Name',
      'Category',
      'Freshness Score (%)',
      'Verdict',
      'Status',
      'Storage Place',
      'How Long It Stays Good',
      'Weight (kg)',
      'Value (USD)',
      'Checked At',
    ];
    const rows = items.map((rawItem) => {
      const item = localizeItemForView(rawItem, language);
      return [
        item.diagnostic.itemName,
        item.diagnostic.category,
        item.diagnostic.freshnessScore,
        item.diagnostic.verdict,
        item.status,
        translateStorageLabel(item.storageCondition, language),
        item.diagnostic.shelfLifeEstimate,
        item.estimatedWeightKg.toFixed(2),
        item.estimatedValueUsd.toFixed(2),
        item.scannedAt,
      ];
    });
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `food-quality-identifier-list-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderVerdictLabel = (item: PantryItem) => {
    if (item.status === 'consumed') {
      return <span className="text-xs font-semibold text-[#006947] dark:text-emerald-400">{t.pantry.statusConsumed}</span>;
    }
    if (item.status === 'composted') {
      return <span className="text-xs font-semibold text-[#006947] dark:text-emerald-400">{t.pantry.statusComposted}</span>;
    }
    if (item.status === 'discarded') {
      return <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t.pantry.statusDiscarded}</span>;
    }
    if (item.diagnostic.freshnessScore >= 85) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#006947] dark:text-emerald-400">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{t.pantry.statusPrime}</span>
        </span>
      );
    }
    if (item.diagnostic.freshnessScore >= 50) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A4600] dark:text-amber-300">
          <Clock className="w-3.5 h-3.5" />
          <span>{t.pantry.statusSoon}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#BA1A1A] dark:text-rose-400">
        <ShieldAlert className="w-3.5 h-3.5" />
        <span>{t.pantry.statusSpoiled}</span>
      </span>
    );
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E293B] dark:text-slate-100">
            {t.pantry.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{t.pantry.subtitle}</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative w-full sm:w-80 flex items-center">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.pantry.searchPlaceholder}
              aria-label={t.pantry.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-12 py-2 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 text-sm text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0D9F6E] focus:ring-3 focus:ring-[#0D9F6E]/15 transition-shadow"
            />
            <button
              type="button"
              onClick={onQuickCameraScan}
              aria-label={t.pantry.quickPhotoLabel}
              className="absolute right-1.5 min-h-[36px] min-w-[36px] rounded-lg bg-[#0D9F6E]/10 dark:bg-emerald-500/15 hover:bg-[#0D9F6E]/20 dark:hover:bg-emerald-500/25 text-[#006947] dark:text-emerald-300 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-[#1E293B] dark:text-slate-100 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#2563EB] dark:text-sky-400" />
            <span>{t.pantry.downloadList}</span>
          </button>
        </div>
      </div>

      {!isSignedIn && (
        <SignInGateCard
          title={gateStr.pantryBannerTitle}
          description={gateStr.pantryBannerDesc}
          language={language}
          onSignIn={onRequireSignIn}
          onGuestSignIn={onGuestSignIn}
        />
      )}

      {/* 4-Column Summary KPI Strip */}
      <div className="bv-card rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-slate-800">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.pantry.kpiActive}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#1E293B] dark:text-slate-100 mt-1">
            {stats.activeCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.pantry.kpiFresh}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#006947] dark:text-emerald-400 mt-1">
            {stats.primeCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.pantry.kpiSoon}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#9A4600] dark:text-amber-300 mt-1">
            {stats.consumeSoonCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.pantry.kpiDone}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#2563EB] dark:text-sky-400 mt-1">
            {stats.resolvedCount}
          </p>
        </div>
      </div>

      {/* Interactive Filter Segmented Control */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-slate-900/90 border border-transparent dark:border-slate-800 rounded-xl w-fit overflow-x-auto max-w-full">
        {(
          [
            { id: 'all', label: t.pantry.filterAll },
            { id: 'prime', label: t.pantry.filterFresh },
            { id: 'soon', label: t.pantry.filterSoon },
            { id: 'spoiled', label: t.pantry.filterBadDone },
          ] as { id: PantryFilter; label: string }[]
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                active
                  ? 'bg-white dark:bg-slate-800 text-[#1E293B] dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Saved Food List */}
      <div className="bv-card rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#1E293B] dark:text-slate-100">{t.pantry.emptyTitle}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.pantry.emptyHint}</p>
          </div>
        ) : (
          filteredItems.map((rawItem) => {
            const item = localizeItemForView(rawItem, language);
            const isResolved = item.status !== 'active';
            return (
              <div
                key={rawItem.id}
                className={`p-4 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/45 ${
                  isResolved ? 'opacity-75' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => onInspectItem(rawItem)}
                  className="flex items-center gap-4 text-left min-w-0 flex-1 cursor-pointer group"
                >
                  <div className="w-16 h-14 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                    <ProduceImage
                      src={item.imageUrl}
                      alt={item.diagnostic.itemName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-sm sm:text-base font-bold text-[#1E293B] dark:text-slate-100 group-hover:text-[#006947] dark:group-hover:text-emerald-400 transition-colors truncate">
                        {item.diagnostic.itemName}
                      </h2>
                      {renderVerdictLabel(item)}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1 flex-wrap">
                      <span>{item.diagnostic.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{translateStorageLabel(item.storageCondition, language)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(item.scannedAt, language)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700 dark:text-slate-300 font-medium">
                        {item.diagnostic.shelfLifeEstimate}
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <FreshnessRing
                    score={item.diagnostic.freshnessScore}
                    size={48}
                    strokeWidth={5}
                    showLabel={false}
                  />

                  <div className="flex items-center gap-1.5">
                    {item.status === 'active' ? (
                      <>
                        {item.diagnostic.freshnessScore >= 50 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!isSignedIn) {
                                onRequireSignIn();
                                return;
                              }
                              onUpdateStatus(rawItem.id, 'consumed');
                            }}
                            title={t.pantry.btnAteIt}
                            className="min-h-[40px] px-3 py-2 rounded-xl bg-[#0D9F6E]/10 dark:bg-emerald-500/15 hover:bg-[#0D9F6E]/20 dark:hover:bg-emerald-500/25 text-[#006947] dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t.pantry.btnAteIt}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (!isSignedIn) {
                              onRequireSignIn();
                              return;
                            }
                            onUpdateStatus(rawItem.id, 'composted');
                          }}
                          title={t.pantry.btnCompost}
                          className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Recycle className="w-3.5 h-3.5 text-[#0D9F6E] dark:text-emerald-400" />
                          <span>{t.pantry.btnCompost}</span>
                        </button>
                        {item.diagnostic.freshnessScore < 50 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!isSignedIn) {
                                onRequireSignIn();
                                return;
                              }
                              onUpdateStatus(rawItem.id, 'discarded');
                            }}
                            title={t.pantry.btnThrowAway}
                            className="min-h-[40px] px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-[#BA1A1A] dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t.pantry.btnThrowAway}</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (!isSignedIn) {
                            onRequireSignIn();
                            return;
                          }
                          onUpdateStatus(rawItem.id, 'active');
                        }}
                        className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {t.pantry.btnBringBack}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onInspectItem(rawItem)}
                      aria-label={item.diagnostic.itemName}
                      className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
