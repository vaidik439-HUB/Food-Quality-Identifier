import React, { useMemo } from 'react';
import {
  Archive,
  ArrowRight,
  BarChart3,
  Clock,
  FlaskConical,
  History,
  MessageSquare,
  Microscope,
  ScanLine,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AppPage,
  AppTab,
  NotificationRecord,
  PantryItem,
  ScanHistoryEntry,
} from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';
import { AnimatedNumber } from './AnimatedNumber';
import {
  computeDaysRemainingInTimezone,
  resolveReminderTimezone,
} from '../../shared/expiryReminders';

interface LandingSectionsProps {
  language: SupportedLanguage;
  pantryItems: PantryItem[];
  notifications?: NotificationRecord[];
  scanHistory?: ScanHistoryEntry[];
  timezone?: string;
  user: User | null;
  onJumpToWorkspaceTab: (tab: AppTab, scannerSubMode?: 'photo' | 'barcode') => void;
  onNavigatePage?: (page: AppPage) => void;
  onSubmitFeedbackToCloud?: (
    rating: 'helpful' | 'needs_work',
    itemName: string,
    comment: string
  ) => Promise<void>;
}

const REFERENCE_AUTHORITIES = [
  {
    name: 'FSSAI / FoSCoS',
    scope: '14-digit licence format check & ethylene ripening standards',
  },
  {
    name: 'ICMR-NIN',
    scope: 'Indian food handling & micronutrient retention benchmarks',
  },
  {
    name: 'FAO / WHO Codex',
    scope: 'INS/E-number additive taxonomy & ADI exposure reference',
  },
  {
    name: 'USDA FSIS',
    scope: '4°C refrigeration threshold & safe storage windows',
  },
];

export const LandingSections: React.FC<LandingSectionsProps> = ({
  language,
  pantryItems,
  notifications = [],
  scanHistory = [],
  timezone,
  onJumpToWorkspaceTab,
  onNavigatePage,
}) => {
  const routes = APP20_STRINGS[language].routes;
  const resolvedTz = resolveReminderTimezone(timezone);

  const goToPage = (page: AppPage, scannerSubMode?: 'photo' | 'barcode') => {
    if (page === 'scanner' && scannerSubMode) {
      onJumpToWorkspaceTab('scanner', scannerSubMode);
      return;
    }
    if (onNavigatePage) {
      onNavigatePage(page);
      return;
    }
    if (page === 'scanner') onJumpToWorkspaceTab('scanner');
    else if (page === 'inventory') onJumpToWorkspaceTab('pantry');
    else if (page === 'insights') onJumpToWorkspaceTab('insights');
    else if (page === 'assistant') onJumpToWorkspaceTab('assistant');
  };

  const activeItems = useMemo(
    () => pantryItems.filter((item) => item.status === 'active'),
    [pantryItems]
  );

  const expiringSoonItems = useMemo(() => {
    return activeItems
      .map((item) => ({
        item,
        days: computeDaysRemainingInTimezone(item.expiryDate, resolvedTz),
      }))
      .filter(
        ({ item, days }) =>
          (days !== null && days <= 3) || item.diagnostic.freshnessScore < 85
      )
      .sort((a, b) => (a.days ?? 99) - (b.days ?? 99));
  }, [activeItems, resolvedTz]);

  const unreadAlerts = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const avgFreshness = useMemo(() => {
    if (activeItems.length === 0) return 0;
    return Math.round(
      activeItems.reduce((sum, item) => sum + item.diagnostic.freshnessScore, 0) /
        activeItems.length
    );
  }, [activeItems]);

  const platformModules: Array<{
    page: AppPage;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      page: 'scanner',
      title: routes.scanner,
      description:
        'Screen produce visually for ripeness and surface cues, or look up packaged barcodes & nutrition labels.',
      icon: ScanLine,
    },
    {
      page: 'ingredients',
      title: routes.ingredients,
      description:
        'Inspect INS/E-number food additives, scan ingredient statements, and review ADI evidence notes.',
      icon: FlaskConical,
    },
    {
      page: 'research',
      title: routes.research,
      description:
        'Explore food safety dossiers on ripening chemistry, adulteration lab limits, and cold-chain microbiology.',
      icon: Microscope,
    },
    {
      page: 'inventory',
      title: routes.inventory,
      description:
        'Manage tracked groceries, set timezone-accurate expiry dates, and review open-tab freshness alerts.',
      icon: Archive,
    },
    {
      page: 'insights',
      title: routes.insights,
      description:
        'Review pantry freshness breakdowns, scan trends from your saved logs, and export diagnostic PDFs.',
      icon: BarChart3,
    },
    {
      page: 'history',
      title: routes.history,
      description:
        'Reopen past visual & barcode inspection summaries, search records, or export single-item PDFs.',
      icon: History,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Real Food Intelligence Summary */}
      <section aria-label="Food Intelligence Summary" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg sm:text-xl font-semibold text-[#18201B] dark:text-[#F2F5F2]">
            Food Intelligence Summary
          </h2>
          <button
            type="button"
            onClick={() => goToPage('insights')}
            className="text-xs font-semibold text-[#14532D] dark:text-[#34D399] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Open Full Analytics</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="fqi-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E8EDE5] dark:divide-[#1C2922]">
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">Active Pantry Items</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#18201B] dark:text-[#F2F5F2] mt-1">
              <AnimatedNumber value={activeItems.length} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">Priority / Expiring Soon</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24] mt-1">
              <AnimatedNumber value={expiringSoonItems.length} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">Mean Freshness Index</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#14532D] dark:text-[#34D399] mt-1">
              <AnimatedNumber value={avgFreshness} suffix="%" />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">Recorded Scans · Alerts</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#18201B] dark:text-[#F2F5F2] mt-1">
              <AnimatedNumber value={scanHistory.length} />
              <span className="text-sm font-normal text-[#526056] dark:text-[#9CAE9E] ml-2">
                ({unreadAlerts} unread)
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Dedicated Module Shortcuts */}
      <section id="features" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg sm:text-xl font-semibold text-[#18201B] dark:text-[#F2F5F2]">
            Platform Modules
          </h2>
          <button
            type="button"
            onClick={() => goToPage('assistant')}
            className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E] hover:text-[#14532D] dark:hover:text-[#34D399] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{routes.assistant}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {platformModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.page}
                type="button"
                onClick={() => goToPage(mod.page)}
                className="fqi-card p-5 text-left flex flex-col justify-between gap-4 hover:border-[#14532D] dark:hover:border-[#34D399] transition-colors cursor-pointer group"
              >
                <div className="space-y-2.5">
                  <div className="w-9 h-9 rounded-[10px] bg-[#E8F3EC] dark:bg-[#34D399]/15 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
                  </div>
                  <h3 className="text-base font-semibold text-[#18201B] dark:text-[#F2F5F2] flex items-center justify-between gap-2">
                    <span>{mod.title}</span>
                    <ArrowRight className="w-4 h-4 text-[#526056] dark:text-[#9CAE9E] group-hover:text-[#14532D] dark:group-hover:text-[#34D399] transition-colors" />
                  </h3>
                  <p className="text-xs text-[#526056] dark:text-[#9CAE9E] leading-relaxed">
                    {mod.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Priority Expiring Queue + Scientific Reference */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 fqi-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E8EDE5] dark:border-[#1C2922] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" />
              <span>Priority Kitchen Queue</span>
            </h3>
            <button
              type="button"
              onClick={() => goToPage('inventory')}
              className="text-xs font-semibold text-[#14532D] dark:text-[#34D399] hover:underline cursor-pointer"
            >
              Open Pantry
            </button>
          </div>
          {expiringSoonItems.length === 0 ? (
            <div className="p-6 text-xs text-[#526056] dark:text-[#9CAE9E]">
              All tracked pantry items are currently in peak condition.
            </div>
          ) : (
            <div className="divide-y divide-[#E8EDE5] dark:divide-[#1C2922]">
              {expiringSoonItems.slice(0, 4).map(({ item, days }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goToPage('inventory')}
                  className="w-full px-5 py-3 text-left flex items-center justify-between gap-3 hover:bg-[#EFF2EC]/60 dark:hover:bg-[#1A2620]/60 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#18201B] dark:text-[#F2F5F2] truncate">
                      {item.diagnostic.itemName}
                    </p>
                    <p className="text-xs text-[#526056] dark:text-[#9CAE9E] truncate">
                      {item.expiryDate || item.diagnostic.shelfLifeEstimate}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24] shrink-0">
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

        <div className="lg:col-span-6 fqi-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2]">
              Scientific &amp; Regulatory Grounding
            </h3>
            <button
              type="button"
              onClick={() => goToPage('research')}
              className="text-xs font-semibold text-[#14532D] dark:text-[#34D399] hover:underline cursor-pointer"
            >
              Read Dossiers
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {REFERENCE_AUTHORITIES.map((auth) => (
              <div key={auth.name} className="fqi-surface-subtle rounded-[10px] p-3 space-y-1">
                <p className="text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2]">{auth.name}</p>
                <p className="text-[11px] text-[#526056] dark:text-[#9CAE9E] leading-relaxed">
                  {auth.scope}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
