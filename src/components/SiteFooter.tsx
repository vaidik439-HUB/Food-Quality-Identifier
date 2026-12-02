import React from 'react';
import type { User } from 'firebase/auth';
import { Leaf } from 'lucide-react';
import { TRANSLATIONS, type SupportedLanguage } from '../i18n/translations';
import { EXTRA_STRINGS } from '../i18n/extraStrings';
import { LANDING_STRINGS } from '../i18n/landingStrings';
import { APP20_STRINGS } from '../i18n/app20Strings';
import type { AppPage } from '../types/bioveritas';
import type { LocalGuestProfile } from '../utils/localAuth';

interface SiteFooterProps {
  language: SupportedLanguage;
  user: User | null;
  guestProfile?: LocalGuestProfile | null;
  onRequireSignIn: () => void;
  onGuestSignIn?: () => void;
  onOpenGuides: () => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
  onOpenCookieSettings: () => void;
  onOpenMethodology?: () => void;
  onNavigateSection: (sectionId: string) => void;
  onNavigatePage?: (page: AppPage) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  language,
  onOpenGuides,
  onOpenPrivacy,
  onOpenTerms,
  onOpenCookieSettings,
  onOpenMethodology,
  onNavigatePage,
}) => {
  const t = TRANSLATIONS[language];
  const f = EXTRA_STRINGS[language].footer;
  const lf = LANDING_STRINGS[language].footer;
  const routes = APP20_STRINGS[language].routes;

  const go = (page: AppPage) => {
    onNavigatePage?.(page);
  };

  return (
    <footer className="bg-white dark:bg-[#121B16] border-t border-[#DCE2D8] dark:border-[#26352D] mt-auto pb-16 lg:pb-6">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-2 max-w-md">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2]">
              <span className="w-6 h-6 rounded-[7px] bg-[#14532D] flex items-center justify-center text-white shrink-0">
                <Leaf className="w-3.5 h-3.5 text-[#A7F3D0]" />
              </span>
              <span>{t.appName}</span>
            </div>
            <p className="text-xs text-[#526056] dark:text-[#9CAE9E] leading-relaxed">
              {lf.brandDescription}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs">
            <div className="space-y-2">
              <p className="font-semibold text-[#18201B] dark:text-[#F2F5F2]">Platform</p>
              <ul className="space-y-1.5 text-[#526056] dark:text-[#9CAE9E]">
                <li><button type="button" onClick={() => go('scanner')} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">{routes.scanner}</button></li>
                <li><button type="button" onClick={() => go('ingredients')} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">{routes.ingredients}</button></li>
                <li><button type="button" onClick={() => go('research')} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">{routes.research}</button></li>
                <li><button type="button" onClick={() => go('inventory')} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">{routes.inventory}</button></li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-[#18201B] dark:text-[#F2F5F2]">Data & Account</p>
              <ul className="space-y-1.5 text-[#526056] dark:text-[#9CAE9E]">
                <li><button type="button" onClick={() => go('insights')} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">{routes.insights}</button></li>
                <li><button type="button" onClick={() => go('history')} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">{routes.history}</button></li>
                <li><button type="button" onClick={() => go('profile')} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">Profile</button></li>
                <li><button type="button" onClick={() => go('settings')} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">{routes.settings}</button></li>
              </ul>
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <p className="font-semibold text-[#18201B] dark:text-[#F2F5F2]">Governance</p>
              <ul className="space-y-1.5 text-[#526056] dark:text-[#9CAE9E]">
                <li><button type="button" onClick={onOpenGuides} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">{f.guidesLink}</button></li>
                {onOpenMethodology && (
                  <li><button type="button" onClick={onOpenMethodology} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">Methodology &amp; Sources</button></li>
                )}
                <li><button type="button" onClick={() => (onNavigatePage ? go('privacy') : onOpenPrivacy())} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">{f.privacyLink}</button></li>
                <li><button type="button" onClick={() => (onNavigatePage ? go('terms') : onOpenTerms())} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">{f.termsLink}</button></li>
                <li><button type="button" onClick={onOpenCookieSettings} className="hover:text-[#14532D] dark:hover:text-[#34D399] cursor-pointer">{f.cookiesLink}</button></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E8EDE5] dark:border-[#1C2922] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#526056] dark:text-[#9CAE9E]">
          <p>© {new Date().getFullYear()} {lf.copyright}</p>
          <span>Visual food screening is educational and does not replace laboratory testing.</span>
        </div>
      </div>
    </footer>
  );
};
