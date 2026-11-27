import React, { useEffect, useMemo, useState } from 'react';
import {
  Utensils,
  Clock,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  RefreshCw,
  Volume2,
  Square,
  Search,
  ShieldAlert,
} from 'lucide-react';
import type { DietaryFilter, PantryItem, RescueRecipe } from '../types/bioveritas';
import {
  TRANSLATIONS,
  localizeItemForView,
  translateStorageLabel,
  type SupportedLanguage,
} from '../i18n/translations';
import { useSpeechPlayer } from '../utils/voice';
import { ADMIN_STRINGS } from '../i18n/adminStrings';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';
import { SignInGateCard } from './SignInGateCard';
import { MagneticTiltCard } from './MagneticTiltCard';

interface RescueRecipesPanelProps {
  items: PantryItem[];
  activeItem?: PantryItem;
  recipes: RescueRecipe[];
  isLoading: boolean;
  error: string | null;
  dietaryFilter: DietaryFilter;
  onChangeDietaryFilter: (filter: DietaryFilter) => void;
  onGenerateRecipes: (filterOverride?: DietaryFilter) => void;
  onMarkItemsConsumed: (itemNames: string[]) => void;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onGuestSignIn?: () => void;
  language: SupportedLanguage;
}

export const RescueRecipesPanel: React.FC<RescueRecipesPanelProps> = ({
  items,
  activeItem,
  recipes,
  isLoading,
  error,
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
  const gateStr = ADMIN_STRINGS[language].gates;
  const recExtra = UPGRADE_STRINGS[language].recipesExtra;
  const [consumedRecipeTitles, setConsumedRecipeTitles] = useState<Set<string>>(new Set());
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const { speakingKey, loadingKey, speak, stop } = useSpeechPlayer();

  useEffect(() => {
    stop();
  }, [language, stop]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 100);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const dietaryOptions: { value: DietaryFilter; label: string }[] = [
    { value: 'All', label: t.insights.dietAll },
    { value: 'Vegetarian', label: t.insights.dietVeg },
    { value: 'Quick < 20m', label: t.insights.dietQuick },
    { value: 'High Protein', label: t.insights.dietProtein },
  ];

  const q = debouncedSearch.trim().toLowerCase();

  const matchingActiveItems = useMemo(() => {
    return items.filter((raw) => {
      if (raw.status !== 'active') return false;
      if (!q) return true;
      const view = localizeItemForView(raw, language);
      const storageLabel = translateStorageLabel(raw.storageCondition, language).toLowerCase();
      const freshnessLabel =
        raw.diagnostic.freshnessScore >= 85
          ? t.pantry.statusPrime
          : raw.diagnostic.freshnessScore >= 50
            ? t.pantry.statusSoon
            : t.pantry.statusSpoiled;
      return (
        view.diagnostic.itemName.toLowerCase().includes(q) ||
        raw.diagnostic.itemName.toLowerCase().includes(q) ||
        freshnessLabel.toLowerCase().includes(q) ||
        storageLabel.includes(q) ||
        raw.storageCondition.toLowerCase().includes(q)
      );
    });
  }, [items, q, language, t.pantry.statusPrime, t.pantry.statusSoon, t.pantry.statusSpoiled]);

  const safeActiveItems = matchingActiveItems.filter(
    (i) => i.diagnostic.freshnessScore >= 50
  );
  const spoiledItems = matchingActiveItems.filter(
    (i) => i.diagnostic.freshnessScore < 50 || i.diagnostic.verdict === 'Spoiled / Unsafe'
  );
  const isActiveItemSpoiled = Boolean(
    activeItem &&
      (activeItem.diagnostic.freshnessScore < 50 ||
        activeItem.diagnostic.verdict === 'Spoiled / Unsafe')
  );
  const showSpoilageSafetyBlock =
    isActiveItemSpoiled || (matchingActiveItems.length > 0 && safeActiveItems.length === 0);

  const urgentItems = safeActiveItems.filter((i) => i.diagnostic.freshnessScore < 85);

  const visibleRecipes = useMemo(() => {
    if (showSpoilageSafetyBlock) return [];
    if (!q) return recipes;
    const matchingNames = new Set(
      safeActiveItems.map((it) => localizeItemForView(it, language).diagnostic.itemName.toLowerCase())
    );
    return recipes.filter((r) => {
      const hay = [
        r.title,
        ...r.usesUrgentItems,
        ...r.pantryIngredients,
        ...r.steps,
      ]
        .join(' ')
        .toLowerCase();
      if (hay.includes(q)) return true;
      return r.usesUrgentItems.some((u) => matchingNames.has(u.toLowerCase()));
    });
  }, [recipes, q, safeActiveItems, language, showSpoilageSafetyBlock]);

  const handleMarkCooked = (recipe: RescueRecipe) => {
    onMarkItemsConsumed(recipe.usesUrgentItems);
    setConsumedRecipeTitles((prev) => new Set(prev).add(recipe.title));
  };

  return (
    <div className="bv-card rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Utensils className="w-4 h-4 text-[#087F5B] dark:text-emerald-400" />
            <h2 className="text-base sm:text-lg font-bold text-[#1E293B] dark:text-slate-100">
              {t.insights.recipesTitle}
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            {urgentItems.length > 0
              ? `${t.insights.recipesPrioritizePrefix} ${urgentItems
                  .map((u) => localizeItemForView(u, language).diagnostic.itemName)
                  .join(', ')}`
              : `${t.insights.recipesUsingPrefix} ${safeActiveItems.length}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={recExtra.searchPlaceholder}
              aria-label={recExtra.searchPlaceholder}
              className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 text-xs text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#087F5B]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/90 border border-transparent dark:border-slate-800 rounded-xl overflow-x-auto">
            {dietaryOptions.map((opt) => {
              const active = dietaryFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeDietaryFilter(opt.value)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-[#1E293B] dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={isLoading || (isSignedIn && (safeActiveItems.length === 0 || isActiveItemSpoiled))}
            onClick={() => {
              if (!isSignedIn) {
                onRequireSignIn();
                return;
              }
              onGenerateRecipes();
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all active:scale-[0.98] cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.insights.btnMaking}</span>
              </>
            ) : recipes.length > 0 ? (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t.insights.btnNewRecipes}</span>
              </>
            ) : (
              <span>{t.insights.btnGetRecipes}</span>
            )}
          </button>
        </div>
      </div>

      {(showSpoilageSafetyBlock || spoiledItems.length > 0) && (
        <div
          role="alert"
          className="rounded-xl bg-[#FEF2F2] dark:bg-rose-950/45 border border-[#FECDD3] dark:border-rose-500/35 px-4 py-3 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2.5"
        >
          <ShieldAlert className="w-4 h-4 text-[#E11D48] dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-[#1E293B] dark:text-rose-100">{recExtra.spoiledWarningTitle}</p>
            <p className="mt-0.5 text-rose-900 dark:text-rose-200 leading-relaxed">{recExtra.spoiledWarningBody}</p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 px-4 py-3 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 text-[#E11D48] dark:text-rose-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!isSignedIn && (
        <SignInGateCard
          title={gateStr.recipesTitle}
          description={gateStr.recipesDesc}
          language={language}
          onSignIn={onRequireSignIn}
          onGuestSignIn={onGuestSignIn}
        />
      )}

      {isSignedIn && safeActiveItems.length === 0 && !showSpoilageSafetyBlock && (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
          {q ? recExtra.noMatchesSearch : t.insights.recipesEmptyHint}
        </p>
      )}

      {isSignedIn &&
        !showSpoilageSafetyBlock &&
        recipes.length === 0 &&
        safeActiveItems.length > 0 &&
        !isLoading &&
        !error && (
          <div className="py-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#1E293B] dark:text-slate-100">{t.insights.recipesCtaTitle}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto">{t.insights.recipesCtaBody}</p>
          </div>
        )}

      {!showSpoilageSafetyBlock && recipes.length > 0 && visibleRecipes.length === 0 && (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">{recExtra.noMatchesSearch}</p>
      )}

      {visibleRecipes.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {visibleRecipes.map((recipe, rIdx) => {
            const markedCooked = consumedRecipeTitles.has(recipe.title);
            const speechKey = `recipe-${rIdx}`;
            const isSpeaking = speakingKey === speechKey;
            const isVoiceLoading = loadingKey === speechKey;
            const recipeSpeechText = [
              `${recipe.title}.`,
              `${recipe.prepMinutes} ${t.insights.minsShort}.`,
              `${t.insights.ingredientsLabel}: ${recipe.pantryIngredients.join(', ')}.`,
              `${t.insights.stepsLabel}: ${recipe.steps.join(' ')}`,
            ].join(' ');

            return (
              <MagneticTiltCard key={recipe.title} maxTilt={2.5} className="h-full">
                <article className="h-full rounded-xl border border-slate-200 dark:border-slate-700/75 bg-slate-50/50 dark:bg-slate-900/75 p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#EA7317] dark:text-amber-400" />
                            {recipe.prepMinutes} {t.insights.minsShort}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{recipe.difficulty}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void speak(recipeSpeechText, language, speechKey)}
                          className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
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
                          <span>{isSpeaking ? t.scanner.stopVoice : t.insights.listenRecipe}</span>
                        </button>
                      </div>
                      <h3 className="text-base font-bold text-[#1E293B] dark:text-slate-100 leading-snug">
                        {recipe.title}
                      </h3>
                      <p className="text-xs font-semibold text-[#066346] dark:text-emerald-400 mt-1">
                        {t.insights.usesFoodLabel} {recipe.usesUrgentItems.join(', ')}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        {t.insights.ingredientsLabel}
                      </p>
                      <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                        {recipe.pantryIngredients.map((ing, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span aria-hidden="true">•</span>
                            <span>{ing}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        {t.insights.stepsLabel}
                      </p>
                      <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-decimal list-inside">
                        {recipe.steps.map((step, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-2.5">
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      {recipe.wasteSavedNote}
                    </p>
                    <button
                      type="button"
                      disabled={markedCooked}
                      onClick={() => handleMarkCooked(recipe)}
                      className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        markedCooked
                          ? 'bg-[#087F5B]/15 dark:bg-emerald-500/20 text-[#066346] dark:text-emerald-300'
                          : 'bg-white dark:bg-slate-800/85 hover:bg-slate-100 dark:hover:bg-slate-700/85 border border-slate-200 dark:border-slate-700 text-[#1E293B] dark:text-slate-100'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#087F5B] dark:text-emerald-400" />
                      <span>{markedCooked ? t.insights.btnMarkedCooked : t.insights.btnCookedIt}</span>
                    </button>
                  </div>
                </article>
              </MagneticTiltCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
