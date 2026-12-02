import React from 'react';
import { Archive, FlaskConical, History, Home, ScanLine } from 'lucide-react';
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
}) => {
  const routes = APP20_STRINGS[language].routes;

  const mobileRoutes: Array<{
    page: AppPage;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    activeMatch?: AppPage[];
  }> = [
    { page: 'landing', label: routes.home, icon: Home, activeMatch: ['landing', 'dashboard'] },
    { page: 'scanner', label: 'Scan', icon: ScanLine, activeMatch: ['scanner', 'results'] },
    { page: 'ingredients', label: 'Lab', icon: FlaskConical },
    { page: 'inventory', label: 'Pantry', icon: Archive, activeMatch: ['inventory', 'calendar'] },
    { page: 'history', label: 'History', icon: History },
  ];

  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bv-obsidian-dock grid grid-cols-5 items-center px-1"
      aria-label="Mobile Bottom Navigation"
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
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer px-1 ${
              isActive
                ? 'text-[#14532D] dark:text-[#34D399] font-semibold'
                : 'text-[#526056] dark:text-[#9CAE9E] hover:text-[#18201B] dark:hover:text-[#F2F5F2]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="text-[10px] leading-none whitespace-nowrap truncate max-w-full">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
