import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Mail, Check, Loader2, LogIn, Sparkles } from 'lucide-react';
import type { SupportedLanguage } from '../i18n/translations';
import { EXTRA_STRINGS } from '../i18n/extraStrings';
import { ADMIN_STRINGS } from '../i18n/adminStrings';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';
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
}) => {
  const f = EXTRA_STRINGS[language].footer;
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

  return (
    <footer className="bg-white/75 dark:bg-[#090D16]/85 backdrop-blur-md border-t border-emerald-950/[0.08] dark:border-emerald-500/20 mt-auto pb-20 md:pb-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-[#1E293B] dark:text-slate-100">{f.newsletterTitle}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{f.newsletterHint}</p>
          </div>

          {!isSignedIn ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs text-slate-500 dark:text-slate-400">{adminStr.gates.newsletterSignInHint}</span>
              <button
                type="button"
                onClick={onRequireSignIn}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0D9F6E] hover:bg-[#006947] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{adminStr.signInCta}</span>
              </button>
              {onGuestSignIn && (
                <button
                  type="button"
                  onClick={onGuestSignIn}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 border border-amber-300 dark:border-amber-400/35 text-amber-900 dark:text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                  <span>{guestAuth.continueAsGuest}</span>
                </button>
              )}
            </div>
          ) : subscribed ? (
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#006947] dark:text-emerald-300 bg-[#0D9F6E]/10 dark:bg-emerald-500/15 px-4 py-2.5 rounded-xl">
              <Check className="w-4 h-4 shrink-0" />
              <span>{f.subscribedMsg}</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={f.emailPlaceholder}
                  aria-label={f.emailPlaceholder}
                  className="min-h-[40px] w-full sm:w-64 pl-9 pr-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0D9F6E]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0D9F6E] hover:bg-[#006947] disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{f.subscribeBtn}</span>
              </button>
              {errorMsg && <span className="text-xs text-[#BA1A1A] dark:text-rose-400">{errorMsg}</span>}
            </form>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <p>{f.tagline}</p>

          <nav className="flex flex-wrap items-center gap-4" aria-label="Footer Links">
            <button
              type="button"
              onClick={onOpenGuides}
              className="hover:text-[#1E293B] dark:hover:text-slate-100 font-medium whitespace-nowrap cursor-pointer"
            >
              {f.guidesLink}
            </button>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="hover:text-[#1E293B] dark:hover:text-slate-100 font-medium whitespace-nowrap cursor-pointer"
            >
              {f.privacyLink}
            </button>
            <button
              type="button"
              onClick={onOpenTerms}
              className="hover:text-[#1E293B] dark:hover:text-slate-100 font-medium whitespace-nowrap cursor-pointer"
            >
              {f.termsLink}
            </button>
            <button
              type="button"
              onClick={onOpenCookieSettings}
              className="hover:text-[#1E293B] dark:hover:text-slate-100 font-medium whitespace-nowrap cursor-pointer"
            >
              {f.cookiesLink}
            </button>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1E293B] dark:hover:text-slate-100 font-medium whitespace-nowrap"
            >
              {f.sitemapLink}
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
};
