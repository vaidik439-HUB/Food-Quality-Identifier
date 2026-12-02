import React, { useMemo, useState } from 'react';
import { Barcode, Camera, Eye, FileDown, History, Search, Trash2 } from 'lucide-react';
import type { PantryItem, ScanHistoryEntry } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';
import { formatRelativeTime } from '../utils/imageHelpers';

interface ScanHistoryViewProps {
  language: SupportedLanguage;
  entries: ScanHistoryEntry[];
  pantryItems?: PantryItem[];
  onReopenEntry?: (entry: ScanHistoryEntry, matchedItem?: PantryItem) => void;
  onExportPdf?: (entry: ScanHistoryEntry, matchedItem?: PantryItem) => void;
  onDeleteEntry?: (id: string) => void;
}

export const ScanHistoryView: React.FC<ScanHistoryViewProps> = ({
  language,
  entries,
  pantryItems = [],
  onReopenEntry,
  onExportPdf,
  onDeleteEntry,
}) => {
  const copy = APP20_STRINGS[language].history;
  const [filter, setFilter] = useState<'all' | 'photo' | 'barcode'>('all');
  const [queryText, setQueryText] = useState('');

  const pantryById = useMemo(() => {
    const map = new Map<string, PantryItem>();
    for (const item of pantryItems) {
      map.set(item.id, item);
      map.set(`hist-${item.id}`, item);
    }
    return map;
  }, [pantryItems]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return entries.filter((item) => {
      if (filter !== 'all' && item.scanType !== filter) return false;
      if (!q) return true;
      return (
        item.itemName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.engineUsed || '').toLowerCase().includes(q)
      );
    });
  }, [entries, filter, queryText]);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2937] dark:text-slate-100">
            {copy.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{copy.subtitle}</p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
            className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-[#1F2937] dark:text-slate-100"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900/90 rounded-lg w-fit border border-slate-200/80 dark:border-slate-800">
        {(
          [
            { id: 'all', label: copy.filterAll },
            { id: 'photo', label: copy.filterPhoto },
            { id: 'barcode', label: copy.filterBarcode },
          ] as Array<{ id: 'all' | 'photo' | 'barcode'; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              filter === tab.id
                ? 'bg-white dark:bg-slate-800 text-[#1F2937] dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bv-card rounded-xl divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <History className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-[#1F2937] dark:text-slate-100">{copy.emptyTitle}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{copy.emptyHint}</p>
          </div>
        ) : (
          filtered.map((entry) => {
            const matchedItem =
              pantryById.get(entry.id) ||
              pantryItems.find(
                (it) =>
                  it.diagnostic.itemName.toLowerCase() === entry.itemName.toLowerCase() &&
                  it.scannedAt.slice(0, 10) === entry.scannedAt.slice(0, 10)
              );

            return (
              <div
                key={entry.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#087F5B]/10 dark:bg-emerald-500/15 text-[#087F5B] dark:text-emerald-400 flex items-center justify-center shrink-0">
                    {entry.scanType === 'barcode' ? (
                      <Barcode className="w-5 h-5" />
                    ) : (
                      <Camera className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1F2937] dark:text-slate-100 truncate">
                      {entry.itemName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {entry.scanType === 'barcode' ? copy.barcodeBadge : copy.photoBadge} ·{' '}
                      {entry.category} · {formatRelativeTime(entry.scannedAt, language)}
                      {entry.engineUsed ? ` · ${entry.engineUsed}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="text-left sm:text-right">
                    {typeof entry.freshnessScore === 'number' && (
                      <p className="font-mono text-sm font-bold tabular-nums text-[#087F5B] dark:text-emerald-400">
                        {entry.freshnessScore}/100
                      </p>
                    )}
                    {entry.verdict && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{entry.verdict}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {onReopenEntry && (
                      <button
                        type="button"
                        onClick={() => onReopenEntry(entry, matchedItem)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#087F5B] dark:text-emerald-400" />
                        <span>{copy.reopenBtn}</span>
                      </button>
                    )}
                    {onExportPdf && (
                      <button
                        type="button"
                        onClick={() => onExportPdf(entry, matchedItem)}
                        aria-label={`${copy.exportPdfBtn} ${entry.itemName}`}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400" />
                        <span className="hidden md:inline">{copy.exportPdfBtn}</span>
                      </button>
                    )}
                    {onDeleteEntry && (
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        aria-label={`${copy.deleteBtn} ${entry.itemName}`}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-[#BA1A1A] dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden lg:inline">{copy.deleteBtn}</span>
                      </button>
                    )}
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
