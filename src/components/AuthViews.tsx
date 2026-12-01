import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogIn,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import type { AppPage } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { APP20_STRINGS } from '../i18n/app20Strings';

interface AuthViewsProps {
  mode: 'login' | 'register' | 'forgot-password' | 'verify-email';
  language: SupportedLanguage;
  user: User | null;
  onNavigatePage: (page: AppPage) => void;
  onGuestSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onVerifiedSuccess: () => void;
}

function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/email-already-in-use') return 'An account already exists with this email address.';
  if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect email address or password.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (code === 'auth/weak-password') {
    return 'Password is too weak. Use at least 8 characters with letters and numbers.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in window was closed before completing login.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Browser blocked the sign-in popup. Please allow popups or try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This app domain is not yet listed under Firebase Console -> Authentication -> Settings -> Authorized domains.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while contacting Firebase Authentication. Check your connection and try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not yet enabled in Firebase Console -> Authentication -> Sign-in method. Use Google Sign-In or enable Email/Password there.';
  }
  return err instanceof Error ? err.message : 'Authentication request failed.';
}

export const AuthViews: React.FC<AuthViewsProps> = ({
  mode,
  language,
  user,
  onNavigatePage,
  onGuestSignIn,
  onSignOut,
  onVerifiedSuccess,
}) => {
  const copy = APP20_STRINGS[language].auth;
  const [name, setName] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        onNavigatePage('verify-email');
      } else {
        onVerifiedSuccess();
      }
    } catch (err) {
      setErrorMsg(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (password.length < 8) {
      setErrorMsg(copy.passwordShort);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(copy.passwordMismatch);
      return;
    }
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
      }
      await sendEmailVerification(cred.user);
      setInfoMsg(copy.verifySentMsg);
      onNavigatePage('verify-email');
    } catch (err) {
      setErrorMsg(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfoMsg(copy.resetSentMsg);
    } catch (err) {
      setErrorMsg(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setInfoMsg(copy.verifySentMsg);
    } catch (err) {
      setErrorMsg(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      if (auth.currentUser.emailVerified) {
        onVerifiedSuccess();
      } else {
        setErrorMsg(copy.verifyPendingNote);
      }
    } catch (err) {
      setErrorMsg(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onVerifiedSuccess();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setErrorMsg(friendlyAuthError(redirectErr));
          return;
        }
      }
      setErrorMsg(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="max-w-lg mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="bv-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-[#087F5B] dark:text-[#22C55E]">
            {mode === 'register' ? (
              <UserPlus className="w-4 h-4" />
            ) : mode === 'forgot-password' ? (
              <KeyRound className="w-4 h-4" />
            ) : mode === 'verify-email' ? (
              <MailCheck className="w-4 h-4" />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
            <span>Food Quality Identifier</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1F2937] dark:text-slate-100">
            {mode === 'register'
              ? copy.registerTitle
              : mode === 'forgot-password'
                ? copy.resetTitle
                : mode === 'verify-email'
                  ? copy.verifyTitle
                  : copy.loginTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {mode === 'register'
              ? copy.registerSubtitle
              : mode === 'forgot-password'
                ? copy.resetSubtitle
                : mode === 'verify-email'
                  ? copy.verifySubtitle
                  : copy.loginSubtitle}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 p-3.5 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2"
          >
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div
            role="status"
            className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-500/35 p-3.5 text-xs text-[#066346] dark:text-emerald-200 flex items-start gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#087F5B]" />
            <span>{infoMsg}</span>
          </div>
        )}

        {mode === 'verify-email' && (
          <div className="space-y-3">
            {user?.email && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 p-3 text-xs font-mono text-slate-700 dark:text-slate-300">
                {user.email}
              </div>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRefreshVerification()}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#087F5B] hover:bg-[#066346] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              <span>{copy.refreshVerifyBtn}</span>
            </button>
            <button
              type="button"
              disabled={busy || !user}
              onClick={() => void handleResendVerification()}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-[#1F2937] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {copy.resendVerifyBtn}
            </button>
            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="font-semibold text-slate-600 dark:text-slate-400 hover:underline cursor-pointer"
              >
                {copy.signOutBtn}
              </button>
              <button
                type="button"
                onClick={() => onNavigatePage('landing')}
                className="font-semibold text-[#087F5B] dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {copy.backToLogin}
              </button>
            </div>
          </div>
        )}

        {mode === 'forgot-password' && (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div>
              <label htmlFor="auth-reset-email" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {copy.emailLabel}
              </label>
              <input
                id="auth-reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1F2937] dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#087F5B] hover:bg-[#066346] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{copy.sendResetBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('login')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F5B] dark:text-emerald-400 hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{copy.backToLogin}</span>
            </button>
          </form>
        )}

        {(mode === 'login' || mode === 'register') && (
          <>
            <form
              onSubmit={mode === 'register' ? handleRegisterSubmit : handleLoginSubmit}
              className="space-y-3.5"
            >
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {copy.nameLabel}
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1F2937] dark:text-slate-100"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {copy.emailLabel}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1F2937] dark:text-slate-100"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="auth-password" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {copy.passwordLabel}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => onNavigatePage('forgot-password')}
                      className="text-xs font-semibold text-[#087F5B] dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      {copy.forgotLink}
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1F2937] dark:text-slate-100"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-confirm-pw" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {copy.confirmPasswordLabel}
                  </label>
                  <input
                    id="auth-confirm-pw"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#1F2937] dark:text-slate-100"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#087F5B] hover:bg-[#066346] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{mode === 'register' ? copy.createAccountBtn : copy.signInBtn}</span>
              </button>
            </form>

            <div className="relative py-1 flex items-center justify-center">
              <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
              <span className="bg-white dark:bg-[#101828] px-3 text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">
                {copy.orDivider}
              </span>
              <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogle()}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-[#1F2937] dark:text-slate-100 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-[#087F5B] dark:text-emerald-400" />
                <span>{copy.googleBtn}</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  void onGuestSignIn().then(() => onVerifiedSuccess());
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#087F5B] dark:text-[#BEF264]" />
                <span>{copy.guestBtn}</span>
              </button>
            </div>

            <div className="pt-2 text-center text-xs">
              {mode === 'login' ? (
                <button
                  type="button"
                  onClick={() => onNavigatePage('register')}
                  className="font-semibold text-[#087F5B] dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {copy.noAccountLink}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigatePage('login')}
                  className="font-semibold text-[#087F5B] dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {copy.hasAccountLink}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
