import React, { useMemo } from 'react';
import { Leaf, AlertCircle, Droplets, Thermometer, BookOpen, Download } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { DietaryFilter, PantryItem, RescueRecipe } from '../types/bioveritas';
import {
  TRANSLATIONS,
  localizeItemForView,
  type SupportedLanguage,
} from '../i18n/translations';
import { EXTRA_STRINGS } from '../i18n/extraStrings';
import { V2_STRINGS } from '../i18n/v2Strings';
import { motion } from 'motion/react';
import { exportPantryInsightsPdf } from '../utils/pdfReport';
import { RescueRecipesPanel } from './RescueRecipesPanel';
import { AnimatedNumber } from './AnimatedNumber';
import { EASE_OUT_EXPO } from '../utils/motionPresets';

interface InsightsViewProps {
  items: PantryItem[];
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

export const InsightsView: React.FC<InsightsViewProps> = ({
  items,
  activeItem,
  onInspectItem,
  recipes,
  recipesLoading,
  recipesError,
  dietaryFilter,
  onChangeDietaryFilter,
  onGenerateRecipes,
  onMarkItemsConsumed,
  onOpenGuides,
  isSignedIn,
  onRequireSignIn,
  onGuestSignIn,
  language,
}) => {
  const t = TRANSLATIONS[language];
  const guidesLabels = EXTRA_STRINGS[language].guides;
  const v2Insights = V2_STRINGS[language].insights2;

  const summary = useMemo(() => {
    const total = Math.max(1, items.length);
    const avgScore = Math.round(
      items.reduce((acc, cur) => acc + cur.diagnostic.freshnessScore, 0) / total
    );
    const prime = items.filter((i) => i.diagnostic.freshnessScore >= 85).length;
    const warning = items.filter(
      (i) => i.diagnostic.freshnessScore >= 50 && i.diagnostic.freshnessScore < 85
    ).length;
    const spoiled = items.filter((i) => i.diagnostic.freshnessScore < 50).length;

    const consumedItems = items.filter((i) => i.status === 'consumed');
    const compostedItems = items.filter((i) => i.status === 'composted');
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
    items.forEach((rawIt) => {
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
      { name: v2Insights.freshLabel, value: prime, color: '#087F5B' },
      { name: v2Insights.soonLabel, value: warning, color: '#EA7317' },
      { name: v2Insights.spoiledLabel, value: spoiled, color: '#E11D48' },
    ].filter((slice) => slice.value > 0);

    return {
      totalCount: items.length,
      avgScore,
      primePct: Math.round((prime / total) * 100),
      warningPct: Math.round((warning / total) * 100),
      spoiledPct: Math.round((spoiled / total) * 100),
      savedOrComposted,
      weightRescuedKg,
      valueSavedUsd,
      co2eAvoidedKg,
      categories,
      pieData,
      priorityItems: items.filter(
        (i) => i.status === 'active' && i.diagnostic.freshnessScore < 85
      ),
    };
  }, [items, language, v2Insights.freshLabel, v2Insights.soonLabel, v2Insights.spoiledLabel]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E293B] dark:text-slate-100">
            {t.insights.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{t.insights.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => exportPantryInsightsPdf(items, summary.avgScore)}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold inline-flex items-center gap-2 shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{v2Insights.downloadPdfBtn}</span>
        </button>
      </div>

      {/* Savings & Waste KPI Strip */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
        className="bv-card rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-slate-800"
      >
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.insights.kpiSavedCount}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#1E293B] dark:text-slate-100 mt-1">
            <AnimatedNumber value={summary.savedOrComposted} />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.insights.kpiWeight}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#066346] dark:text-emerald-400 mt-1">
            <AnimatedNumber value={summary.weightRescuedKg} decimals={2} />{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">kg</span>
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.insights.kpiMoney}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#2563EB] dark:text-sky-400 mt-1">
            <AnimatedNumber value={summary.valueSavedUsd} decimals={2} prefix="$" />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.insights.kpiCo2}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#066346] dark:text-emerald-400 mt-1">
            <AnimatedNumber value={summary.co2eAvoidedKg} decimals={2} />{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">kg CO₂e</span>
          </p>
        </div>
      </motion.div>

      {/* Interactive Recharts Visual Analytics */}
      <div className="bv-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#1E293B] dark:text-slate-100">
            {v2Insights.chartsTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {v2Insights.chartsSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-2">
            <p className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {v2Insights.categoryChartTitle}
            </p>
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.categories} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(52,211,153,0.3)',
                      borderRadius: '10px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="avg"
                    name={v2Insights.avgScoreLabel}
                    fill="#087F5B"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-2">
            <p className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {v2Insights.statusChartTitle}
            </p>
            <div className="h-64 w-full min-w-0 flex flex-col items-center justify-center">
              {summary.pieData.length === 0 ? (
                <p className="text-xs text-slate-400">{t.insights.allFreshEmpty}</p>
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
                        backgroundColor: '#0f172a',
                        border: '1px solid rgba(52,211,153,0.3)',
                        borderRadius: '10px',
                        color: '#f8fafc',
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

      {/* Simple Home Recipes */}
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

      {/* Freshness Breakdown & Simple Tips */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bv-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#1E293B] dark:text-slate-100">
                {t.insights.freshMixTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {summary.totalCount} {t.insights.basedOnSuffix}
              </p>
            </div>
            <div className="text-right">
              <span className="font-mono text-2xl font-bold tabular-nums text-[#066346] dark:text-emerald-400">
                {summary.avgScore}%
              </span>
              <p className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">{t.insights.avgScore}</p>
            </div>
          </div>

          <div className="h-4 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 flex">
            {summary.primePct > 0 && (
              <div
                style={{ width: `${summary.primePct}%` }}
                className="bg-[#087F5B] h-full transition-all duration-300"
                title={`${t.insights.primeBand}: ${summary.primePct}%`}
              />
            )}
            {summary.warningPct > 0 && (
              <div
                style={{ width: `${summary.warningPct}%` }}
                className="bg-[#EA7317] h-full transition-all duration-300"
                title={`${t.insights.soonBand}: ${summary.warningPct}%`}
              />
            )}
            {summary.spoiledPct > 0 && (
              <div
                style={{ width: `${summary.spoiledPct}%` }}
                className="bg-[#E11D48] h-full transition-all duration-300"
                title={`${t.insights.spoiledBand}: ${summary.spoiledPct}%`}
              />
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{t.insights.primeBand}</p>
              <p className="font-mono text-lg font-bold tabular-nums text-[#066346] dark:text-emerald-400 mt-0.5">
                {summary.primePct}%
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{t.insights.soonBand}</p>
              <p className="font-mono text-lg font-bold tabular-nums text-[#9A4600] dark:text-amber-300 mt-0.5">
                {summary.warningPct}%
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{t.insights.spoiledBand}</p>
              <p className="font-mono text-lg font-bold tabular-nums text-[#BA1A1A] dark:text-rose-400 mt-0.5">
                {summary.spoiledPct}%
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              {t.insights.byTypeTitle}
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.categories.map((cat) => (
                <div
                  key={cat.category}
                  className="py-2.5 flex items-center justify-between text-sm"
                >
                  <span className="font-semibold text-[#1E293B] dark:text-slate-100">{cat.category}</span>
                  <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                    <span className="text-slate-500 dark:text-slate-400">
                      {cat.count} {t.insights.itemsSuffix}
                    </span>
                    <span
                      className={`font-bold ${
                        cat.avg >= 85
                          ? 'text-[#066346] dark:text-emerald-400'
                          : cat.avg >= 50
                            ? 'text-[#9A4600] dark:text-amber-300'
                            : 'text-[#BA1A1A] dark:text-rose-400'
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

        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="bv-card rounded-2xl p-5 sm:p-6">
            <h2 className="text-base font-bold text-[#1E293B] dark:text-slate-100 mb-1">
              {t.insights.urgentTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{t.insights.urgentSubtitle}</p>

            {summary.priorityItems.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {t.insights.allFreshEmpty}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {summary.priorityItems.map((rawItem) => {
                  const item = localizeItemForView(rawItem, language);
                  return (
                    <button
                      key={rawItem.id}
                      type="button"
                      onClick={() => onInspectItem(rawItem)}
                      className="w-full py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/50 rounded-lg px-1 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1E293B] dark:text-slate-100 truncate">
                          {item.diagnostic.itemName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {item.diagnostic.verdictAction} · {item.diagnostic.shelfLifeEstimate}
                        </p>
                      </div>
                      <span
                        className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
                          item.diagnostic.freshnessScore < 50
                            ? 'text-[#BA1A1A] dark:text-rose-400'
                            : 'text-[#9A4600] dark:text-amber-300'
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

          <div className="bv-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#1E293B] dark:text-slate-100">{t.insights.tipsTitle}</h2>
              {onOpenGuides && (
                <button
                  type="button"
                  onClick={onOpenGuides}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-[#087F5B]/10 dark:bg-emerald-500/15 hover:bg-[#087F5B]/20 dark:hover:bg-emerald-500/25 text-xs font-semibold text-[#066346] dark:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{guidesLabels.openGuidesBtn}</span>
                </button>
              )}
            </div>
            <div className="space-y-3.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <div className="flex items-start gap-2.5">
                <Leaf className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#1E293B] dark:text-slate-100">{t.insights.tip1Title}</strong> {t.insights.tip1Body}
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Droplets className="w-4 h-4 text-[#2563EB] dark:text-sky-400 shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#1E293B] dark:text-slate-100">{t.insights.tip2Title}</strong> {t.insights.tip2Body}
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Thermometer className="w-4 h-4 text-[#EA7317] dark:text-amber-400 shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#1E293B] dark:text-slate-100">{t.insights.tip3Title}</strong> {t.insights.tip3Body}
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#066346] dark:text-emerald-400 shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#1E293B] dark:text-slate-100">{t.insights.tip4Title}</strong> {t.insights.tip4Body}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
