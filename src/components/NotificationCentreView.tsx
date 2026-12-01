import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  CheckCheck,
  RefreshCw,
  Trash2,
  AlertTriangle,
  Archive,
} from 'lucide-react';
import type {
  AppPage,
  NotificationRecord,
  UserSettingsRecord,
} from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';
import { formatRelativeTime } from '../utils/imageHelpers';

interface NotificationCentreViewProps {
  language: SupportedLanguage;
  notifications: NotificationRecord[];
  settings: UserSettingsRecord;
  evaluating: boolean;
  onEvaluateNow: () => Promise<void>;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDeleteNotification: (id: string) => void;
  onEnablePush: () => Promise<string | null>;
  onNavigatePage: (page: AppPage) => void;
}

type NotifFilter = 'all' | 'unread' | 'urgent';

export const NotificationCentreView: React.FC<NotificationCentreViewProps> = ({
  language,
  notifications,
  settings,
  evaluating,
  onEvaluateNow,
  onMarkRead,
  onMarkAllRead,
  onDeleteNotification,
  onEnablePush,
  onNavigatePage,
}) => {
  const copy = APP20_STRINGS[language].notifications;
  const [filter, setFilter] = useState<NotifFilter>('all');
  const [pushMessage, setPushMessage] = useState<string | null>(null);

  const pushPermission =
    typeof Notification !== 'undefined' ? Notification.permission : 'default';

  const filtered = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.read);
    if (filter === 'urgent') return notifications.filter((n) => n.severity === 'urgent');
    return notifications;
  }, [notifications, filter]);

  const handleEnablePushClick = async () => {
    const status = await onEnablePush();
    if (status) {
      setPushMessage(status);
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2937] dark:text-slate-100">
            {copy.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{copy.subtitle}</p>
          <p className="font-mono text-xs text-[#087F5B] dark:text-emerald-400 mt-1">
            {copy.timezoneBadgeLabel}: {settings.timezone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={evaluating}
            onClick={() => void onEvaluateNow()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${evaluating ? 'animate-spin' : ''}`} />
            <span>{copy.checkNowBtn}</span>
          </button>
          <button
            type="button"
            onClick={onMarkAllRead}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-[#087F5B] dark:text-emerald-400" />
            <span>{copy.markAllReadBtn}</span>
          </button>
        </div>
      </div>

      {/* Browser Push Card */}
      <div className="bv-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <BellRing className="w-5 h-5 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-[#1F2937] dark:text-slate-100">
              {copy.pushCardTitle}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {pushPermission === 'granted' ? copy.pushEnabledDesc : copy.pushDisabledDesc}
            </p>
            {pushMessage && (
              <p className="text-xs font-medium text-[#087F5B] dark:text-emerald-400">
                {pushMessage}
              </p>
            )}
          </div>
        </div>
        {pushPermission !== 'granted' && (
          <button
            type="button"
            onClick={() => void handleEnablePushClick()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            {copy.enablePushBtn}
          </button>
        )}
      </div>

      {/* Honest Delivery Channel Status */}
      <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 text-xs">
        <p className="font-mono text-[10px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400">
          Delivery Channel Status (This Build)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
            <p className="font-semibold text-[#1F2937] dark:text-slate-100">In-App Notification Centre</p>
            <p className="text-[11px] font-bold text-[#066346] dark:text-emerald-400 mt-0.5">
              {settings.inAppEnabled ? 'Active' : 'Paused in Settings'}
            </p>
          </div>
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
            <p className="font-semibold text-[#1F2937] dark:text-slate-100">Session Browser Alerts</p>
            <p
              className={`text-[11px] font-bold mt-0.5 ${
                pushPermission === 'granted' && settings.pushEnabled
                  ? 'text-[#066346] dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {pushPermission === 'granted' && settings.pushEnabled
                ? 'Active while tab is open'
                : 'Inactive until permitted'}
            </p>
          </div>
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
            <p className="font-semibold text-[#1F2937] dark:text-slate-100">Closed-Tab Background Push</p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Future Feature — Not active in this build
            </p>
          </div>
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
            <p className="font-semibold text-[#1F2937] dark:text-slate-100">Email Expiry Reminders</p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Future Feature — Not active in this build
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900/90 rounded-xl">
          {(
            [
              { id: 'all', label: copy.filterAll },
              { id: 'unread', label: copy.filterUnread },
              { id: 'urgent', label: copy.filterUrgent },
            ] as Array<{ id: NotifFilter; label: string }>
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                filter === f.id
                  ? 'bg-white dark:bg-slate-800 text-[#1F2937] dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onNavigatePage('inventory')}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Archive className="w-3.5 h-3.5 text-[#087F5B]" />
          <span>{copy.viewInPantryBtn}</span>
        </button>
      </div>

      {/* Notifications Feed */}
      <div className="bv-card rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Bell className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-[#1F2937] dark:text-slate-100">{copy.emptyTitle}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {copy.emptyHint}
            </p>
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              className={`p-4 sm:px-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                n.read ? 'opacity-75' : 'bg-emerald-50/35 dark:bg-emerald-950/15'
              }`}
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      n.severity === 'urgent'
                        ? 'bg-rose-100 dark:bg-rose-950/70 text-[#DC2626] dark:text-rose-300'
                        : n.severity === 'warning'
                          ? 'bg-amber-100 dark:bg-amber-950/70 text-[#9A4600] dark:text-amber-300'
                          : 'bg-emerald-100 dark:bg-emerald-950/70 text-[#066346] dark:text-emerald-300'
                    }`}
                  >
                    {n.severity}
                  </span>
                  <h3 className="text-sm font-bold text-[#1F2937] dark:text-slate-100">{n.title}</h3>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    · {formatRelativeTime(n.createdAt, language)}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">{n.message}</p>
                {n.safetyNote && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#EA7317] shrink-0 mt-0.5" />
                    <span>{n.safetyNote}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(n.id)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#087F5B]/10 dark:bg-emerald-500/15 text-[#066346] dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{copy.markReadBtn}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteNotification(n.id)}
                  aria-label={copy.deleteBtn}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#DC2626] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
