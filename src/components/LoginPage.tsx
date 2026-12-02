import {
  Award,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import React, { useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { ADMIN_EMAIL } from '../utils/authConfig';
import { THEME_PALETTES } from '../utils/themePalettes';
import { AcademyLogo } from './AcademyLogo';

export function LoginPage() {
  const {
    publicBranding,
    signInWithGoogle,
    signInWithEmail,
    resendVerificationEmail,
    authLoading,
    authError,
    needsVerification,
  } = usePlanner();

  const palette = THEME_PALETTES[publicBranding.themePalette] ?? THEME_PALETTES.emerald;
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || authLoading) return;
    void signInWithEmail(email, password);
  };

  return (
    <div className="min-h-screen bg-[#EEF2F7] flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden"
      >
        {/* Left Dark Navy Brand Panel matching dashboard sidebar */}
        <div className="lg:col-span-6 bg-[#0B132B] text-white p-8 sm:p-10 flex flex-col justify-between gap-8 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-emerald-500/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-sky-500/15 blur-3xl"
          />

          <div className="relative space-y-6">
            <div className="flex items-center gap-3.5">
              <AcademyLogo
                logoUrl={publicBranding.logoUrl}
                logoShape={publicBranding.logoShape}
                academyName={publicBranding.academyName}
                className="w-14 h-14 ring-2 ring-white/20"
              />
              <div className="min-w-0">
                <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight truncate">
                  {publicBranding.academyName}
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 truncate">
                  {publicBranding.tagline}
                </p>
              </div>
            </div>

            <div className="pt-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug text-white">
                Manage every campus campaign, daily log, and milestone in one workspace.
              </h2>
              <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                Authorized administration portal for planning reels, carousels, daily post tracking, campus analytics, and team consistency rewards.
              </p>
            </div>
          </div>

          <div className="relative space-y-3 text-sm text-slate-200">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0">
                <CalendarDays className="w-4 h-4 text-white" aria-hidden="true" />
              </span>
              <span>Month, Week & List views with creative attachments</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-4 h-4 text-white" aria-hidden="true" />
              </span>
              <span>Daily Post Tracking with mandatory miss reasons</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4 text-white" aria-hidden="true" />
              </span>
              <span>Points, streaks, levels, and achievement badges</span>
            </div>
          </div>
        </div>

        {/* Right Admin Sign-In Form */}
        <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center bg-white">
          <div className="max-w-sm w-full mx-auto space-y-5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Admin-Only Access</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                Sign in to Workspace
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Public registration is disabled. Sign in with the authorized administrator account.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700 font-medium space-y-2"
              >
                <p>{authError}</p>
                {needsVerification && (
                  <button
                    type="button"
                    onClick={() => void resendVerificationEmail()}
                    className="text-xs font-semibold underline text-rose-800 hover:text-rose-950"
                  >
                    Send verification email now
                  </button>
                )}
              </div>
            )}

            {/* Admin Email & Password Form */}
            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="login-admin-email"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Administrator Email
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={ADMIN_EMAIL}
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-admin-password"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 min-h-[44px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className={`w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-all min-h-[46px] disabled:opacity-60 ${palette.primaryBtn}`}
              >
                {authLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <span>Sign In to Dashboard</span>
                )}
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="shrink-0 px-3 text-xs text-slate-400 font-medium">or</span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={authLoading}
              className="w-full flex items-center justify-center gap-3 px-5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm shadow-xs transition-all min-h-[46px] disabled:opacity-60"
            >
              <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
              <span>Continue with Google ({ADMIN_EMAIL})</span>
            </button>

            <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Protected by Firebase Authentication & Security Rules</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
