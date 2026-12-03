import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  Compass,
  FlaskConical,
  Globe,
  History,
  Home,
  Info,
  LayoutDashboard,
  Leaf,
  LogIn,
  Menu,
  MessageSquare,
  Microscope,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ScanLine,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { User } from 'firebase/auth';
import {
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  type SupportedLanguage,
} from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';
import type { AppPage } from '../types/bioveritas';
import type { LocalGuestProfile } from '../utils/localAuth';
import { EASE_OUT_EXPO } from '../utils/motionPresets';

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
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  user,
  guestProfile = null,
  isAdmin = false,
  currentPage,
  unreadNotificationCount = 0,
  onNavigatePage,
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  onNavigateSection,
  sidebarOpen = true,
  onToggleSidebar,
}) => {
  const t = TRANSLATIONS[language];
  const routes = APP20_STRINGS[language].routes;

  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const currentLangMeta =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) || LANGUAGE_OPTIONS[0];
  const isSignedIn = Boolean(user || guestProfile);

  const handlePageSelect = (page: AppPage) => {
    setMobileMenuOpen(false);
    onNavigatePage(page);
  };

  const handleHowItWorks = () => {
    setMobileMenuOpen(false);
    onNavigateSection('how-it-works');
  };

  const primaryNavLinks: Array<{
    key: string;
    label: string;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      key: 'landing',
      label: routes.home,
      active: currentPage === 'landing',
      onClick: () => handlePageSelect('landing'),
    },
    {
      key: 'scanner',
      label: 'Scan Food',
      active: currentPage === 'scanner' || currentPage === 'results',
      onClick: () => handlePageSelect('scanner'),
    },
    {
      key: 'explore',
      label: 'Explore Foods',
      active: currentPage === 'explore' || currentPage === 'ingredients',
      onClick: () => handlePageSelect('explore'),
    },
    {
      key: 'how-it-works',
      label: 'How It Works',
      active: false,
      onClick: handleHowItWorks,
    },
    {
      key: 'about',
      label: 'About Us',
      active: currentPage === 'about',
      onClick: () => handlePageSelect('about'),
    },
  ];

  return (
    <header className="sticky top-0 z-20 bv-sticky-header">
      <div className="h-14 px-3 sm:px-5 lg:px-7 flex items-center justify-between gap-3">
        {/* Left Zone: Mobile drawer + Desktop sidebar toggle + Brand mark */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label="Open menu"
            className="lg:hidden min-h-[40px] min-w-[40px] rounded-xl border border-[#DCE7E0] dark:border-[#22352C] bg-white dark:bg-[#111C17] text-[#18201B] dark:text-[#F2F7F4] inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-expanded={sidebarOpen}
              aria-label={sidebarOpen ? 'Close workspace sidebar' : 'Open workspace sidebar'}
              title={sidebarOpen ? 'Close workspace sidebar' : 'Open workspace sidebar'}
              className="hidden lg:inline-flex min-h-[38px] min-w-[38px] rounded-xl border border-[#DCE7E0] dark:border-[#22352C] bg-white dark:bg-[#111C17] hover:bg-[#ECFDF5] dark:hover:bg-[#16261E] text-[#047857] dark:text-[#34D399] items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => handlePageSelect('landing')}
            className={`inline-flex items-center gap-2 text-sm font-semibold text-[#18201B] dark:text-[#F2F7F4] whitespace-nowrap shrink-0 cursor-pointer ${
              sidebarOpen ? 'lg:hidden' : ''
            }`}
          >
            <span className="w-7 h-7 rounded-xl bg-[#059669] flex items-center justify-center text-white shadow-xs shrink-0">
              <Leaf className="w-3.5 h-3.5 text-[#FEF3C7]" />
            </span>
            <span className="hidden sm:inline">{t.appName}</span>
            <span className="sm:hidden">FQI</span>
          </button>
        </div>

        {/* Center Zone: Primary Consumer Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-1 min-w-0"
        >
          {primaryNavLinks.map((link) => (
            <button
              key={link.key}
              type="button"
              onClick={link.onClick}
              aria-current={link.active ? 'page' : undefined}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                link.active
                  ? 'bg-[#ECFDF5] dark:bg-[#10B981]/15 text-[#047857] dark:text-[#34D399] font-semibold'
                  : 'text-[#526056] dark:text-[#9EB3A6] hover:bg-[#ECFDF5]/70 dark:hover:bg-[#16261E] hover:text-[#18201B] dark:hover:text-[#F2F7F4]'
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Right Zone: Utilities + Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handlePageSelect('notifications')}
            aria-label={`${routes.notifications} (${unreadNotificationCount})`}
            className={`relative min-h-[38px] min-w-[38px] px-2 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer ${
              currentPage === 'notifications'
                ? 'bg-[#059669] text-white border-[#059669]'
                : 'bg-white dark:bg-[#111C17] border-[#DCE7E0] dark:border-[#22352C] text-[#18201B] dark:text-[#F2F7F4] hover:bg-[#ECFDF5] dark:hover:bg-[#16261E]'
            }`}
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#EA580C] text-white font-mono text-[10px] font-semibold tabular-nums inline-flex items-center justify-center">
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
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#111C17] hover:bg-[#ECFDF5] dark:hover:bg-[#16261E] border border-[#DCE7E0] dark:border-[#22352C] text-xs font-medium text-[#18201B] dark:text-[#F2F7F4] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
              <span>{currentLangMeta.nativeLabel}</span>
            </button>

            <AnimatePresence>
              {langMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                  className="absolute right-0 top-11 w-44 rounded-xl bg-white dark:bg-[#111C17] border border-[#DCE7E0] dark:border-[#22352C] shadow-lg p-1 z-50"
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
                          ? 'bg-[#059669] text-white'
                          : 'text-[#18201B] dark:text-[#F2F7F4] hover:bg-[#ECFDF5] dark:hover:bg-[#16261E]'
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
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[38px] min-w-[38px] px-2 rounded-xl bg-white dark:bg-[#111C17] hover:bg-[#ECFDF5] dark:hover:bg-[#16261E] border border-[#DCE7E0] dark:border-[#22352C] text-[#18201B] dark:text-[#F2F7F4] inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#FBBF24]" />
            ) : (
              <Moon className="w-4 h-4 text-[#047857]" />
            )}
          </button>

          {isSignedIn ? (
            <button
              type="button"
              onClick={() =>
                handlePageSelect(currentPage === 'dashboard' ? 'scanner' : 'dashboard')
              }
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-xs"
            >
              {currentPage === 'dashboard' ? (
                <>
                  <ScanLine className="w-3.5 h-3.5 text-[#FEF3C7]" />
                  <span>Scan Food</span>
                </>
              ) : (
                <>
                  <LayoutDashboard className="w-3.5 h-3.5 text-[#FEF3C7]" />
                  <span>Dashboard</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handlePageSelect('login')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FEF3C7]" />
              <span className="hidden sm:inline">Sign In / Get Started</span>
              <span className="sm:hidden">Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
            className="lg:hidden border-t border-[#DCE7E0] dark:border-[#22352C] bg-white dark:bg-[#111C17] px-4 py-4 space-y-4 max-h-[82vh] overflow-y-auto"
          >
            <nav className="grid grid-cols-2 gap-2" aria-label="Mobile Drawer Navigation">
              {[
                { page: 'landing' as AppPage, label: routes.home, icon: Home },
                { page: 'scanner' as AppPage, label: 'Scan Food', icon: ScanLine },
                { page: 'explore' as AppPage, label: 'Explore Foods', icon: Compass },
                { page: 'ingredients' as AppPage, label: routes.ingredients, icon: FlaskConical },
                { page: 'research' as AppPage, label: routes.research, icon: Microscope },
                { page: 'about' as AppPage, label: 'About Us', icon: Info },
                { page: 'dashboard' as AppPage, label: 'Dashboard', icon: LayoutDashboard },
                { page: 'inventory' as AppPage, label: routes.inventory, icon: Archive },
                { page: 'calendar' as AppPage, label: routes.calendar, icon: Calendar },
                { page: 'insights' as AppPage, label: routes.insights, icon: BarChart3 },
                { page: 'history' as AppPage, label: routes.history, icon: History },
                { page: 'storage-guide' as AppPage, label: routes.storageGuide, icon: BookOpen },
                { page: 'assistant' as AppPage, label: routes.assistant, icon: MessageSquare },
                { page: 'notifications' as AppPage, label: routes.notifications, icon: Bell },
                { page: 'profile' as AppPage, label: 'Profile', icon: UserIcon },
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
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-medium flex items-center gap-2 cursor-pointer ${
                      active
                        ? 'bg-[#ECFDF5] dark:bg-[#10B981]/15 border-[#059669] dark:border-[#34D399]/50 text-[#047857] dark:text-[#34D399] font-semibold'
                        : 'bg-[#FAF9F5] dark:bg-[#0B120F] border-[#DCE7E0] dark:border-[#22352C] text-[#18201B] dark:text-[#F2F7F4]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {!isSignedIn && (
              <button
                type="button"
                onClick={() => handlePageSelect('login')}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>{t.auth.signIn}</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
