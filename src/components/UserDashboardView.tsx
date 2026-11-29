import React, { useMemo } from 'react';
import {
  Archive,
  Bell,
  Clock,
  ScanLine,
  Settings,
  ArrowRight,
  History,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AppPage,
  NotificationRecord,
  PantryItem,
  ScanHistoryEntry,
} from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';
import { V2_STRINGS } from '../i18n/v2Strings';
import { AnimatedNumber } from './AnimatedNumber';

interface UserDashboardViewProps {
  language: SupportedLanguage;
  pantryItems: PantryItem[];
  notifications: NotificationRecord[];
  scanHistory: ScanHistoryEntry[];
  onNavigatePage: (page: AppPage) => void;
  onInspectItem: (item: PantryItem) => void;
}

function daysUntil(expiryDate?: string): number | null {
  if (!expiryDate) return null;
  const target = new Date(`${expiryDate}T00:00:00`).getTime();
  if (Number.isNaN(target)) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today.getTime()) / (24 * 60 * 60 * 1000));
}

export const UserDashboardView: React.FC<UserDashboardViewProps> = ({
  language,
  pantryItems,
  notifications,
  scanHistory,
  onNavigatePage,
  onInspectItem,
}) => {
  const copy = APP20_STRINGS[language].dashboard;
  const zonesStr = V2_STRINGS[language].pantry2.zones;

  const activeItems = useMemo(
    () => pantryItems.filter((i) => i.status === 'active'),
    [pantryItems]
  );

  const expiringQueue = useMemo(() => {
    return activeItems
      .map((item) => ({ item, days: daysUntil(item.expiryDate) }))
      .filter(
        ({ item, days }) =>
          (days !== null && days <= 3) || item.diagnostic.freshnessScore < 85
      )
      .sort((a, b) => (a.days ?? 99) - (b.days ?? 99))
      .slice(0, 6);
  }, [activeItems]);

  const unreadAlertsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const zoneData = useMemo(() => {
    const counts: Record<string, number> = {
      fridge: 0,
      crisper: 0,
      freezer: 0,
      pantry: 0,
      counter: 0,
    };
    for (const item of activeItems) {
      const z =
        item.storageZone ||
        (item.storageCondition.includes('Crisper')
          ? 'crisper'
          : item.storageCondition.includes('Countertop')
            ? 'counter'
            : 'fridge');
      counts[z] = (counts[z] || 0) + 1;
    }
    return [
      { zone: zonesStr.fridge, count: counts.fridge },
      { zone: zonesStr.crisper, count: counts.crisper },
      { zone: zonesStr.freezer, count: counts.freezer },
      { zone: zonesStr.pantry, count: counts.pantry },
      { zone: zonesStr.counter, count: counts.counter },
    ];
  }, [activeItems, zonesStr]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2937] dark:text-slate-100">
            {copy.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigatePage('scanner')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ScanLine className="w-4 h-4" />
            <span>{copy.quickScanBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage('inventory')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Archive className="w-4 h-4 text-[#087F5B] dark:text-emerald-400" />
            <span>{copy.openInventoryBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage('notifications')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Bell className="w-4 h-4 text-[#EA7317]" />
            <span>{copy.openNotificationsBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage('settings')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>{copy.openSettingsBtn}</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="bv-card rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-slate-800">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{copy.kpiActive}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#1F2937] dark:text-slate-100 mt-1">
            <AnimatedNumber value={activeItems.length} />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{copy.kpiExpiringSoon}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#9A4600] dark:text-amber-300 mt-1">
            <AnimatedNumber value={expiringQueue.length} />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{copy.kpiUnreadAlerts}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#2563EB] dark:text-sky-400 mt-1">
            <AnimatedNumber value={unreadAlertsCount} />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{copy.kpiTotalScans}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#066346] dark:text-emerald-400 mt-1">
            <AnimatedNumber value={scanHistory.length} />
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Urgent Queue */}
        <div className="lg:col-span-7 bv-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-bold text-[#1F2937] dark:text-slate-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#EA7317]" />
              <span>{copy.expiringQueueTitle}</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigatePage('calendar')}
              className="text-xs font-semibold text-[#087F5B] dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{APP20_STRINGS[language].routes.calendar}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {expiringQueue.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {copy.noExpiringSoon}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {expiringQueue.map(({ item, days }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onInspectItem(item)}
                  className="w-full p-4 sm:px-5 text-left flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/45 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1F2937] dark:text-slate-100 truncate">
                      {item.diagnostic.itemName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.expiryDate ? `${item.expiryDate} · ` : ''}
                      {item.diagnostic.shelfLifeEstimate}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-xs font-bold shrink-0 px-2.5 py-1 rounded-md ${
                      days !== null && days < 0
                        ? 'bg-rose-50 dark:bg-rose-950/60 text-[#DC2626] dark:text-rose-300'
                        : 'bg-amber-50 dark:bg-amber-950/60 text-[#9A4600] dark:text-amber-300'
                    }`}
                  >
                    {days !== null
                      ? days < 0
                        ? `${Math.abs(days)}d overdue`
                        : days === 0
                          ? 'Today'
                          : `${days}d left`
                      : `${item.diagnostic.freshnessScore}%`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Zone Chart & Recent History */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bv-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#1F2937] dark:text-slate-100">
              {copy.categoryBreakdownTitle}
            </h2>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={zoneData} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <XAxis type="number" allowDecimals={false} hide />
                  <YAxis
                    type="category"
                    dataKey="zone"
                    width={96}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="#087F5B" radius={[0, 6, 6, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bv-card rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#087F5B] dark:text-emerald-400" />
                <span>{copy.recentScansTitle}</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigatePage('history')}
                className="text-xs font-semibold text-[#087F5B] dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {APP20_STRINGS[language].routes.history}
              </button>
            </div>
            {scanHistory.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {copy.noRecentScans}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {scanHistory.slice(0, 4).map((entry) => (
                  <div key={entry.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#1F2937] dark:text-slate-100 truncate">
                        {entry.itemName}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {entry.scanType} · {new Date(entry.scannedAt).toLocaleDateString()}
                      </p>
                    </div>
                    {typeof entry.freshnessScore === 'number' && (
                      <span className="font-mono text-xs font-bold text-[#087F5B] dark:text-emerald-400">
                        {entry.freshnessScore}/100
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
