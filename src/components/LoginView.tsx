import React from 'react';
import { FoundationSettings, UserRole } from '../types';
import { firebaseProjectId } from '../firebase';
import { ArrowLeft, LogIn, ShieldCheck, RefreshCw, AlertCircle } from 'lucide-react';

interface LoginViewProps {
  settings: FoundationSettings;
  authUserEmail?: string | null;
  authError: string | null;
  isSigningIn: boolean;
  isVerifyingAccess: boolean;
  selectedRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  onGoogleSignIn: () => void;
  onContinueWithSession: () => void;
  onSwitchAccount: () => void;
  onBackToPortal: () => void;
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
  authError,
  isSigningIn,
  isVerifyingAccess,
  selectedRole,
  onSelectRole,
  onGoogleSignIn,
  onContinueWithSession,
  onSwitchAccount,
  onBackToPortal,
}) => {
  const hasValidSession = Boolean(authUserEmail) && !authError && !isVerifyingAccess;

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
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-14">
        <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold font-serif text-slate-900 dark:text-white">
              Login Pengurus & Admin
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Masuk dengan akun Google resmi pengurus atau administrator {settings.name || 'Yayasan Masjid Al Bilad'} untuk mengakses sistem keuangan terpadu.
            </p>
          </div>

          {/* Role Selection */}
          <div className="space-y-2">
            <label
              htmlFor="login-role-select"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Masuk Sebagai (Peran Pengurus)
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

          {/* Error Feedback */}
          {authError && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl p-4 text-xs text-rose-700 dark:text-rose-300 flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <p className="font-semibold leading-relaxed">{authError}</p>
                {authError.includes('Authorized domains') && (
                  <a
                    href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block underline font-semibold text-rose-800 dark:text-rose-200 hover:opacity-80"
                  >
                    Buka Firebase Console → Authorized domains
                  </a>
                )}
                {authUserEmail && (
                  <p className="font-mono text-[11px] opacity-85">Akun aktif: {authUserEmail}</p>
                )}
              </div>
            </div>
          )}

          {/* Active Session Notice */}
          {hasValidSession && (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
              <p className="font-semibold">Sesi Google Terverifikasi</p>
              <p className="font-mono text-emerald-800 dark:text-emerald-300">{authUserEmail}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3 pt-1">
            {isVerifyingAccess ? (
              <button
                type="button"
                disabled
                className="w-full bg-emerald-700 opacity-70 text-white font-semibold py-3 px-5 rounded-xl text-sm flex items-center justify-center space-x-2"
              >
                <span>Memverifikasi akses pengurus...</span>
              </button>
            ) : hasValidSession ? (
              <>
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
                  onClick={onSwitchAccount}
                  disabled={isSigningIn}
                  className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2.5 px-5 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Ganti Akun Google</span>
                </button>
              </>
            ) : authUserEmail && authError ? (
              <button
                type="button"
                onClick={onSwitchAccount}
                disabled={isSigningIn}
                className="w-full bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-bold py-3 px-5 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{isSigningIn ? 'Menghubungkan...' : 'Ganti Akun Google'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={isSigningIn}
                className="w-full bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-bold py-3 px-5 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
              >
                <LogIn className="w-4 h-4" />
                <span>{isSigningIn ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}</span>
              </button>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
            Hanya akun email pengurus & admin yang terdaftar yang dapat mengakses dashboard keuangan dan Cloud Firestore.
          </div>
        </div>
      </main>
    </div>
  );
};
