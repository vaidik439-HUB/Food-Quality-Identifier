import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  FlaskConical,
  Globe,
  History,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Microscope,
  Moon,
  ScanLine,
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
    { page: 'ingredients', label: routes.ingredients },
    { page: 'research', label: routes.research },
    { page: 'dashboard', label: routes.dashboard },
    { page: 'inventory', label: routes.inventory, activeMatch: ['inventory', 'calendar'] },
  ];

  const handlePageSelect = (page: AppPage) => {
    setMobileMenuOpen(false);
    setAuthMenuOpen(false);
    onNavigatePage(page);
  };

  return (
    <header className="sticky top-0 z-40 bv-sticky-header">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => handlePageSelect('landing')}
          className="inline-flex items-center gap-2 text-sm sm:text-base font-bold tracking-tight text-[#0F172A] dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#087F5B]"
        >
          <span
            className="w-7 h-7 rounded-lg bg-[#087F5B] flex items-center justify-center text-white shrink-0"
            aria-hidden="true"
          >
            <Leaf className="w-3.5 h-3.5 text-[#BEF264]" />
          </span>
          <span className="whitespace-nowrap">{t.appName}</span>
        </button>

        {/* Zone 2: Clean typographic navigation links */}
        <nav
          className="hidden lg:flex items-center gap-5 xl:gap-6"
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
                className={`group relative py-1.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#087F5B] dark:text-emerald-400 font-semibold'
                    : 'text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#087F5B] dark:bg-emerald-400 transition-transform duration-150 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Notifications, Language, Theme, Account & Mobile Menu */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden xl:block">
            <PWAInstallButton language={language} compact />
          </div>

          <button
            type="button"
            onClick={() => handlePageSelect('notifications')}
            aria-label={`${routes.notifications} (${unreadNotificationCount})`}
            title={routes.notifications}
            className={`relative min-h-[38px] min-w-[38px] px-2 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B] ${
              currentPage === 'notifications'
                ? 'bg-[#087F5B] text-white border-[#087F5B]'
                : 'bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 text-[#0F172A] dark:text-slate-100'
            }`}
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-md bg-[#DC2626] text-white font-mono text-[10px] font-bold tabular-nums inline-flex items-center justify-center">
                {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
              </span>
            )}
          </button>

          <div className="relative hidden sm:block" ref={langMenuRef}>
            <button
              type="button"
              onClick={() => setLangMenuOpen((v) => !v)}
              aria-expanded={langMenuOpen}
              aria-label={t.languageLabel}
              className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-xs font-medium text-[#0F172A] dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
            >
              <Globe className="w-3.5 h-3.5 text-[#087F5B] dark:text-emerald-400" />
              <span className="hidden md:inline">{currentLangMeta.nativeLabel}</span>
            </button>

            <AnimatePresence>
              {langMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                  className="absolute right-0 top-11 w-44 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-lg p-1 z-50"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        onChangeLanguage(opt.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full min-h-[36px] px-3 py-1.5 rounded-lg text-left text-xs font-medium transition-colors cursor-pointer ${
                        language === opt.code
                          ? 'bg-[#087F5B] text-white'
                          : 'text-[#0F172A] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt.nativeLabel}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={theme === 'dark'}
            aria-label={theme === 'dark' ? themeStr.switchToLight : themeStr.switchToDark}
            title={theme === 'dark' ? themeStr.switchToLight : themeStr.switchToDark}
            className="min-h-[38px] min-w-[38px] px-2 rounded-lg bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-[#0F172A] dark:text-slate-100 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#BEF264]" />
            ) : (
              <Moon className="w-4 h-4 text-[#087F5B]" />
            )}
          </button>

          <div className="relative" ref={authMenuRef}>
            {!authReady ? (
              <span className="text-xs text-slate-600 dark:text-slate-400 px-2 whitespace-nowrap">
                {t.auth.connecting}
              </span>
            ) : isSignedIn ? (
              <>
                <button
                  type="button"
                  onClick={() => setAuthMenuOpen((v) => !v)}
                  aria-expanded={authMenuOpen}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-[#0F172A] dark:text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
                >
                  {isUnverifiedEmailUser ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                  ) : (
                    <UserCheck className="w-3.5 h-3.5 text-[#087F5B] dark:text-emerald-400 shrink-0" />
                  )}
                  <span className="max-w-[76px] truncate hidden sm:inline">{firstName}</span>
                </button>

                <AnimatePresence>
                  {authMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                      className="absolute right-0 top-11 w-60 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-lg p-1.5 space-y-0.5 z-50"
                    >
                      {isUnverifiedEmailUser && (
                        <button
                          type="button"
                          onClick={() => handlePageSelect('verify-email')}
                          className="w-full min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center gap-2 text-left cursor-pointer"
                        >
                          <ShieldAlert className="w-4 h-4 shrink-0" />
                          <span>{routes.verifyEmail}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handlePageSelect('dashboard')}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-xs font-medium flex items-center gap-2 text-left cursor-pointer"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0" />
                        <span>{routes.dashboard}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageSelect('calendar')}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-xs font-medium flex items-center gap-2 text-left cursor-pointer"
                      >
                        <Calendar className="w-4 h-4 text-[#2563EB] dark:text-sky-400 shrink-0" />
                        <span>{routes.calendar}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageSelect('insights')}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-xs font-medium flex items-center gap-2 text-left cursor-pointer"
                      >
                        <BarChart3 className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0" />
                        <span>{routes.insights}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageSelect('assistant')}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-xs font-medium flex items-center gap-2 text-left cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4 text-[#2563EB] dark:text-sky-400 shrink-0" />
                        <span>{routes.assistant}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageSelect('history')}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-xs font-medium flex items-center gap-2 text-left cursor-pointer"
                      >
                        <History className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                        <span>{routes.history}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageSelect('storage-guide')}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-xs font-medium flex items-center gap-2 text-left cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0" />
                        <span>{routes.storageGuide}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageSelect('settings')}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-xs font-medium flex items-center gap-2 text-left cursor-pointer"
                      >
                        <Settings className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>{routes.settings}</span>
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handlePageSelect('admin')}
                          className="w-full min-h-[36px] px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-xs font-semibold flex items-center gap-2 text-left cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4 text-[#087F5B] shrink-0" />
                          <span>{routes.admin}</span>
                        </button>
                      )}
                      <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMenuOpen(false);
                          onSignOut();
                        }}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[#DC2626] dark:text-rose-300 text-xs font-semibold flex items-center gap-2 text-left cursor-pointer"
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
                <button
                  type="button"
                  onClick={() => setAuthMenuOpen((v) => !v)}
                  aria-expanded={authMenuOpen}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{t.auth.signIn}</span>
                </button>

                <AnimatePresence>
                  {authMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                      className="absolute right-0 top-11 w-64 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-lg p-2 space-y-1 z-50"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMenuOpen(false);
                          onSignIn();
                        }}
                        className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer text-left"
                      >
                        <LogIn className="w-4 h-4 shrink-0" />
                        <span>{adminStr.signInCta}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageSelect('login')}
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer text-left"
                      >
                        <LogIn className="w-4 h-4 text-[#087F5B] shrink-0" />
                        <span>{routes.login}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePageSelect('register')}
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer text-left"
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
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[#0F172A] dark:text-slate-100 text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer text-left"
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

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={landingNav.menuLabel}
            className="lg:hidden min-h-[38px] min-w-[38px] rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-[#0F172A] dark:text-slate-100 inline-flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothProgress }}
        className="h-[2px] w-full origin-left bg-[#087F5B] dark:bg-emerald-400"
      />

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#07090E] px-4 py-4 space-y-3 shadow-lg max-h-[80vh] overflow-y-auto"
          >
            <nav className="grid grid-cols-2 gap-2" aria-label="Mobile App Navigation">
              {[
                { page: 'landing' as AppPage, label: routes.home, icon: Leaf },
                { page: 'scanner' as AppPage, label: routes.scanner, icon: ScanLine },
                { page: 'ingredients' as AppPage, label: routes.ingredients, icon: FlaskConical },
                { page: 'research' as AppPage, label: routes.research, icon: Microscope },
                { page: 'dashboard' as AppPage, label: routes.dashboard, icon: LayoutDashboard },
                { page: 'inventory' as AppPage, label: routes.inventory, icon: Archive },
                { page: 'calendar' as AppPage, label: routes.calendar, icon: Calendar },
                { page: 'insights' as AppPage, label: routes.insights, icon: BarChart3 },
                { page: 'assistant' as AppPage, label: routes.assistant, icon: MessageSquare },
                { page: 'notifications' as AppPage, label: routes.notifications, icon: Bell },
                { page: 'history' as AppPage, label: routes.history, icon: History },
                { page: 'storage-guide' as AppPage, label: routes.storageGuide, icon: BookOpen },
                { page: 'settings' as AppPage, label: routes.settings, icon: Settings },
                ...(isAdmin ? [{ page: 'admin' as AppPage, label: routes.admin, icon: ShieldCheck }] : []),
              ].map((item) => {
                const Icon = item.icon;
                const active = currentPage === item.page;
                return (
                  <button
                    key={item.page}
                    type="button"
                    onClick={() => handlePageSelect(item.page)}
                    className={`min-h-[42px] px-3 py-2 rounded-lg border text-left text-xs font-medium flex items-center gap-2 cursor-pointer ${
                      active
                        ? 'bg-[#087F5B]/10 dark:bg-emerald-500/15 border-[#087F5B] dark:border-emerald-400/50 text-[#066346] dark:text-emerald-300 font-semibold'
                        : 'bg-slate-50 dark:bg-[#0F172A] border-slate-200 dark:border-slate-800 text-[#0F172A] dark:text-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateSection('how-it-works');
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {landingNav.howItWorks}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateSection('contact');
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {landingNav.contact}
              </button>
              <PWAInstallButton language={language} compact />
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    onChangeLanguage(opt.code);
                    setMobileMenuOpen(false);
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    language === opt.code
                      ? 'bg-[#087F5B] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-[#0F172A] dark:text-slate-200'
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
