import React, { useState } from 'react';
import {
  Archive,
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  Cpu,
  FlaskConical,
  Loader2,
  Mail,
  MessageSquare,
  Microscope,
  ScanLine,
  Send,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { User } from 'firebase/auth';
import type { AppPage, AppTab, PantryItem } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { LANDING_STRINGS } from '../i18n/landingStrings';
import { APP20_STRINGS } from '../i18n/app20Strings';
import { apiFetch } from '../utils/security';
import { EASE_OUT_EXPO } from '../utils/motionPresets';
import { AnimatedNumber } from './AnimatedNumber';

interface LandingSectionsProps {
  language: SupportedLanguage;
  pantryItems: PantryItem[];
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
    scope: '14-digit food business licence format verification, ethylene ripening rules & official portal linking',
  },
  {
    name: 'ICMR-NIN',
    scope: 'Indian dietary composition benchmarks, micronutrient retention & household food storage guidance',
  },
  {
    name: 'FAO / WHO Codex',
    scope: 'INS additive classification, Acceptable Daily Intake (ADI) thresholds & mycotoxin risk notes',
  },
  {
    name: 'USDA FSIS',
    scope: 'Cold-chain refrigeration temperatures (4°C), Time/Temperature Control for Safety & storage windows',
  },
  {
    name: 'US FDA / openFDA',
    scope: 'Public food enforcement recalls, allergen undeclared alerts & Open Food Facts barcode taxonomy',
  },
];

export const LandingSections: React.FC<LandingSectionsProps> = ({
  language,
  pantryItems,
  user,
  onJumpToWorkspaceTab,
  onNavigatePage,
  onSubmitFeedbackToCloud,
}) => {
  const copy = LANDING_STRINGS[language];
  const routes = APP20_STRINGS[language].routes;
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [expandedCatIdx, setExpandedCatIdx] = useState<number>(0);
  const [contactName, setContactName] = useState(user?.displayName || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSuccess, setContactSuccess] = useState(false);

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

  const platformModules: Array<{
    page: AppPage;
    title: string;
    description: string;
    actionLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      page: 'scanner',
      title: routes.scanner,
      description:
        'Screen fresh produce visually with surface cue breakdown and look up packaged goods via barcode or nutrition label OCR.',
      actionLabel: 'Open Scanner',
      icon: ScanLine,
    },
    {
      page: 'ingredients',
      title: routes.ingredients,
      description:
        'Search INS and E-number food additives, scan ingredient labels, and review evidence-backed allergen and ADI exposure context.',
      actionLabel: 'Open Ingredient Lab',
      icon: FlaskConical,
    },
    {
      page: 'research',
      title: routes.research,
      description:
        'Explore food safety dossiers on calcium carbide vs. permitted ethylene ripening, adulteration lab limits, and visual CV boundaries.',
      actionLabel: 'Read Safety Dossiers',
      icon: Microscope,
    },
    {
      page: 'inventory',
      title: routes.inventory,
      description:
        'Track household food items, log expiry or best-before dates in your local timezone, and monitor open-tab shelf-life reminders.',
      actionLabel: 'Manage Pantry',
      icon: Archive,
    },
    {
      page: 'insights',
      title: routes.insights,
      description:
        'Inspect waste-reduction analytics, export individual food inspection A4 PDFs, and generate zero-waste rescue recipes.',
      actionLabel: 'View Analytics & PDFs',
      icon: BarChart3,
    },
    {
      page: 'assistant',
      title: routes.assistant,
      description:
        'Ask multilingual food handling questions, listen with voice playback, and consult curated cold-chain reference guides.',
      actionLabel: 'Open Food Helper',
      icon: MessageSquare,
    },
  ];

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    const trimmedEmail = contactEmail.trim();
    const trimmedMessage = contactMessage.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setContactError(copy.contact.invalidEmailMsg);
      return;
    }
    if (!trimmedMessage) {
      setContactError(copy.contact.emptyMsgError);
      return;
    }

    setContactSubmitting(true);
    try {
      const payloadComment = `${contactName.trim() ? `${contactName.trim()} (${trimmedEmail}): ` : `${trimmedEmail}: `}${trimmedMessage}`;
      await apiFetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: 'helpful',
          itemName: 'Contact Inquiry',
          comment: payloadComment,
          language,
        }),
      }).catch(() => {});

      if (onSubmitFeedbackToCloud) {
        await onSubmitFeedbackToCloud('helpful', 'Contact Inquiry', payloadComment).catch(() => {});
      }
      setContactSuccess(true);
      setContactMessage('');
    } finally {
      setContactSubmitting(false);
    }
  };

  const trackedCount = pantryItems.filter((item) => item.status === 'active').length;

  return (
    <div className="space-y-16 sm:space-y-24 py-12 sm:py-16">
      {/* A. How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="max-w-2xl mb-10">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#087F5B] dark:text-emerald-400">
            {copy.howItWorks.eyebrow}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white mt-2">
            {copy.howItWorks.title}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] dark:text-slate-300 mt-2">
            {copy.howItWorks.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {copy.howItWorks.steps.map((step, idx) => {
            const StepIcon = idx === 0 ? Upload : idx === 1 ? Cpu : ShieldCheck;
            return (
              <div
                key={step.number}
                className="bv-card rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-[#087F5B] dark:text-[#BEF264] tabular-nums">
                      {step.number}
                    </span>
                    <div className="w-9 h-9 rounded-lg bg-[#087F5B]/10 dark:bg-emerald-500/15 flex items-center justify-center">
                      <StepIcon className="w-4 h-4 text-[#087F5B] dark:text-emerald-400" />
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* B. Platform Architecture: Dedicated Multi-Page Modules */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#087F5B] dark:text-emerald-400">
              {copy.features.eyebrow}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white mt-2">
              {copy.features.title}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] dark:text-slate-300 mt-2">
              {copy.features.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => goToPage('scanner', 'photo')}
            className="self-start md:self-auto min-h-[42px] px-4 py-2 rounded-lg bg-[#087F5B] hover:bg-[#066346] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <span>{copy.hero.primaryCta}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {platformModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.page}
                className="bv-card rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-[#087F5B]/45 dark:hover:border-emerald-400/40"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-lg bg-[#087F5B]/10 dark:bg-emerald-500/15 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[#087F5B] dark:text-emerald-400" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
                    {mod.title}
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                    {mod.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => goToPage(mod.page)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F5B] dark:text-emerald-400 hover:underline self-start cursor-pointer"
                >
                  <span>{mod.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* C. Scientific Integrity & Reference Standards */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="rounded-2xl bg-[#0F172A] dark:bg-[#0B1220] border border-slate-800 text-white p-6 sm:p-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-6 space-y-5">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#BEF264]">
                  {copy.whyUs.eyebrow}
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-2">
                  {copy.whyUs.title}
                </h2>
                <p className="text-sm sm:text-base text-slate-300 mt-2.5 leading-relaxed">
                  {copy.whyUs.subtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10">
                <div>
                  <p className="text-xs text-slate-400">{copy.whyUs.sessionItemsLabel}</p>
                  <p className="font-mono text-2xl font-bold tabular-nums text-[#BEF264] mt-1">
                    <AnimatedNumber value={trackedCount} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">{copy.whyUs.enginesLabel}</p>
                  <p className="text-sm font-bold text-white mt-1.5">{copy.whyUs.enginesValue}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">{copy.whyUs.languagesLabel}</p>
                  <p className="text-sm font-bold text-white mt-1.5">{copy.whyUs.languagesValue}</p>
                </div>
              </div>

              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-5 space-y-2">
                <p className="text-sm font-bold text-[#BEF264]">{copy.whyUs.honestTitle}</p>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {copy.whyUs.honestDescription}
                </p>
                <button
                  type="button"
                  onClick={() => goToPage('research')}
                  className="pt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#BEF264] cursor-pointer"
                >
                  <span>Read Full Research &amp; Methodology</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              {copy.whyUs.pillars.map((pillar, idx) => (
                <div
                  key={pillar.title}
                  className="rounded-xl bg-white/[0.03] border border-white/10 p-5 space-y-1.5"
                >
                  <h3 className="text-base font-bold text-white">
                    <span className="font-mono text-xs text-[#BEF264] me-2">0{idx + 1}.</span>
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-white/10">
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-3">
              Public Food Safety Standards &amp; Reference Sources
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {REFERENCE_AUTHORITIES.map((auth) => (
                <div
                  key={auth.name}
                  className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5 space-y-1"
                >
                  <p className="text-xs font-bold text-white">{auth.name}</p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{auth.scope}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* D. Supported Food Categories */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="max-w-2xl mb-10">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#087F5B] dark:text-emerald-400">
            {copy.categories.eyebrow}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white mt-2">
            {copy.categories.title}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] dark:text-slate-300 mt-2">
            {copy.categories.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:hidden gap-4">
          {copy.categories.items.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => goToPage('scanner', cat.mode)}
              className="group bv-card rounded-2xl overflow-hidden text-left flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={cat.image}
                    alt={cat.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                  />
                </div>
                <div className="p-5 space-y-1.5">
                  <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                    {cat.examples}
                  </p>
                </div>
              </div>
              <div className="px-5 pb-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F5B] dark:text-emerald-400">
                  <span>{copy.categories.scanBtn}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="hidden lg:flex gap-3 h-[360px]">
          {copy.categories.items.map((cat, idx) => {
            const isExpanded = expandedCatIdx === idx;
            return (
              <button
                key={cat.id}
                type="button"
                onMouseEnter={() => setExpandedCatIdx(idx)}
                onFocus={() => setExpandedCatIdx(idx)}
                onClick={() => goToPage('scanner', cat.mode)}
                className={`group relative overflow-hidden rounded-2xl border text-left transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B] ${
                  isExpanded
                    ? 'flex-[2.2] border-[#087F5B] dark:border-emerald-400/60'
                    : 'flex-1 border-slate-200 dark:border-slate-800'
                }`}
              >
                <img
                  src={cat.image}
                  alt={cat.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-cover transition-transform duration-300 ${
                    isExpanded ? 'scale-[1.03]' : 'scale-100 brightness-[0.78]'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#07090E]/95 via-[#07090E]/45 to-transparent"
                />
                <div className="relative z-10 h-full p-6 flex flex-col justify-end text-white">
                  <h3 className="text-lg font-bold leading-snug text-white">
                    {cat.title}
                  </h3>
                  <div
                    className={`overflow-hidden transition-all duration-200 ${
                      isExpanded ? 'max-h-32 opacity-100 mt-2' : 'max-h-0 opacity-0 mt-0'
                    }`}
                  >
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-md">
                      {cat.examples}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#BEF264]">
                      <span>{copy.categories.scanBtn}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* E. FAQ Accordion */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#087F5B] dark:text-emerald-400">
            {copy.faq.eyebrow}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white mt-2">
            {copy.faq.title}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] dark:text-slate-300 mt-2">
            {copy.faq.subtitle}
          </p>
        </div>

        <div className="bv-card rounded-2xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
          {copy.faq.items.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full min-h-[52px] px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="overflow-hidden border-t border-slate-100 dark:border-slate-800"
                    >
                      <div className="px-5 pb-4 pt-3 text-xs sm:text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                        <p>{item.a}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* F. Contact & Feedback */}
      <section id="contact" className="max-w-5xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="bv-card rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#087F5B] dark:text-emerald-400">
              {copy.contact.eyebrow}
            </p>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
              {copy.contact.title}
            </h2>
            <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
              {copy.contact.subtitle}
            </p>
            <button
              type="button"
              onClick={() => goToPage('assistant')}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#0F172A] dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-[#087F5B] dark:text-emerald-400" />
              <span>{copy.contact.openInboxBtn}</span>
            </button>
          </div>

          <div className="lg:col-span-7">
            {contactSuccess ? (
              <div className="rounded-xl bg-[#087F5B]/10 dark:bg-emerald-500/15 border border-[#087F5B]/30 dark:border-emerald-500/30 p-6 flex items-start gap-3">
                <Check className="w-5 h-5 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
                <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  {copy.contact.sentMsg}
                </p>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                    >
                      {copy.contact.nameLabel}
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder={copy.contact.namePlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-lg bg-white dark:bg-[#07090E] border border-slate-200 dark:border-slate-700 text-sm text-[#0F172A] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-[#087F5B]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                    >
                      {copy.contact.emailLabel}
                    </label>
                    <div className="relative flex items-center">
                      <Mail className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 pointer-events-none" />
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder={copy.contact.emailPlaceholder}
                        className="w-full min-h-[44px] pl-9 pr-3.5 py-2 rounded-lg bg-white dark:bg-[#07090E] border border-slate-200 dark:border-slate-700 text-sm text-[#0F172A] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-[#087F5B]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
                  >
                    {copy.contact.messageLabel}
                  </label>
                  <textarea
                    id="contact-message"
                    rows={3}
                    required
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder={copy.contact.messagePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#07090E] border border-slate-200 dark:border-slate-700 text-sm text-[#0F172A] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-[#087F5B]"
                  />
                </div>

                {contactError && (
                  <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {contactError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={contactSubmitting}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#087F5B] hover:bg-[#066346] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  {contactSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>{copy.contact.submitBtn}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
