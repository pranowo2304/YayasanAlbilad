import React, { useState } from 'react';
import { FoundationSettings, UserAccess, UserRole } from '../types';
import { firebaseAuthDomain, firebaseProjectId } from '../firebase';
import {
  ArrowLeft,
  LogIn,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
} from 'lucide-react';

type AuthFormMode = 'login' | 'reset';

interface LoginViewProps {
  settings: FoundationSettings;
  authUserEmail?: string | null;
  authEmailVerified?: boolean;
  resolvedUserAccess?: UserAccess | null;
  isSuperAdminAccount?: boolean;
  authError: string | null;
  authNotice: string | null;
  isSigningIn: boolean;
  isVerifyingAccess: boolean;
  selectedRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRecheckVerification: () => Promise<void>;
  onGoogleSignIn: () => void;
  onContinueWithSession: () => void;
  onSwitchAccount: () => void;
  onSignOutAccount: () => void;
  onBackToPortal: () => void;
  onClearMessages: () => void;
}

const ROLE_OPTIONS: Array<{ value: UserRole; label: string; desc: string }> = [
  {
    value: 'Super Admin',
    label: 'Super Admin / Pengurus Yayasan',
    desc: 'Akses penuh konsolidasi seluruh unit, COA, aset, dan pengaturan sistem',
  },
  {
    value: 'Bendahara Masjid',
    label: 'Bendahara Masjid Al Bilad',
    desc: 'Fokus pencatatan transaksi kas, ZISWAF, dan laporan unit Masjid',
  },
  {
    value: 'Bendahara TK',
    label: 'Bendahara TK Islam Al Bilad',
    desc: 'Fokus pengelolaan SPP, operasional, dan anggaran unit TK Islam',
  },
  {
    value: 'Bendahara Pesantren',
    label: 'Bendahara Pesantren Islam Al Bilad',
    desc: 'Fokus pengelolaan syahriyah santri, logistik, dan laporan Pesantren',
  },
];

export const LoginView: React.FC<LoginViewProps> = ({
  settings,
  authUserEmail,
  authEmailVerified = false,
  resolvedUserAccess,
  isSuperAdminAccount = false,
  authError,
  authNotice,
  isSigningIn,
  isVerifyingAccess,
  selectedRole,
  onSelectRole,
  onEmailSignIn,
  onPasswordReset,
  onResendVerification,
  onRecheckVerification,
  onGoogleSignIn,
  onContinueWithSession,
  onSwitchAccount,
  onSignOutAccount,
  onBackToPortal,
  onClearMessages,
}) => {
  const [mode, setMode] = useState<AuthFormMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const needsEmailVerification = Boolean(authUserEmail) && !authEmailVerified;
  const hasValidSession =
    Boolean(authUserEmail) && authEmailVerified && !authError && !isVerifyingAccess;

  const switchMode = (nextMode: AuthFormMode) => {
    setMode(nextMode);
    setLocalError(null);
    onClearMessages();
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearMessages();

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Masukkan alamat email akun user yang valid.');
      return;
    }

    if (mode === 'reset') {
      await onPasswordReset(trimmedEmail);
      return;
    }

    if (password.length < 6) {
      setLocalError('Password minimal 6 karakter.');
      return;
    }

    await onEmailSignIn(trimmedEmail, password);
  };

  const activeError = localError || authError;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-950 text-white flex flex-col">
      {/* Slim Top Bar */}
      <header className="border-b border-white/10 bg-emerald-950/60 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-amber-400 text-emerald-950 flex items-center justify-center font-bold text-base shrink-0 overflow-hidden shadow-sm">
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={settings.name}
                  className="h-7 w-7 object-contain"
                />
              ) : (
                <span>🕌</span>
              )}
            </div>
            <span className="font-serif font-bold text-sm sm:text-base tracking-tight text-white truncate">
              {settings.name || 'Yayasan Masjid Al Bilad'}
            </span>
          </div>

          <button
            type="button"
            onClick={onBackToPortal}
            className="text-emerald-100 hover:text-white text-xs font-semibold px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 transition flex items-center space-x-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Portal Publik</span>
          </button>
        </div>
      </header>

      {/* Main Centered Slim High-Contrast Login Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:py-8">
        <div className="w-full max-w-[376px] bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl shadow-black/45 ring-1 ring-white/20 dark:ring-emerald-400/20 overflow-hidden">
          {/* Crisp Top Accent Bar */}
          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 via-teal-500 to-amber-400" />

          <div className="px-6 py-6 space-y-4">
            {/* Compact Header */}
            <div className="text-center space-y-1.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-900 text-amber-400 flex items-center justify-center mx-auto shadow-md shadow-emerald-950/25">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h1 className="text-xl font-bold font-serif tracking-tight text-slate-950 dark:text-white">
                Login Pengurus & Admin
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Masuk dengan akun terdaftar atau Google resmi yayasan.
              </p>
            </div>

            {/* Info Notice */}
            {authNotice && (
              <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 rounded-xl px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-400" />
                <p className="leading-relaxed font-medium">{authNotice}</p>
              </div>
            )}

            {/* Error Feedback */}
            {activeError && (
              <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700 rounded-xl px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <div className="space-y-1">
                  <p className="font-semibold leading-relaxed">{activeError}</p>
                  {activeError.includes('Authorized domains') && (
                    <a
                      href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block underline font-bold text-rose-900 dark:text-rose-100 hover:opacity-80"
                    >
                      Buka Firebase Console → Authorized domains
                    </a>
                  )}
                  {activeError.includes('Sign-in method') && (
                    <a
                      href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block underline font-bold text-rose-900 dark:text-rose-100 hover:opacity-80"
                    >
                      Buka Firebase Console → Aktifkan Email/Password
                    </a>
                  )}
                  {authUserEmail && (
                    <p className="font-mono text-[11px] opacity-85">Akun aktif: {authUserEmail}</p>
                  )}
                </div>
              </div>
            )}

            {/* State A: Verifying Cloud Access */}
            {isVerifyingAccess ? (
              <div className="py-5 text-center space-y-2.5">
                <div className="w-7 h-7 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Memverifikasi akses akun terdaftar...
                </p>
              </div>
            ) : needsEmailVerification ? (
              /* State B: Email Verification Pending */
              <div className="space-y-3">
                <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-xl px-3.5 py-3 text-xs text-amber-950 dark:text-amber-200 space-y-1.5">
                  <p className="font-bold">Verifikasi Email Diperlukan</p>
                  <p className="leading-relaxed">
                    Tautan verifikasi dikirim ke{' '}
                    <span className="font-mono font-semibold">{authUserEmail}</span> dari{' '}
                    <span className="font-mono">noreply@{firebaseAuthDomain}</span>. Periksa folder{' '}
                    <span className="font-semibold">Kotak Masuk / Spam / Promosi</span> lalu tekan tombol di bawah.
                  </p>
                  <p className="leading-relaxed text-[11px] opacity-90">
                    Jika email tidak masuk, minta Super Admin mengklik <span className="font-bold">Aktivasi</span> pada akun Anda di menu Master User & Role agar bisa langsung masuk tanpa menunggu email.
                  </p>
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={onRecheckVerification}
                    disabled={isSigningIn}
                    className="w-full bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-bold py-2.5 px-4 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 cursor-pointer text-xs sm:text-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isSigningIn ? 'Memeriksa...' : 'Saya Sudah Verifikasi'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onResendVerification}
                    disabled={isSigningIn}
                    className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold py-2 px-4 rounded-xl transition cursor-pointer text-xs"
                  >
                    Kirim Ulang Email Verifikasi
                  </button>
                  <button
                    type="button"
                    onClick={onSignOutAccount}
                    className="w-full text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium py-1 text-xs cursor-pointer"
                  >
                    Gunakan Akun Lain
                  </button>
                </div>
              </div>
            ) : hasValidSession ? (
              /* State C: Active Verified Session Ready to Enter */
              <div className="space-y-3.5">
                <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3.5 py-3 text-xs text-emerald-950 dark:text-emerald-200 space-y-0.5">
                  <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Sesi Terverifikasi
                  </p>
                  {resolvedUserAccess?.name && (
                    <p className="font-bold text-sm text-slate-950 dark:text-white">
                      {resolvedUserAccess.name}
                    </p>
                  )}
                  <p className="font-mono text-[11px] text-emerald-900 dark:text-emerald-300 truncate">
                    {authUserEmail}
                  </p>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300 pt-0.5">
                    Role:{' '}
                    <span className="font-bold">{resolvedUserAccess?.role || selectedRole}</span>
                  </p>
                </div>

                {isSuperAdminAccount && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-role-select"
                      className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Mode Tampilan Peran
                    </label>
                    <select
                      id="login-role-select"
                      value={selectedRole}
                      onChange={(e) => onSelectRole(e.target.value as UserRole)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-700 cursor-pointer"
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={onContinueWithSession}
                    className="w-full bg-emerald-800 hover:bg-emerald-900 text-white font-bold py-2.5 px-4 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Masuk ke Dashboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSignOutAccount}
                    disabled={isSigningIn}
                    className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold py-2 px-4 rounded-xl transition flex items-center justify-center space-x-1.5 cursor-pointer text-xs"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Ganti Akun</span>
                  </button>
                </div>
              </div>
            ) : (
              /* State D: Slim High-Contrast Sign-In Form */
              <div className="space-y-3.5">
                <form onSubmit={handleFormSubmit} className="space-y-3">
                  {mode === 'reset' && (
                    <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 leading-relaxed">
                      Masukkan email terdaftar untuk menerima tautan reset password.
                    </p>
                  )}

                  <div className="space-y-1">
                    <label
                      htmlFor="login-email-input"
                      className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Email Akun
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-email-input"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="bendahara@albilad.or.id"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20 transition"
                      />
                    </div>
                  </div>

                  {mode !== 'reset' && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="login-password-input"
                          className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                        >
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => switchMode('reset')}
                          className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          Lupa password?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="login-password-input"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete="current-password"
                          placeholder="Masukkan password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-9 py-2 text-sm text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20 transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer p-0.5"
                          aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSigningIn}
                    className="w-full bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-bold py-2.5 px-4 rounded-xl shadow-md shadow-emerald-950/20 transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
                  >
                    {mode === 'reset' ? (
                      <Mail className="w-4 h-4" />
                    ) : (
                      <LogIn className="w-4 h-4" />
                    )}
                    <span>
                      {isSigningIn
                        ? 'Memproses...'
                        : mode === 'reset'
                          ? 'Kirim Link Reset'
                          : 'Masuk'}
                    </span>
                  </button>

                  {mode === 'reset' && (
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="w-full text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 py-0.5 cursor-pointer"
                    >
                      Kembali ke form login
                    </button>
                  )}
                </form>

                {/* Divider */}
                <div className="relative flex items-center">
                  <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                  <span className="shrink mx-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    atau
                  </span>
                  <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                </div>

                {/* Google Sign-In Button */}
                {authUserEmail && authError ? (
                  <button
                    type="button"
                    onClick={onSwitchAccount}
                    disabled={isSigningIn}
                    className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white disabled:opacity-60 text-white dark:text-slate-950 font-semibold py-2.5 px-4 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer text-xs sm:text-sm"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{isSigningIn ? 'Menghubungkan...' : 'Ganti Akun Google'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onGoogleSignIn}
                    disabled={isSigningIn}
                    className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 disabled:opacity-60 text-white dark:text-slate-950 font-semibold py-2.5 px-4 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer text-xs sm:text-sm shadow-sm"
                  >
                    <LogIn className="w-3.5 h-3.5 text-amber-400 dark:text-emerald-700" />
                    <span>{isSigningIn ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
