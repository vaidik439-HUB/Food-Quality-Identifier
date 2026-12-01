import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Bell,
  BookOpen,
  Calendar,
  Globe,
  History,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import type { User } from 'firebase/auth';
import {
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  type SupportedLanguage,
} from '../i18n/translations';
import { ADMIN_STRINGS } from '../i18n/adminStrings';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';
import { LANDING_STRINGS } from '../i18n/landingStrings';
import { APP20_STRINGS } from '../i18n/app20Strings';
import type { AppPage } from '../types/bioveritas';
import type { LocalGuestProfile } from '../utils/localAuth';
import { EASE_OUT_EXPO } from '../utils/motionPresets';
import { TextRoll } from './MotionPrimitives';
import { PWAInstallButton } from './PWAInstallButton';

interface TopNavProps {
  user: User | null;
  guestProfile?: LocalGuestProfile | null;
  authReady: boolean;
  isAdmin?: boolean;
  currentPage: AppPage;
  unreadNotificationCount?: number;
  onNavigatePage: (page: AppPage) => void;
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
  isAdmin = false,
  currentPage,
  unreadNotificationCount = 0,
  onNavigatePage,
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
  const routes = APP20_STRINGS[language].routes;

  const [authMenuOpen, setAuthMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const authMenuRef = useRef<HTMLDivElement | null>(null);
  const langMenuRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 300,
    damping: 36,
    restDelta: 0.001,
  });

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
  const isUnverifiedEmailUser = Boolean(user && !user.emailVerified);
  const firstName = user
    ? user.displayName?.split(' ')[0] || user.email?.split('@')[0] || t.auth.account
    : guestProfile
      ? guestStrings.guestBadge
      : t.auth.account;

  const currentLangMeta =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) || LANGUAGE_OPTIONS[0];

  const primaryPageLinks: Array<{
    page: AppPage;
    label: string;
    activeMatch?: AppPage[];
  }> = [
    { page: 'landing', label: routes.home },
    { page: 'scanner', label: routes.scanner, activeMatch: ['scanner', 'results'] },
    { page: 'dashboard', label: routes.dashboard },
    { page: 'inventory', label: routes.inventory },
    { page: 'calendar', label: routes.calendar },
    { page: 'storage-guide', label: routes.storageGuide },
    ...(isAdmin ? [{ page: 'admin' as AppPage, label: routes.admin }] : []),
  ];

  const handlePageSelect = (page: AppPage) => {
    setMobileMenuOpen(false);
    setAuthMenuOpen(false);
    onNavigatePage(page);
  };

  return (
    <header className="sticky top-0 z-40 bv-sticky-header">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Clean Brand Mark + Wordmark */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.985 }}
          onClick={() => handlePageSelect('landing')}
          className="inline-flex items-center gap-2 sm:gap-2.5 text-sm sm:text-base xl:text-lg font-extrabold tracking-tight text-[#1F2937] dark:text-white min-w-0 shrink cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#087F5B]"
        >
          <span
            className="w-8 h-8 rounded-xl bg-[#087F5B] flex items-center justify-center text-white shadow-sm shrink-0"
            aria-hidden="true"
          >
            <Leaf className="w-4 h-4 text-[#BEF264]" />
          </span>
          <span className="truncate">{t.appName}</span>
        </motion.button>

        {/* Center: Primary Workspace & App Pages */}
        <nav
          className="hidden lg:flex items-center gap-0.5 xl:gap-1"
          aria-label="Primary Navigation"
        >
          {primaryPageLinks.map((item) => {
            const isActive = item.activeMatch
              ? item.activeMatch.includes(currentPage)
              : currentPage === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handlePageSelect(item.page)}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative px-2 xl:px-2.5 py-1.5 rounded-lg text-xs xl:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#087F5B] dark:text-emerald-300 bg-[#087F5B]/8 dark:bg-emerald-500/12'
                    : 'text-[#4B5563] dark:text-slate-300 hover:text-[#087F5B] dark:hover:text-white hover:bg-[#087F5B]/5 dark:hover:bg-white/5'
                }`}
              >
                <TextRoll>{item.label}</TextRoll>
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-2.5 bottom-0.5 h-[2px] rounded-full bg-[#087F5B] dark:bg-[#22C55E] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Right: Notifications, Settings, Install, Language, Theme, Account & Mobile Menu */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="hidden xl:block">
            <PWAInstallButton language={language} compact />
          </div>

          {/* Notifications Bell */}
          <button
            type="button"
            onClick={() => handlePageSelect('notifications')}
            aria-label={`${routes.notifications} (${unreadNotificationCount})`}
            title={routes.notifications}
            className={`relative min-h-[40px] min-w-[40px] px-2 py-2 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B] ${
              currentPage === 'notifications'
                ? 'bg-[#087F5B] text-white border-[#087F5B]'
                : 'bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-[#1F2937] dark:text-slate-100'
            }`}
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#BA1A1A] text-white font-mono text-[10px] font-bold inline-flex items-center justify-center">
                {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
              </span>
            )}
          </button>

          {/* Compact Language Dropdown */}
          <div className="relative hidden sm:block" ref={langMenuRef}>
            <button
              type="button"
              onClick={() => setLangMenuOpen((v) => !v)}
              aria-expanded={langMenuOpen}
              aria-label={t.languageLabel}
              className="min-h-[42px] px-2.5 py-2 rounded-xl bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
            >
              <Globe className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#22C55E]" />
              <span className="hidden md:inline">{currentLangMeta.nativeLabel}</span>
            </button>

            <AnimatePresence>
              {langMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                  className="absolute right-0 top-12 w-44 rounded-2xl bg-white dark:bg-[#101828] border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 z-50 origin-top-right"
                >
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
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Dark / Light Mode Toggle */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onToggleTheme}
            aria-pressed={theme === 'dark'}
            aria-label={theme === 'dark' ? themeStr.switchToLight : themeStr.switchToDark}
            title={theme === 'dark' ? themeStr.switchToLight : themeStr.switchToDark}
            className="min-h-[40px] min-w-[40px] px-2 py-2 rounded-xl bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[#1F2937] dark:text-slate-100 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
          >
            <AnimatePresence mode="wait" initial={false}>
              {theme === 'dark' ? (
                <motion.span
                  key="sun"
                  initial={{ rotate: -45, scale: 0.7, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 45, scale: 0.7, opacity: 0 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="inline-flex"
                >
                  <Sun className="w-4 h-4 text-[#BEF264]" />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={{ rotate: 45, scale: 0.7, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: -45, scale: 0.7, opacity: 0 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="inline-flex"
                >
                  <Moon className="w-4 h-4 text-[#087F5B]" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          {/* Account Menu */}
          <div className="relative" ref={authMenuRef}>
            {!authReady ? (
              <span className="text-xs text-slate-600 dark:text-slate-400 px-2 whitespace-nowrap">
                {t.auth.connecting}
              </span>
            ) : isSignedIn ? (
              <>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setAuthMenuOpen((v) => !v)}
                  aria-expanded={authMenuOpen}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[#1F2937] dark:text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
                >
                  {isUnverifiedEmailUser ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-[#EA7317] shrink-0" />
                  ) : (
                    <UserCheck className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#22C55E] shrink-0" />
                  )}
                  <span className="max-w-[76px] truncate hidden sm:inline">{firstName}</span>
                </motion.button>

                <AnimatePresence>
                  {authMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.96 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      className="absolute right-0 top-12 w-60 rounded-2xl bg-white dark:bg-[#101828] border border-slate-200 dark:border-slate-700 shadow-xl p-2 space-y-1 z-50 origin-top-right"
                    >
                      {isUnverifiedEmailUser && (
                        <button
                          type="button"
                          onClick={() => handlePageSelect('verify-email')}
                          className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-[#9A4600] dark:text-amber-200 text-xs font-semibold flex items-center gap-2 text-left cursor-pointer"
                        >
                          <ShieldAlert className="w-4 h-4 shrink-0" />
                          <span>{routes.verifyEmail}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handlePageSelect('dashboard')}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-[#1F2937] dark:text-slate-100 text-xs font-semibold flex items-center gap-2 text-left cursor-pointer"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#087F5B] shrink-0" />
                        <span>{routes.dashboard}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageSelect('history')}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-[#1F2937] dark:text-slate-100 text-xs font-semibold flex items-center gap-2 text-left cursor-pointer"
                      >
                        <History className="w-4 h-4 text-[#2563EB] shrink-0" />
                        <span>{routes.history}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageSelect('settings')}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-[#1F2937] dark:text-slate-100 text-xs font-semibold flex items-center gap-2 text-left cursor-pointer"
                      >
                        <Settings className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>{routes.settings}</span>
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handlePageSelect('admin')}
                          className="w-full min-h-[40px] px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-[#1F2937] dark:text-slate-100 text-xs font-semibold flex items-center gap-2 text-left cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4 text-[#087F5B] shrink-0" />
                          <span>{routes.admin}</span>
                        </button>
                      )}
                      <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMenuOpen(false);
                          onSignOut();
                        }}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[#BA1A1A] dark:text-rose-300 text-xs font-semibold flex items-center gap-2 text-left cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>{user ? t.auth.signOutTitle : guestStrings.guestSignOut}</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            ) : (
              <>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setAuthMenuOpen((v) => !v)}
                  aria-expanded={authMenuOpen}
                  className="bv-btn-sheen inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{t.auth.signIn}</span>
                </motion.button>

                <AnimatePresence>
                  {authMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.96 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      className="absolute right-0 top-12 w-64 rounded-2xl bg-white dark:bg-[#101828] border border-slate-200 dark:border-slate-700 shadow-xl p-2 space-y-1.5 z-50 origin-top-right"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMenuOpen(false);
                          onSignIn();
                        }}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer text-left"
                      >
                        <LogIn className="w-4 h-4 shrink-0" />
                        <span>{adminStr.signInCta}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageSelect('login')}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-[#1F2937] dark:text-slate-100 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer text-left"
                      >
                        <LogIn className="w-4 h-4 text-[#087F5B] shrink-0" />
                        <span>{routes.login}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageSelect('register')}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-[#1F2937] dark:text-slate-100 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer text-left"
                      >
                        <UserPlus className="w-4 h-4 text-[#2563EB] shrink-0" />
                        <span>{routes.register}</span>
                      </button>
                      {onGuestSignIn && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMenuOpen(false);
                            onGuestSignIn();
                          }}
                          className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[#1F2937] dark:text-slate-100 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer text-left"
                        >
                          <Sparkles className="w-4 h-4 text-[#087F5B] dark:text-[#BEF264] shrink-0" />
                          <span>{guestStrings.continueAsGuest}</span>
                        </button>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={landingNav.menuLabel}
            className="lg:hidden min-h-[40px] min-w-[40px] rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-[#1F2937] dark:text-slate-100 inline-flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Scroll Progress Hairline */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothProgress }}
        className="h-[2px] w-full origin-left bg-gradient-to-r from-[#087F5B] via-[#22C55E] to-[#BEF264]"
      />

      {/* Responsive Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101828] px-4 py-4 space-y-3 shadow-lg max-h-[80vh] overflow-y-auto"
          >
            <nav className="grid grid-cols-2 gap-2" aria-label="Mobile App Navigation">
              <button
                type="button"
                onClick={() => handlePageSelect('landing')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-left text-xs font-semibold text-[#1F2937] dark:text-slate-100 flex items-center gap-2 cursor-pointer"
              >
                <Leaf className="w-4 h-4 text-[#087F5B]" />
                <span>{routes.home}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePageSelect('dashboard')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-left text-xs font-semibold text-[#1F2937] dark:text-slate-100 flex items-center gap-2 cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4 text-[#087F5B]" />
                <span>{routes.dashboard}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePageSelect('inventory')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-left text-xs font-semibold text-[#1F2937] dark:text-slate-100 flex items-center gap-2 cursor-pointer"
              >
                <Archive className="w-4 h-4 text-[#087F5B]" />
                <span>{routes.inventory}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePageSelect('calendar')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-left text-xs font-semibold text-[#1F2937] dark:text-slate-100 flex items-center gap-2 cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-[#2563EB]" />
                <span>{routes.calendar}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePageSelect('notifications')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-left text-xs font-semibold text-[#1F2937] dark:text-slate-100 flex items-center gap-2 cursor-pointer"
              >
                <Bell className="w-4 h-4 text-[#EA7317]" />
                <span>{routes.notifications}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePageSelect('history')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-left text-xs font-semibold text-[#1F2937] dark:text-slate-100 flex items-center gap-2 cursor-pointer"
              >
                <History className="w-4 h-4 text-[#2563EB]" />
                <span>{routes.history}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePageSelect('storage-guide')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-left text-xs font-semibold text-[#1F2937] dark:text-slate-100 flex items-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#087F5B]" />
                <span>{routes.storageGuide}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePageSelect('settings')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-left text-xs font-semibold text-[#1F2937] dark:text-slate-100 flex items-center gap-2 cursor-pointer"
              >
                <Settings className="w-4 h-4 text-slate-500" />
                <span>{routes.settings}</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handlePageSelect('admin')}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-left text-xs font-semibold text-[#066346] dark:text-emerald-300 flex items-center gap-2 col-span-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{routes.admin}</span>
                </button>
              )}
            </nav>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateSection('how-it-works');
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {landingNav.howItWorks}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateSection('features');
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {landingNav.features}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateSection('contact');
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {landingNav.contact}
              </button>
              <PWAInstallButton language={language} compact />
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    onChangeLanguage(opt.code);
                    setMobileMenuOpen(false);
                  }}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    language === opt.code
                      ? 'bg-[#087F5B] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-[#1F2937] dark:text-slate-200'
                  }`}
                >
                  {opt.nativeLabel}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
