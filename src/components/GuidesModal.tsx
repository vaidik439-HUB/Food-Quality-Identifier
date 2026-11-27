import React, { useEffect } from 'react';
import { X, BookOpen, Volume2, Square, Loader2 } from 'lucide-react';
import { TRANSLATIONS, type SupportedLanguage } from '../i18n/translations';
import { EXTRA_STRINGS } from '../i18n/extraStrings';
import { useSpeechPlayer } from '../utils/voice';
import { ProduceImage } from './ProduceImage';

interface GuidesModalProps {
  open: boolean;
  language: SupportedLanguage;
  onClose: () => void;
}

export const GuidesModal: React.FC<GuidesModalProps> = ({ open, language, onClose }) => {
  const t = TRANSLATIONS[language];
  const g = EXTRA_STRINGS[language].guides;
  const legal = EXTRA_STRINGS[language].legal;
  const { speakingKey, loadingKey, speak, stop } = useSpeechPlayer();

  useEffect(() => {
    if (!open) stop();
  }, [open, stop]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guides-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0D1422] border border-slate-200 dark:border-emerald-500/25 rounded-2xl shadow-xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-[#087F5B] dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h2 id="guides-modal-title" className="text-base sm:text-lg font-bold text-[#1E293B] dark:text-slate-100">
                {g.sectionTitle}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">{g.sectionSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={legal.closeBtn}
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {g.cards.map((card, idx) => {
              const speechKey = `guide-${idx}`;
              const isSpeaking = speakingKey === speechKey;
              const isLoading = loadingKey === speechKey;
              const speechText = `${card.title}. ${card.summary} ${card.steps.join(' ')}`;

              return (
                <article
                  key={card.title}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/70 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <ProduceImage
                        src={card.imageUrl}
                        alt={card.alt}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{g.readTimeLabel}</span>
                        <span className="font-semibold text-[#066346] dark:text-emerald-400">{card.metric}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#1E293B] dark:text-slate-100 leading-snug">
                        {card.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{card.summary}</p>
                      <ol className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-decimal list-inside pt-1">
                        {card.steps.map((step, sIdx) => (
                          <li key={sIdx} className="leading-snug">
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => void speak(speechText, language, speechKey)}
                      className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isSpeaking
                          ? 'bg-[#1E293B] text-white dark:bg-emerald-600'
                          : 'bg-[#087F5B]/10 hover:bg-[#087F5B]/20 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-[#066346] dark:text-emerald-300'
                      }`}
                    >
                      {isLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isSpeaking ? (
                        <Square className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isSpeaking ? t.scanner.stopVoice : t.scanner.listenResult}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-[#1E293B] dark:text-slate-100">{g.storiesHeading}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {g.stories.map((story) => (
                <div
                  key={story.person}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 space-y-2"
                >
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    &ldquo;{story.quote}&rdquo;
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <span className="font-semibold text-[#1E293B] dark:text-slate-100">{story.person}</span>
                    <span className="text-[#066346] dark:text-emerald-400 font-semibold">{story.outcome}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
