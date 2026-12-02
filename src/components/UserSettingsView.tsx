import React, { useEffect, useState } from 'react';
import { Check, Clock, Globe, Moon, ShieldCheck, Sun, User as UserIcon } from 'lucide-react';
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
  onNavigatePage: (page: AppPage) => void;
  onOpenCookieSettings?: () => void;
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
  onNavigatePage,
  onOpenCookieSettings,
}) => {
  const copy = APP20_STRINGS[language].settings;
  const [draft, setDraft] = useState<UserSettingsRecord>(settings);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings({ ...draft, preferredLanguage: language });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#14532D] dark:text-[#34D399]">
            Workspace Configuration
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F5F2] mt-1">
            {copy.title}
          </h1>
          <p className="text-sm text-[#526056] dark:text-[#9CAE9E] mt-1">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PWAInstallButton language={language} />
          <button
            type="button"
            onClick={() => onNavigatePage('profile')}
            className="min-h-[40px] px-4 py-2 rounded-[10px] bg-white dark:bg-[#121B16] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserIcon className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
            <span>Open Profile</span>
          </button>
        </div>
      </div>

      {/* Preferences Form */}
      <form onSubmit={(e) => void handleSubmit(e)} className="fqi-card p-5 sm:p-6 space-y-6">
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-[#18201B] dark:text-[#F2F5F2]">
            {copy.appearanceTitle}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#526056] dark:text-[#9CAE9E] mr-1">
              <Globe className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
            </span>
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onChangeLanguage(opt.code)}
                className={`min-h-[38px] px-3 py-1.5 rounded-[10px] text-xs font-semibold cursor-pointer transition-colors ${
                  language === opt.code
                    ? 'bg-[#14532D] text-white'
                    : 'bg-[#EFF2EC] dark:bg-[#1A2620] text-[#18201B] dark:text-[#F2F5F2] hover:bg-[#DCE2D8] dark:hover:bg-[#26352D]'
                }`}
              >
                {opt.nativeLabel}
              </button>
            ))}

            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] border border-[#DCE2D8] dark:border-[#26352D] bg-white dark:bg-[#121B16] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-1.5 cursor-pointer sm:ml-auto"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#A7F3D0]" />
              ) : (
                <Moon className="w-4 h-4 text-[#14532D]" />
              )}
              <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
            </button>
          </div>
        </div>

        <div className="pt-5 border-t border-[#E8EDE5] dark:border-[#1C2922] space-y-2">
          <label
            htmlFor="settings-timezone"
            className="text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-1.5"
          >
            <Clock className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
            <span>{copy.timezoneLabel}</span>
          </label>
          <select
            id="settings-timezone"
            value={draft.timezone}
            onChange={(e) => setDraft({ ...draft, timezone: e.target.value })}
            className="w-full min-h-[42px] px-3.5 rounded-[10px] bg-[#F7F8F5] dark:bg-[#0B110E] border border-[#DCE2D8] dark:border-[#26352D] text-sm text-[#18201B] dark:text-[#F2F5F2] focus:outline-none focus:border-[#14532D] dark:focus:border-[#34D399]"
          >
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
          <p className="text-xs text-[#526056] dark:text-[#9CAE9E]">{copy.timezoneHint}</p>
        </div>

        <div className="pt-5 border-t border-[#E8EDE5] dark:border-[#1C2922] space-y-3">
          <h2 className="text-base font-semibold text-[#18201B] dark:text-[#F2F5F2]">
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
            <label
              key={key}
              className="flex items-center gap-3 min-h-[36px] cursor-pointer text-xs sm:text-sm text-[#18201B] dark:text-[#F2F5F2]"
            >
              <input
                type="checkbox"
                checked={Boolean(draft[key])}
                onChange={(e) => setDraft({ ...draft, [key]: e.target.checked })}
                className="w-4 h-4 accent-[#14532D]"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <div className="pt-5 border-t border-[#E8EDE5] dark:border-[#1C2922] space-y-3">
          <h2 className="text-base font-semibold text-[#18201B] dark:text-[#F2F5F2]">
            {copy.channelsTitle}
          </h2>
          <label className="flex items-center gap-3 min-h-[36px] cursor-pointer text-xs sm:text-sm text-[#18201B] dark:text-[#F2F5F2]">
            <input
              type="checkbox"
              checked={draft.inAppEnabled}
              onChange={(e) => setDraft({ ...draft, inAppEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#14532D]"
            />
            <span>{copy.inAppChannelLabel}</span>
          </label>
          <label className="flex items-center gap-3 min-h-[36px] cursor-pointer text-xs sm:text-sm text-[#18201B] dark:text-[#F2F5F2]">
            <input
              type="checkbox"
              checked={draft.pushEnabled}
              onChange={(e) => setDraft({ ...draft, pushEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#14532D]"
            />
            <span>{copy.pushChannelLabel}</span>
          </label>

          <div className="rounded-[12px] fqi-surface-subtle p-3.5 space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-wider font-semibold text-[#526056] dark:text-[#9CAE9E]">
              Future Features — Not Active in This Build
            </p>
            <label className="flex items-center gap-3 min-h-[28px] text-xs text-[#526056] dark:text-[#9CAE9E] cursor-not-allowed">
              <input type="checkbox" checked={false} disabled className="w-4 h-4 accent-[#565E59]" />
              <span>Closed-Tab Background Web Push Notifications (Future Feature)</span>
            </label>
            <label className="flex items-center gap-3 min-h-[28px] text-xs text-[#526056] dark:text-[#9CAE9E] cursor-not-allowed">
              <input type="checkbox" checked={false} disabled className="w-4 h-4 accent-[#565E59]" />
              <span>{copy.emailChannelLabel}</span>
            </label>
          </div>
          <p className="text-xs text-[#526056] dark:text-[#9CAE9E]">{copy.emailChannelNote}</p>
        </div>

        <div className="pt-5 border-t border-[#E8EDE5] dark:border-[#1C2922] space-y-3">
          <h2 className="text-base font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
            <span>Privacy &amp; Governance</span>
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => onNavigatePage('privacy')}
              className="px-3 py-2 rounded-[10px] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-[#18201B] dark:text-[#F2F5F2] font-medium cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('terms')}
              className="px-3 py-2 rounded-[10px] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-[#18201B] dark:text-[#F2F5F2] font-medium cursor-pointer"
            >
              Terms of Service
            </button>
            {onOpenCookieSettings && (
              <button
                type="button"
                onClick={onOpenCookieSettings}
                className="px-3 py-2 rounded-[10px] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-[#18201B] dark:text-[#F2F5F2] font-medium cursor-pointer"
              >
                Cookie Preferences
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#E8EDE5] dark:border-[#1C2922]">
          {savedNotice ? (
            <span className="text-xs font-semibold text-[#14532D] dark:text-[#34D399] inline-flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>{copy.savedMsg}</span>
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="min-h-[42px] px-5 py-2 rounded-[10px] bg-[#14532D] hover:bg-[#0F3F22] text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
          >
            {copy.saveBtn}
          </button>
        </div>
      </form>
    </section>
  );
};
