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
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="fqi-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#15803D] dark:text-[#34D399]">
            <Bell className="w-3.5 h-3.5" />
            <span>Expiry & Safety Feed</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--fqi-ink)]">
            {copy.title}
          </h1>
          <p className="text-sm text-[var(--fqi-ink-muted)]">{copy.subtitle}</p>
          <p className="font-mono text-[11px] text-[#12382A] dark:text-[#34D399] pt-0.5">
            {copy.timezoneBadgeLabel}: {settings.timezone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={evaluating}
            onClick={() => void onEvaluateNow()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] dark:hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${evaluating ? 'animate-spin' : ''}`} />
            <span>{copy.checkNowBtn}</span>
          </button>
          <button
            type="button"
            onClick={onMarkAllRead}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--fqi-surface)] border border-[var(--fqi-border)] hover:border-[#12382A] dark:hover:border-[#34D399] text-xs font-semibold text-[var(--fqi-ink)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" />
            <span>{copy.markAllReadBtn}</span>
          </button>
        </div>
      </div>

      {/* Browser Push Card */}
      <div className="fqi-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--fqi-surface-subtle)] border border-[var(--fqi-border)] flex items-center justify-center shrink-0">
            <BellRing className="w-4.5 h-4.5 text-[#12382A] dark:text-[#34D399]" />
          </div>
          <div className="space-y-1">
            <h2 className="font-serif text-base font-semibold text-[var(--fqi-ink)]">
              {copy.pushCardTitle}
            </h2>
            <p className="text-xs text-[var(--fqi-ink-muted)] leading-relaxed">
              {pushPermission === 'granted' ? copy.pushEnabledDesc : copy.pushDisabledDesc}
            </p>
            {pushMessage && (
              <p className="text-xs font-medium text-[#15803D] dark:text-[#34D399]">
                {pushMessage}
              </p>
            )}
          </div>
        </div>
        {pushPermission !== 'granted' && (
          <button
            type="button"
            onClick={() => void handleEnablePushClick()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
          >
            {copy.enablePushBtn}
          </button>
        )}
      </div>

      {/* Honest Delivery Channel Status */}
      <div className="rounded-2xl bg-[var(--fqi-surface-subtle)] border border-[var(--fqi-border)] p-4 sm:p-5 space-y-3 text-xs">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] font-semibold text-[var(--fqi-ink-muted)]">
          Delivery Channel Status (This Build)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[var(--fqi-surface)] border border-[var(--fqi-border)] p-3">
            <p className="font-semibold text-[var(--fqi-ink)]">In-App Notification Centre</p>
            <p className="text-[11px] font-semibold text-[#15803D] dark:text-[#34D399] mt-0.5">
              {settings.inAppEnabled ? 'Active' : 'Paused in Settings'}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--fqi-surface)] border border-[var(--fqi-border)] p-3">
            <p className="font-semibold text-[var(--fqi-ink)]">Session Browser Alerts</p>
            <p
              className={`text-[11px] font-semibold mt-0.5 ${
                pushPermission === 'granted' && settings.pushEnabled
                  ? 'text-[#15803D] dark:text-[#34D399]'
                  : 'text-[#B45309] dark:text-amber-300'
              }`}
            >
              {pushPermission === 'granted' && settings.pushEnabled
                ? 'Active while tab is open'
                : 'Inactive until permitted'}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--fqi-surface)] border border-[var(--fqi-border)] p-3">
            <p className="font-semibold text-[var(--fqi-ink)]">Closed-Tab Background Push</p>
            <p className="text-[11px] font-medium text-[var(--fqi-ink-muted)] mt-0.5">
              Future Feature — Not active in this build
            </p>
          </div>
          <div className="rounded-xl bg-[var(--fqi-surface)] border border-[var(--fqi-border)] p-3">
            <p className="font-semibold text-[var(--fqi-ink)]">Email Expiry Reminders</p>
            <p className="text-[11px] font-medium text-[var(--fqi-ink-muted)] mt-0.5">
              Future Feature — Not active in this build
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1 p-1 bg-[var(--fqi-surface-subtle)] border border-[var(--fqi-border)] rounded-xl">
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
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === f.id
                  ? 'bg-[var(--fqi-surface)] text-[#12382A] dark:text-[#34D399] shadow-xs border border-[var(--fqi-border-subtle)]'
                  : 'text-[var(--fqi-ink-muted)] hover:text-[var(--fqi-ink)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onNavigatePage('inventory')}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--fqi-surface)] border border-[var(--fqi-border)] hover:border-[#12382A] dark:hover:border-[#34D399] text-xs font-semibold text-[var(--fqi-ink)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Archive className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399]" />
          <span>{copy.viewInPantryBtn}</span>
        </button>
      </div>

      {/* Notifications Feed */}
      <div className="fqi-card divide-y divide-[var(--fqi-border-subtle)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2.5">
            <Bell className="w-8 h-8 text-[var(--fqi-ink-muted)]/50 mx-auto" />
            <p className="font-serif text-base font-semibold text-[var(--fqi-ink)]">{copy.emptyTitle}</p>
            <p className="text-xs text-[var(--fqi-ink-muted)] max-w-md mx-auto leading-relaxed">
              {copy.emptyHint}
            </p>
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              className={`p-4 sm:px-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors ${
                n.read ? 'opacity-75' : 'bg-[var(--fqi-surface-subtle)]/75'
              }`}
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`font-mono text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md ${
                      n.severity === 'urgent'
                        ? 'bg-rose-100 dark:bg-rose-950/70 text-[#B91C1C] dark:text-rose-300'
                        : n.severity === 'warning'
                          ? 'bg-amber-100 dark:bg-amber-950/70 text-[#B45309] dark:text-amber-300'
                          : 'bg-[#E6EFE8] dark:bg-emerald-950/70 text-[#12382A] dark:text-emerald-300'
                    }`}
                  >
                    {n.severity}
                  </span>
                  <h3 className="text-sm font-semibold text-[var(--fqi-ink)]">{n.title}</h3>
                  <span className="font-mono text-[11px] text-[var(--fqi-ink-muted)]">
                    · {formatRelativeTime(n.createdAt, language)}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--fqi-ink)]/90">{n.message}</p>
                {n.safetyNote && (
                  <p className="text-[11px] text-[var(--fqi-ink-muted)] inline-flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>{n.safetyNote}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(n.id)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#E6EFE8] dark:bg-emerald-500/15 text-[#12382A] dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{copy.markReadBtn}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteNotification(n.id)}
                  aria-label={copy.deleteBtn}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[var(--fqi-surface-subtle)] border border-[var(--fqi-border)] text-[var(--fqi-ink-muted)] hover:text-[#B91C1C] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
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
