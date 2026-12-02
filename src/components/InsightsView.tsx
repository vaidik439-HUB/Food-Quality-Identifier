import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  DietaryFilter,
  PantryItem,
  RescueRecipe,
  ScanHistoryEntry,
} from '../types/bioveritas';
import {
  TRANSLATIONS,
  localizeItemForView,
  type SupportedLanguage,
} from '../i18n/translations';
import { V2_STRINGS } from '../i18n/v2Strings';
import { exportPantryInsightsPdf } from '../utils/pdfReport';
import { RescueRecipesPanel } from './RescueRecipesPanel';
import { AnimatedNumber } from './AnimatedNumber';

interface InsightsViewProps {
  items: PantryItem[];
  scanHistory?: ScanHistoryEntry[];
  activeItem?: PantryItem;
  onInspectItem: (item: PantryItem) => void;
  recipes: RescueRecipe[];
  recipesLoading: boolean;
  recipesError: string | null;
  dietaryFilter: DietaryFilter;
  onChangeDietaryFilter: (filter: DietaryFilter) => void;
  onGenerateRecipes: (filterOverride?: DietaryFilter) => void;
  onMarkItemsConsumed: (itemNames: string[]) => void;
  onOpenGuides?: () => void;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onGuestSignIn?: () => void;
  language: SupportedLanguage;
}

type DateRangeKey = '7d' | '30d' | 'all';

export const InsightsView: React.FC<InsightsViewProps> = ({
  items,
  scanHistory = [],
  activeItem,
  onInspectItem,
  recipes,
  recipesLoading,
  recipesError,
  dietaryFilter,
  onChangeDietaryFilter,
  onGenerateRecipes,
  onMarkItemsConsumed,
  isSignedIn,
  onRequireSignIn,
  onGuestSignIn,
  language,
}) => {
  const t = TRANSLATIONS[language];
  const v2Insights = V2_STRINGS[language].insights2;
  const [dateRange, setDateRange] = useState<DateRangeKey>('30d');

  const cutoffMs = useMemo(() => {
    if (dateRange === 'all') return 0;
    const days = dateRange === '7d' ? 7 : 30;
    return Date.now() - days * 24 * 60 * 60 * 1000;
  }, [dateRange]);

  const filteredItems = useMemo(() => {
    if (cutoffMs === 0) return items;
    const inRange = items.filter((it) => {
      const ts = Date.parse(it.scannedAt);
      return Number.isFinite(ts) && ts >= cutoffMs;
    });
    return inRange.length > 0 ? inRange : items;
  }, [items, cutoffMs]);

  const filteredHistory = useMemo(() => {
    if (cutoffMs === 0) return scanHistory;
    return scanHistory.filter((entry) => {
      const ts = Date.parse(entry.scannedAt);
      return Number.isFinite(ts) && ts >= cutoffMs;
    });
  }, [scanHistory, cutoffMs]);

  const scanTrendData = useMemo(() => {
    const byDay = new Map<string, { day: string; scans: number; totalScore: number; scoredCount: number }>();
    for (const entry of filteredHistory) {
      const dayKey = entry.scannedAt.slice(0, 10);
      if (!dayKey) continue;
      const cur = byDay.get(dayKey) || { day: dayKey.slice(5), scans: 0, totalScore: 0, scoredCount: 0 };
      cur.scans += 1;
      if (typeof entry.freshnessScore === 'number') {
        cur.totalScore += entry.freshnessScore;
        cur.scoredCount += 1;
      }
      byDay.set(dayKey, cur);
    }
    return Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => ({
        day: val.day,
        scans: val.scans,
        avgScore: val.scoredCount > 0 ? Math.round(val.totalScore / val.scoredCount) : null,
      }));
  }, [filteredHistory]);

  const summary = useMemo(() => {
    const total = Math.max(1, filteredItems.length);
    const avgScore =
      filteredItems.length > 0
        ? Math.round(
            filteredItems.reduce((acc, cur) => acc + cur.diagnostic.freshnessScore, 0) / total
          )
        : 0;
    const prime = filteredItems.filter((i) => i.diagnostic.freshnessScore >= 85).length;
    const warning = filteredItems.filter(
      (i) => i.diagnostic.freshnessScore >= 50 && i.diagnostic.freshnessScore < 85
    ).length;
    const spoiled = filteredItems.filter((i) => i.diagnostic.freshnessScore < 50).length;

    const consumedItems = filteredItems.filter((i) => i.status === 'consumed');
    const compostedItems = filteredItems.filter((i) => i.status === 'composted');
    const savedOrComposted = consumedItems.length + compostedItems.length;

    const weightRescuedKg = [...consumedItems, ...compostedItems].reduce(
      (sum, i) => sum + (i.estimatedWeightKg || 0.4),
      0
    );
    const valueSavedUsd = consumedItems.reduce(
      (sum, i) => sum + (i.estimatedValueUsd || 4.0),
      0
    );
    const co2eAvoidedKg = weightRescuedKg * 2.5;

    const byCategory = new Map<string, { count: number; totalScore: number }>();
    filteredItems.forEach((rawIt) => {
      const it = localizeItemForView(rawIt, language);
      const prev = byCategory.get(it.diagnostic.category) || { count: 0, totalScore: 0 };
      byCategory.set(it.diagnostic.category, {
        count: prev.count + 1,
        totalScore: prev.totalScore + it.diagnostic.freshnessScore,
      });
    });

    const categories = Array.from(byCategory.entries()).map(([category, val]) => ({
      category,
      count: val.count,
      avg: Math.round(val.totalScore / val.count),
    }));

    const pieData = [
      { name: v2Insights.freshLabel, value: prime, color: '#14532D' },
      { name: v2Insights.soonLabel, value: warning, color: '#B45309' },
      { name: v2Insights.spoiledLabel, value: spoiled, color: '#B91C1C' },
    ].filter((slice) => slice.value > 0);

    return {
      totalCount: filteredItems.length,
      avgScore,
      primePct: filteredItems.length > 0 ? Math.round((prime / total) * 100) : 0,
      warningPct: filteredItems.length > 0 ? Math.round((warning / total) * 100) : 0,
      spoiledPct: filteredItems.length > 0 ? Math.round((spoiled / total) * 100) : 0,
      savedOrComposted,
      weightRescuedKg,
      valueSavedUsd,
      co2eAvoidedKg,
      categories,
      pieData,
      priorityItems: filteredItems.filter(
        (i) => i.status === 'active' && i.diagnostic.freshnessScore < 85
      ),
    };
  }, [filteredItems, language, v2Insights.freshLabel, v2Insights.soonLabel, v2Insights.spoiledLabel]);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#14532D] dark:text-[#34D399]">
            Stored Pantry &amp; Scan Metrics
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F5F2] mt-1">
            Food Quality Analytics
          </h1>
          <p className="text-sm text-[#526056] dark:text-[#9CAE9E] mt-1">{t.insights.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-[10px] bg-[#EFF2EC] dark:bg-[#1A2620] border border-[#DCE2D8] dark:border-[#26352D]">
            {(
              [
                { key: '7d', label: '7 Days' },
                { key: '30d', label: '30 Days' },
                { key: 'all', label: 'All Time' },
              ] as Array<{ key: DateRangeKey; label: string }>
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setDateRange(opt.key)}
                className={`min-h-[34px] px-3 py-1 rounded-[8px] text-xs font-semibold cursor-pointer transition-colors ${
                  dateRange === opt.key
                    ? 'bg-white dark:bg-[#121B16] text-[#14532D] dark:text-[#34D399]'
                    : 'text-[#526056] dark:text-[#9CAE9E]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => exportPantryInsightsPdf(filteredItems, summary.avgScore)}
            className="min-h-[40px] px-4 py-2 rounded-[10px] bg-[#14532D] hover:bg-[#0F3F22] text-white text-xs font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{v2Insights.downloadPdfBtn}</span>
          </button>
        </div>
      </div>

      {/* Savings & Waste KPI Strip */}
      <div className="fqi-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E8EDE5] dark:divide-[#1C2922]">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{t.insights.kpiSavedCount}</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#18201B] dark:text-[#F2F5F2] mt-1">
            <AnimatedNumber value={summary.savedOrComposted} />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{t.insights.kpiWeight}</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#14532D] dark:text-[#34D399] mt-1">
            <AnimatedNumber value={summary.weightRescuedKg} decimals={2} />{' '}
            <span className="text-xs font-normal text-[#526056] dark:text-[#9CAE9E]">kg</span>
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{t.insights.kpiMoney}</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#18201B] dark:text-[#F2F5F2] mt-1">
            <AnimatedNumber value={summary.valueSavedUsd} decimals={2} prefix="$" />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{t.insights.kpiCo2}</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#14532D] dark:text-[#34D399] mt-1">
            <AnimatedNumber value={summary.co2eAvoidedKg} decimals={2} />{' '}
            <span className="text-xs font-normal text-[#526056] dark:text-[#9CAE9E]">kg CO₂e</span>
          </p>
        </div>
      </div>

      {/* Real Scan Activity Trend */}
      <div className="fqi-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[#18201B] dark:text-[#F2F5F2]">
              Scan Activity Over Time ({filteredHistory.length} scans)
            </h2>
            <p className="text-xs text-[#526056] dark:text-[#9CAE9E] mt-0.5">
              Aggregated exclusively from your recorded photo and barcode scan history.
            </p>
          </div>
        </div>

        {scanTrendData.length === 0 ? (
          <div className="h-44 rounded-[12px] fqi-surface-subtle flex items-center justify-center text-xs text-[#526056] dark:text-[#9CAE9E] px-4 text-center">
            No scans recorded in this selected time window yet. Run a food photo or barcode scan to populate your trend timeline.
          </div>
        ) : (
          <div className="h-56 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={scanTrendData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#526056' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#526056' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121B16',
                    border: '1px solid #26352D',
                    borderRadius: '10px',
                    color: '#F2F5F2',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="scans"
                  name="Recorded Scans"
                  stroke="#14532D"
                  fill="#2E7D4F"
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Category & Status Charts */}
      <div className="fqi-card p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-[#18201B] dark:text-[#F2F5F2]">
            {v2Insights.chartsTitle}
          </h2>
          <p className="text-xs text-[#526056] dark:text-[#9CAE9E] mt-0.5">
            {v2Insights.chartsSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-2">
            <p className="text-xs font-mono uppercase tracking-wider text-[#526056] dark:text-[#9CAE9E]">
              {v2Insights.categoryChartTitle}
            </p>
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.categories} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 11, fill: '#526056' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#526056' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121B16',
                      border: '1px solid #26352D',
                      borderRadius: '10px',
                      color: '#F2F5F2',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="avg"
                    name={v2Insights.avgScoreLabel}
                    fill="#14532D"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-2">
            <p className="text-xs font-mono uppercase tracking-wider text-[#526056] dark:text-[#9CAE9E]">
              {v2Insights.statusChartTitle}
            </p>
            <div className="h-64 w-full min-w-0 flex flex-col items-center justify-center">
              {summary.pieData.length === 0 ? (
                <p className="text-xs text-[#526056]">{t.insights.allFreshEmpty}</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={80}
                      paddingAngle={4}
                    >
                      {summary.pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#121B16',
                        border: '1px solid #26352D',
                        borderRadius: '10px',
                        color: '#F2F5F2',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Freshness Distribution & Urgent Items */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 fqi-card p-5 sm:p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-[#18201B] dark:text-[#F2F5F2]">
                {t.insights.freshMixTitle}
              </h2>
              <p className="text-xs text-[#526056] dark:text-[#9CAE9E] mt-0.5">
                {summary.totalCount} {t.insights.basedOnSuffix}
              </p>
            </div>
            <div className="text-right">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#14532D] dark:text-[#34D399]">
                {summary.avgScore}%
              </span>
              <p className="text-[11px] font-mono uppercase text-[#526056] dark:text-[#9CAE9E]">{t.insights.avgScore}</p>
            </div>
          </div>

          <div className="h-3.5 rounded-full overflow-hidden bg-[#EFF2EC] dark:bg-[#1A2620] flex">
            {summary.primePct > 0 && (
              <div style={{ width: `${summary.primePct}%` }} className="bg-[#14532D] h-full" />
            )}
            {summary.warningPct > 0 && (
              <div style={{ width: `${summary.warningPct}%` }} className="bg-[#B45309] h-full" />
            )}
            {summary.spoiledPct > 0 && (
              <div style={{ width: `${summary.spoiledPct}%` }} className="bg-[#B91C1C] h-full" />
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 pt-2 border-t border-[#E8EDE5] dark:border-[#1C2922]">
            <div>
              <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{t.insights.primeBand}</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-[#14532D] dark:text-[#34D399] mt-0.5">
                {summary.primePct}%
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{t.insights.soonBand}</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24] mt-0.5">
                {summary.warningPct}%
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{t.insights.spoiledBand}</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-[#B91C1C] dark:text-[#F87171] mt-0.5">
                {summary.spoiledPct}%
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E8EDE5] dark:border-[#1C2922]">
            <h3 className="text-xs font-mono uppercase tracking-wider text-[#526056] dark:text-[#9CAE9E] mb-3">
              {t.insights.byTypeTitle}
            </h3>
            <div className="divide-y divide-[#E8EDE5] dark:divide-[#1C2922]">
              {summary.categories.map((cat) => (
                <div key={cat.category} className="py-2.5 flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#18201B] dark:text-[#F2F5F2]">{cat.category}</span>
                  <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                    <span className="text-[#526056] dark:text-[#9CAE9E]">
                      {cat.count} {t.insights.itemsSuffix}
                    </span>
                    <span
                      className={`font-semibold ${
                        cat.avg >= 85
                          ? 'text-[#14532D] dark:text-[#34D399]'
                          : cat.avg >= 50
                            ? 'text-[#B45309] dark:text-[#FBBF24]'
                            : 'text-[#B91C1C] dark:text-[#F87171]'
                      }`}
                    >
                      {cat.avg}% {t.insights.avgShort}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 fqi-card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-[#18201B] dark:text-[#F2F5F2] mb-1">
            {t.insights.urgentTitle}
          </h2>
          <p className="text-xs text-[#526056] dark:text-[#9CAE9E] mb-4">{t.insights.urgentSubtitle}</p>

          {summary.priorityItems.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#526056] dark:text-[#9CAE9E]">
              {t.insights.allFreshEmpty}
            </div>
          ) : (
            <div className="divide-y divide-[#E8EDE5] dark:divide-[#1C2922]">
              {summary.priorityItems.map((rawItem) => {
                const item = localizeItemForView(rawItem, language);
                return (
                  <button
                    key={rawItem.id}
                    type="button"
                    onClick={() => onInspectItem(rawItem)}
                    className="w-full py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:bg-[#EFF2EC]/60 dark:hover:bg-[#1A2620]/60 rounded-[8px] px-1 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2] truncate">
                        {item.diagnostic.itemName}
                      </p>
                      <p className="text-xs text-[#526056] dark:text-[#9CAE9E] truncate">
                        {item.diagnostic.verdictAction} · {item.diagnostic.shelfLifeEstimate}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                        item.diagnostic.freshnessScore < 50
                          ? 'text-[#B91C1C] dark:text-[#F87171]'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
                      }`}
                    >
                      {item.diagnostic.freshnessScore}%
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Rescue Kitchen Tooling */}
      <RescueRecipesPanel
        items={items}
        activeItem={activeItem}
        recipes={recipes}
        isLoading={recipesLoading}
        error={recipesError}
        dietaryFilter={dietaryFilter}
        onChangeDietaryFilter={onChangeDietaryFilter}
        onGenerateRecipes={onGenerateRecipes}
        onMarkItemsConsumed={onMarkItemsConsumed}
        isSignedIn={isSignedIn}
        onRequireSignIn={onRequireSignIn}
        onGuestSignIn={onGuestSignIn}
        language={language}
      />
    </section>
  );
};
