import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, Leaf, Loader2, LogIn, Mail, Sparkles } from 'lucide-react';
import { TRANSLATIONS, type SupportedLanguage } from '../i18n/translations';
import { EXTRA_STRINGS } from '../i18n/extraStrings';
import { ADMIN_STRINGS } from '../i18n/adminStrings';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';
import { LANDING_STRINGS } from '../i18n/landingStrings';
import { APP20_STRINGS } from '../i18n/app20Strings';
import type { AppPage } from '../types/bioveritas';
import { apiFetch, safeParseJsonResponse } from '../utils/security';
import { trackEvent } from '../utils/analytics';
import { saveNewsletterSignupToFirestore } from '../services/pantryFirestore';
import { saveLocalNewsletter, type LocalGuestProfile } from '../utils/localAuth';

interface SiteFooterProps {
  language: SupportedLanguage;
  user: User | null;
  guestProfile?: LocalGuestProfile | null;
  onRequireSignIn: () => void;
  onGuestSignIn?: () => void;
  onOpenGuides: () => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
  onOpenCookieSettings: () => void;
  onOpenMethodology?: () => void;
  onNavigateSection: (sectionId: string) => void;
  onNavigatePage?: (page: AppPage) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  language,
  user,
  guestProfile = null,
  onRequireSignIn,
  onGuestSignIn,
  onOpenGuides,
  onOpenPrivacy,
  onOpenTerms,
  onOpenCookieSettings,
  onOpenMethodology,
  onNavigateSection,
  onNavigatePage,
}) => {
  const t = TRANSLATIONS[language];
  const f = EXTRA_STRINGS[language].footer;
  const lf = LANDING_STRINGS[language].footer;
  const routes = APP20_STRINGS[language].routes;
  const adminStr = ADMIN_STRINGS[language];
  const guestAuth = UPGRADE_STRINGS[language].guestAuth;
  const errStr = UPGRADE_STRINGS[language].errors;
  const isSignedIn = Boolean(user || guestProfile);

  const [email, setEmail] = useState(user?.email || '');
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user?.email && !email) {
      setEmail(user.email);
    }
  }, [user?.email, email]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    const trimmed = email.trim();
    if (!trimmed || submitting) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMsg(errStr.emailInvalid);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const resp = await apiFetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed, language }),
      });
      const parsed = await safeParseJsonResponse<{ ok?: boolean; error?: string }>(resp);
      if (!parsed.isHtml && parsed.data && (!parsed.ok || !parsed.data.ok)) {
        throw new Error(parsed.data.error || errStr.emailInvalid);
      }
      if (user) {
        await saveNewsletterSignupToFirestore(user, trimmed, language);
      } else {
        saveLocalNewsletter(trimmed, language);
      }
      setSubscribed(true);
      trackEvent('newsletter_signup', { language });
    } catch (err) {
      if (guestProfile && !user) {
        saveLocalNewsletter(trimmed, language);
        setSubscribed(true);
      } else {
        setErrorMsg(err instanceof Error ? err.message : errStr.subscribeFailed);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const go = (page: AppPage, fallbackSection?: string) => {
    if (onNavigatePage) {
      onNavigatePage(page);
    } else if (fallbackSection) {
      onNavigateSection(fallbackSection);
    }
  };

  return (
    <footer className="bg-white dark:bg-[#07090E] border-t border-slate-200 dark:border-slate-800 mt-auto pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Newsletter Banner */}
        <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
              {f.newsletterTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-400 mt-0.5">
              {f.newsletterHint}
            </p>
          </div>

          {!isSignedIn ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs text-slate-600 dark:text-slate-400">
                {adminStr.gates.newsletterSignInHint}
              </span>
              <button
                type="button"
                onClick={onRequireSignIn}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{adminStr.signInCta}</span>
              </button>
              {onGuestSignIn && (
                <button
                  type="button"
                  onClick={onGuestSignIn}
                  className="min-h-[42px] px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[#0F172A] dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#BEF264]" />
                  <span>{guestAuth.continueAsGuest}</span>
                </button>
              )}
            </div>
          ) : subscribed ? (
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#087F5B] dark:text-emerald-400 bg-[#087F5B]/10 dark:bg-emerald-500/15 px-4 py-2.5 rounded-lg">
              <Check className="w-4 h-4 shrink-0" />
              <span>{f.subscribedMsg}</span>
            </div>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            >
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={f.emailPlaceholder}
                  aria-label={f.emailPlaceholder}
                  className="min-h-[42px] w-full sm:w-64 pl-9 pr-3 py-1.5 rounded-lg bg-white dark:bg-[#07090E] border border-slate-200 dark:border-slate-700 text-xs text-[#0F172A] dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-[#087F5B]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#087F5B] hover:bg-[#066346] disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{f.subscribeBtn}</span>
              </button>
              {errorMsg && (
                <span className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</span>
              )}
            </form>
          )}
        </div>

        {/* Multi-column Footer Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="lg:col-span-5 space-y-3">
            <div className="inline-flex items-center gap-2 text-base font-bold text-[#0F172A] dark:text-white">
              <span
                className="w-7 h-7 rounded-lg bg-[#087F5B] flex items-center justify-center text-white shrink-0"
                aria-hidden="true"
              >
                <Leaf className="w-3.5 h-3.5 text-[#BEF264]" />
              </span>
              <span>{t.appName}</span>
            </div>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 leading-relaxed max-w-md">
              {lf.brandDescription}
            </p>
          </div>

          <div className="lg:col-span-2 space-y-2.5">
            <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-[#0F172A] dark:text-slate-200">
              {lf.navTitle}
            </h3>
            <ul className="space-y-1 text-xs text-[#475569] dark:text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => go('landing', 'home')}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {routes.home}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('scanner', 'food-analysis')}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {routes.scanner}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('ingredients')}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {routes.ingredients}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('research')}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {routes.research}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('storage-guide')}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {routes.storageGuide}
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-2.5">
            <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-[#0F172A] dark:text-slate-200">
              Workspace
            </h3>
            <ul className="space-y-1 text-xs text-[#475569] dark:text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => go('dashboard')}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {routes.dashboard}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('inventory')}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {routes.inventory}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('insights')}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {routes.insights}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('assistant')}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {routes.assistant}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('history')}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {routes.history}
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-2.5">
            <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-[#0F172A] dark:text-slate-200">
              {lf.resourcesTitle}
            </h3>
            <ul className="space-y-1 text-xs text-[#475569] dark:text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={onOpenGuides}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {f.guidesLink}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => (onNavigatePage ? onNavigatePage('privacy') : onOpenPrivacy())}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {f.privacyLink}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => (onNavigatePage ? onNavigatePage('terms') : onOpenTerms())}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {f.termsLink}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCookieSettings}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {f.cookiesLink}
                </button>
              </li>
              {onOpenMethodology && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenMethodology}
                    className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                  >
                    Methodology &amp; Sources
                  </button>
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('contact')}
                  className="min-h-[30px] inline-flex items-center hover:text-[#087F5B] dark:hover:text-white cursor-pointer"
                >
                  {lf.contactLink}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <p>© {new Date().getFullYear()} {lf.copyright}</p>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#087F5B] dark:hover:text-white font-medium"
          >
            {f.sitemapLink}
          </a>
        </div>
      </div>
    </footer>
  );
};
