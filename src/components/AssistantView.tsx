import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Send,
  Globe,
  Zap,
  MessageSquare,
  ExternalLink,
  Trash2,
  Loader2,
  AlertTriangle,
  Mic,
  MicOff,
  Volume2,
  Square,
  Users,
  Lock,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Search,
} from 'lucide-react';
import type { ChatMessageRecord, ChatMode, DirectMessageRecord, PantryItem } from '../types/bioveritas';
import { TRANSLATIONS, type SupportedLanguage } from '../i18n/translations';
import { ADMIN_STRINGS } from '../i18n/adminStrings';
import { V2_STRINGS } from '../i18n/v2Strings';
import { searchKnowledgeTopics } from '../data/knowledgeBase';
import { useSpeechPlayer, useVoiceInput } from '../utils/voice';
import { SignInGateCard } from './SignInGateCard';
import { formatRelativeTime } from '../utils/imageHelpers';
import { isSafeHttpUrl } from '../utils/security';

interface AssistantViewProps {
  messages: ChatMessageRecord[];
  pantryItems: PantryItem[];
  onSendMessage: (text: string, mode: ChatMode) => Promise<void>;
  onClearChat: () => Promise<void>;
  isSending: boolean;
  error: string | null;
  isSignedIn: boolean;
  isCloudSignedIn?: boolean;
  onRequireSignIn: () => void;
  directMessages: DirectMessageRecord[];
  onSendDirectMessage: (text: string) => Promise<void>;
  onMarkDirectMessagesRead: (ids: string[]) => void;
  language: SupportedLanguage;
}

export const AssistantView: React.FC<AssistantViewProps> = ({
  messages,
  pantryItems,
  onSendMessage,
  onClearChat,
  isSending,
  error,
  isSignedIn,
  isCloudSignedIn,
  onRequireSignIn,
  directMessages,
  onSendDirectMessage,
  onMarkDirectMessagesRead,
  language,
}) => {
  const canUseTeamInbox = isCloudSignedIn ?? isSignedIn;
  const t = TRANSLATIONS[language];
  const adminStr = ADMIN_STRINGS[language];
  const v2Knowledge = V2_STRINGS[language].knowledge;
  const [helperTab, setHelperTab] = useState<'ai' | 'team'>('ai');
  const [mode, setMode] = useState<ChatMode>('general');
  const [input, setInput] = useState('');
  const [guidesExpanded, setGuidesExpanded] = useState(false);
  const [guideSearch, setGuideSearch] = useState('');
  const [openTopicId, setOpenTopicId] = useState<string | null>('expiry-labels');
  const [teamInput, setTeamInput] = useState('');
  const [teamSending, setTeamSending] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const teamEndRef = useRef<HTMLDivElement | null>(null);
  const prevMsgCountRef = useRef(messages.length);

  const { speakingKey, loadingKey, speak, stop } = useSpeechPlayer();

  const handleTranscript = useCallback((transcript: string) => {
    setVoiceError(null);
    setInput((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
  }, []);

  const handleVoiceError = useCallback((msg: string) => {
    setVoiceError(msg);
  }, []);

  const { isListening, isProcessing, startListening, stopListening } = useVoiceInput(
    language,
    handleTranscript,
    handleVoiceError,
    t.assistant.voiceUnsupported
  );

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  useEffect(() => {
    if (autoSpeak && messages.length > prevMsgCountRef.current) {
      const last = messages[messages.length - 1];
      if (last && last.role === 'model' && last.text.trim()) {
        void speak(last.text, language, last.id);
      }
    }
    prevMsgCountRef.current = messages.length;
  }, [autoSpeak, language, messages, speak]);

  useEffect(() => {
    stop();
  }, [language, stop]);

  const modeOptions: {
    id: ChatMode;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'general',
      label: t.assistant.modeGeneral,
      description: t.assistant.modeGeneralDesc,
      icon: MessageSquare,
    },
    {
      id: 'fast',
      label: t.assistant.modeFast,
      description: t.assistant.modeFastDesc,
      icon: Zap,
    },
    {
      id: 'search',
      label: t.assistant.modeSearch,
      description: t.assistant.modeSearchDesc,
      icon: Globe,
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    if (isListening) stopListening();
    setVoiceError(null);
    setInput('');
    await onSendMessage(trimmed, mode);
  };

  const unreadAdminIds = directMessages
    .filter((m) => m.senderRole === 'admin' && !m.readByUser)
    .map((m) => m.id);

  useEffect(() => {
    if (helperTab === 'team' && canUseTeamInbox && unreadAdminIds.length > 0) {
      onMarkDirectMessagesRead(unreadAdminIds);
    }
  }, [helperTab, canUseTeamInbox, unreadAdminIds, onMarkDirectMessagesRead]);

  useEffect(() => {
    if (helperTab === 'team') {
      teamEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [helperTab, directMessages.length]);

  const handleSendTeamMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = teamInput.trim();
    if (!trimmed || teamSending || !canUseTeamInbox) return;
    setTeamSending(true);
    setTeamInput('');
    try {
      await onSendDirectMessage(trimmed);
    } finally {
      setTeamSending(false);
    }
  };

  const activeModeMeta = modeOptions.find((m) => m.id === mode) || modeOptions[0];
  const activeCount = pantryItems.filter((i) => i.status === 'active').length;

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E293B] dark:text-slate-100">
            {helperTab === 'team' ? adminStr.directSupport.title : t.assistant.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {helperTab === 'team'
              ? adminStr.directSupport.subtitle
              : `${t.assistant.subtitlePrefix} ${activeCount} ${t.assistant.subtitleSuffix}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900/90 border border-transparent dark:border-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setHelperTab('ai')}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                helperTab === 'ai'
                  ? 'bg-white dark:bg-slate-800 text-[#1E293B] dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-slate-100'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#087F5B] dark:text-emerald-400" />
              <span>{adminStr.directSupport.aiHelperTab}</span>
            </button>
            <button
              type="button"
              onClick={() => setHelperTab('team')}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                helperTab === 'team'
                  ? 'bg-white dark:bg-slate-800 text-[#1E293B] dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-slate-100'
              }`}
            >
              {canUseTeamInbox ? (
                <Users className="w-3.5 h-3.5 text-[#2563EB] dark:text-sky-400" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              )}
              <span>{adminStr.directSupport.teamInboxTab}</span>
              {unreadAdminIds.length > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#087F5B] text-white font-mono text-[10px] font-bold inline-flex items-center justify-center">
                  {unreadAdminIds.length}
                </span>
              )}
            </button>
          </div>

          {helperTab === 'ai' && (
            <>
              <button
                type="button"
                aria-pressed={autoSpeak}
                onClick={() => {
                  if (autoSpeak) stop();
                  setAutoSpeak((v) => !v);
                }}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  autoSpeak
                    ? 'bg-[#087F5B]/10 dark:bg-emerald-500/15 border-[#087F5B] dark:border-emerald-400/60 text-[#066346] dark:text-emerald-300'
                    : 'bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-[#1E293B] dark:hover:text-slate-100'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{t.assistant.autoSpeakLabel}</span>
              </button>

              <span className="text-xs text-slate-500 dark:text-slate-400">
                {isSignedIn ? t.assistant.syncedLabel : t.assistant.sessionLabel}
              </span>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    stop();
                    void onClearChat();
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.assistant.clearChat}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {helperTab === 'team' ? (
        !canUseTeamInbox ? (
          <SignInGateCard
            title={adminStr.gates.supportTitle}
            description={adminStr.gates.supportDesc}
            language={language}
            onSignIn={onRequireSignIn}
          />
        ) : (
          <div className="bv-card rounded-2xl flex flex-col h-[520px] sm:h-[560px] overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {directMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-2">
                  <Users className="w-7 h-7 text-[#087F5B] dark:text-emerald-400" />
                  <h2 className="text-base font-bold text-[#1E293B] dark:text-slate-100">
                    {adminStr.directSupport.emptyTitle}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{adminStr.directSupport.emptyHint}</p>
                </div>
              ) : (
                directMessages.map((dm) => {
                  const isUserMsg = dm.senderRole === 'user';
                  return (
                    <div
                      key={dm.id}
                      className={`flex flex-col ${isUserMsg ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                          isUserMsg
                            ? 'bg-[#087F5B] text-white'
                            : 'bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-500/30 text-[#1E293B] dark:text-slate-100'
                        }`}
                      >
                        {dm.text}
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 mt-1 px-1">
                        {isUserMsg ? adminStr.directSupport.youBadge : adminStr.directSupport.adminBadge} ·{' '}
                        {formatRelativeTime(dm.createdAt, language)}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={teamEndRef} />
            </div>

            <form
              onSubmit={handleSendTeamMessage}
              className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#0B111E] flex items-center gap-2"
            >
              <input
                type="text"
                value={teamInput}
                onChange={(e) => setTeamInput(e.target.value)}
                placeholder={adminStr.directSupport.placeholder}
                aria-label={adminStr.directSupport.placeholder}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-sm text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#087F5B]"
              />
              <button
                type="submit"
                disabled={!teamInput.trim() || teamSending}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {teamSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{adminStr.directSupport.sendBtn}</span>
              </button>
            </form>
          </div>
        )
      ) : (
        <>

      {/* Offline Multilingual Food Knowledge Guides (Works 100% without Paid APIs) */}
      <div className="bv-card rounded-2xl p-4 sm:p-5 space-y-3">
        <button
          type="button"
          onClick={() => setGuidesExpanded((v) => !v)}
          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <BookOpen className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#1E293B] dark:text-slate-100">
                {v2Knowledge.quickGuidesTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {v2Knowledge.quickGuidesSubtitle}
              </p>
            </div>
          </div>
          {guidesExpanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {guidesExpanded && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={guideSearch}
                onChange={(e) => setGuideSearch(e.target.value)}
                placeholder={v2Knowledge.searchPlaceholder}
                className="w-full min-h-[38px] pl-9 pr-3 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#087F5B]"
              />
            </div>

            {(() => {
              const matchedTopics = searchKnowledgeTopics(guideSearch, language);
              if (matchedTopics.length === 0) {
                return (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                    {v2Knowledge.noMatches}
                  </p>
                );
              }
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {matchedTopics.map((topic) => {
                    const isOpen = openTopicId === topic.id;
                    return (
                      <div
                        key={topic.id}
                        className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3 space-y-2"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenTopicId(isOpen ? null : topic.id)}
                          className="w-full flex items-start justify-between gap-2 text-left cursor-pointer"
                        >
                          <div>
                            <p className="text-xs font-bold text-[#1E293B] dark:text-slate-100">
                              {topic.title[language]}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {topic.summary[language]}
                            </p>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="space-y-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-800">
                            <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                              {topic.bullets[language].map((b) => (
                                <li key={b}>{b}</li>
                              ))}
                            </ul>
                            <button
                              type="button"
                              onClick={() => void onSendMessage(topic.title[language], mode)}
                              className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#087F5B]/10 dark:bg-emerald-500/15 hover:bg-[#087F5B]/20 text-[11px] font-semibold text-[#066346] dark:text-emerald-300 cursor-pointer"
                            >
                              {v2Knowledge.askAssistantBtn}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Mode Segmented Selector */}
      <div className="bv-card rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/90 border border-transparent dark:border-slate-800 rounded-xl overflow-x-auto">
          {modeOptions.map((opt) => {
            const Icon = opt.icon;
            const isSelected = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white dark:bg-slate-800 text-[#1E293B] dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    isSelected
                      ? opt.id === 'search'
                        ? 'text-[#2563EB] dark:text-sky-400'
                        : opt.id === 'fast'
                          ? 'text-[#EA7317] dark:text-amber-400'
                          : 'text-[#087F5B] dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-300 px-1 font-medium">
          {activeModeMeta.description}
        </div>
      </div>

      {/* Scrollable Chat Thread */}
      <div className="bv-card rounded-2xl flex flex-col h-[520px] sm:h-[560px] overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-5">
              <div>
                <h2 className="text-base font-bold text-[#1E293B] dark:text-slate-100">
                  {t.assistant.emptyTitle}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{t.assistant.emptyHint}</p>
              </div>
              <div className="grid grid-cols-1 gap-2 w-full">
                {t.assistant.starters.map((starter) => (
                  <button
                    key={starter.text}
                    type="button"
                    onClick={() => {
                      setMode(starter.mode);
                      void onSendMessage(starter.text, starter.mode);
                    }}
                    className="text-left p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-[#087F5B] dark:hover:border-emerald-400/60 hover:bg-[#087F5B]/5 dark:hover:bg-emerald-500/10 text-xs font-medium text-[#1E293B] dark:text-slate-100 transition-colors cursor-pointer"
                  >
                    {starter.text}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isMsgSpeaking = speakingKey === msg.id;
              const isMsgLoading = loadingKey === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#087F5B] text-white'
                        : 'bg-slate-50 dark:bg-slate-800/85 border border-slate-200 dark:border-slate-700 text-[#1E293B] dark:text-slate-100'
                    }`}
                  >
                    {msg.text}

                    {!isUser && msg.sources && msg.sources.filter((src) => isSafeHttpUrl(src.uri)).length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {t.assistant.sourcesLabel}
                        </p>
                        <div className="flex flex-col gap-1">
                          {msg.sources
                            .filter((src) => isSafeHttpUrl(src.uri))
                            .map((src, idx) => (
                              <a
                                key={`${src.uri}-${idx}`}
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] dark:text-sky-400 hover:underline truncate"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" />
                                <span className="truncate">{src.title || src.uri}</span>
                              </a>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-1 px-1">
                    <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                      {isUser ? t.assistant.youLabel : t.assistant.helperLabel}
                    </span>
                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => void speak(msg.text, language, msg.id)}
                        className={`min-h-[28px] px-2 py-0.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                          isMsgSpeaking
                            ? 'bg-[#1E293B] dark:bg-emerald-500 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#066346] dark:text-emerald-300'
                        }`}
                      >
                        {isMsgLoading ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : isMsgSpeaking ? (
                          <Square className="w-3 h-3" />
                        ) : (
                          <Volume2 className="w-3 h-3" />
                        )}
                        <span>{isMsgSpeaking ? t.assistant.stopBtn : t.assistant.listenBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {isSending && (
            <div className="flex items-start">
              <div className="rounded-2xl px-4 py-3 bg-slate-50 dark:bg-slate-800/85 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 animate-spin" />
                <span>
                  {mode === 'search' ? t.assistant.searchingMsg : t.assistant.thinkingMsg}
                </span>
              </div>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {(error || voiceError) && (
          <div
            role="alert"
            className="mx-4 mb-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-900 dark:text-rose-200 flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-[#E11D48] dark:text-rose-400 shrink-0" />
            <span>{error || voiceError}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#0B111E] flex items-center gap-2"
        >
          <button
            type="button"
            disabled={isProcessing || isSending}
            onClick={() => void startListening()}
            aria-pressed={isListening}
            aria-label={
              isListening
                ? t.assistant.listeningBtn
                : isProcessing
                  ? t.assistant.processingVoiceBtn
                  : t.assistant.speakBtn
            }
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
              isListening
                ? 'bg-[#E11D48] text-white'
                : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#1E293B] dark:text-slate-100'
            }`}
          >
            {isProcessing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isListening ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4 text-[#087F5B] dark:text-emerald-400" />
            )}
            <span className="hidden sm:inline">
              {isProcessing
                ? t.assistant.processingVoiceBtn
                : isListening
                  ? t.assistant.listeningBtn
                  : t.assistant.speakBtn}
            </span>
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.assistant.inputPlaceholder}
            aria-label={t.assistant.inputPlaceholder}
            className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-sm text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#087F5B] focus:ring-3 focus:ring-[#087F5B]/15"
          />

          <button
            type="submit"
            disabled={!input.trim() || isSending}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{t.assistant.sendBtn}</span>
          </button>
        </form>
      </div>
        </>
      )}
    </section>
  );
};
