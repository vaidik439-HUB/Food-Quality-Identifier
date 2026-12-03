import React from 'react';
import type { User } from 'firebase/auth';
import { ExternalLink, Leaf } from 'lucide-react';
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
  onNavigateSection,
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
    <footer className="bg-white dark:bg-[#111C17] border-t border-[#DCE7E0] dark:border-[#22352C] mt-auto pb-16 lg:pb-6">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-9 space-y-7">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
          <div className="space-y-3 max-w-md">
            <div className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#18201B] dark:text-[#F2F7F4]">
              <span className="w-7 h-7 rounded-xl bg-[#059669] flex items-center justify-center text-white shrink-0">
                <Leaf className="w-4 h-4 text-[#FEF3C7]" />
              </span>
              <span>{t.appName}</span>
            </div>
            <p className="text-xs text-[#526056] dark:text-[#9EB3A6] leading-relaxed">
              {lf.brandDescription}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <a
                href="https://foscos.fssai.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#047857] dark:text-[#34D399] hover:underline"
              >
                <span>FSSAI FoSCoS Portal</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <span aria-hidden="true" className="text-[#9EB3A6]">·</span>
              <a
                href="https://github.com/vaidik439-HUB/Food-Quality-Identifier"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#526056] dark:text-[#9EB3A6] hover:text-[#047857] dark:hover:text-[#34D399] hover:underline"
              >
                <span>GitHub Project</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs">
            <div className="space-y-2.5">
              <p className="font-semibold text-[#18201B] dark:text-[#F2F7F4]">Explore &amp; Screen</p>
              <ul className="space-y-1.5 text-[#526056] dark:text-[#9EB3A6]">
                <li><button type="button" onClick={() => go('scanner')} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">{routes.scanner}</button></li>
                <li><button type="button" onClick={() => go('explore')} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">Explore Foods</button></li>
                <li><button type="button" onClick={() => go('ingredients')} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">{routes.ingredients}</button></li>
                <li><button type="button" onClick={() => go('research')} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">{routes.research}</button></li>
                <li><button type="button" onClick={() => onNavigateSection('how-it-works')} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">How It Works</button></li>
              </ul>
            </div>
            <div className="space-y-2.5">
              <p className="font-semibold text-[#18201B] dark:text-[#F2F7F4]">Workspace &amp; Account</p>
              <ul className="space-y-1.5 text-[#526056] dark:text-[#9EB3A6]">
                <li><button type="button" onClick={() => go('dashboard')} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">Dashboard</button></li>
                <li><button type="button" onClick={() => go('inventory')} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">{routes.inventory}</button></li>
                <li><button type="button" onClick={() => go('insights')} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">{routes.insights}</button></li>
                <li><button type="button" onClick={() => go('history')} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">{routes.history}</button></li>
                <li><button type="button" onClick={() => go('profile')} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">Profile &amp; Settings</button></li>
              </ul>
            </div>
            <div className="space-y-2.5 col-span-2 sm:col-span-1">
              <p className="font-semibold text-[#18201B] dark:text-[#F2F7F4]">About &amp; Governance</p>
              <ul className="space-y-1.5 text-[#526056] dark:text-[#9EB3A6]">
                <li><button type="button" onClick={() => go('about')} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">About Us</button></li>
                <li><button type="button" onClick={onOpenGuides} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">{f.guidesLink}</button></li>
                {onOpenMethodology && (
                  <li><button type="button" onClick={onOpenMethodology} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">Methodology &amp; Sources</button></li>
                )}
                <li><button type="button" onClick={() => (onNavigatePage ? go('privacy') : onOpenPrivacy())} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">{f.privacyLink}</button></li>
                <li><button type="button" onClick={() => (onNavigatePage ? go('terms') : onOpenTerms())} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">{f.termsLink}</button></li>
                <li><button type="button" onClick={onOpenCookieSettings} className="hover:text-[#059669] dark:hover:text-[#34D399] cursor-pointer">{f.cookiesLink}</button></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E7F0EA] dark:border-[#192921] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#526056] dark:text-[#9EB3A6]">
          <p>© {new Date().getFullYear()} {lf.copyright}</p>
          <span>Visual food screening is educational and does not replace NABL or FSSAI laboratory testing.</span>
        </div>
      </div>
    </footer>
  );
};
