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
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#14532D] dark:text-[#34D399]">
            Inspection Archive
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F5F2] mt-1">
            {copy.title}
          </h1>
          <p className="text-sm text-[#526056] dark:text-[#9CAE9E] mt-1">{copy.subtitle}</p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#526056] absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
            className="w-full min-h-[42px] pl-10 pr-3.5 rounded-[10px] bg-white dark:bg-[#121B16] border border-[#DCE2D8] dark:border-[#26352D] text-xs sm:text-sm text-[#18201B] dark:text-[#F2F5F2] focus:outline-none focus:border-[#14532D] dark:focus:border-[#34D399]"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#EFF2EC] dark:bg-[#1A2620] rounded-[10px] w-fit border border-[#DCE2D8] dark:border-[#26352D]">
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
            className={`min-h-[36px] px-3.5 py-1.5 rounded-[8px] text-xs font-semibold cursor-pointer transition-colors ${
              filter === tab.id
                ? 'bg-white dark:bg-[#121B16] text-[#14532D] dark:text-[#34D399]'
                : 'text-[#526056] dark:text-[#9CAE9E]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="fqi-card divide-y divide-[#E8EDE5] dark:divide-[#1C2922] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <History className="w-8 h-8 text-[#526056]/40 mx-auto" />
            <p className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2]">{copy.emptyTitle}</p>
            <p className="text-xs text-[#526056] dark:text-[#9CAE9E]">{copy.emptyHint}</p>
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
                  <div className="w-10 h-10 rounded-[10px] bg-[#E8F3EC] dark:bg-[#34D399]/15 text-[#14532D] dark:text-[#34D399] flex items-center justify-center shrink-0">
                    {entry.scanType === 'barcode' ? (
                      <Barcode className="w-5 h-5" />
                    ) : (
                      <Camera className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2] truncate">
                      {entry.itemName}
                    </p>
                    <p className="text-xs text-[#526056] dark:text-[#9CAE9E] truncate">
                      {entry.scanType === 'barcode' ? copy.barcodeBadge : copy.photoBadge} ·{' '}
                      {entry.category} · {formatRelativeTime(entry.scannedAt, language)}
                      {entry.engineUsed ? ` · ${entry.engineUsed}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="text-left sm:text-right">
                    {typeof entry.freshnessScore === 'number' && (
                      <p className="font-mono text-sm font-semibold tabular-nums text-[#14532D] dark:text-[#34D399]">
                        {entry.freshnessScore}/100
                      </p>
                    )}
                    {entry.verdict && (
                      <p className="text-[11px] text-[#526056] dark:text-[#9CAE9E]">{entry.verdict}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {onReopenEntry && (
                      <button
                        type="button"
                        onClick={() => onReopenEntry(entry, matchedItem)}
                        className="min-h-[36px] px-3 py-1.5 rounded-[8px] border border-[#DCE2D8] dark:border-[#26352D] bg-white dark:bg-[#121B16] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#14532D] dark:text-[#34D399]" />
                        <span>{copy.reopenBtn}</span>
                      </button>
                    )}
                    {onExportPdf && (
                      <button
                        type="button"
                        onClick={() => onExportPdf(entry, matchedItem)}
                        aria-label={`${copy.exportPdfBtn} ${entry.itemName}`}
                        className="min-h-[36px] px-3 py-1.5 rounded-[8px] border border-[#DCE2D8] dark:border-[#26352D] bg-white dark:bg-[#121B16] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5 text-[#14532D] dark:text-[#34D399]" />
                        <span className="hidden md:inline">{copy.exportPdfBtn}</span>
                      </button>
                    )}
                    {onDeleteEntry && (
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        aria-label={`${copy.deleteBtn} ${entry.itemName}`}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-[8px] border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-[#B91C1C] dark:text-[#F87171] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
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
