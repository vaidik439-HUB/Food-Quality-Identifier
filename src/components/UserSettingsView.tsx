import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, Clock, Globe, Moon, Settings, ShieldCheck, Sun, User as UserIcon } from 'lucide-react';
import type { AppPage, UserSettingsRecord } from '../types/bioveritas';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';
import { PWAInstallButton } from './PWAInstallButton';

interface UserSettingsViewProps {
  language: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  settings: UserSettingsRecord;
  onSaveSettings: (next: UserSettingsRecord) => Promise<void>;
  onUpdateDisplayName?: (displayName: string) => Promise<void>;
  user: User | null;
  isGuest: boolean;
  onNavigatePage: (page: AppPage) => void;
}

const COMMON_TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'Australia/Sydney',
];

export const UserSettingsView: React.FC<UserSettingsViewProps> = ({
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  settings,
  onSaveSettings,
  onUpdateDisplayName,
  user,
  isGuest,
  onNavigatePage,
}) => {
  const copy = APP20_STRINGS[language].settings;
  const [draft, setDraft] = useState<UserSettingsRecord>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [nameInput, setNameInput] = useState(user?.displayName || '');
  const [nameSaving, setNameSaving] = useState(false);
  const [nameSavedNotice, setNameSavedNotice] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    setNameInput(user?.displayName || user?.email?.split('@')[0] || '');
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings({ ...draft, preferredLanguage: language });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateDisplayName) return;
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setNameError('Display name cannot be empty.');
      return;
    }
    setNameSaving(true);
    setNameError(null);
    try {
      await onUpdateDisplayName(trimmed);
      setNameSavedNotice(true);
      setTimeout(() => setNameSavedNotice(false), 2500);
    } catch (err) {
      setNameError(err instanceof Error ? err.message : 'Unable to update name.');
    } finally {
      setNameSaving(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-[#087F5B] dark:text-emerald-400" />
          <span>{copy.title}</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{copy.subtitle}</p>
      </div>

      {/* Account Status Card */}
      <div className="bv-card rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {copy.accountTitle}
            </p>
            <p className="text-sm font-bold text-[#1F2937] dark:text-slate-100">
              {user ? user.email : isGuest ? copy.guestBadge : APP20_STRINGS[language].auth.signInBtn}
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#066346] dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {user
                  ? user.emailVerified
                    ? copy.verifiedBadge
                    : copy.unverifiedBadge
                  : copy.guestBadge}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton language={language} />
            {user && !user.emailVerified && (
              <button
                type="button"
                onClick={() => onNavigatePage('verify-email')}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold cursor-pointer"
              >
                {APP20_STRINGS[language].routes.verifyEmail}
              </button>
            )}
          </div>
        </div>

        {user && onUpdateDisplayName && (
          <form onSubmit={(e) => void handleSaveName(e)} className="pt-4 border-t border-slate-200/80 dark:border-slate-800">
            <label
              htmlFor="settings-display-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5 inline-flex items-center gap-1.5"
            >
              <UserIcon className="w-3.5 h-3.5 text-[#087F5B] dark:text-emerald-400" />
              <span>{copy.profileSectionTitle}</span>
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <input
                id="settings-display-name"
                type="text"
                maxLength={120}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={copy.displayNameLabel}
                className="flex-1 min-h-[40px] px-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1F2937] dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={nameSaving}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                {copy.updateNameBtn}
              </button>
            </div>
            {nameError && <p className="text-xs text-[#BA1A1A] dark:text-rose-300 mt-1.5">{nameError}</p>}
            {nameSavedNotice && (
              <p className="text-xs text-[#066346] dark:text-emerald-300 mt-1.5 inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>{copy.nameUpdatedMsg}</span>
              </p>
            )}
          </form>
        )}
      </div>

      {/* Preferences Form */}
      <form onSubmit={(e) => void handleSubmit(e)} className="bv-card rounded-xl p-5 sm:p-6 space-y-6">
        <div className="space-y-2">
          <label
            htmlFor="settings-timezone"
            className="block text-xs font-bold text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-1.5"
          >
            <Clock className="w-4 h-4 text-[#087F5B] dark:text-emerald-400" />
            <span>{copy.timezoneLabel}</span>
          </label>
          <select
            id="settings-timezone"
            value={draft.timezone}
            onChange={(e) => setDraft({ ...draft, timezone: e.target.value })}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1F2937] dark:text-slate-100"
          >
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500 dark:text-slate-400">{copy.timezoneHint}</p>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <h2 className="text-sm font-bold text-[#1F2937] dark:text-slate-100">
            {copy.remindersSectionTitle}
          </h2>
          {(
            [
              ['remindersEnabled', copy.enableAllLabel],
              ['days3Before', copy.days3Label],
              ['day1Before', copy.day1Label],
              ['dayOfExpiry', copy.dayOfLabel],
              ['overdueNotice', copy.overdueLabel],
            ] as Array<[keyof UserSettingsRecord, string]>
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 min-h-[36px] cursor-pointer text-xs sm:text-sm text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={Boolean(draft[key])}
                onChange={(e) => setDraft({ ...draft, [key]: e.target.checked })}
                className="w-4 h-4 accent-[#087F5B]"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <h2 className="text-sm font-bold text-[#1F2937] dark:text-slate-100">{copy.channelsTitle}</h2>
          <label className="flex items-center gap-3 min-h-[36px] cursor-pointer text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={draft.inAppEnabled}
              onChange={(e) => setDraft({ ...draft, inAppEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#087F5B]"
            />
            <span>{copy.inAppChannelLabel}</span>
          </label>
          <label className="flex items-center gap-3 min-h-[36px] cursor-pointer text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={draft.pushEnabled}
              onChange={(e) => setDraft({ ...draft, pushEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#087F5B]"
            />
            <span>{copy.pushChannelLabel}</span>
          </label>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400">
              Future Features — Not Active in This Build
            </p>
            <label className="flex items-center gap-3 min-h-[30px] text-xs text-slate-500 dark:text-slate-400 cursor-not-allowed">
              <input type="checkbox" checked={false} disabled className="w-4 h-4 accent-slate-400" />
              <span>Closed-Tab Background Web Push Notifications (Future Feature)</span>
            </label>
            <label className="flex items-center gap-3 min-h-[30px] text-xs text-slate-500 dark:text-slate-400 cursor-not-allowed">
              <input type="checkbox" checked={false} disabled className="w-4 h-4 accent-slate-400" />
              <span>{copy.emailChannelLabel}</span>
            </label>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{copy.emailChannelNote}</p>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <h2 className="text-sm font-bold text-[#1F2937] dark:text-slate-100">{copy.appearanceTitle}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mr-2">
              <Globe className="w-4 h-4 text-[#087F5B]" />
            </span>
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onChangeLanguage(opt.code)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  language === opt.code
                    ? 'bg-[#087F5B] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-[#1F2937] dark:text-slate-200'
                }`}
              >
                {opt.nativeLabel}
              </button>
            ))}

            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-[#1F2937] dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer ml-auto"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[#BEF264]" /> : <Moon className="w-4 h-4 text-[#087F5B]" />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          {savedNotice ? (
            <span className="text-xs font-semibold text-[#066346] dark:text-emerald-300 inline-flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>{copy.savedMsg}</span>
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#087F5B] hover:bg-[#066346] text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            {copy.saveBtn}
          </button>
        </div>
      </form>
    </section>
  );
};
