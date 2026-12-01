import React from 'react';
import { Lock, LogIn, Sparkles } from 'lucide-react';
import type { SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';

interface SignInGateCardProps {
  title: string;
  description: string;
  language: SupportedLanguage;
  onSignIn: () => void;
  onGuestSignIn?: () => void;
  compact?: boolean;
}

export const SignInGateCard: React.FC<SignInGateCardProps> = ({
  title,
  description,
  language,
  onSignIn,
  onGuestSignIn,
  compact = false,
}) => {
  const authBtnLabel = APP20_STRINGS[language].auth.signInBtn;
  const g = UPGRADE_STRINGS[language].guestAuth;

  return (
    <div
      className={`rounded-2xl border border-emerald-200/90 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/35 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-[#087F5B]/15 dark:bg-emerald-500/20 text-[#066346] dark:text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
          <Lock className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-bold text-[#1E293B] dark:text-slate-100">{title}</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">{description}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onSignIn}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>{authBtnLabel}</span>
        </button>

        {onGuestSignIn && (
          <button
            type="button"
            onClick={onGuestSignIn}
            title={g.guestSubtitle}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 dark:bg-slate-900/90 dark:hover:bg-slate-800 border border-amber-300 dark:border-amber-400/40 text-[#9A4600] dark:text-amber-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#EA7317] dark:text-amber-300" />
            <span>{g.continueAsGuest}</span>
          </button>
        )}
      </div>
    </div>
  );
};
