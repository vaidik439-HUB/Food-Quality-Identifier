import React, { useMemo } from 'react';
import {
  Archive,
  ArrowRight,
  Bell,
  Clock,
  History,
  ScanLine,
  Settings,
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
import {
  computeDaysRemainingInTimezone,
  resolveReminderTimezone,
} from '../../shared/expiryReminders';

interface UserDashboardViewProps {
  language: SupportedLanguage;
  pantryItems: PantryItem[];
  notifications: NotificationRecord[];
  scanHistory: ScanHistoryEntry[];
  timezone?: string;
  onNavigatePage: (page: AppPage) => void;
  onInspectItem: (item: PantryItem) => void;
}

export const UserDashboardView: React.FC<UserDashboardViewProps> = ({
  language,
  pantryItems,
  notifications,
  scanHistory,
  timezone,
  onNavigatePage,
  onInspectItem,
}) => {
  const resolvedTz = resolveReminderTimezone(timezone);
  const copy = APP20_STRINGS[language].dashboard;
  const zonesStr = V2_STRINGS[language].pantry2.zones;

  const activeItems = useMemo(
    () => pantryItems.filter((i) => i.status === 'active'),
    [pantryItems]
  );

  const expiringQueue = useMemo(() => {
    return activeItems
      .map((item) => ({
        item,
        days: computeDaysRemainingInTimezone(item.expiryDate, resolvedTz),
      }))
      .filter(
        ({ item, days }) =>
          (days !== null && days <= 3) || item.diagnostic.freshnessScore < 85
      )
      .sort((a, b) => (a.days ?? 99) - (b.days ?? 99))
      .slice(0, 6);
  }, [activeItems, resolvedTz]);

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
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
            Workspace Overview
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F7F4] mt-1">
            {copy.title}
          </h1>
          <p className="text-sm text-[#526056] dark:text-[#9EB3A6] mt-1">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigatePage('scanner')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ScanLine className="w-4 h-4 text-[#FEF3C7]" />
            <span>{copy.quickScanBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage('inventory')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] hover:bg-[#ECFDF5] dark:hover:bg-[#16261E] text-xs font-semibold text-[#18201B] dark:text-[#F2F7F4] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Archive className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
            <span>{copy.openInventoryBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage('notifications')}
            className="min-h-[40px] px-4 py-2 rounded-[10px] bg-white dark:bg-[#121B16] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Bell className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" />
            <span>{copy.openNotificationsBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage('settings')}
            className="min-h-[40px] px-4 py-2 rounded-[10px] bg-white dark:bg-[#121B16] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#526056] dark:text-[#9CAE9E]" />
            <span>{copy.openSettingsBtn}</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="fqi-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E8EDE5] dark:divide-[#1C2922]">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{copy.kpiActive}</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#18201B] dark:text-[#F2F5F2] mt-1">
            <AnimatedNumber value={activeItems.length} />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{copy.kpiExpiringSoon}</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24] mt-1">
            <AnimatedNumber value={expiringQueue.length} />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{copy.kpiUnreadAlerts}</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#18201B] dark:text-[#F2F5F2] mt-1">
            <AnimatedNumber value={unreadAlertsCount} />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{copy.kpiTotalScans}</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#14532D] dark:text-[#34D399] mt-1">
            <AnimatedNumber value={scanHistory.length} />
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Urgent Queue */}
        <div className="lg:col-span-7 fqi-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8EDE5] dark:border-[#1C2922] flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-semibold text-[#18201B] dark:text-[#F2F5F2] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" />
              <span>{copy.expiringQueueTitle}</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigatePage('calendar')}
              className="text-xs font-semibold text-[#14532D] dark:text-[#34D399] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{APP20_STRINGS[language].routes.calendar}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {expiringQueue.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#526056] dark:text-[#9CAE9E]">
              {copy.noExpiringSoon}
            </div>
          ) : (
            <div className="divide-y divide-[#E8EDE5] dark:divide-[#1C2922]">
              {expiringQueue.map(({ item, days }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onInspectItem(item)}
                  className="w-full p-4 sm:px-5 text-left flex items-center justify-between gap-3 hover:bg-[#EFF2EC]/60 dark:hover:bg-[#1A2620]/60 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2] truncate">
                      {item.diagnostic.itemName}
                    </p>
                    <p className="text-xs text-[#526056] dark:text-[#9CAE9E] mt-0.5">
                      {item.expiryDate ? `${item.expiryDate} · ` : ''}
                      {item.diagnostic.shelfLifeEstimate}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold shrink-0 px-2.5 py-1 rounded-[8px] ${
                      days !== null && days < 0
                        ? 'bg-rose-50 dark:bg-rose-950/50 text-[#B91C1C] dark:text-[#F87171]'
                        : 'bg-amber-50 dark:bg-amber-950/50 text-[#B45309] dark:text-[#FBBF24]'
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
          <div className="fqi-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2]">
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
                    tick={{ fontSize: 11, fill: '#526056' }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #DCE2D8',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="#14532D" radius={[0, 6, 6, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="fqi-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E8EDE5] dark:border-[#1C2922] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
                <span>{copy.recentScansTitle}</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigatePage('history')}
                className="text-xs font-semibold text-[#14532D] dark:text-[#34D399] hover:underline cursor-pointer"
              >
                {APP20_STRINGS[language].routes.history}
              </button>
            </div>
            {scanHistory.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#526056] dark:text-[#9CAE9E]">
                {copy.noRecentScans}
              </div>
            ) : (
              <div className="divide-y divide-[#E8EDE5] dark:divide-[#1C2922]">
                {scanHistory.slice(0, 4).map((entry) => (
                  <div key={entry.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2] truncate">
                        {entry.itemName}
                      </p>
                      <p className="text-[11px] font-mono text-[#526056] dark:text-[#9CAE9E]">
                        {entry.scanType} · {new Date(entry.scannedAt).toLocaleDateString()}
                      </p>
                    </div>
                    {typeof entry.freshnessScore === 'number' && (
                      <span className="font-mono text-xs font-semibold text-[#14532D] dark:text-[#34D399]">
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
