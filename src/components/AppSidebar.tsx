import React from 'react';
import type { User } from 'firebase/auth';
import {
  Archive,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  Compass,
  FlaskConical,
  History,
  Home,
  Info,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  MessageSquare,
  Microscope,
  PanelLeftClose,
  ScanLine,
  Settings,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import type { AppPage } from '../types/bioveritas';
import { APP20_STRINGS } from '../i18n/app20Strings';
import { TRANSLATIONS, type SupportedLanguage } from '../i18n/translations';
import type { LocalGuestProfile } from '../utils/localAuth';
import { PWAInstallButton } from './PWAInstallButton';

interface AppSidebarProps {
  currentPage: AppPage;
  onNavigatePage: (page: AppPage) => void;
  user: User | null;
  guestProfile?: LocalGuestProfile | null;
  isAdmin?: boolean;
  unreadNotificationCount?: number;
  language: SupportedLanguage;
  onSignOut: () => void;
  isOpen?: boolean;
  onToggleOpen?: () => void;
}

interface SidebarNavItem {
  page: AppPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPages?: AppPage[];
  badge?: number;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  currentPage,
  onNavigatePage,
  user,
  guestProfile = null,
  isAdmin = false,
  unreadNotificationCount = 0,
  language,
  onSignOut,
  isOpen = true,
  onToggleOpen,
}) => {
  const routes = APP20_STRINGS[language].routes;
  const t = TRANSLATIONS[language];
  const isSignedIn = Boolean(user || guestProfile);

  const coreGroup: SidebarNavItem[] = [
    { page: 'landing', label: routes.home, icon: Home, matchPages: ['landing'] },
    { page: 'scanner', label: routes.scanner, icon: ScanLine, matchPages: ['scanner', 'results'] },
    { page: 'explore', label: 'Explore Foods', icon: Compass },
    { page: 'ingredients', label: routes.ingredients, icon: FlaskConical },
    { page: 'research', label: routes.research, icon: Microscope },
    { page: 'about', label: 'About Us', icon: Info },
  ];

  const kitchenGroup: SidebarNavItem[] = [
    { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { page: 'inventory', label: routes.inventory, icon: Archive, matchPages: ['inventory'] },
    { page: 'calendar', label: routes.calendar, icon: Calendar },
    { page: 'insights', label: routes.insights, icon: BarChart3 },
    { page: 'history', label: routes.history, icon: History },
    { page: 'storage-guide', label: routes.storageGuide, icon: BookOpen },
    { page: 'assistant', label: routes.assistant, icon: MessageSquare },
    {
      page: 'notifications',
      label: routes.notifications,
      icon: Bell,
      badge: unreadNotificationCount > 0 ? unreadNotificationCount : undefined,
    },
  ];

  const accountGroup: SidebarNavItem[] = [
    { page: 'profile', label: 'Profile', icon: UserIcon },
    { page: 'settings', label: routes.settings, icon: Settings },
    ...(isAdmin ? [{ page: 'admin' as AppPage, label: routes.admin, icon: ShieldCheck }] : []),
  ];

  const renderGroup = (title: string, items: SidebarNavItem[]) => (
    <div className="space-y-1">
      <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#526056] dark:text-[#9EB3A6]">
        {title}
      </p>
      <div className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.matchPages
            ? item.matchPages.includes(currentPage)
            : currentPage === item.page;
          return (
            <button
              key={item.page}
              type="button"
              onClick={() => onNavigatePage(item.page)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full min-h-[38px] px-3 py-2 rounded-xl text-[13px] flex items-center justify-between gap-2.5 transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#ECFDF5] dark:bg-[#10B981]/15 text-[#047857] dark:text-[#34D399] font-semibold'
                  : 'text-[#526056] dark:text-[#9EB3A6] hover:bg-[#ECFDF5]/60 dark:hover:bg-[#16261E] hover:text-[#18201B] dark:hover:text-[#F2F7F4] font-medium'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span className="font-mono text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-md bg-[#FEF3C7] dark:bg-[#F59E0B]/20 text-[#B45309] dark:text-[#FBBF24]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const accountLabel = user
    ? user.displayName || user.email?.split('@')[0] || 'Account'
    : guestProfile
      ? 'Guest Session'
      : 'Sign In';

  return (
    <aside
      aria-label="Workspace Sidebar"
      aria-hidden={!isOpen}
      className={`hidden lg:flex lg:flex-col lg:w-[252px] lg:fixed lg:inset-y-0 lg:left-0 z-30 fqi-sidebar transition-transform duration-200 ease-out ${
        isOpen ? 'lg:translate-x-0' : 'lg:-translate-x-full lg:pointer-events-none'
      }`}
    >
      <div className="h-14 px-4 border-b border-[#DCE7E0] dark:border-[#22352C] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigatePage('landing')}
          className="inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-[#18201B] dark:text-[#F2F7F4] whitespace-nowrap min-w-0 cursor-pointer"
        >
          <span className="w-7 h-7 rounded-xl bg-[#059669] flex items-center justify-center text-white shrink-0 shadow-xs">
            <Leaf className="w-4 h-4 text-[#FEF3C7]" />
          </span>
          <span className="truncate">{t.appName}</span>
        </button>

        {onToggleOpen && (
          <button
            type="button"
            onClick={onToggleOpen}
            aria-label="Close sidebar"
            title="Close sidebar"
            className="min-h-[34px] min-w-[34px] rounded-xl border border-transparent hover:border-[#DCE7E0] dark:hover:border-[#22352C] hover:bg-[#ECFDF5] dark:hover:bg-[#16261E] text-[#526056] dark:text-[#9EB3A6] hover:text-[#047857] dark:hover:text-[#34D399] inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {renderGroup('Explore & Screen', coreGroup)}
        {renderGroup('Workspace & Kitchen', kitchenGroup)}
        {renderGroup('Account', accountGroup)}
      </nav>

      <div className="p-3 border-t border-[#DCE7E0] dark:border-[#22352C] space-y-2">
        <PWAInstallButton language={language} compact />

        {isSignedIn ? (
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#ECFDF5] dark:bg-[#16261E] border border-[#D1FAE5] dark:border-[#22352C]">
            <button
              type="button"
              onClick={() => onNavigatePage('profile')}
              className="min-w-0 flex items-center gap-2 text-left cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-[#059669] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                {accountLabel.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#18201B] dark:text-[#F2F7F4] truncate">
                  {accountLabel}
                </p>
                <p className="text-[11px] text-[#526056] dark:text-[#9EB3A6] truncate">
                  {user?.emailVerified ? 'Verified sync' : guestProfile ? 'Local mode' : 'Unverified'}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              title={t.auth.signOutTitle}
              aria-label={t.auth.signOutTitle}
              className="p-1.5 rounded-lg text-[#526056] dark:text-[#9EB3A6] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onNavigatePage('login')}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>{t.auth.signIn}</span>
          </button>
        )}
      </div>
    </aside>
  );
};
