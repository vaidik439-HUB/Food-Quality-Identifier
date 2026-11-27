import React, { useEffect, useRef, useState } from 'react';
import {
  Globe,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Sparkles,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  type SupportedLanguage,
} from '../i18n/translations';
import { ADMIN_STRINGS } from '../i18n/adminStrings';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';
import { LANDING_STRINGS } from '../i18n/landingStrings';
import type { LocalGuestProfile } from '../utils/localAuth';

interface TopNavProps {
  user: User | null;
  guestProfile?: LocalGuestProfile | null;
  authReady: boolean;
  onSignIn: () => void;
  onGuestSignIn?: () => void;
  onSignOut: () => void;
  language: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  user,
  guestProfile = null,
  authReady,
  onSignIn,
  onGuestSignIn,
  onSignOut,
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  onNavigateSection,
}) => {
  const t = TRANSLATIONS[language];
  const landingNav = LANDING_STRINGS[language].nav;
  const guestStrings = UPGRADE_STRINGS[language].guestAuth;
  const adminStr = ADMIN_STRINGS[language];
  const themeStr = UPGRADE_STRINGS[language].theme;

  const [authMenuOpen, setAuthMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const authMenuRef = useRef<HTMLDivElement | null>(null);
  const langMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (authMenuRef.current && !authMenuRef.current.contains(target)) {
        setAuthMenuOpen(false);
      }
      if (langMenuRef.current && !langMenuRef.current.contains(target)) {
        setLangMenuOpen(false);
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

  const currentLangMeta =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) || LANGUAGE_OPTIONS[0];

  const sectionLinks = [
    { id: 'home', label: landingNav.home },
    { id: 'food-analysis', label: landingNav.foodAnalysis },
    { id: 'how-it-works', label: landingNav.howItWorks },
    { id: 'features', label: landingNav.features },
    { id: 'about', label: landingNav.aboutUs },
    { id: 'contact', label: landingNav.contact },
  ];

  const handleLinkClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    onNavigateSection(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bv-sticky-header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Clean Geometric Brand Mark + Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="inline-flex items-center gap-2.5 text-base sm:text-lg font-extrabold tracking-tight text-[#1F2937] dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#087F5B]"
        >
          <span
            className="w-8 h-8 rounded-xl bg-[#087F5B] flex items-center justify-center text-white shadow-sm shrink-0"
            aria-hidden="true"
          >
            <Leaf className="w-4 h-4 text-[#BEF264]" />
          </span>
          <span>{t.appName}</span>
        </button>

        {/* Primary Single-Line Navigation */}
        <nav
          className="hidden lg:flex items-center gap-1 xl:gap-2"
          aria-label="Primary Navigation"
        >
          {sectionLinks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLinkClick(item.id)}
              className="px-3 py-1.5 rounded-lg text-sm font-medium text-[#4B5563] dark:text-slate-300 hover:text-[#087F5B] dark:hover:text-white hover:bg-[#087F5B]/5 dark:hover:bg-white/5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right Controls: Language, Theme Toggle, Auth & Mobile Hamburger */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Compact Language Dropdown */}
          <div className="relative hidden sm:block" ref={langMenuRef}>
            <button
              type="button"
              onClick={() => setLangMenuOpen((v) => !v)}
              aria-expanded={langMenuOpen}
              aria-label={t.languageLabel}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
            >
              <Globe className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#22C55E]" />
              <span>{currentLangMeta.nativeLabel}</span>
            </button>

            {langMenuOpen && (
              <div className="absolute right-0 top-12 w-44 rounded-2xl bg-white dark:bg-[#101828] border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 z-50">
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      onChangeLanguage(opt.code);
                      setLangMenuOpen(false);
                    }}
                    className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B] ${
                      language === opt.code
                        ? 'bg-[#087F5B] text-white'
                        : 'text-[#1F2937] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.nativeLabel}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={theme === 'dark'}
            aria-label={theme === 'dark' ? themeStr.switchToLight : themeStr.switchToDark}
            title={theme === 'dark' ? themeStr.switchToLight : themeStr.switchToDark}
            className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[#1F2937] dark:text-slate-100 inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#BEF264]" />
            ) : (
              <Moon className="w-4 h-4 text-[#087F5B]" />
            )}
            <span className="hidden xl:inline">
              {theme === 'dark' ? themeStr.lightMode : themeStr.darkMode}
            </span>
          </button>

          {/* Auth Action */}
          <div className="relative" ref={authMenuRef}>
            {!authReady ? (
              <span className="text-xs text-slate-600 dark:text-slate-400 px-2 whitespace-nowrap">
                {t.auth.connecting}
              </span>
            ) : isSignedIn ? (
              <button
                type="button"
                onClick={onSignOut}
                title={
                  user
                    ? `${user.email || firstName} — ${t.auth.signOutTitle}`
                    : guestStrings.guestSignOut
                }
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[#1F2937] dark:text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
              >
                <UserCheck className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#22C55E] shrink-0" />
                <span className="max-w-[84px] truncate">{firstName}</span>
                <LogOut className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
              </button>
            ) : onGuestSignIn ? (
              <>
                <button
                  type="button"
                  onClick={() => setAuthMenuOpen((v) => !v)}
                  aria-expanded={authMenuOpen}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{t.auth.signIn}</span>
                </button>

                {authMenuOpen && (
                  <div className="absolute right-0 top-12 w-64 rounded-2xl bg-white dark:bg-[#101828] border border-slate-200 dark:border-slate-700 shadow-xl p-2 space-y-1.5 z-50">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMenuOpen(false);
                        onSignIn();
                      }}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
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
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[#1F2937] dark:text-slate-100 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
                    >
                      <Sparkles className="w-4 h-4 text-[#087F5B] dark:text-[#BEF264] shrink-0" />
                      <span>{guestStrings.continueAsGuest}</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
              >
                <LogIn className="w-4 h-4" />
                <span>{t.auth.signIn}</span>
              </button>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={landingNav.menuLabel}
            className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-[#1F2937] dark:text-slate-100 inline-flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101828] px-4 py-4 space-y-3 shadow-lg">
          <nav className="grid grid-cols-2 gap-2" aria-label="Mobile Section Links">
            {sectionLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-left text-xs font-semibold text-[#1F2937] dark:text-slate-100 hover:bg-[#087F5B]/10 hover:text-[#087F5B] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  onChangeLanguage(opt.code);
                  setMobileMenuOpen(false);
                }}
                className={`min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B] ${
                  language === opt.code
                    ? 'bg-[#087F5B] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-[#1F2937] dark:text-slate-200'
                }`}
              >
                {opt.nativeLabel}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
