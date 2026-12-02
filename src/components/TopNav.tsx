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
  Home,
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

const PAGE_TITLES: Record<AppPage, string> = {
  landing: 'Food Intelligence Overview',
  dashboard: 'Food Intelligence Overview',
  scanner: 'Food Quality Scanner',
  results: 'Inspection Results',
  ingredients: 'Ingredient & Additive Lab',
  research: 'Food Safety Research Centre',
  inventory: 'Smart Pantry',
  calendar: 'Expiry Calendar',
  insights: 'Food Analytics',
  history: 'Scan History',
  'storage-guide': 'Cold-Chain Storage Guide',
  assistant: 'Food Safety Assistant',
  notifications: 'Notification Centre',
  profile: 'Account Profile',
  settings: 'Preferences & Privacy',
  admin: 'Administration Console',
  login: 'Sign In',
  register: 'Create Account',
  'forgot-password': 'Reset Password',
  'verify-email': 'Verify Email',
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  'not-found': 'Page Not Found',
};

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

  const pageTitle = PAGE_TITLES[currentPage] || t.appName;

  return (
    <header className="sticky top-0 z-20 bv-sticky-header">
      <div className="h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label="Open menu"
            className="lg:hidden min-h-[40px] min-w-[40px] rounded-[10px] border border-[#DCE2D8] dark:border-[#26352D] bg-white dark:bg-[#121B16] text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center justify-center cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => handlePageSelect('landing')}
            className="lg:hidden inline-flex items-center gap-2 text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-6 h-6 rounded-[7px] bg-[#14532D] flex items-center justify-center text-white">
              <Leaf className="w-3.5 h-3.5 text-[#A7F3D0]" />
            </span>
            <span>{t.appName}</span>
          </button>

          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-expanded={sidebarOpen}
              aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
              title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
              className="hidden lg:inline-flex min-h-[38px] min-w-[38px] rounded-[10px] border border-[#DCE2D8] dark:border-[#26352D] bg-white dark:bg-[#121B16] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-[#18201B] dark:text-[#F2F5F2] items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
              ) : (
                <PanelLeftOpen className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
              )}
            </button>
          )}

          <span className="hidden lg:block text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2] truncate">
            {pageTitle}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handlePageSelect('notifications')}
            aria-label={`${routes.notifications} (${unreadNotificationCount})`}
            className={`relative min-h-[38px] min-w-[38px] px-2 rounded-[10px] border inline-flex items-center justify-center transition-colors cursor-pointer ${
              currentPage === 'notifications'
                ? 'bg-[#14532D] text-white border-[#14532D]'
                : 'bg-white dark:bg-[#121B16] border-[#DCE2D8] dark:border-[#26352D] text-[#18201B] dark:text-[#F2F5F2] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620]'
            }`}
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-[5px] bg-[#B91C1C] text-white font-mono text-[10px] font-semibold tabular-nums inline-flex items-center justify-center">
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
              className="min-h-[38px] px-2.5 py-1.5 rounded-[10px] bg-white dark:bg-[#121B16] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] border border-[#DCE2D8] dark:border-[#26352D] text-xs font-medium text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#14532D] dark:text-[#34D399]" />
              <span>{currentLangMeta.nativeLabel}</span>
            </button>

            <AnimatePresence>
              {langMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                  className="absolute right-0 top-11 w-44 rounded-[12px] bg-white dark:bg-[#121B16] border border-[#DCE2D8] dark:border-[#26352D] shadow-md p-1 z-50"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        onChangeLanguage(opt.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full min-h-[36px] px-3 py-1.5 rounded-[8px] text-left text-xs font-medium transition-colors cursor-pointer ${
                        language === opt.code
                          ? 'bg-[#14532D] text-white'
                          : 'text-[#18201B] dark:text-[#F2F5F2] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620]'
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
            className="min-h-[38px] min-w-[38px] px-2 rounded-[10px] bg-white dark:bg-[#121B16] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] border border-[#DCE2D8] dark:border-[#26352D] text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center justify-center cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#A7F3D0]" />
            ) : (
              <Moon className="w-4 h-4 text-[#14532D]" />
            )}
          </button>

          {currentPage !== 'scanner' && (
            <button
              type="button"
              onClick={() => handlePageSelect('scanner')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] bg-[#14532D] hover:bg-[#0F3F22] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ScanLine className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Scan Food</span>
              <span className="sm:hidden">Scan</span>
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
            className="lg:hidden border-t border-[#DCE2D8] dark:border-[#26352D] bg-[#FFFFFF] dark:bg-[#121B16] px-4 py-4 space-y-4 max-h-[82vh] overflow-y-auto"
          >
            <nav className="grid grid-cols-2 gap-2" aria-label="Mobile Drawer Navigation">
              {[
                { page: 'landing' as AppPage, label: routes.home, icon: Home },
                { page: 'scanner' as AppPage, label: routes.scanner, icon: ScanLine },
                { page: 'ingredients' as AppPage, label: routes.ingredients, icon: FlaskConical },
                { page: 'research' as AppPage, label: routes.research, icon: Microscope },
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
                    className={`min-h-[44px] px-3 py-2 rounded-[10px] border text-left text-xs font-medium flex items-center gap-2 cursor-pointer ${
                      active
                        ? 'bg-[#E8F3EC] dark:bg-[#34D399]/15 border-[#14532D] dark:border-[#34D399]/50 text-[#14532D] dark:text-[#34D399] font-semibold'
                        : 'bg-[#F7F8F5] dark:bg-[#0B110E] border-[#DCE2D8] dark:border-[#26352D] text-[#18201B] dark:text-[#F2F5F2]'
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
                className="w-full min-h-[44px] px-4 py-2 rounded-[10px] bg-[#14532D] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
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
