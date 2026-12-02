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
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#12382A] dark:text-[#34D399]">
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
            ? 'min-h-[40px] px-3 py-1.5 rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-[#12382A] dark:text-[#34D399] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12382A]'
            : 'min-h-[44px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] dark:hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12382A]'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{copy.installBtn}</span>
      </button>

      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0B110E]/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={copy.guideTitle}
        >
          <div className="fqi-card w-full max-w-md rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E3E6DF] dark:border-[#26352D]">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-[#15803D] dark:text-[#34D399]" />
                <h2 className="font-serif text-base font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">
                  {copy.guideTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                aria-label="Close"
                className="min-h-[36px] min-w-[36px] rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] flex items-center justify-center text-[#565E59] dark:text-[#9CA8A1] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-[#565E59] dark:text-[#9CA8A1]">
              {isIos ? (
                <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620]/70 border border-[#E3E6DF] dark:border-[#26352D] p-3.5 space-y-2">
                  <p className="font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] inline-flex items-center gap-1.5">
                    <Share className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" />
                    <span>{copy.iosStepsTitle}</span>
                  </p>
                  <p>{copy.iosStepsBody}</p>
                </div>
              ) : (
                <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620]/70 border border-[#E3E6DF] dark:border-[#26352D] p-3.5 space-y-2">
                  <p className="font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">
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
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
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
