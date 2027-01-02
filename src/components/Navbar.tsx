import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  LayoutDashboard,
  Receipt,
  PieChart,
  FileText,
  Users,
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
  Layers,
  BarChart3,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  ChevronRight,
  SlidersHorizontal,
  ArrowLeftRight,
  Lock,
} from 'lucide-react';
import { UnitInfo, UnitType, AppNotification, UserRole } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedUnitFilter: UnitType | 'all';
  setSelectedUnitFilter: (unit: UnitType | 'all') => void;
  onOpenAddModal?: () => void;
  totalBalance?: number;
  notifications: AppNotification[];
  onMarkNotificationRead: (id: string) => void;
  currentUserRole: UserRole;
  setCurrentUserRole: (role: UserRole) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  logoUrl?: string;
  foundationName?: string;
  authUserEmail?: string | null;
  isSuperAdmin?: boolean;
  onSignIn?: () => void;
  onSignOut?: () => void;
  units?: UnitInfo[];
  children?: React.ReactNode;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    title: 'Ringkasan',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'analytics', label: 'Data Analisa', icon: BarChart3 },
    ],
  },
  {
    id: 'finance',
    title: 'Keuangan & Akuntansi',
    items: [
      { id: 'transactions', label: 'Transaksi Kas', icon: Receipt },
      { id: 'inter-unit-loans', label: 'Pinjaman Antar-Unit', icon: ArrowLeftRight },
      { id: 'adjustments', label: 'Adjustment', icon: SlidersHorizontal },
      { id: 'general-ledger', label: 'Buku Besar', icon: BookOpen },
      { id: 'coa-consolidation', label: 'COA & Konsolidasi', icon: Layers },
      { id: 'budget', label: 'Anggaran (RAB)', icon: PieChart },
      { id: 'reports', label: 'Laporan', icon: FileText },
    ],
  },
  {
    id: 'philanthropy',
    title: 'Dana Umat & Donasi',
    items: [
      { id: 'ziswaf', label: 'ZISWAF & Wakaf', icon: HeartHandshake },
      { id: 'events', label: 'Event Donasi', icon: Sparkles },
      { id: 'donors', label: 'Donatur', icon: Users },
    ],
  },
  {
    id: 'organization',
    title: 'Organisasi & Aset',
    items: [
      { id: 'units', label: 'Unit Lembaga', icon: Building2 },
      { id: 'assets', label: 'Aset & Depresiasi', icon: Package },
      { id: 'settings', label: 'Pengaturan Sistem', icon: Settings },
    ],
  },
];

const SIDEBAR_STORAGE_KEY = 'albilad_sidebar_collapsed';

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  selectedUnitFilter,
  setSelectedUnitFilter,
  notifications,
  onMarkNotificationRead,
  currentUserRole,
  setCurrentUserRole,
  darkMode,
  setDarkMode,
  logoUrl,
  foundationName,
  authUserEmail,
  isSuperAdmin = false,
  onSignIn,
  onSignOut,
  units = UNITS_DATA,
  children,
}) => {
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isCollapsed));
    } catch {
      // ignore storage errors
    }
  }, [isCollapsed]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const effectiveActiveId = activeTab === 'add-transaction' ? 'transactions' : activeTab;

  const activeBreadcrumb = useMemo(() => {
    if (activeTab === 'add-transaction') {
      return { group: 'Keuangan & Akuntansi', label: 'Form Transaksi Kas' };
    }
    for (const group of NAV_GROUPS) {
      const match = group.items.find((item) => item.id === activeTab);
      if (match) {
        return { group: group.title, label: match.label };
      }
    }
    return { group: 'Ringkasan', label: 'Dashboard' };
  }, [activeTab]);

  const handleSelectNav = (tabId: string) => {
    setActiveTab(tabId);
    setMobileOpen(false);
  };

  const renderNavGroups = (collapsedMode: boolean) => (
    <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.id}>
          {!collapsedMode ? (
            <div className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-emerald-300/80">
              {group.title}
            </div>
          ) : (
            <div className="mx-2 mb-2 border-t border-emerald-800/80" aria-hidden="true" />
          )}
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = effectiveActiveId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  title={collapsedMode ? item.label : undefined}
                  className={`w-full flex items-center ${
                    collapsedMode ? 'justify-center px-2 py-2.5' : 'space-x-3 px-3 py-2.5'
                  } rounded-xl text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-amber-400 text-emerald-950 font-bold shadow-sm'
                      : 'text-emerald-100/90 hover:bg-emerald-900 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`w-4.5 h-4.5 shrink-0 ${
                      isActive ? 'text-emerald-950' : 'text-emerald-300'
                    }`}
                  />
                  {!collapsedMode && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col sticky top-0 h-screen shrink-0 bg-emerald-950 text-white border-r border-emerald-900 shadow-xl transition-[width] duration-200 z-40 ${
          isCollapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-emerald-900/90 shrink-0 ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => handleSelectNav('dashboard')}
            className="flex items-center space-x-3 min-w-0 cursor-pointer text-left"
            title={foundationName || 'Yayasan Masjid Al Bilad'}
          >
            <div className="h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center shadow text-emerald-950 font-black text-lg border border-amber-200/80 overflow-hidden">
              {logoUrl ? (
                <img src={logoUrl} alt="Logo" className="max-h-8 w-auto object-contain" />
              ) : (
                <span>🕌</span>
              )}
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-white font-serif truncate">
                  {foundationName || 'Yayasan Masjid Al Bilad'}
                </div>
                <div className="text-[11px] text-emerald-300 truncate">Keuangan Terpadu</div>
              </div>
            )}
          </button>
        </div>

        {/* Grouped Navigation Items */}
        {renderNavGroups(isCollapsed)}

        {/* Sidebar Footer: Collapse Toggle & Public Portal */}
        <div className="p-3 border-t border-emerald-900/90 space-y-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('public-portal')}
            title="Buka Portal Publik"
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-2 py-2.5' : 'space-x-2.5 px-3 py-2.5'
            } rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 text-xs font-bold transition cursor-pointer whitespace-nowrap`}
          >
            <Globe className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span className="truncate">Portal Donasi Publik</span>}
          </button>

          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            title={isCollapsed ? 'Perluas Sidebar' : 'Lipat Sidebar'}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-2 py-2' : 'space-x-2.5 px-3 py-2'
            } rounded-xl bg-emerald-900/70 hover:bg-emerald-800 text-emerald-200 hover:text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap`}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-4 h-4 shrink-0" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4 shrink-0" />
                <span>Lipat Menu</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-emerald-950 text-white shadow-2xl flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-emerald-900">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center text-emerald-950 font-black overflow-hidden">
                  {logoUrl ? (
                    <img src={logoUrl} alt="Logo" className="max-h-7 w-auto object-contain" />
                  ) : (
                    <span>🕌</span>
                  )}
                </div>
                <span className="text-sm font-bold font-serif truncate">
                  {foundationName || 'Yayasan Masjid Al Bilad'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-emerald-200 hover:bg-emerald-900 hover:text-white cursor-pointer"
                aria-label="Tutup Menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavGroups(false)}
            <div className="p-3 border-t border-emerald-900">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setActiveTab('public-portal');
                }}
                className="w-full flex items-center justify-center space-x-2 px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-emerald-950 text-xs font-bold transition cursor-pointer"
              >
                <Globe className="w-4 h-4" />
                <span>Buka Portal Publik</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Slim Sticky Top Workspace Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: Sidebar Trigger + Breadcrumb */}
          <div className="flex items-center space-x-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-emerald-900 text-white hover:bg-emerald-800 transition cursor-pointer shrink-0"
              aria-label="Buka Navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setIsCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer shrink-0"
              title={isCollapsed ? 'Perluas Sidebar' : 'Lipat Sidebar'}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            <div className="flex items-center space-x-1.5 min-w-0 text-sm">
              <span className="hidden sm:inline text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {activeBreadcrumb.group}
              </span>
              <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-400 shrink-0" />
              <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {activeBreadcrumb.label}
              </h1>
            </div>
          </div>

          {/* Right: Global Unit Filter & Utilities */}
          <div className="flex items-center space-x-2 shrink-0">
            {/* Global Unit Filter */}
            <div className="flex items-center space-x-1.5">
              <span className="hidden xl:inline text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Unit:
              </span>
              {!isSuperAdmin && currentUserRole !== 'Super Admin' ? (
                <div
                  className="inline-flex items-center space-x-1.5 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold max-w-[160px] sm:max-w-[200px]"
                  title="Unit terkunci sesuai hak akses Bendahara Unit"
                >
                  <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span className="truncate">
                    {selectedUnitFilter === 'all'
                      ? 'Semua Unit'
                      : units.find((u) => u.id === selectedUnitFilter)?.shortName || selectedUnitFilter}
                  </span>
                </div>
              ) : (
                <select
                  value={selectedUnitFilter}
                  onChange={(e) => setSelectedUnitFilter(e.target.value as UnitType | 'all')}
                  className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer max-w-[145px] sm:max-w-[200px]"
                  title="Filter Unit Lembaga"
                >
                  <option value="all">Semua Unit</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.shortName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* PWA Install */}
            <div className="hidden sm:block">
              <PWAInstallButton />
            </div>

            {/* Role Switcher (Super Admin Only; Read-only Locked Badge for Unit Treasurers) */}
            <div
              className="hidden xl:flex items-center space-x-1.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl px-2.5 py-1.5"
              title={
                isSuperAdmin
                  ? 'Mode simulasi hak akses (Super Admin)'
                  : 'Hak akses terkunci sesuai akun Master User & Role'
              }
            >
              {isSuperAdmin ? (
                <>
                  <ShieldAlert className="w-3.5 h-3.5 text-emerald-700 dark:text-amber-400 shrink-0" />
                  <select
                    value={currentUserRole}
                    onChange={(e) => setCurrentUserRole(e.target.value as UserRole)}
                    className="bg-transparent text-xs font-bold text-emerald-950 dark:text-emerald-100 focus:outline-none cursor-pointer"
                    title="Hak Akses Pengguna"
                  >
                    <option value="Super Admin" className="text-slate-900">
                      Super Admin
                    </option>
                    <option value="Bendahara Masjid" className="text-slate-900">
                      Bendahara Masjid
                    </option>
                    <option value="Bendahara TK" className="text-slate-900">
                      Bendahara TK
                    </option>
                    <option value="Bendahara Pesantren" className="text-slate-900">
                      Bendahara Pesantren
                    </option>
                  </select>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-amber-400 shrink-0" />
                  <span className="text-xs font-bold text-emerald-950 dark:text-emerald-100 whitespace-nowrap">
                    {currentUserRole}
                  </span>
                </>
              )}
            </div>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-amber-300 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
              title={darkMode ? 'Mode Terang' : 'Mode Gelap'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                className="relative p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
                title="Notifikasi Sistem"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-rose-600 text-white font-bold text-[10px] flex items-center justify-center shadow">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifDropdown && (
                <div className="absolute right-0 mt-2.5 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 p-4 z-50">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
                    <h3 className="font-bold font-serif text-slate-900 dark:text-white text-sm">
                      Notifikasi & Peringatan
                    </h3>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {unreadCount} belum dibaca
                    </span>
                  </div>
                  <div className="space-y-2.5 max-h-72 overflow-y-auto">
                    {notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => onMarkNotificationRead(notif.id)}
                        className={`p-3 rounded-xl border transition cursor-pointer text-xs ${
                          notif.read
                            ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                            : 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-slate-900 dark:text-slate-200 font-medium'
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

            {/* Auth Sign Out / Sign In */}
            {authUserEmail ? (
              <button
                type="button"
                onClick={onSignOut}
                className="p-2 sm:px-3 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white transition cursor-pointer flex items-center space-x-1.5 text-xs font-semibold"
                title={`Keluar (${authUserEmail})`}
              >
                <LogOut className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="hidden md:inline max-w-[130px] truncate">{authUserEmail}</span>
              </button>
            ) : (
              onSignIn && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="px-3 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white transition cursor-pointer flex items-center space-x-1.5 text-xs font-semibold"
                  title="Masuk"
                >
                  <LogIn className="w-4 h-4 text-amber-300" />
                  <span className="hidden sm:inline">Masuk</span>
                </button>
              )
            )}
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
          {children}
        </main>
      </div>
    </div>
  );
};
