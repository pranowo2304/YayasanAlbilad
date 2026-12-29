import React, { useState } from 'react';
import { FoundationSettings, UserAccess, UserRole } from '../types';
import { firebaseProjectId } from '../firebase';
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
  UserPlus,
  KeyRound,
} from 'lucide-react';

type AuthFormMode = 'login' | 'activate' | 'reset';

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
  onEmailActivate: (email: string, password: string) => Promise<void>;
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
  onEmailActivate,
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
  const [confirmPassword, setConfirmPassword] = useState('');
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

    if (mode === 'activate') {
      if (password !== confirmPassword) {
        setLocalError('Konfirmasi password tidak cocok.');
        return;
      }
      await onEmailActivate(trimmedEmail, password);
      return;
    }

    await onEmailSignIn(trimmedEmail, password);
  };

  const activeError = localError || authError;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Minimal Top Bar */}
      <header className="bg-emerald-900 text-white border-b border-emerald-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-amber-500 text-emerald-950 flex items-center justify-center font-bold text-lg shrink-0 overflow-hidden">
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={settings.name}
                  className="h-8 w-8 object-contain"
                />
              ) : (
                <span>🕌</span>
              )}
            </div>
            <span className="font-serif font-bold text-base sm:text-lg truncate">
              {settings.name || 'Yayasan Masjid Al Bilad'}
            </span>
          </div>

          <button
            type="button"
            onClick={onBackToPortal}
            className="text-emerald-100 hover:text-white text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-lg hover:bg-emerald-800/80 transition flex items-center space-x-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Portal Publik</span>
          </button>
        </div>
      </header>

      {/* Main Centered Login Panel */}
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-12">
        <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold font-serif text-slate-900 dark:text-white">
              Login Pengurus & Admin
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Masuk menggunakan email akun yang sudah terdaftar di{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Master User & Role
              </span>{' '}
              atau akun Google resmi {settings.name || 'Yayasan Masjid Al Bilad'}.
            </p>
          </div>

          {/* Info Notice */}
          {authNotice && (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 text-xs text-emerald-800 dark:text-emerald-200 flex items-start space-x-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              <p className="leading-relaxed font-medium">{authNotice}</p>
            </div>
          )}

          {/* Error Feedback */}
          {activeError && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl p-4 text-xs text-rose-700 dark:text-rose-300 flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <p className="font-semibold leading-relaxed">{activeError}</p>
                {activeError.includes('Authorized domains') && (
                  <a
                    href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block underline font-semibold text-rose-800 dark:text-rose-200 hover:opacity-80"
                  >
                    Buka Firebase Console → Authorized domains
                  </a>
                )}
                {activeError.includes('Sign-in method') && (
                  <a
                    href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block underline font-semibold text-rose-800 dark:text-rose-200 hover:opacity-80"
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
            <div className="py-6 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Memverifikasi akses akun terdaftar...
              </p>
            </div>
          ) : needsEmailVerification ? (
            /* State B: Email Verification Pending */
            <div className="space-y-4">
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
                <p className="font-bold text-sm">Verifikasi Email Diperlukan</p>
                <p className="leading-relaxed">
                  Tautan verifikasi telah dikirim ke{' '}
                  <span className="font-mono font-semibold">{authUserEmail}</span>. Silakan buka
                  inbox/spam email Anda dan klik tautan verifikasi untuk mengaktifkan akses sistem.
                </p>
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onRecheckVerification}
                  disabled={isSigningIn}
                  className="w-full bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-bold py-3 px-5 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSigningIn ? 'Memeriksa...' : 'Saya Sudah Verifikasi (Cek Ulang)'}</span>
                </button>
                <button
                  type="button"
                  onClick={onResendVerification}
                  disabled={isSigningIn}
                  className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2.5 px-5 rounded-xl transition cursor-pointer text-sm"
                >
                  Kirim Ulang Email Verifikasi
                </button>
                <button
                  type="button"
                  onClick={onSignOutAccount}
                  className="w-full text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium py-2 text-xs cursor-pointer"
                >
                  Gunakan Akun Lain
                </button>
              </div>
            </div>
          ) : hasValidSession ? (
            /* State C: Active Verified Session Ready to Enter */
            <div className="space-y-5">
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
                <p className="font-semibold">Sesi Akun Terverifikasi</p>
                {resolvedUserAccess?.name && (
                  <p className="font-bold text-sm text-emerald-950 dark:text-white">
                    {resolvedUserAccess.name}
                  </p>
                )}
                <p className="font-mono text-emerald-800 dark:text-emerald-300">{authUserEmail}</p>
                <p className="text-emerald-700 dark:text-emerald-400">
                  Role terdaftar: <span className="font-bold">{resolvedUserAccess?.role || selectedRole}</span>
                </p>
              </div>

              {isSuperAdminAccount && (
                <div className="space-y-2">
                  <label
                    htmlFor="login-role-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Mode Tampilan Peran
                  </label>
                  <select
                    id="login-role-select"
                    value={selectedRole}
                    onChange={(e) => onSelectRole(e.target.value as UserRole)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {ROLE_OPTIONS.find((r) => r.value === selectedRole)?.desc}
                  </p>
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onContinueWithSession}
                  className="w-full bg-emerald-700 hover:bg-emerald-600 text-white font-bold py-3 px-5 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Masuk ke Dashboard Pengurus & Admin</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOutAccount}
                  disabled={isSigningIn}
                  className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2.5 px-5 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Ganti Akun</span>
                </button>
              </div>
            </div>
          ) : (
            /* State D: Sign-In Forms (Registered User Email/Password + Google) */
            <div className="space-y-5">
              {/* Sub-mode Toggle: Login vs Aktivasi Akun Terdaftar */}
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center space-x-1.5 ${
                    mode === 'login' || mode === 'reset'
                      ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Masuk Akun User</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('activate')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center space-x-1.5 ${
                    mode === 'activate'
                      ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Aktivasi Akun Baru</span>
                </button>
              </div>

              {/* Email & Password Form */}
              <form onSubmit={handleFormSubmit} className="space-y-4">
                {mode === 'activate' && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-3 leading-relaxed">
                    Khusus pengguna yang emailnya sudah didaftarkan oleh Admin di{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Master User & Role
                    </span>{' '}
                    dan baru pertama kali membuat password login.
                  </p>
                )}

                {mode === 'reset' && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-3 leading-relaxed">
                    Masukkan email akun terdaftar Anda untuk menerima tautan reset password.
                  </p>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="login-email-input"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Email Akun Terdaftar
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-email-input"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="contoh: bendahara@albilad.or.id"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="login-password-input"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        {mode === 'activate' ? 'Buat Password Baru' : 'Password'}
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => switchMode('reset')}
                          className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          Lupa password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-password-input"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete={mode === 'activate' ? 'new-password' : 'current-password'}
                        placeholder="Minimal 6 karakter"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'activate' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-confirm-password-input"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Konfirmasi Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-confirm-password-input"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        placeholder="Ulangi password baru"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSigningIn}
                  className="w-full bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-bold py-3 px-5 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
                >
                  {mode === 'activate' ? (
                    <UserPlus className="w-4 h-4" />
                  ) : mode === 'reset' ? (
                    <Mail className="w-4 h-4" />
                  ) : (
                    <LogIn className="w-4 h-4" />
                  )}
                  <span>
                    {isSigningIn
                      ? 'Memproses...'
                      : mode === 'activate'
                        ? 'Aktifkan Akun & Kirim Verifikasi'
                        : mode === 'reset'
                          ? 'Kirim Link Reset Password'
                          : 'Masuk dengan Akun User'}
                  </span>
                </button>

                {mode === 'reset' && (
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="w-full text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 py-1 cursor-pointer"
                  >
                    Kembali ke form login
                  </button>
                )}
              </form>

              {/* Divider */}
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                <span className="shrink mx-3 text-xs text-slate-400 dark:text-slate-500">
                  atau masuk cepat
                </span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              </div>

              {/* Google Sign-In Alternative */}
              {authUserEmail && authError ? (
                <button
                  type="button"
                  onClick={onSwitchAccount}
                  disabled={isSigningIn}
                  className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-800 dark:text-slate-100 font-semibold py-2.5 px-5 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer text-sm border border-slate-200 dark:border-slate-700"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{isSigningIn ? 'Menghubungkan...' : 'Ganti Akun Google'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={isSigningIn}
                  className="w-full bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-800 dark:text-slate-100 font-semibold py-2.5 px-5 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer text-sm border border-slate-200 dark:border-slate-700 shadow-2xs"
                >
                  <LogIn className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>{isSigningIn ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}</span>
                </button>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Hanya akun berstatus <span className="font-semibold">Aktif</span> di daftar Master User &
            Role yang dapat mengakses dashboard keuangan yayasan.
          </div>
        </div>
      </main>
    </div>
  );
};
