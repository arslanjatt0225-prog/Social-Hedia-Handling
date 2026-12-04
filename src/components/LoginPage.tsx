import {
  Ban,
  BellRing,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { motion } from 'motion/react';
import React, { useEffect, useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { PRIMARY_ADMIN_EMAIL } from '../utils/authConfig';
import { THEME_PALETTES } from '../utils/themePalettes';
import { AcademyLogo } from './AcademyLogo';
import { PWAInstallButton } from './PWAInstallButton';

export function LoginPage() {
  const {
    user,
    account,
    publicBranding,
    signInWithGoogle,
    signInWithGoogleRedirect,
    signInWithEmail,
    requestAccessWithEmail,
    resendVerificationEmail,
    refreshAuthSession,
    signOutUser,
    updateOwnPendingRequest,
    authLoading,
    authError,
    showGoogleRedirectFallback,
    needsVerification,
  } = usePlanner();

  const palette = THEME_PALETTES[publicBranding.themePalette] ?? THEME_PALETTES.emerald;

  const [mode, setMode] = useState<'signin' | 'request'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Pending note editor state
  const [pendingName, setPendingName] = useState('');
  const [pendingNote, setPendingNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    if (account) {
      setPendingName(account.displayName);
      setPendingNote(account.requestMessage);
    }
  }, [account]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (authLoading) return;
    if (mode === 'signin') {
      if (!email.trim() || !password) return;
      void signInWithEmail(email, password);
    } else {
      if (!displayName.trim() || !email.trim() || !password) return;
      void requestAccessWithEmail({
        displayName,
        email,
        password,
        requestMessage,
      });
    }
  };

  const handleSavePendingNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingNote(true);
    try {
      await updateOwnPendingRequest(pendingName, pendingNote);
    } finally {
      setSavingNote(false);
    }
  };

  const showApprovalGate = Boolean(user && user.emailVerified && account && account.approvalStatus !== 'approved');

  return (
    <div className="min-h-[100dvh] bg-white lg:bg-[#EEF2F7] flex flex-col lg:justify-center lg:py-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="flex-1 lg:flex-none lg:max-w-4xl w-full lg:mx-auto flex flex-col lg:grid lg:grid-cols-12 bg-white lg:border lg:border-slate-200 lg:rounded-2xl lg:shadow-xl overflow-hidden"
      >
        {/* Top Mobile App Header / Left Desktop Brand Panel */}
        <div className="lg:col-span-5 bg-[#0B132B] text-white pt-safe px-5 pt-5 pb-10 sm:px-7 lg:p-8 flex flex-col justify-between gap-4 lg:gap-6 relative overflow-hidden shrink-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-56 h-56 rounded-full bg-emerald-500/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-56 h-56 rounded-full bg-sky-500/15 blur-3xl"
          />

          <div className="relative space-y-3 lg:space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AcademyLogo
                  logoUrl={publicBranding.logoUrl}
                  logoVersion={publicBranding.logoVersion}
                  logoShape={publicBranding.logoShape}
                  academyName={publicBranding.academyName}
                  className="w-11 h-11 lg:w-12 lg:h-12 ring-2 ring-white/20"
                />
                <div className="min-w-0">
                  <h1 className="font-display text-base sm:text-xl font-bold tracking-tight truncate">
                    {publicBranding.academyName}
                  </h1>
                  <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                    {publicBranding.tagline}
                  </p>
                </div>
              </div>
              <PWAInstallButton variant="compact" darkSurface />
            </div>

            <div className="hidden lg:block">
              <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-white">
                Monthly Social Content & Story Workflow
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                Plan every monthly post and linked Story, track creative readiness, receive 2-hour schedule reminders, and manage team permissions.
              </p>
            </div>
          </div>

          <div className="relative hidden lg:block space-y-2.5 text-xs sm:text-sm text-slate-200">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0">
                <CalendarDays className="w-3.5 h-3.5 text-white" aria-hidden="true" />
              </span>
              <span>Monthly schedule with independent Post & Story creatives</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shrink-0">
                <BellRing className="w-3.5 h-3.5 text-white" aria-hidden="true" />
              </span>
              <span>Automatic 2-hour reminders anchored to planned time</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shrink-0">
                <Layers className="w-3.5 h-3.5 text-white" aria-hidden="true" />
              </span>
              <span>Admin-approved team roles & permissions</span>
            </div>
          </div>
        </div>

        {/* Bottom App Sheet on Mobile / Right Panel on Desktop */}
        <div className="relative flex-1 -mt-5 lg:mt-0 rounded-t-3xl lg:rounded-none lg:col-span-7 px-5 pt-6 pb-8 pb-safe sm:p-8 flex flex-col justify-start lg:justify-center bg-white">
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-4 lg:hidden" aria-hidden="true" />
          <div className="max-w-md w-full mx-auto space-y-4">
            {needsVerification && user ? (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Email Verification Required</span>
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Verify your email address
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  We sent a verification link to <strong className="text-slate-900">{user.email}</strong>. Click the link in your inbox, then press the refresh button below.
                </p>

                {authError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium"
                  >
                    {authError}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => void refreshAuthSession()}
                    disabled={authLoading}
                    className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[42px] ${palette.primaryBtn}`}
                  >
                    {authLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>I Have Verified</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void resendVerificationEmail()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold min-h-[42px]"
                  >
                    Resend Email
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 pt-1"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign out and use another account</span>
                </button>
              </div>
            ) : showApprovalGate && account ? (
              <div className="space-y-4">
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                    account.approvalStatus === 'pending'
                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {account.approvalStatus === 'pending' ? (
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {account.approvalStatus === 'pending'
                      ? 'Pending Administrator Approval'
                      : account.approvalStatus === 'rejected'
                      ? 'Access Request Declined'
                      : 'Account Disabled'}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {account.approvalStatus === 'pending'
                      ? 'Your access request is awaiting approval'
                      : account.approvalStatus === 'rejected'
                      ? 'Your access request was declined'
                      : 'Your workspace access is currently disabled'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    Signed in as <strong className="text-slate-900">{account.email}</strong>.{' '}
                    {account.approvalStatus === 'pending'
                      ? `An academy administrator (${PRIMARY_ADMIN_EMAIL}) must approve your account and assign permissions before you can enter the planner.`
                      : 'Please contact the academy administrator if you believe you need workspace access.'}
                  </p>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium"
                  >
                    {authError}
                  </div>
                )}

                {account.approvalStatus === 'pending' && (
                  <form
                    onSubmit={handleSavePendingNote}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                  >
                    <div>
                      <label
                        htmlFor="pending-name"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Your Name
                      </label>
                      <input
                        id="pending-name"
                        type="text"
                        value={pendingName}
                        onChange={(e) => setPendingName(e.target.value)}
                        maxLength={100}
                        className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg text-slate-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="pending-note"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Note for Admin (Campus / Role)
                      </label>
                      <input
                        id="pending-note"
                        type="text"
                        value={pendingNote}
                        onChange={(e) => setPendingNote(e.target.value)}
                        maxLength={300}
                        placeholder="e.g., Content coordinator for Main Campus"
                        className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg text-slate-900"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingNote}
                      className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors disabled:opacity-60"
                    >
                      {savingNote ? 'Updating...' : 'Update Request Details'}
                    </button>
                  </form>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void refreshAuthSession()}
                    disabled={authLoading}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold min-h-[40px] ${palette.primaryBtn}`}
                  >
                    <RefreshCw className={`w-4 h-4 ${authLoading ? 'animate-spin' : ''}`} />
                    <span>Check Approval Status</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold min-h-[40px]"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      <span>Approved Team Access</span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                      {mode === 'signin' ? 'Sign in to Workspace' : 'Request Team Access'}
                    </h2>
                  </div>
                </div>

                {/* Mode Switch */}
                <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setMode('signin')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                      mode === 'signin'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('request')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all inline-flex items-center justify-center gap-1.5 ${
                      mode === 'request'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Request Access</span>
                  </button>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium"
                  >
                    {authError}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                  {mode === 'request' && (
                    <div>
                      <label
                        htmlFor="login-name"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Full Name
                      </label>
                      <div className="relative">
                        <User
                          className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="login-name"
                          type="text"
                          required
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Your full name"
                          className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 min-h-[42px]"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="login-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={mode === 'signin' ? PRIMARY_ADMIN_EMAIL : 'you@almiftah.edu'}
                        className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 min-h-[42px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock
                        className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={mode === 'signin' ? 'Enter password' : 'Create password (min 6 chars)'}
                        className="w-full pl-9 pr-10 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 min-h-[42px]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {mode === 'request' && (
                    <div>
                      <label
                        htmlFor="login-req-note"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Role / Campus Note <span className="text-slate-400 font-normal">(optional)</span>
                      </label>
                      <input
                        id="login-req-note"
                        type="text"
                        maxLength={300}
                        value={requestMessage}
                        onChange={(e) => setRequestMessage(e.target.value)}
                        placeholder="e.g., Designing reels for Boys & Hifz campuses"
                        className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 min-h-[42px]"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all min-h-[44px] disabled:opacity-60 ${palette.primaryBtn}`}
                  >
                    {authLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>{mode === 'signin' ? 'Signing in...' : 'Submitting request...'}</span>
                      </>
                    ) : (
                      <span>
                        {mode === 'signin' ? 'Sign In to Workspace' : 'Submit Access Request'}
                      </span>
                    )}
                  </button>
                </form>

                <div className="relative flex items-center">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="shrink-0 px-3 text-xs text-slate-400 font-medium">or</span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                <button
                  type="button"
                  onClick={() => void signInWithGoogle(mode === 'request' ? requestMessage : undefined)}
                  disabled={authLoading}
                  className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm shadow-xs transition-all min-h-[44px] disabled:opacity-60"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>
                    {mode === 'signin'
                      ? 'Continue with Google'
                      : 'Request Access with Google'}
                  </span>
                </button>

                {showGoogleRedirectFallback && (
                  <button
                    type="button"
                    onClick={() =>
                      void signInWithGoogleRedirect(
                        mode === 'request' ? requestMessage : undefined
                      )
                    }
                    disabled={authLoading}
                    className="w-full py-2 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors disabled:opacity-60"
                  >
                    Having popup trouble on mobile? Try Google Redirect Sign-In
                  </button>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>
                    New accounts require admin approval ({PRIMARY_ADMIN_EMAIL}) before workspace entry.
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
