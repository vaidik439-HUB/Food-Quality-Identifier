import React from 'react';
import { Archive, FlaskConical, Home, LayoutDashboard, ScanLine } from 'lucide-react';
import type { AppPage } from '../types/bioveritas';
import { APP20_STRINGS } from '../i18n/app20Strings';
import type { SupportedLanguage } from '../i18n/translations';

interface MobileBottomNavProps {
  currentPage: AppPage;
  onNavigatePage: (page: AppPage) => void;
  language: SupportedLanguage;
  unreadSupportCount?: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentPage,
  onNavigatePage,
  language,
  unreadSupportCount = 0,
}) => {
  const routes = APP20_STRINGS[language].routes;

  const mobileRoutes: Array<{
    page: AppPage;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    activeMatch?: AppPage[];
    badge?: number;
  }> = [
    { page: 'landing', label: routes.home, icon: Home },
    { page: 'scanner', label: routes.scanner, icon: ScanLine, activeMatch: ['scanner', 'results'] },
    { page: 'ingredients', label: routes.ingredients, icon: FlaskConical },
    { page: 'inventory', label: routes.inventory, icon: Archive, activeMatch: ['inventory', 'calendar'] },
    {
      page: 'dashboard',
      label: routes.dashboard,
      icon: LayoutDashboard,
      badge: unreadSupportCount > 0 ? unreadSupportCount : undefined,
    },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bv-obsidian-dock grid grid-cols-5 items-center px-1"
      aria-label="Mobile Navigation"
    >
      {mobileRoutes.map((item) => {
        const Icon = item.icon;
        const isActive = item.activeMatch
          ? item.activeMatch.includes(currentPage)
          : currentPage === item.page;
        return (
          <button
            key={item.page}
            type="button"
            onClick={() => onNavigatePage(item.page)}
            aria-current={isActive ? 'page' : undefined}
            className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer px-1 ${
              isActive
                ? 'text-[#087F5B] dark:text-emerald-400 font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            <div className="relative">
              <Icon className="w-4 h-4 shrink-0" />
              {item.badge !== undefined && (
                <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-sm bg-[#087F5B] text-white font-mono text-[9px] font-bold tabular-nums inline-flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </div>
            <span className="text-[10px] leading-none whitespace-nowrap truncate max-w-full">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
