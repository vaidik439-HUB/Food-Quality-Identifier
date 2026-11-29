import React, { useState } from 'react';
import { Download, CheckCircle2, Smartphone, Share, X } from 'lucide-react';
import { usePwaInstallState } from '../utils/pwa';
import type { SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';

interface PWAInstallButtonProps {
  language: SupportedLanguage;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  compact = false,
}) => {
  const { installed, canPrompt, isIos, promptInstall } = usePwaInstallState();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const copy = APP20_STRINGS[language].pwa;

  if (installed) {
    if (compact) return null;
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#066346] dark:text-emerald-300">
        <CheckCircle2 className="w-4 h-4" />
        <span>{copy.installedLabel}</span>
      </span>
    );
  }

  const handleClick = async () => {
    if (canPrompt) {
      await promptInstall();
      return;
    }
    setIosGuideOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={
          compact
            ? 'min-h-[40px] px-3 py-1.5 rounded-xl bg-[#087F5B]/10 dark:bg-emerald-500/15 hover:bg-[#087F5B]/20 text-[#066346] dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]'
            : 'min-h-[44px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{copy.installBtn}</span>
      </button>

      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#05080F]/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={copy.guideTitle}
        >
          <div className="bv-card w-full max-w-md rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-[#087F5B] dark:text-emerald-400" />
                <h2 className="text-base font-bold text-[#1E293B] dark:text-slate-100">
                  {copy.guideTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                aria-label="Close"
                className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {isIos ? (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
                  <p className="font-semibold text-[#1E293B] dark:text-slate-100 inline-flex items-center gap-1.5">
                    <Share className="w-4 h-4 text-[#087F5B] dark:text-emerald-400" />
                    <span>{copy.iosStepsTitle}</span>
                  </p>
                  <p>{copy.iosStepsBody}</p>
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
                  <p className="font-semibold text-[#1E293B] dark:text-slate-100">
                    {copy.androidStepsTitle}
                  </p>
                  <p>{copy.androidStepsBody}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#087F5B] text-white text-xs font-semibold cursor-pointer"
              >
                {copy.closeBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
