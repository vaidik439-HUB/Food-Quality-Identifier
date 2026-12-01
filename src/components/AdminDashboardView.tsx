import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Users,
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  Mail,
  Send,
  Search,
  Copy,
  Check,
  Trash2,
  Loader2,
  ShieldCheck,
  Activity,
  Cpu,
  Lock,
  RefreshCw,
} from 'lucide-react';
import type {
  AdminUserSummary,
  DirectMessageRecord,
  FeedbackRecord,
  NewsletterSignupRecord,
} from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { ADMIN_STRINGS } from '../i18n/adminStrings';
import { APP20_STRINGS } from '../i18n/app20Strings';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';
import {
  deleteFeedbackRecord,
  deleteNewsletterRecord,
  markDirectMessagesRead,
  sendDirectMessageToFirestore,
  subscribeToAllFeedback,
  subscribeToAllNewsletterSignups,
  subscribeToAllUsers,
  subscribeToDirectMessages,
} from '../services/pantryFirestore';
import { formatRelativeTime } from '../utils/imageHelpers';
import { apiFetch, safeParseJsonResponse } from '../utils/security';

interface AdminDashboardViewProps {
  currentUser: User;
  language: SupportedLanguage;
}

type AdminSubTab = 'users' | 'feedback' | 'newsletter' | 'telemetry' | 'security' | 'health';
type FeedbackFilter = 'all' | 'helpful' | 'needs_work';

interface TelemetrySnapshot {
  dateKey: string;
  aiRequests: number;
  visionRequests: number;
  textRequests: number;
  successCount: number;
  failureCount: number;
  fallbackCount: number;
  quotaExhaustedCount: number;
  rateLimitBlockedCount: number;
  authFailureCount: number;
  uploadRejectedCount: number;
  avgLatencyMs: number;
  maxLatencyMs: number;
  models: Record<string, number>;
}

interface SecurityEventEntry {
  id: string;
  ts: string;
  category: string;
  endpoint: string;
  detail: string;
}

interface AdminHealthPayload {
  status?: string;
  ok?: boolean;
  runtime: string;
  aiConfigured?: boolean;
  geminiConfigured?: boolean;
  kvBound?: boolean;
  cronSchedule?: string;
  edgeFreshnessModelAvailable: boolean;
  defaultTimezone: string;
  reminderWindows?: string[];
  adminEmailConfigured?: boolean;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  currentUser,
  language,
}) => {
  const s = ADMIN_STRINGS[language].admin;
  const mon = APP20_STRINGS[language].adminMonitoring;

  const [subTab, setSubTab] = useState<AdminSubTab>('users');
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackRecord[]>([]);
  const [newsletterList, setNewsletterList] = useState<NewsletterSignupRecord[]>([]);
  const [adminError, setAdminError] = useState<string | null>(null);

  const [telemetry, setTelemetry] = useState<TelemetrySnapshot | null>(null);
  const [securityEvents, setSecurityEvents] = useState<SecurityEventEntry[]>([]);
  const [healthPayload, setHealthPayload] = useState<AdminHealthPayload | null>(null);
  const [monitoringLoading, setMonitoringLoading] = useState(false);

  const [userSearch, setUserSearch] = useState('');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [threadMessages, setThreadMessages] = useState<DirectMessageRecord[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const [feedbackFilter, setFeedbackFilter] = useState<FeedbackFilter>('all');
  const [copiedEmails, setCopiedEmails] = useState(false);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const loadMonitoringData = async () => {
    setMonitoringLoading(true);
    try {
      const [telResp, secResp, healthResp] = await Promise.all([
        apiFetch('/api/admin/telemetry'),
        apiFetch('/api/admin/security-events'),
        apiFetch('/api/admin/health'),
      ]);
      const [telJson, secJson, healthJson] = await Promise.all([
        safeParseJsonResponse<{ telemetry?: TelemetrySnapshot; error?: string }>(telResp),
        safeParseJsonResponse<{ events?: SecurityEventEntry[]; error?: string }>(secResp),
        safeParseJsonResponse<AdminHealthPayload>(healthResp),
      ]);
      if (telJson.ok && telJson.data?.telemetry) setTelemetry(telJson.data.telemetry);
      if (secJson.ok && Array.isArray(secJson.data?.events)) setSecurityEvents(secJson.data.events);
      if (healthJson.ok && healthJson.data) setHealthPayload(healthJson.data);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : mon.accessDeniedMsg);
    } finally {
      setMonitoringLoading(false);
    }
  };

  useEffect(() => {
    const unsubUsers = subscribeToAllUsers(
      (list) => {
        setUsers(list);
        setSelectedUid((prev) => {
          if (prev && list.some((u) => u.uid === prev)) return prev;
          return list[0]?.uid || null;
        });
      },
      (err) => setAdminError(err.message)
    );

    const unsubFeedback = subscribeToAllFeedback(
      (list) => setFeedbackList(list),
      (err) => setAdminError(err.message)
    );

    const unsubNewsletter = subscribeToAllNewsletterSignups(
      (list) => setNewsletterList(list),
      (err) => setAdminError(err.message)
    );

    return () => {
      unsubUsers();
      unsubFeedback();
      unsubNewsletter();
    };
  }, []);

  useEffect(() => {
    if (!selectedUid) {
      setThreadMessages([]);
      return;
    }
    setThreadLoading(true);
    const unsub = subscribeToDirectMessages(
      selectedUid,
      (msgs) => {
        setThreadMessages(msgs);
        setThreadLoading(false);
        const unreadUserMsgIds = msgs
          .filter((m) => m.senderRole === 'user' && !m.readByAdmin)
          .map((m) => m.id);
        if (unreadUserMsgIds.length > 0) {
          void markDirectMessagesRead(selectedUid, unreadUserMsgIds, 'admin').catch(() => {});
        }
      },
      (err) => {
        setAdminError(err.message);
        setThreadLoading(false);
      }
    );
    return () => unsub();
  }, [selectedUid]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const selectedUser = useMemo(
    () => users.find((u) => u.uid === selectedUid) || null,
    [users, selectedUid]
  );

  const filteredFeedback = useMemo(() => {
    if (feedbackFilter === 'all') return feedbackList;
    return feedbackList.filter((f) => f.rating === feedbackFilter);
  }, [feedbackFilter, feedbackList]);

  const helpfulCount = useMemo(
    () => feedbackList.filter((f) => f.rating === 'helpful').length,
    [feedbackList]
  );

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUid || !replyText.trim() || sendingReply) return;
    setSendingReply(true);
    setAdminError(null);
    try {
      await sendDirectMessageToFirestore(selectedUid, currentUser, 'admin', replyText.trim());
      setReplyText('');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : UPGRADE_STRINGS[language].errors.syncFailed);
    } finally {
      setSendingReply(false);
    }
  };

  const handleCopyAllEmails = async () => {
    const unique = Array.from(new Set(newsletterList.map((n) => n.email))).join(', ');
    if (!unique || !navigator.clipboard?.writeText) return;
    await navigator.clipboard.writeText(unique);
    setCopiedEmails(true);
    setTimeout(() => setCopiedEmails(false), 2200);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#066346] dark:text-emerald-400 mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>{currentUser.email}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E293B] dark:text-slate-100">
            {s.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{s.subtitle}</p>
        </div>

        {/* Sub-Navigation */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900/90 border border-transparent dark:border-slate-800 rounded-xl w-fit overflow-x-auto max-w-full">
          {(
            [
              { id: 'users', label: s.tabUsers, count: users.length },
              { id: 'feedback', label: s.tabFeedback, count: feedbackList.length },
              { id: 'newsletter', label: s.tabNewsletter, count: newsletterList.length },
              { id: 'telemetry', label: mon.tabTelemetry, count: telemetry?.aiRequests ?? 0 },
              { id: 'security', label: mon.tabSecurity, count: securityEvents.length },
              { id: 'health', label: mon.tabHealth, count: 1 },
            ] as { id: AdminSubTab; label: string; count: number }[]
          ).map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSubTab(tab.id);
                  if (tab.id === 'telemetry' || tab.id === 'security' || tab.id === 'health') {
                    void loadMonitoringData();
                  }
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-[#1E293B] dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                {tab.id !== 'health' && (
                  <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {adminError && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 px-4 py-3 text-xs text-rose-900 dark:text-rose-200 flex items-center justify-between gap-3"
        >
          <span>{adminError}</span>
          <button
            type="button"
            onClick={() => setAdminError(null)}
            className="font-semibold underline cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="bv-card rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-slate-800">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{s.kpiUsers}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#1E293B] dark:text-slate-100 mt-1">
            {users.length}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{s.kpiFeedback}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#2563EB] dark:text-sky-400 mt-1">
            {feedbackList.length}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{s.kpiHelpful}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#066346] dark:text-emerald-400 mt-1">
            {helpfulCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{s.kpiNewsletter}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#066346] dark:text-emerald-400 mt-1">
            {newsletterList.length}
          </p>
        </div>
      </div>

      {/* Sub-tab 1: Signed-In Users & Direct Replies */}
      {subTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 bv-card rounded-2xl flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder={s.searchUsersPlaceholder}
                  aria-label={s.searchUsersPlaceholder}
                  className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#087F5B]"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[480px] overflow-y-auto">
              {filteredUsers.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">{s.noUsersFound}</div>
              ) : (
                filteredUsers.map((u) => {
                  const isSelected = u.uid === selectedUid;
                  return (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => setSelectedUid(u.uid)}
                      className={`w-full p-4 text-left flex items-center gap-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#087F5B]/10 dark:bg-emerald-500/15'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      {u.photoURL ? (
                        <img
                          src={u.photoURL}
                          alt={u.displayName}
                          className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-[#087F5B]/15 dark:bg-emerald-500/20 text-[#066346] dark:text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0">
                          {u.displayName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#1E293B] dark:text-slate-100 truncate">
                          {u.displayName}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{u.email}</p>
                        <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                          {s.lastActiveLabel}: {formatRelativeTime(u.updatedAt, language)}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bv-card rounded-2xl flex flex-col min-h-[460px] max-h-[560px] overflow-hidden">
            {!selectedUser ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500 dark:text-slate-400 gap-2">
                <Users className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                <p className="text-xs sm:text-sm">{s.selectUserPrompt}</p>
              </div>
            ) : (
              <>
                <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/70">
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-bold text-[#1E293B] dark:text-slate-100 truncate">
                      {selectedUser.displayName}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{selectedUser.email}</p>
                  </div>
                  <div className="text-right text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <div>
                      {s.joinedLabel}: {new Date(selectedUser.createdAt).toLocaleDateString()}
                    </div>
                    <div>{s.directThreadTitle}</div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
                  {threadLoading ? (
                    <div className="h-full flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-[#087F5B] dark:text-emerald-400" />
                    </div>
                  ) : threadMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400 gap-2 py-8">
                      <MessageSquare className="w-6 h-6 text-slate-300 dark:text-slate-600" />
                      <p className="max-w-sm">{s.noMessagesYet}</p>
                    </div>
                  ) : (
                    threadMessages.map((msg) => {
                      const isAdminMsg = msg.senderRole === 'admin';
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isAdminMsg ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[86%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                              isAdminMsg
                                ? 'bg-[#087F5B] text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-[#1E293B] dark:text-slate-100'
                            }`}
                          >
                            {msg.text}
                          </div>
                          <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 mt-1 px-1">
                            {msg.senderName} · {formatRelativeTime(msg.createdAt, language)}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={threadEndRef} />
                </div>

                <form
                  onSubmit={handleSendReply}
                  className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#0B111E] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={s.replyPlaceholder}
                    aria-label={s.replyPlaceholder}
                    className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#087F5B]"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim() || sendingReply}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {sendingReply ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>{s.sendReplyBtn}</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 2: User Feedback */}
      {subTab === 'feedback' && (
        <div className="bv-card rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/90 border border-transparent dark:border-slate-800 rounded-xl">
              {(
                [
                  { id: 'all', label: s.filterAll },
                  { id: 'helpful', label: s.filterHelpful },
                  { id: 'needs_work', label: s.filterNeedsWork },
                ] as { id: FeedbackFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFeedbackFilter(f.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    feedbackFilter === f.id
                      ? 'bg-white dark:bg-slate-800 text-[#1E293B] dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredFeedback.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">{s.noFeedbackYet}</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredFeedback.map((fb) => {
                const isHelpful = fb.rating === 'helpful';
                return (
                  <div
                    key={fb.id}
                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            isHelpful ? 'text-[#066346] dark:text-emerald-400' : 'text-[#9A4600] dark:text-amber-300'
                          }`}
                        >
                          {isHelpful ? (
                            <ThumbsUp className="w-3.5 h-3.5" />
                          ) : (
                            <ThumbsDown className="w-3.5 h-3.5" />
                          )}
                          <span>{isHelpful ? s.filterHelpful : s.filterNeedsWork}</span>
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="font-semibold text-[#1E293B] dark:text-slate-100">{fb.itemName}</span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="font-mono uppercase text-[11px] text-slate-500 dark:text-slate-400">
                          {fb.language}
                        </span>
                      </div>

                      {fb.comment && (
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                          &ldquo;{fb.comment}&rdquo;
                        </p>
                      )}

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {fb.userName} ({fb.userEmail}) · {formatRelativeTime(fb.createdAt, language)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUid(fb.ownerId);
                          setSubTab('users');
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#087F5B]/10 dark:bg-emerald-500/15 hover:bg-[#087F5B]/20 dark:hover:bg-emerald-500/25 text-[#066346] dark:text-emerald-300 text-xs font-semibold cursor-pointer"
                      >
                        {s.sendReplyBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteFeedbackRecord(fb.id)}
                        aria-label={s.deleteBtn}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-600 dark:text-slate-300 hover:text-[#BA1A1A] dark:hover:text-rose-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 3: Newsletter Signups */}
      {subTab === 'newsletter' && (
        <div className="bv-card rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {newsletterList.length} {s.kpiNewsletter}
            </span>
            {newsletterList.length > 0 && (
              <button
                type="button"
                onClick={() => void handleCopyAllEmails()}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#1E293B] dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedEmails ? (
                  <Check className="w-3.5 h-3.5 text-[#087F5B] dark:text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#2563EB] dark:text-sky-400" />
                )}
                <span>{copiedEmails ? s.emailsCopied : s.copyEmailsBtn}</span>
              </button>
            )}
          </div>

          {newsletterList.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">{s.noNewsletterYet}</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {newsletterList.map((ns) => (
                <div
                  key={ns.id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Mail className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1E293B] dark:text-slate-100 truncate">{ns.email}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {ns.userName} · <span className="uppercase font-mono">{ns.language}</span> ·{' '}
                        {formatRelativeTime(ns.createdAt, language)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteNewsletterRecord(ns.id)}
                    aria-label={s.deleteBtn}
                    className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-600 dark:text-slate-300 hover:text-[#BA1A1A] dark:hover:text-rose-300 text-xs font-semibold inline-flex items-center gap-1 self-end sm:self-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{s.deleteBtn}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 4: AI Telemetry & Quotas */}
      {subTab === 'telemetry' && (
        <div className="bv-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#1E293B] dark:text-slate-100 inline-flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#087F5B]" />
              <span>{mon.tabTelemetry}</span>
            </h2>
            <button
              type="button"
              disabled={monitoringLoading}
              onClick={() => void loadMonitoringData()}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${monitoringLoading ? 'animate-spin' : ''}`} />
              <span>{mon.refreshBtn}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: mon.totalAiRequests, value: telemetry?.aiRequests ?? 0 },
              { label: mon.quotaBlocked, value: telemetry?.quotaExhaustedCount ?? 0 },
              { label: mon.rateLimited, value: telemetry?.rateLimitBlockedCount ?? 0 },
              { label: mon.uploadRejected, value: telemetry?.uploadRejectedCount ?? 0 },
              { label: mon.avgLatencyMs, value: telemetry?.avgLatencyMs ?? 0 },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-100 dark:border-slate-800 p-3.5"
              >
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</p>
                <p className="font-mono text-xl font-bold text-[#1E293B] dark:text-slate-100 mt-1">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {mon.modelBreakdownTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {Object.entries(telemetry?.models || {}).length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">—</p>
              ) : (
                Object.entries(telemetry?.models || {}).map(([model, count]) => (
                  <div
                    key={model}
                    className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between text-xs"
                  >
                    <span className="font-mono font-semibold text-[#1E293B] dark:text-slate-100">
                      {model}
                    </span>
                    <span className="font-mono font-bold text-[#087F5B] dark:text-emerald-400">
                      {count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 5: Security Events */}
      {subTab === 'security' && (
        <div className="bv-card rounded-2xl overflow-hidden">
          <div className="p-4 sm:px-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#1E293B] dark:text-slate-100 inline-flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#087F5B]" />
              <span>{mon.recentEventsTitle}</span>
            </h2>
            <button
              type="button"
              disabled={monitoringLoading}
              onClick={() => void loadMonitoringData()}
              className="min-h-[36px] px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${monitoringLoading ? 'animate-spin' : ''}`} />
              <span>{mon.refreshBtn}</span>
            </button>
          </div>
          {securityEvents.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {mon.noEventsYet}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {securityEvents.map((ev) => (
                <div key={ev.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5">
                    <span className="font-mono font-bold text-[#087F5B] dark:text-emerald-400">
                      {ev.category}
                    </span>{' '}
                    <span className="font-mono text-slate-500 dark:text-slate-400">{ev.endpoint}</span>
                    <p className="text-slate-700 dark:text-slate-300">{ev.detail}</p>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0">
                    {new Date(ev.ts).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 6: System Health */}
      {subTab === 'health' && (
        <div className="bv-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#1E293B] dark:text-slate-100 inline-flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#087F5B]" />
              <span>{mon.healthTitle}</span>
            </h2>
            <button
              type="button"
              disabled={monitoringLoading}
              onClick={() => void loadMonitoringData()}
              className="min-h-[36px] px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${monitoringLoading ? 'animate-spin' : ''}`} />
              <span>{mon.refreshBtn}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-100 dark:border-slate-800 p-4 space-y-1">
              <p className="font-semibold text-slate-500 dark:text-slate-400">{mon.edgeModelStatusLabel}</p>
              <p className="text-[#1E293B] dark:text-slate-100 font-medium">
                {mon.edgeModelDisabledText}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-100 dark:border-slate-800 p-4 space-y-1">
              <p className="font-semibold text-slate-500 dark:text-slate-400">{mon.cronConfiguredLabel}</p>
              <p className="font-mono text-[#1E293B] dark:text-slate-100">
                Timezone: {healthPayload?.defaultTimezone || 'Asia/Kolkata'} · Windows:{' '}
                {(healthPayload?.reminderWindows || ['3_days', '1_day', 'today', 'overdue']).join(', ')}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                Runtime: {healthPayload?.runtime || 'active'} · Gemini:{' '}
                {(healthPayload?.aiConfigured ?? healthPayload?.geminiConfigured)
                  ? 'Configured'
                  : 'Key not detected'}
                {typeof healthPayload?.kvBound === 'boolean'
                  ? ` · KV: ${healthPayload.kvBound ? 'Bound' : 'Local Memory'}`
                  : ''}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
