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
      className="fixed inset-0 z-50 bg-[#0B110E]/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="fqi-card rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E3E6DF] dark:border-[#26352D] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-[#15803D] dark:text-[#34D399] shrink-0" />
            <div className="min-w-0">
              <h2 id="guides-modal-title" className="font-serif text-lg sm:text-xl font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">
                {g.sectionTitle}
              </h2>
              <p className="text-xs text-[#565E59] dark:text-[#9CA8A1]">{g.sectionSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={legal.closeBtn}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-[#565E59] dark:text-[#9CA8A1] flex items-center justify-center cursor-pointer"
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
                  className="rounded-xl border border-[#E3E6DF] dark:border-[#26352D] bg-[#FAF8F4] dark:bg-[#1A2620]/70 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3] bg-[#EEF3EE] dark:bg-[#1A2620] overflow-hidden">
                      <ProduceImage
                        src={card.imageUrl}
                        alt={card.alt}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#565E59] dark:text-[#9CA8A1]">
                        <span>{g.readTimeLabel}</span>
                        <span className="font-semibold text-[#12382A] dark:text-[#34D399]">{card.metric}</span>
                      </div>
                      <h3 className="font-serif text-base font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] leading-snug">
                        {card.title}
                      </h3>
                      <p className="text-xs text-[#565E59] dark:text-[#9CA8A1] leading-relaxed">{card.summary}</p>
                      <ol className="space-y-1 text-xs text-[#1B1E1C] dark:text-[#E2E8E4] list-decimal list-inside pt-1">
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
                          ? 'bg-[#12382A] text-white dark:bg-[#15803D]'
                          : 'bg-[#EEF3EE] hover:bg-[#E3E6DF] dark:bg-[#1A2620] dark:hover:bg-[#26352D] text-[#12382A] dark:text-[#34D399]'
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

          <div className="pt-4 border-t border-[#E3E6DF] dark:border-[#26352D] space-y-3">
            <h3 className="font-serif text-base font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">{g.storiesHeading}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {g.stories.map((story) => (
                <div
                  key={story.person}
                  className="rounded-xl border border-[#E3E6DF] dark:border-[#26352D] bg-[#FAF8F4] dark:bg-[#1A2620]/70 p-4 space-y-2"
                >
                  <p className="text-xs sm:text-sm text-[#1B1E1C] dark:text-[#E2E8E4] leading-relaxed">
                    &ldquo;{story.quote}&rdquo;
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#565E59] dark:text-[#9CA8A1] pt-1">
                    <span className="font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">{story.person}</span>
                    <span className="text-[#12382A] dark:text-[#34D399] font-semibold">{story.outcome}</span>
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
