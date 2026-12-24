import React, { useState } from 'react';
import { 
  Building2, 
  LayoutDashboard, 
  Receipt, 
  PieChart, 
  FileText, 
  Users, 
  PlusCircle, 
  Bell,
  HeartHandshake,
  Check,
  Moon,
  Sun,
  ShieldAlert,
  Settings,
  Sparkles,
  Globe,
  LogIn,
  LogOut,
  BookOpen,
  Layers
} from 'lucide-react';
import { UnitInfo, UnitType, AppNotification, UserRole } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedUnitFilter: UnitType | 'all';
  setSelectedUnitFilter: (unit: UnitType | 'all') => void;
  onOpenAddModal: () => void;
  totalBalance: number;
  notifications: AppNotification[];
  onMarkNotificationRead: (id: string) => void;
  currentUserRole: UserRole;
  setCurrentUserRole: (role: UserRole) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  logoUrl?: string;
  foundationName?: string;
  authUserEmail?: string | null;
  onSignIn?: () => void;
  onSignOut?: () => void;
  units?: UnitInfo[];
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  selectedUnitFilter,
  setSelectedUnitFilter,
  onOpenAddModal,
  totalBalance,
  notifications,
  onMarkNotificationRead,
  currentUserRole,
  setCurrentUserRole,
  darkMode,
  setDarkMode,
  logoUrl,
  foundationName,
  authUserEmail,
  onSignIn,
  onSignOut,
  units = UNITS_DATA
}) => {
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transaksi Kas', icon: Receipt },
    { id: 'general-ledger', label: 'Buku Besar', icon: BookOpen },
    { id: 'coa-consolidation', label: 'COA & Konsolidasi', icon: Layers },
    { id: 'ziswaf', label: 'ZISWAF & Wakaf', icon: HeartHandshake },
    { id: 'events', label: 'Event Donasi', icon: Sparkles },
    { id: 'units', label: 'Unit Lembaga', icon: Building2 },
    { id: 'budget', label: 'Anggaran (RAB)', icon: PieChart },
    { id: 'reports', label: 'Laporan', icon: FileText },
    { id: 'donors', label: 'Donatur', icon: Users },
    { id: 'settings', label: 'Pengaturan Sistem', icon: Settings },
  ];

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="bg-emerald-900 text-white shadow-xl sticky top-0 z-45">
      {/* Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 border-b border-emerald-800/60">
          <div className="flex items-center space-x-3">
            <div className="h-12 px-1 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg text-emerald-950 font-black text-xl border-2 border-amber-200 overflow-hidden">
              {logoUrl ? (
                <img src={logoUrl} alt="Logo" className="max-h-10 w-auto object-contain" />
              ) : (
                <span>🕌</span>
              )}
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-serif">
                {foundationName || 'Yayasan Masjid Al Bilad'}
              </h1>
            </div>
          </div>

          <div className="flex items-center space-x-2.5">
            {/* PWA Install Button */}
            <PWAInstallButton />

            {/* Public Portal Button */}
            <button
              onClick={() => setActiveTab('public-portal')}
              className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center space-x-1.5 transition cursor-pointer shadow"
              title="Buka Portal Donasi Publik"
            >
              <Globe className="w-4 h-4" />
              <span className="hidden sm:inline">Portal Publik</span>
            </button>

            {/* Role Switcher */}
            <div className="hidden lg:flex items-center space-x-1.5 bg-emerald-950/70 border border-emerald-700/50 rounded-xl px-3 py-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <select
                value={currentUserRole}
                onChange={(e) => setCurrentUserRole(e.target.value as UserRole)}
                className="bg-transparent text-xs font-bold text-emerald-100 focus:outline-none cursor-pointer"
                title="Hak Akses Pengguna"
              >
                <option value="Super Admin" className="text-slate-900">👤 Super Admin</option>
                <option value="Bendahara Masjid" className="text-slate-900">🕌 Bendahara Masjid</option>
                <option value="Bendahara TK" className="text-slate-900">🎨 Bendahara TK</option>
                <option value="Bendahara Pesantren" className="text-slate-900">📖 Bendahara Pesantren</option>
              </select>
            </div>

            {/* Auth Control */}
            {authUserEmail ? (
              <button
                onClick={onSignOut}
                className="p-2.5 sm:px-3 rounded-xl bg-emerald-950/70 hover:bg-emerald-800 text-emerald-200 hover:text-white transition border border-emerald-700/50 cursor-pointer flex items-center space-x-1.5 text-xs font-semibold"
                title={`Keluar (${authUserEmail})`}
              >
                <LogOut className="w-4 h-4 text-amber-300" />
                <span className="hidden xl:inline max-w-[140px] truncate">{authUserEmail}</span>
              </button>
            ) : (
              onSignIn && (
                <button
                  onClick={onSignIn}
                  className="px-3 py-2 rounded-xl bg-emerald-950/70 hover:bg-emerald-800 text-emerald-100 hover:text-white transition border border-emerald-700/50 cursor-pointer flex items-center space-x-1.5 text-xs font-semibold"
                  title="Masuk dengan Google"
                >
                  <LogIn className="w-4 h-4 text-amber-300" />
                  <span className="hidden sm:inline">Masuk</span>
                </button>
              )
            )}

            {/* Dark Mode Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2.5 rounded-xl bg-emerald-950/70 hover:bg-emerald-800 text-emerald-200 hover:text-white transition border border-emerald-700/50 cursor-pointer"
              title={darkMode ? 'Mode Terang' : 'Mode Gelap (Nighttime)'}
            >
              {darkMode ? <Sun className="w-5 h-5 text-amber-300" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                className="relative p-2.5 rounded-xl bg-emerald-950/70 hover:bg-emerald-800 text-emerald-200 hover:text-white transition border border-emerald-700/50 cursor-pointer"
                title="Notifikasi Sistem"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 text-white font-bold text-xs flex items-center justify-center shadow">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown Panel */}
              {showNotifDropdown && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-100 p-4 z-50 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
                    <h3 className="font-bold font-serif text-slate-900 dark:text-white text-sm">Notifikasi & Peringatan</h3>
                    <span className="text-xs bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full">
                      {unreadCount} Belum Dibaca
                    </span>
                  </div>
                  <div className="space-y-2.5 max-h-72 overflow-y-auto">
                    {notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => onMarkNotificationRead(notif.id)}
                        className={`p-3 rounded-xl border transition cursor-pointer text-xs ${
                          notif.read ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400' : 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-slate-900 dark:text-slate-200 font-medium'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-slate-900 dark:text-white">{notif.title}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{notif.date}</span>
                        </div>
                        <p className="leading-relaxed">{notif.message}</p>
                        {!notif.read && (
                          <div className="mt-2 text-right">
                            <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold inline-flex items-center">
                              <Check className="w-3 h-3 mr-1" /> Tandai sudah dibaca
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden md:block bg-emerald-950/70 border border-emerald-700/50 rounded-xl px-4 py-2 text-right shadow-inner">
              <p className="text-xs text-emerald-300 font-medium">Total Kas Gabungan</p>
              <p className="text-lg font-bold text-amber-300 font-mono">{formatRupiah(totalBalance)}</p>
            </div>

            <button
              onClick={onOpenAddModal}
              className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl shadow-lg hidden sm:flex items-center space-x-2 transition transform active:scale-95 cursor-pointer"
            >
              <PlusCircle className="w-5 h-5" />
              <span>+ Catat Transaksi</span>
            </button>
          </div>
        </div>

        {/* Navigation & Unit Filter Bar */}
        <div className="flex flex-col lg:flex-row items-center justify-between py-3 gap-3">
          <nav className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto w-full lg:w-auto pb-2 lg:pb-0 no-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-amber-500 text-emerald-950 font-bold shadow-md'
                      : 'text-emerald-100 hover:bg-emerald-800/70 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Unit Filter Selector */}
          <div className="flex items-center space-x-2 w-full lg:w-auto justify-end">
            <span className="text-xs text-emerald-200 font-medium whitespace-nowrap">Filter Unit:</span>
            <select
              value={selectedUnitFilter}
              onChange={(e) => setSelectedUnitFilter(e.target.value as UnitType | 'all')}
              className="bg-emerald-950 text-emerald-100 border border-emerald-700 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer shadow-sm"
            >
              <option value="all">🌟 Semua Unit (Gabungan)</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.id === 'masjid' ? '🕌' : u.id === 'tk' ? '🎨' : u.id === 'pesantren' ? '📖' : '🏛️'} {u.name}
                </option>
              ))}
            </select>

            <button
              onClick={onOpenAddModal}
              className="sm:hidden bg-amber-500 hover:bg-amber-400 text-emerald-950 p-2 rounded-lg font-bold shadow"
              title="Tambah Transaksi"
            >
              <PlusCircle className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
