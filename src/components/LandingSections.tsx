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
import type { User } from 'firebase/auth';
import type { AppTab, PantryItem } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { LANDING_STRINGS } from '../i18n/landingStrings';
import { apiFetch } from '../utils/security';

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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {copy.howItWorks.steps.map((step, idx) => {
            const StepIcon = idx === 0 ? Upload : idx === 1 ? Cpu : ShieldCheck;
            return (
              <div
                key={step.number}
                className="bv-card rounded-2xl p-6 flex flex-col justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-[#087F5B] dark:text-[#BEF264] tabular-nums">
                      {step.number}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-[#087F5B]/10 dark:bg-[#22C55E]/15 flex items-center justify-center">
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
              </div>
            );
          })}
        </div>
      </section>

      {/* B. Key Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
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
          <button
            type="button"
            onClick={() => onJumpToWorkspaceTab('scanner', 'photo')}
            className="self-start md:self-auto min-h-[42px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>{copy.hero.primaryCta}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {copy.features.items.map((item, idx) => {
            const Icon = FEATURE_ICONS[item.id];
            const isHeroSpan = idx === 0 || idx === 3;
            return (
              <div
                key={item.id}
                className={`bv-card rounded-2xl p-6 flex flex-col justify-between gap-5 ${
                  isHeroSpan ? 'md:col-span-2 lg:col-span-1' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-[#087F5B]/10 dark:bg-[#22C55E]/15 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[#087F5B] dark:text-[#22C55E]" />
                  </div>
                  <h3 className="text-lg font-bold text-[#1F2937] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleFeatureAction(item.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F5B] dark:text-[#22C55E] hover:underline self-start cursor-pointer"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* C. Why Choose Us? (Deep Navy Architectural Dark Section) */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="rounded-[28px] bg-[#101828] border border-slate-800 text-white p-6 sm:p-10 lg:p-12 shadow-[0_24px_60px_-24px_rgba(16,24,40,0.6)]">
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
                    {trackedCount}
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

            <div className="lg:col-span-5 space-y-4">
              {copy.whyUs.pillars.map((pillar) => (
                <div
                  key={pillar.title}
                  className="rounded-2xl bg-white/[0.05] border border-white/10 p-5 space-y-1.5"
                >
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0" aria-hidden="true" />
                    <span>{pillar.title}</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {copy.categories.items.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onJumpToWorkspaceTab('scanner', cat.mode)}
              className="group bv-card rounded-2xl overflow-hidden text-left flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              <div>
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={cat.image}
                    alt={cat.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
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
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </button>
          ))}
        </div>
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
                  <ChevronDown
                    className={`w-4 h-4 text-[#087F5B] dark:text-[#22C55E] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-0.5 text-xs sm:text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/80">
                    <p className="pt-3">{item.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* F. Contact & Feedback */}
      <section id="contact" className="max-w-5xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="bv-card rounded-[24px] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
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
            {contactSuccess ? (
              <div className="rounded-2xl bg-[#087F5B]/10 dark:bg-[#22C55E]/15 border border-[#087F5B]/25 dark:border-[#22C55E]/30 p-6 flex items-start gap-3">
                <Check className="w-5 h-5 text-[#087F5B] dark:text-[#22C55E] shrink-0 mt-0.5" />
                <p className="text-sm font-semibold text-[#1F2937] dark:text-white">
                  {copy.contact.sentMsg}
                </p>
              </div>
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
          </div>
        </div>
      </section>
    </div>
  );
};
