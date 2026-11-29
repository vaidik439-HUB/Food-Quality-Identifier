import React, { useState } from 'react';
import {
  ArrowRight,
  Barcode,
  Camera,
  Check,
  ChevronDown,
  Cpu,
  LineChart,
  Loader2,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { User } from 'firebase/auth';
import type { AppTab, PantryItem } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { LANDING_STRINGS } from '../i18n/landingStrings';
import { apiFetch } from '../utils/security';
import {
  EASE_OUT_EXPO,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
  VIEWPORT_REVEAL,
} from '../utils/motionPresets';
import { AnimatedNumber } from './AnimatedNumber';
import { SpotlightCard, TextRoll } from './MotionPrimitives';

interface LandingSectionsProps {
  language: SupportedLanguage;
  pantryItems: PantryItem[];
  user: User | null;
  onJumpToWorkspaceTab: (tab: AppTab, scannerSubMode?: 'photo' | 'barcode') => void;
  onSubmitFeedbackToCloud?: (
    rating: 'helpful' | 'needs_work',
    itemName: string,
    comment: string
  ) => Promise<void>;
}

const FEATURE_ICONS = {
  scanner: Camera,
  offline: ShieldCheck,
  insights: LineChart,
  pantry: Sparkles,
  barcode: Barcode,
  assistant: Cpu,
};

export const LandingSections: React.FC<LandingSectionsProps> = ({
  language,
  pantryItems,
  user,
  onJumpToWorkspaceTab,
  onSubmitFeedbackToCloud,
}) => {
  const copy = LANDING_STRINGS[language];
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [expandedCatIdx, setExpandedCatIdx] = useState<number>(0);
  const [contactName, setContactName] = useState(user?.displayName || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSuccess, setContactSuccess] = useState(false);

  const handleFeatureAction = (
    id: 'scanner' | 'pantry' | 'insights' | 'assistant' | 'barcode' | 'offline'
  ) => {
    if (id === 'barcode') {
      onJumpToWorkspaceTab('scanner', 'barcode');
      return;
    }
    if (id === 'offline') {
      onJumpToWorkspaceTab('scanner', 'photo');
      return;
    }
    onJumpToWorkspaceTab(id);
  };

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
    <div className="space-y-16 sm:space-y-24 py-10 sm:py-16">
      {/* A. How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="max-w-2xl mb-10">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#087F5B] dark:text-[#22C55E]">
            {copy.howItWorks.eyebrow}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2937] dark:text-white mt-2">
            {copy.howItWorks.title}
          </h2>
          <p className="text-sm sm:text-base text-[#4B5563] dark:text-slate-300 mt-2">
            {copy.howItWorks.subtitle}
          </p>
        </div>

        <motion.div
          variants={STAGGER_CONTAINER}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_REVEAL}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {copy.howItWorks.steps.map((step, idx) => {
            const StepIcon = idx === 0 ? Upload : idx === 1 ? Cpu : ShieldCheck;
            return (
              <motion.div key={step.number} variants={STAGGER_ITEM}>
                <SpotlightCard className="bv-card rounded-2xl p-6 h-full transition-shadow duration-200 hover:shadow-[0_18px_38px_-14px_rgba(8,127,91,0.20)]">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-[#087F5B] dark:text-[#BEF264] tabular-nums">
                        {step.number}
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-[#087F5B]/10 dark:bg-[#22C55E]/15 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                        <StepIcon className="w-5 h-5 text-[#087F5B] dark:text-[#22C55E]" />
                      </div>
                    </div>
                    <h3 className="text-lg font-bold text-[#1F2937] dark:text-white">
                      {step.title}
                    </h3>
                    <p className="text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* B. Key Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_REVEAL}
          transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#087F5B] dark:text-[#22C55E]">
              {copy.features.eyebrow}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2937] dark:text-white mt-2">
              {copy.features.title}
            </h2>
            <p className="text-sm sm:text-base text-[#4B5563] dark:text-slate-300 mt-2">
              {copy.features.subtitle}
            </p>
          </div>
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onJumpToWorkspaceTab('scanner', 'photo')}
            className="bv-btn-sheen self-start md:self-auto min-h-[42px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>{copy.hero.primaryCta}</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </motion.div>

        {/* Aceternity-inspired asymmetric Bento Grid with cursor spotlight cards */}
        <motion.div
          variants={STAGGER_CONTAINER}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_REVEAL}
          className="grid grid-cols-1 md:grid-cols-6 gap-5"
        >
          {copy.features.items.map((item, idx) => {
            const Icon = FEATURE_ICONS[item.id];
            const bentoSpan =
              idx === 0
                ? 'md:col-span-4'
                : idx === 1 || idx === 2
                  ? 'md:col-span-2'
                  : idx === 3
                    ? 'md:col-span-4'
                    : 'md:col-span-3';
            const isWide = idx === 0 || idx === 3;
            return (
              <motion.div key={item.id} variants={STAGGER_ITEM} className={bentoSpan}>
                <SpotlightCard className="bv-card rounded-2xl p-6 h-full gap-5 transition-shadow duration-200 hover:shadow-[0_18px_38px_-14px_rgba(8,127,91,0.20)]">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[#087F5B]/10 dark:bg-[#22C55E]/15 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                        <Icon className="w-5 h-5 text-[#087F5B] dark:text-[#22C55E]" />
                      </div>
                      {isWide && (
                        <span
                          aria-hidden="true"
                          className="hidden sm:inline-block h-1.5 w-14 rounded-full bg-gradient-to-r from-[#087F5B]/45 via-[#22C55E]/55 to-[#BEF264]/70"
                        />
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-[#1F2937] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed max-w-xl">
                      {item.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleFeatureAction(item.id)}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F5B] dark:text-[#22C55E] self-start cursor-pointer"
                  >
                    <TextRoll>{item.actionLabel}</TextRoll>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* C. Why Choose Us? (Deep Navy Architectural Dark Section) */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_REVEAL}
          transition={{ duration: 0.48, ease: EASE_OUT_EXPO }}
          className="rounded-[28px] bg-[#101828] border border-slate-800 text-white p-6 sm:p-10 lg:p-12 shadow-[0_24px_60px_-24px_rgba(16,24,40,0.6)]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-7 space-y-6">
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-white/10">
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

              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5 space-y-1.5">
                <p className="text-sm font-bold text-[#BEF264]">{copy.whyUs.honestTitle}</p>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {copy.whyUs.honestDescription}
                </p>
              </div>
            </div>

            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_REVEAL}
              className="lg:col-span-5 space-y-4"
            >
              {copy.whyUs.pillars.map((pillar) => (
                <motion.div key={pillar.title} variants={STAGGER_ITEM}>
                  <SpotlightCard
                    spotlightColor="rgba(190, 242, 100, 0.14)"
                    whileHoverY={-2}
                    className="rounded-2xl bg-white/[0.05] border border-white/10 p-5 space-y-1.5 transition-colors hover:border-[#22C55E]/40"
                  >
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0" aria-hidden="true" />
                      <span>{pillar.title}</span>
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mt-1.5">
                      {pillar.description}
                    </p>
                  </SpotlightCard>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* D. Supported Food Categories */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="max-w-2xl mb-10">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#087F5B] dark:text-[#22C55E]">
            {copy.categories.eyebrow}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2937] dark:text-white mt-2">
            {copy.categories.title}
          </h2>
          <p className="text-sm sm:text-base text-[#4B5563] dark:text-slate-300 mt-2">
            {copy.categories.subtitle}
          </p>
        </div>

        {/* Mobile & Tablet Grid + Desktop Skiper UI Interactive Expandable Deck */}
        <motion.div
          variants={STAGGER_CONTAINER}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_REVEAL}
          className="grid grid-cols-1 sm:grid-cols-2 lg:hidden gap-5"
        >
          {copy.categories.items.map((cat) => (
            <motion.button
              key={cat.id}
              variants={STAGGER_ITEM}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.99 }}
              type="button"
              onClick={() => onJumpToWorkspaceTab('scanner', cat.mode)}
              className="group bv-card rounded-2xl overflow-hidden text-left flex flex-col justify-between transition-shadow duration-200 hover:shadow-[0_18px_38px_-14px_rgba(8,127,91,0.18)] cursor-pointer"
            >
              <div>
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={cat.image}
                    alt={cat.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-300"
                  />
                </div>
                <div className="p-5 space-y-1.5">
                  <h3 className="text-base font-bold text-[#1F2937] dark:text-white">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-[#4B5563] dark:text-slate-300 leading-relaxed">
                    {cat.examples}
                  </p>
                </div>
              </div>
              <div className="px-5 pb-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F5B] dark:text-[#22C55E]">
                  <span>{copy.categories.scanBtn}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </motion.button>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_REVEAL}
          transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
          className="hidden lg:flex gap-3 h-[370px]"
        >
          {copy.categories.items.map((cat, idx) => {
            const isExpanded = expandedCatIdx === idx;
            return (
              <motion.button
                key={cat.id}
                type="button"
                layout
                transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
                onMouseEnter={() => setExpandedCatIdx(idx)}
                onFocus={() => setExpandedCatIdx(idx)}
                onClick={() => onJumpToWorkspaceTab('scanner', cat.mode)}
                className={`group relative overflow-hidden rounded-2xl border text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B] ${
                  isExpanded
                    ? 'flex-[2.2] border-[#087F5B]/45 dark:border-[#22C55E]/45 shadow-[0_22px_48px_-18px_rgba(8,127,91,0.34)]'
                    : 'flex-1 border-slate-200/80 dark:border-slate-700/70 shadow-sm'
                }`}
              >
                <img
                  src={cat.image}
                  alt={cat.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ${
                    isExpanded ? 'scale-[1.04]' : 'scale-100 brightness-[0.82]'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#09111F]/95 via-[#09111F]/45 to-transparent"
                />
                <div className="relative z-10 h-full p-6 flex flex-col justify-end text-white">
                  <h3 className="text-lg font-bold leading-snug text-white">
                    {cat.title}
                  </h3>
                  <div
                    className={`overflow-hidden transition-all duration-300 ${
                      isExpanded ? 'max-h-32 opacity-100 mt-2' : 'max-h-0 opacity-0 mt-0'
                    }`}
                  >
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-md">
                      {cat.examples}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#BEF264]">
                      <TextRoll accentClassName="text-white">{copy.categories.scanBtn}</TextRoll>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </motion.div>
      </section>

      {/* E. FAQ Accordion */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#087F5B] dark:text-[#22C55E]">
            {copy.faq.eyebrow}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2937] dark:text-white mt-2">
            {copy.faq.title}
          </h2>
          <p className="text-sm sm:text-base text-[#4B5563] dark:text-slate-300 mt-2">
            {copy.faq.subtitle}
          </p>
        </div>

        <div className="space-y-3">
          {copy.faq.items.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={item.q} className="bv-card rounded-2xl overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full min-h-[48px] px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#087F5B]"
                >
                  <span className="text-sm sm:text-base font-bold text-[#1F2937] dark:text-white">
                    {item.q}
                  </span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                    className="shrink-0 inline-flex"
                  >
                    <ChevronDown className="w-4 h-4 text-[#087F5B] dark:text-[#22C55E]" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                      className="overflow-hidden border-t border-slate-100 dark:border-slate-800/80"
                    >
                      <div className="px-5 pb-4 pt-3 text-xs sm:text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">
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
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_REVEAL}
          transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
          className="bv-card rounded-[24px] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <div className="lg:col-span-5 space-y-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#087F5B] dark:text-[#22C55E]">
              {copy.contact.eyebrow}
            </p>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#1F2937] dark:text-white">
              {copy.contact.title}
            </h2>
            <p className="text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">
              {copy.contact.subtitle}
            </p>
            <button
              type="button"
              onClick={() => onJumpToWorkspaceTab('assistant')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#1F2937] dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
            >
              <MessageSquare className="w-4 h-4 text-[#087F5B] dark:text-[#22C55E]" />
              <span>{copy.contact.openInboxBtn}</span>
            </button>
          </div>

          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {contactSuccess ? (
                <motion.div
                  key="contact-sent"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                  className="rounded-2xl bg-[#087F5B]/10 dark:bg-[#22C55E]/15 border border-[#087F5B]/25 dark:border-[#22C55E]/30 p-6 flex items-start gap-3"
                >
                  <Check className="w-5 h-5 text-[#087F5B] dark:text-[#22C55E] shrink-0 mt-0.5" />
                  <p className="text-sm font-semibold text-[#1F2937] dark:text-white">
                    {copy.contact.sentMsg}
                  </p>
                </motion.div>
              ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-semibold text-[#1F2937] dark:text-slate-200 mb-1.5"
                    >
                      {copy.contact.nameLabel}
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder={copy.contact.namePlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1F2937] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-[#087F5B] focus:ring-2 focus:ring-[#087F5B]/25"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold text-[#1F2937] dark:text-slate-200 mb-1.5"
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
                        className="w-full min-h-[44px] pl-9 pr-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1F2937] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-[#087F5B] focus:ring-2 focus:ring-[#087F5B]/25"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold text-[#1F2937] dark:text-slate-200 mb-1.5"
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
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1F2937] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-[#087F5B] focus:ring-2 focus:ring-[#087F5B]/25"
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
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#087F5B] hover:bg-[#066346] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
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
            </AnimatePresence>
          </div>
        </motion.div>
      </section>
    </div>
  );
};
