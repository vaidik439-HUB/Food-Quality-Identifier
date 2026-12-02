import React from 'react';
import { X, ShieldCheck, FileText } from 'lucide-react';
import type { SupportedLanguage } from '../i18n/translations';
import { EXTRA_STRINGS } from '../i18n/extraStrings';

interface LegalModalProps {
  docType: 'privacy' | 'terms' | null;
  language: SupportedLanguage;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ docType, language, onClose }) => {
  if (!docType) return null;

  const s = EXTRA_STRINGS[language].legal;
  const isPrivacy = docType === 'privacy';
  const title = isPrivacy ? s.privacyTitle : s.termsTitle;
  const updated = isPrivacy ? s.privacyUpdated : s.termsUpdated;
  const points = isPrivacy ? s.privacyPoints : s.termsPoints;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 bg-[#0B110E]/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="fqi-card rounded-2xl max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E3E6DF] dark:border-[#26352D] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {isPrivacy ? (
              <ShieldCheck className="w-5 h-5 text-[#15803D] dark:text-[#34D399] shrink-0" />
            ) : (
              <FileText className="w-5 h-5 text-[#12382A] dark:text-[#34D399] shrink-0" />
            )}
            <div className="min-w-0">
              <h2 id="legal-modal-title" className="font-serif text-lg sm:text-xl font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] truncate">
                {title}
              </h2>
              <p className="text-xs text-[#565E59] dark:text-[#9CA8A1]">{updated}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={s.closeBtn}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-[#565E59] dark:text-[#9CA8A1] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {points.map((pt) => (
            <div key={pt.heading} className="space-y-1">
              <h3 className="text-sm font-bold text-[#1B1E1C] dark:text-[#F2F5F2]">{pt.heading}</h3>
              <p className="text-xs sm:text-sm text-[#565E59] dark:text-[#9CA8A1] leading-relaxed">{pt.body}</p>
            </div>
          ))}
        </div>

        <div className="px-5 py-3.5 border-t border-[#E3E6DF] dark:border-[#26352D] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] dark:hover:bg-[#166534] text-white text-xs font-semibold cursor-pointer"
          >
            {s.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
