import React, { useEffect, useRef, useState } from 'react';
import { LogIn, LogOut, Sparkles, UserCheck } from 'lucide-react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import type { User } from 'firebase/auth';
import type { AppTab } from '../types/bioveritas';
import { TRANSLATIONS, type SupportedLanguage } from '../i18n/translations';
import { ADMIN_STRINGS } from '../i18n/adminStrings';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';
import { V2_STRINGS } from '../i18n/v2Strings';
import type { LocalGuestProfile } from '../utils/localAuth';

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  user: User | null;
  guestProfile?: LocalGuestProfile | null;
  authReady: boolean;
  onSignIn: () => void;
  onGuestSignIn?: () => void;
  onSignOut: () => void;
  language: SupportedLanguage;
  isAdmin?: boolean;
  unreadSupportCount?: number;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  user,
  guestProfile = null,
  authReady,
  onSignIn,
  onGuestSignIn,
  onSignOut,
  language,
  isAdmin = false,
  unreadSupportCount = 0,
}) => {
  const t = TRANSLATIONS[language];
  const adminLabel = ADMIN_STRINGS[language].navAdminLabel;
  const guestStrings = UPGRADE_STRINGS[language].guestAuth;
  const adminStr = ADMIN_STRINGS[language];
  const shouldReduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [authMenuOpen, setAuthMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const next = latest > 16;
    if (next !== scrolled) setScrolled(next);
  });

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAuthMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const isSignedIn = Boolean(user || guestProfile);
  const firstName = user
    ? user.displayName?.split(' ')[0] || user.email?.split('@')[0] || t.auth.account
    : guestProfile
      ? guestStrings.guestBadge
      : t.auth.account;

  const navItems: { id: AppTab; label: string; badge?: number }[] = [
    { id: 'scanner', label: t.nav.scanner },
    { id: 'diagnostics', label: t.nav.diagnostics },
    { id: 'pantry', label: t.nav.pantry },
    { id: 'insights', label: t.nav.insights },
    {
      id: 'assistant',
      label: t.nav.assistant,
      badge: unreadSupportCount > 0 ? unreadSupportCount : undefined,
    },
    { id: 'business' as AppTab, label: V2_STRINGS[language].nav.business },
    ...(isAdmin ? [{ id: 'admin' as AppTab, label: adminLabel }] : []),
  ];

  return (
    <div className="sticky top-0 z-30 px-3 sm:px-6 pt-2.5 pb-1.5 pointer-events-none">
      <motion.header
        animate={
          shouldReduceMotion
            ? undefined
            : {
                y: scrolled ? 2 : 0,
                scale: scrolled ? 0.992 : 1,
              }
        }
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="pointer-events-auto max-w-7xl mx-auto h-14 rounded-2xl bv-obsidian-dock px-4 sm:px-5 flex items-center justify-between gap-4 sm:gap-6 text-slate-100"
      >
        <button
          type="button"
          onClick={() => onSelectTab('scanner')}
          className="text-base sm:text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
        >
          <span
            className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-emerald-400 to-amber-400 shadow-[0_0_10px_rgba(52,211,153,0.75)] shrink-0"
            aria-hidden="true"
          />
          <span>{t.appName}</span>
        </button>

        <nav className="hidden md:flex items-center gap-2 lg:gap-4" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative px-3 py-1.5 rounded-xl text-xs lg:text-sm font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                  isActive
                    ? 'text-emerald-300 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {isActive && !shouldReduceMotion && (
                  <motion.span
                    layoutId="topnav-active-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-emerald-500/15 border border-emerald-400/35 -z-10"
                    aria-hidden="true"
                  />
                )}
                {isActive && shouldReduceMotion && (
                  <span
                    className="absolute inset-0 rounded-xl bg-emerald-500/15 border border-emerald-400/35 -z-10"
                    aria-hidden="true"
                  />
                )}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-[#090D16] font-mono text-[10px] font-bold inline-flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="relative flex items-center shrink-0" ref={menuRef}>
          {!authReady ? (
            <span className="text-xs text-slate-400 whitespace-nowrap">{t.auth.connecting}</span>
          ) : isSignedIn ? (
            <button
              type="button"
              onClick={onSignOut}
              title={
                user
                  ? `${user.email || firstName} — ${t.auth.signOutTitle}`
                  : guestStrings.guestSignOut
              }
              className="inline-flex items-center justify-center gap-2 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="max-w-[100px] truncate">{firstName}</span>
              <LogOut className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            </button>
          ) : onGuestSignIn ? (
            <>
              <button
                type="button"
                onClick={() => setAuthMenuOpen((v) => !v)}
                aria-expanded={authMenuOpen}
                className="inline-flex items-center justify-center gap-2 min-h-[38px] px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#0D9F6E] to-emerald-500 hover:brightness-110 text-white text-xs font-semibold whitespace-nowrap shrink-0 shadow-[0_4px_14px_rgba(13,159,110,0.35)] transition-all duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <LogIn className="w-4 h-4" />
                <span>{t.auth.signIn}</span>
              </button>

              {authMenuOpen && (
                <div className="absolute right-0 top-12 w-64 rounded-2xl bv-obsidian-dock p-2 space-y-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMenuOpen(false);
                      onSignIn();
                    }}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#0D9F6E] hover:bg-[#006947] text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer text-left"
                  >
                    <LogIn className="w-4 h-4 shrink-0" />
                    <span>{adminStr.signInCta}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMenuOpen(false);
                      onGuestSignIn();
                    }}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-amber-400/30 text-amber-200 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer text-left"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>{guestStrings.continueAsGuest}</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center justify-center gap-2 min-h-[38px] px-4 py-1.5 rounded-xl bg-[#0D9F6E] hover:bg-[#006947] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.98] cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{t.auth.signIn}</span>
            </button>
          )}
        </div>
      </motion.header>
    </div>
  );
};
