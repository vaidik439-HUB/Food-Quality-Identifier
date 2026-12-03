import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowRight,
  Barcode,
  BarChart3,
  BookOpen,
  Clock,
  Compass,
  Database,
  FlaskConical,
  Lightbulb,
  Microscope,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Tag,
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
import catFruitsImg from '../assets/images/cat_fresh_fruits_1795682469756.jpg';
import catGreensImg from '../assets/images/cat_leafy_vegetables_1795682470330.jpg';
import catDairyImg from '../assets/images/cat_dairy_bakery_1795682470681.jpg';
import catPantryImg from '../assets/images/cat_packaged_pantry_1795682471406.jpg';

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
    scope: '14-digit preliminary format check, FoSCoS lookup helper & ethylene ripening standards',
  },
  {
    name: 'USDA FoodData Central & Open Food Facts',
    scope: 'Branded nutrition, Nutri-Score, allergens & global GTIN product name search',
  },
  {
    name: 'FAO / WHO Codex',
    scope: 'INS/E-number additive taxonomy & Acceptable Daily Intake (ADI) reference',
  },
  {
    name: 'ICMR-NIN & USDA FSIS',
    scope: '4°C refrigeration threshold & safe household food storage windows',
  },
];

interface ShopperGuideTopic {
  id: string;
  label: string;
  headline: string;
  summary: string;
  bullets: string[];
  tip: string;
}

const SHOPPER_GUIDE_TOPICS: ShopperGuideTopic[] = [
  {
    id: 'labels',
    label: 'Food Labels & FSSAI',
    headline: 'How to read front-of-pack & FSSAI licence details',
    summary:
      'Every packaged food sold in India carries a 14-digit FSSAI registration or licence number alongside net quantity, lot/batch code, and manufacturer details.',
    bullets: [
      'First digit (1 or 2) distinguishes Central/State Licences (1) from Petty FBO Registrations (2).',
      'Digits 2–3 map to the state/UT licensing authority; digits 4–5 encode the year of registration.',
      'Always confirm active business ownership directly on the official FSSAI FoSCoS portal.',
    ],
    tip: 'Use our Barcode / FSSAI tab to decode the 14-digit structure and copy it straight into FoSCoS in one click.',
  },
  {
    id: 'ingredients',
    label: 'Reading Ingredients',
    headline: 'Descending order by weight reveals what you mostly eat',
    summary:
      'Regulations require ingredients to appear from heaviest to lightest at the time of manufacture.',
    bullets: [
      'If sugar, palmolein, or refined flour sits in the first three positions, it forms the bulk of the product.',
      'Watch for split sweeteners (sugar + liquid glucose + maltodextrin + invert syrup) listed separately.',
      'Major allergens (milk, soy, wheat/gluten, peanuts, tree nuts) must appear in bold or in a Contains notice.',
    ],
    tip: 'Paste any ingredient panel into our Explore Foods -> Ingredient Lab for instant additive & INS matching.',
  },
  {
    id: 'additives',
    label: 'INS & E-Number Additives',
    headline: 'Understand what numbers like INS 330 or INS 211 actually do',
    summary:
      'INS and European E-numbers identify functional additives assessed by FAO/WHO JECFA and national food authorities.',
    bullets: [
      '100s: Colours · 200s: Preservatives (e.g., INS 202 potassium sorbate, INS 211 sodium benzoate).',
      '300s: Antioxidants & acidity regulators (e.g., INS 330 citric acid, INS 300 vitamin C).',
      '400s–900s: Thickeners/emulsifiers (400s), flavour enhancers (600s), and intense sweeteners (900s).',
    ],
    tip: 'Hazard vs. Risk: regulatory limits and Acceptable Daily Intake (ADI) depend on total daily intake across meals.',
  },
  {
    id: 'nutrition',
    label: 'Nutrition Basics',
    headline: 'Check values per 100g rather than tiny suggested serving sizes',
    summary:
      'Comparing nutrition tables per 100g / 100ml prevents misleading serving-size shrinkage.',
    bullets: [
      'Total sugars vs. added sugars: compare added grams against daily limits rather than relying on "no refined sugar" slogans.',
      'Look at saturated fat and sodium (1g salt ≈ 400mg sodium) per 100g for everyday staples.',
      'Use Nutri-Score (A–E) and NOVA processing group (1–4) as quick directional pointers alongside whole ingredients.',
    ],
    tip: 'Our Explore Foods catalog lets you search products by name and inspect nutrition facts per 100g side by side.',
  },
  {
    id: 'expiry',
    label: 'Expiry & Storage',
    headline: 'Know the critical difference between Use By and Best Before',
    summary:
      'Confusing quality dates with safety dates causes avoidable waste—or risky consumption of chilled perishables.',
    bullets: [
      'Use By (milk, cut produce, paneer, meat/fish): strict microbiological safety cutoff—never consume past this date.',
      'Best Before (grains, biscuits, dry spices, unopened snacks): peak aroma/texture guide, safe slightly past if unspoiled & sealed.',
      'Keep refrigerators at or below 4°C and separate ethylene-releasing fruits (bananas, apples) from leafy greens.',
    ],
    tip: 'Log scanned groceries to Smart Pantry to receive timezone-accurate 3-day, 1-day, and expiry-day reminders.',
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
  const [activeGuideId, setActiveGuideId] = useState<string>(SHOPPER_GUIDE_TOPICS[0].id);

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

  const categoryCards: Array<{
    id: string;
    title: string;
    subtitle: string;
    mode: 'photo' | 'barcode';
    image: string;
  }> = [
    {
      id: 'fruits',
      title: 'Fresh Fruits',
      subtitle: 'Apples, mangoes, bananas & surface ripeness cues',
      mode: 'photo',
      image: catFruitsImg,
    },
    {
      id: 'greens',
      title: 'Leafy Vegetables',
      subtitle: 'Spinach, lettuce, herbs & wilt or hydration triage',
      mode: 'photo',
      image: catGreensImg,
    },
    {
      id: 'dairy',
      title: 'Dairy & Bakery',
      subtitle: 'Bread, paneer, yogurt & visible spoilage screening',
      mode: 'photo',
      image: catDairyImg,
    },
    {
      id: 'packaged',
      title: 'Packaged & Barcodes',
      subtitle: 'Multi-DB GTIN lookup, Product Search & FSSAI FoSCoS check',
      mode: 'barcode',
      image: catPantryImg,
    },
  ];

  const howItWorksSteps = [
    {
      step: '01',
      title: 'Scan or upload your food product',
      description:
        'Upload a fresh food photo, capture with live camera, scan a barcode, or search any packaged product by name.',
      icon: ScanLine,
    },
    {
      step: '02',
      title: 'AI analyzes available product information',
      description:
        'Screens surface ripeness cues, decodes INS additives, checks Open Food Facts & USDA registries, and structures 14-digit FSSAI data.',
      icon: Sparkles,
    },
    {
      step: '03',
      title: 'Understand the results and make informed choices',
      description:
        'Get clear nutrition metrics, storage advice, FoSCoS verification links, and honest limits showing what still needs lab testing.',
      icon: ShieldCheck,
    },
  ];

  const platformModules: Array<{
    page: AppPage;
    subMode?: 'photo' | 'barcode';
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      page: 'scanner',
      subMode: 'photo',
      title: 'AI Photo Quality Scanner',
      description:
        'Screen produce visually for ripeness, bruising, moisture loss, and surface spoilage signs with crop-before-scan precision.',
      icon: ScanLine,
    },
    {
      page: 'scanner',
      subMode: 'barcode',
      title: 'Barcode & FSSAI FoSCoS Helper',
      description:
        'Scan barcodes across 7+ open registries and decode 14-digit FSSAI numbers with 1-click FoSCoS portal verification.',
      icon: Barcode,
    },
    {
      page: 'explore',
      title: 'Explore Foods & Name Search',
      description:
        'Search packaged foods by brand or product name across Open Food Facts India, Global, and USDA FoodData Central.',
      icon: Compass,
    },
    {
      page: 'ingredients',
      title: routes.ingredients,
      description:
        'Inspect INS/E-number food additives, paste ingredient lists, and review Acceptable Daily Intake (ADI) evidence.',
      icon: FlaskConical,
    },
    {
      page: 'inventory',
      title: routes.inventory,
      description:
        'Track groceries by storage zone, set timezone-accurate expiry dates, and get alerts before food goes to waste.',
      icon: Archive,
    },
    {
      page: 'insights',
      title: 'Rescue Recipes & Analytics',
      description:
        'Turn expiring pantry staples into quick meals, track freshness trends, and export single-item diagnostic PDFs.',
      icon: BarChart3,
    },
  ];

  const activeGuide =
    SHOPPER_GUIDE_TOPICS.find((t) => t.id === activeGuideId) || SHOPPER_GUIDE_TOPICS[0];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
      {/* Quick Start Photography Workflows */}
      <section aria-label="Inspection Categories" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#059669] dark:text-[#34D399]">
              Quick Start Workflows
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F7F4] mt-0.5">
              Inspect Fresh Produce or Packaged Foods
            </h2>
          </div>
          <button
            type="button"
            onClick={() => goToPage('explore')}
            className="text-xs font-semibold text-[#047857] dark:text-[#34D399] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Search Foods by Name</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categoryCards.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => goToPage('scanner', cat.mode)}
              className="fqi-card fqi-hover-lift overflow-hidden text-left flex flex-col hover:border-[#059669] dark:hover:border-[#34D399] cursor-pointer group"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#111C17]">
                <img
                  src={cat.image}
                  alt={cat.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B120F]/75 via-transparent to-transparent"
                />
                <span className="absolute bottom-2.5 left-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FEF3C7]">
                  {cat.mode === 'barcode' ? 'Barcode + FSSAI' : 'Optical AI'}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#18201B] dark:text-[#F2F7F4] flex items-center justify-between gap-2">
                    <span>{cat.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#526056] dark:text-[#9EB3A6] group-hover:text-[#059669] dark:group-hover:text-[#34D399] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </h3>
                  <p className="text-xs text-[#526056] dark:text-[#9EB3A6] mt-1 leading-relaxed">
                    {cat.subtitle}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* How It Works (3 Simple Steps) */}
      <section
        id="how-it-works"
        aria-label="How It Works"
        className="scroll-mt-20 fqi-card p-6 sm:p-8 bg-gradient-to-br from-white via-[#FAF9F5] to-[#ECFDF5]/65 dark:from-[#111C17] dark:via-[#111C17] dark:to-[#16261E]/80 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D97706] dark:text-[#FBBF24]">
              Simple 3-Step Workflow
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F7F4]">
              How Food Quality Identifier Works
            </h2>
          </div>
          <button
            type="button"
            onClick={() => goToPage('scanner')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer transition-colors"
          >
            <span>Start Checking Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {howItWorksSteps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl bg-white dark:bg-[#0B120F]/70 border border-[#DCE7E0] dark:border-[#22352C] p-5 space-y-3 fqi-hover-lift transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="w-9 h-9 rounded-xl bg-[#FEF3C7] dark:bg-[#F59E0B]/20 text-[#B45309] dark:text-[#FBBF24] font-mono text-xs font-bold inline-flex items-center justify-center">
                    {item.step}
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] dark:bg-[#10B981]/15 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
                  </div>
                </div>
                <h3 className="text-base font-bold text-[#18201B] dark:text-[#F2F7F4]">
                  {item.title}
                </h3>
                <p className="text-xs text-[#526056] dark:text-[#9EB3A6] leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Explore Features */}
      <section id="features" className="scroll-mt-20 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#059669] dark:text-[#34D399]">
              Complete Food Intelligence Toolkit
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F7F4] mt-0.5">
              Everything Built to Help You Shop &amp; Store Smarter
            </h2>
          </div>
          <button
            type="button"
            onClick={() => goToPage('about')}
            className="text-xs font-semibold text-[#047857] dark:text-[#34D399] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Our Research &amp; Mission</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {platformModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.title}
                type="button"
                onClick={() => goToPage(mod.page, mod.subMode)}
                className="fqi-card fqi-hover-lift p-5 text-left flex flex-col justify-between gap-4 hover:border-[#059669] dark:hover:border-[#34D399] transition-all cursor-pointer group"
              >
                <div className="space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] dark:bg-[#10B981]/15 border border-[#D1FAE5] dark:border-[#22352C] flex items-center justify-center">
                    <Icon className="w-4.5 h-4.5 text-[#059669] dark:text-[#34D399]" />
                  </div>
                  <h3 className="text-base font-bold text-[#18201B] dark:text-[#F2F7F4] flex items-center justify-between gap-2">
                    <span>{mod.title}</span>
                    <ArrowRight className="w-4 h-4 text-[#526056] dark:text-[#9EB3A6] group-hover:text-[#059669] dark:group-hover:text-[#34D399] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </h3>
                  <p className="text-xs text-[#526056] dark:text-[#9EB3A6] leading-relaxed">
                    {mod.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Become a Smarter Food Shopper (Interactive Educational Hub) */}
      <section id="learn" className="scroll-mt-20 fqi-card overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-[#E7F0EA] dark:border-[#192921] bg-[#ECFDF5]/60 dark:bg-[#16261E]/60 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>Educational Hub</span>
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F7F4]">
              Become a Smarter Food Shopper
            </h2>
            <p className="text-xs sm:text-sm text-[#526056] dark:text-[#9EB3A6] max-w-2xl">
              Practical, science-backed guides for understanding ingredient panels, additives, FSSAI licences, and safe storage.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => goToPage('research')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] hover:border-[#059669] text-xs font-semibold text-[#18201B] dark:text-[#F2F7F4] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Microscope className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
              <span>Full Research Centre</span>
            </button>
            <button
              type="button"
              onClick={() => goToPage('storage-guide')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] hover:border-[#059669] text-xs font-semibold text-[#18201B] dark:text-[#F2F7F4] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
              <span>Storage Guide</span>
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Food Education Topics">
            {SHOPPER_GUIDE_TOPICS.map((topic) => {
              const active = topic.id === activeGuide.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveGuideId(topic.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#059669] text-white shadow-xs'
                      : 'bg-[#FAF9F5] dark:bg-[#0B120F] border border-[#DCE7E0] dark:border-[#22352C] text-[#526056] dark:text-[#9EB3A6] hover:text-[#18201B] dark:hover:text-[#F2F7F4]'
                  }`}
                >
                  {topic.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 space-y-3">
              <h3 className="text-lg font-bold text-[#18201B] dark:text-[#F2F7F4]">
                {activeGuide.headline}
              </h3>
              <p className="text-sm text-[#526056] dark:text-[#9EB3A6] leading-relaxed">
                {activeGuide.summary}
              </p>
              <ul className="space-y-2 pt-1">
                {activeGuide.bullets.map((bullet) => (
                  <li
                    key={bullet}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-[#18201B] dark:text-[#F2F7F4]"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#059669] dark:bg-[#34D399] mt-1.5 shrink-0" />
                    <span className="leading-relaxed">{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-4 rounded-2xl bg-[#FEF3C7]/60 dark:bg-[#F59E0B]/12 border border-[#FCD34D]/60 dark:border-[#F59E0B]/30 p-4 space-y-2.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FBBF24] inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                <span>Actionable Tip</span>
              </p>
              <p className="text-xs text-[#78350F] dark:text-amber-100 leading-relaxed">
                {activeGuide.tip}
              </p>
              <button
                type="button"
                onClick={() => goToPage('explore')}
                className="text-xs font-semibold text-[#047857] dark:text-[#34D399] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Try it in Explore Foods</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Live Kitchen Telemetry + Priority Queue + Scientific Grounding */}
      <section aria-label="Food Intelligence Summary" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#18201B] dark:text-[#F2F7F4]">
            Your Food Intelligence Summary
          </h2>
          <button
            type="button"
            onClick={() => goToPage('dashboard')}
            className="text-xs font-semibold text-[#047857] dark:text-[#34D399] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Open Personal Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="fqi-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E7F0EA] dark:divide-[#192921]">
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#526056] dark:text-[#9EB3A6] flex items-center gap-1.5">
              <Archive className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
              <span>Active Pantry Items</span>
            </p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#18201B] dark:text-[#F2F7F4] mt-1.5">
              <AnimatedNumber value={activeItems.length} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#526056] dark:text-[#9EB3A6] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#EA580C] dark:text-[#FB923C]" />
              <span>Priority / Expiring Soon</span>
            </p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#EA580C] dark:text-[#FB923C] mt-1.5">
              <AnimatedNumber value={expiringSoonItems.length} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#526056] dark:text-[#9EB3A6] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
              <span>Mean Freshness Index</span>
            </p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#047857] dark:text-[#34D399] mt-1.5">
              <AnimatedNumber value={avgFreshness} suffix="%" />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#526056] dark:text-[#9EB3A6] flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
              <span>Recorded Scans · Alerts</span>
            </p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#18201B] dark:text-[#F2F7F4] mt-1.5">
              <AnimatedNumber value={scanHistory.length} />
              <span className="text-sm font-normal text-[#526056] dark:text-[#9EB3A6] ml-2">
                ({unreadAlerts} unread)
              </span>
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 fqi-card overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#E7F0EA] dark:border-[#192921] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#18201B] dark:text-[#F2F7F4] inline-flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C]" />
              <span>Priority Kitchen Queue</span>
            </h3>
            <button
              type="button"
              onClick={() => goToPage('inventory')}
              className="text-xs font-semibold text-[#047857] dark:text-[#34D399] hover:underline cursor-pointer"
            >
              Open Pantry
            </button>
          </div>
          {expiringSoonItems.length === 0 ? (
            <div className="p-6 text-xs text-[#526056] dark:text-[#9EB3A6] flex-1 flex items-center">
              All tracked pantry items are currently in peak condition.
            </div>
          ) : (
            <div className="divide-y divide-[#E7F0EA] dark:divide-[#192921]">
              {expiringSoonItems.slice(0, 4).map(({ item, days }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goToPage('inventory')}
                  className="w-full px-5 py-3 text-left flex items-center justify-between gap-3 hover:bg-[#ECFDF5]/60 dark:hover:bg-[#16261E]/60 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#18201B] dark:text-[#F2F7F4] truncate">
                      {item.diagnostic.itemName}
                    </p>
                    <p className="text-xs text-[#526056] dark:text-[#9EB3A6] truncate">
                      {item.expiryDate || item.diagnostic.shelfLifeEstimate}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#EA580C] dark:text-[#FB923C] shrink-0">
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

        <div className="lg:col-span-6 fqi-card p-5 space-y-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-[#18201B] dark:text-[#F2F7F4]">
              Scientific &amp; Regulatory Grounding
            </h3>
            <button
              type="button"
              onClick={() => goToPage('research')}
              className="text-xs font-semibold text-[#047857] dark:text-[#34D399] hover:underline cursor-pointer"
            >
              Read Dossiers
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {REFERENCE_AUTHORITIES.map((auth) => (
              <div key={auth.name} className="fqi-surface-subtle rounded-xl p-3 space-y-1">
                <p className="text-xs font-semibold text-[#18201B] dark:text-[#F2F7F4]">{auth.name}</p>
                <p className="text-[11px] text-[#526056] dark:text-[#9EB3A6] leading-relaxed">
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
