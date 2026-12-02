import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Archive,
  BarChart3,
  Check,
  Download,
  History,
  LogIn,
  LogOut,
  Mail,
  Settings,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import type {
  AppPage,
  PantryItem,
  ScanHistoryEntry,
  UserSettingsRecord,
} from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';
import type { LocalGuestProfile } from '../utils/localAuth';

interface UserProfileViewProps {
  language: SupportedLanguage;
  user: User | null;
  guestProfile: LocalGuestProfile | null;
  isAdmin: boolean;
  pantryItems: PantryItem[];
  scanHistory: ScanHistoryEntry[];
  settings: UserSettingsRecord;
  onUpdateDisplayName: (displayName: string) => Promise<void>;
  onNavigatePage: (page: AppPage) => void;
  onSignOut: () => void;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  language,
  user,
  guestProfile,
  isAdmin,
  pantryItems,
  scanHistory,
  settings,
  onUpdateDisplayName,
  onNavigatePage,
  onSignOut,
}) => {
  const copy = APP20_STRINGS[language].settings;
  const routes = APP20_STRINGS[language].routes;
  const [nameInput, setNameInput] = useState(
    user?.displayName || user?.email?.split('@')[0] || guestProfile?.displayName || ''
  );
  const [nameSaving, setNameSaving] = useState(false);
  const [nameSavedNotice, setNameSavedNotice] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    setNameInput(
      user?.displayName || user?.email?.split('@')[0] || guestProfile?.displayName || ''
    );
  }, [user, guestProfile]);

  const isSignedIn = Boolean(user || guestProfile);
  const activeCount = pantryItems.filter((item) => item.status === 'active').length;
  const consumedCount = pantryItems.filter((item) => item.status === 'consumed').length;

  const displayName = user
    ? user.displayName || user.email?.split('@')[0] || 'Account Member'
    : guestProfile
      ? guestProfile.displayName || 'Guest Session'
      : 'Visitor';

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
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
      setNameError(err instanceof Error ? err.message : 'Unable to update display name.');
    } finally {
      setNameSaving(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: user
        ? {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            emailVerified: user.emailVerified,
          }
        : { mode: guestProfile ? 'guest' : 'local' },
      settings,
      pantryItems,
      scanHistory,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `food-quality-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#14532D] dark:text-[#34D399]">
            Account Identity
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F5F2] mt-1">
            Profile &amp; Data Summary
          </h1>
          <p className="text-sm text-[#526056] dark:text-[#9CAE9E] mt-1">
            Manage your personal profile, account verification status, and stored pantry records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigatePage('settings')}
            className="min-h-[40px] px-4 py-2 rounded-[10px] bg-white dark:bg-[#121B16] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-2 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
            <span>{routes.settings}</span>
          </button>

          {isSignedIn ? (
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[40px] px-4 py-2 rounded-[10px] border border-[#DCE2D8] dark:border-[#26352D] bg-white dark:bg-[#121B16] hover:border-[#B91C1C] text-xs font-semibold text-[#B91C1C] dark:text-[#F87171] inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigatePage('login')}
              className="min-h-[40px] px-4 py-2 rounded-[10px] bg-[#14532D] hover:bg-[#0F3F22] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Identity & Verification Card */}
      <div className="fqi-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-[12px] bg-[#14532D] text-white text-xl font-semibold flex items-center justify-center shrink-0">
              {displayName.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 space-y-1">
              <h2 className="text-xl font-semibold text-[#18201B] dark:text-[#F2F5F2] truncate">
                {displayName}
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#526056] dark:text-[#9CAE9E]">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>{user?.email || (guestProfile ? 'Local device guest session' : 'Not signed in')}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#14532D] dark:text-[#34D399]">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {user
                      ? user.emailVerified
                        ? copy.verifiedBadge
                        : copy.unverifiedBadge
                      : guestProfile
                        ? copy.guestBadge
                        : 'Local Preview'}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user && !user.emailVerified && (
              <button
                type="button"
                onClick={() => onNavigatePage('verify-email')}
                className="min-h-[40px] px-4 py-2 rounded-[10px] bg-[#B45309] text-white text-xs font-semibold cursor-pointer"
              >
                {routes.verifyEmail}
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigatePage('admin')}
                className="min-h-[40px] px-4 py-2 rounded-[10px] bg-[#E8F3EC] dark:bg-[#34D399]/15 text-[#14532D] dark:text-[#34D399] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{routes.admin}</span>
              </button>
            )}
          </div>
        </div>

        {user && (
          <form
            onSubmit={(e) => void handleSaveName(e)}
            className="pt-5 border-t border-[#E8EDE5] dark:border-[#1C2922] space-y-2.5"
          >
            <label
              htmlFor="profile-display-name"
              className="text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-1.5"
            >
              <UserIcon className="w-3.5 h-3.5 text-[#14532D] dark:text-[#34D399]" />
              <span>{copy.displayNameLabel}</span>
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <input
                id="profile-display-name"
                type="text"
                maxLength={120}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="flex-1 min-h-[42px] px-3.5 rounded-[10px] bg-[#F7F8F5] dark:bg-[#0B110E] border border-[#DCE2D8] dark:border-[#26352D] text-sm text-[#18201B] dark:text-[#F2F5F2] focus:outline-none focus:border-[#14532D] dark:focus:border-[#34D399]"
              />
              <button
                type="submit"
                disabled={nameSaving}
                className="min-h-[42px] px-4 py-2 rounded-[10px] bg-[#14532D] hover:bg-[#0F3F22] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                {copy.updateNameBtn}
              </button>
            </div>
            {nameError && <p className="text-xs text-[#B91C1C] dark:text-[#F87171]">{nameError}</p>}
            {nameSavedNotice && (
              <p className="text-xs text-[#14532D] dark:text-[#34D399] inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>{copy.nameUpdatedMsg}</span>
              </p>
            )}
          </form>
        )}
      </div>

      {/* Real Activity Summary */}
      <div className="fqi-card grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E8EDE5] dark:divide-[#1C2922]">
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">Active Pantry Items</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#18201B] dark:text-[#F2F5F2]">
            {activeCount}
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">Items Used / Consumed</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#14532D] dark:text-[#34D399]">
            {consumedCount}
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">Recorded Scans</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#18201B] dark:text-[#F2F5F2]">
            {scanHistory.length}
          </p>
        </div>
      </div>

      {/* Data Portability & Quick Account Navigation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="fqi-card p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2]">
            Export Stored Account Records
          </h3>
          <p className="text-xs text-[#526056] dark:text-[#9CAE9E] leading-relaxed">
            Download a local JSON snapshot of your tracked pantry inventory, scan history logs, and reminder preferences.
          </p>
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[40px] px-4 py-2 rounded-[10px] bg-[#EFF2EC] dark:bg-[#1A2620] hover:bg-[#DCE2D8] dark:hover:bg-[#26352D] text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
            <span>Download JSON Backup</span>
          </button>
        </div>

        <div className="fqi-card p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#18201B] dark:text-[#F2F5F2]">
            Related Data Screens
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigatePage('inventory')}
              className="min-h-[40px] px-3 py-2 rounded-[10px] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-medium text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-2 cursor-pointer"
            >
              <Archive className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
              <span>{routes.inventory}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('history')}
              className="min-h-[40px] px-3 py-2 rounded-[10px] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-medium text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-2 cursor-pointer"
            >
              <History className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
              <span>{routes.history}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('insights')}
              className="min-h-[40px] px-3 py-2 rounded-[10px] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-medium text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-2 cursor-pointer"
            >
              <BarChart3 className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
              <span>{routes.insights}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('settings')}
              className="min-h-[40px] px-3 py-2 rounded-[10px] border border-[#DCE2D8] dark:border-[#26352D] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] text-xs font-medium text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center gap-2 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
              <span>{routes.settings}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
