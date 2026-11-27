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
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0D1422] border border-slate-200 dark:border-emerald-500/25 rounded-2xl shadow-xl max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {isPrivacy ? (
              <ShieldCheck className="w-5 h-5 text-[#087F5B] dark:text-emerald-400 shrink-0" />
            ) : (
              <FileText className="w-5 h-5 text-[#2563EB] dark:text-blue-400 shrink-0" />
            )}
            <div className="min-w-0">
              <h2 id="legal-modal-title" className="text-base sm:text-lg font-bold text-[#1E293B] dark:text-slate-100 truncate">
                {title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{updated}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={s.closeBtn}
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {points.map((pt) => (
            <div key={pt.heading} className="space-y-1">
              <h3 className="text-sm font-bold text-[#1E293B] dark:text-slate-100">{pt.heading}</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{pt.body}</p>
            </div>
          ))}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs font-semibold cursor-pointer"
          >
            {s.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
