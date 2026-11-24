import React from 'react';
import { ScanLine, Activity, Archive, BarChart3, MessageSquare, ShieldCheck } from 'lucide-react';
import type { AppTab } from '../types/bioveritas';
import { TRANSLATIONS, type SupportedLanguage } from '../i18n/translations';
import { ADMIN_STRINGS } from '../i18n/adminStrings';

interface MobileBottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  language: SupportedLanguage;
  isAdmin?: boolean;
  unreadSupportCount?: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  language,
  isAdmin = false,
  unreadSupportCount = 0,
}) => {
  const t = TRANSLATIONS[language];
  const adminLabel = ADMIN_STRINGS[language].navAdminLabel;

  const mobileTabs: {
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'scanner', label: t.nav.scanner, icon: ScanLine },
    { id: 'diagnostics', label: t.nav.diagnostics, icon: Activity },
    { id: 'pantry', label: t.nav.pantry, icon: Archive },
    { id: 'insights', label: t.nav.insights, icon: BarChart3 },
    {
      id: 'assistant',
      label: t.nav.assistant,
      icon: MessageSquare,
      badge: unreadSupportCount > 0 ? unreadSupportCount : undefined,
    },
    ...(isAdmin ? [{ id: 'admin' as AppTab, label: adminLabel, icon: ShieldCheck }] : []),
  ];

  return (
    <nav
      className={`md:hidden fixed bottom-2.5 left-3 right-3 z-40 h-16 rounded-2xl bv-obsidian-dock grid ${
        isAdmin ? 'grid-cols-6' : 'grid-cols-5'
      } items-center px-1.5`}
      aria-label="Mobile Navigation"
    >
      {mobileTabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            className={`relative min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer px-1 ${
              isActive
                ? 'text-emerald-300 bg-emerald-500/15 font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <div className="relative">
              <Icon className="w-5 h-5 shrink-0" />
              {tab.badge !== undefined && (
                <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-0.5 rounded-full bg-emerald-400 text-[#090D16] font-mono text-[9px] font-bold inline-flex items-center justify-center">
                  {tab.badge}
                </span>
              )}
            </div>
            <span className="text-[10px] leading-tight whitespace-nowrap truncate max-w-full">
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
