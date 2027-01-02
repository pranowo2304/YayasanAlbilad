import React, { useState, useEffect } from 'react';
import { FoundationSettings, FoundationOfficial, FoundationDivision, SystemUser, UserRole, UnitType, BankAccount, Branch } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { firebaseProjectId } from '../firebase';
import { Building, Shield, Save, Plus, Trash2, Edit3, Check, Award, Upload, GitBranch, CreditCard, Database, KeyRound, Mail, Eye, EyeOff, Lock, Copy } from 'lucide-react';
import {
  TABLE_WRAPPER_CLASS,
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';

interface SettingsViewProps {
  settings: FoundationSettings;
  onSaveSettings: (newSettings: FoundationSettings) => void;
  officials: FoundationOfficial[];
  onSaveOfficial: (official: FoundationOfficial) => void;
  onDeleteOfficial: (id: string) => void;
  divisions: FoundationDivision[];
  onSaveDivision: (division: FoundationDivision) => void;
  onDeleteDivision: (id: string) => void;
  users: SystemUser[];
  onSaveUser: (user: SystemUser) => void;
  onDeleteUser: (id: string) => void;
  onSyncUsersToAccess?: () => Promise<{ ok: boolean; count: number; error?: string }>;
  onActivateUserAccount?: (user: SystemUser, initialPassword: string) => Promise<{ ok: boolean; message: string }>;
  onSendUserPasswordReset?: (email: string) => Promise<{ ok: boolean; message: string }>;
  isSuperAdmin?: boolean;
  bankAccounts: BankAccount[];
  onSaveBankAccount: (account: BankAccount) => void;
  onDeleteBankAccount: (id: string) => void;
  branches: Branch[];
  onSaveBranch: (branch: Branch) => void;
  onDeleteBranch: (id: string) => void;
  onClearTransactions: () => void;
  onResetToSeed: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  officials,
  onSaveOfficial,
  onDeleteOfficial,
  divisions,
  onSaveDivision,
  onDeleteDivision,
  users,
  onSaveUser,
  onDeleteUser,
  onSyncUsersToAccess,
  onActivateUserAccount,
  onSendUserPasswordReset,
  isSuperAdmin = false,
  bankAccounts,
  onSaveBankAccount,
  onDeleteBankAccount,
  branches,
  onSaveBranch,
  onDeleteBranch,
  onClearTransactions,
  onResetToSeed
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'identity' | 'officials' | 'divisions' | 'users' | 'bank-accounts' | 'branches' | 'database'>('identity');

  // Identity Form State
  const [formData, setFormData] = useState<FoundationSettings>(settings);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  // Official Form State
  const [editingOfficialId, setEditingOfficialId] = useState<string | null>(null);
  const [officialName, setOfficialName] = useState('');
  const [officialPosition, setOfficialPosition] = useState('');
  const [officialPhone, setOfficialPhone] = useState('');
  const [officialUnit, setOfficialUnit] = useState<string>('yayasan');
  const [isOfficialModalOpen, setIsOfficialModalOpen] = useState(false);

  // Division Form State
  const [editingDivisionId, setEditingDivisionId] = useState<string | null>(null);
  const [divCode, setDivCode] = useState('');
  const [divName, setDivName] = useState('');
  const [divHead, setDivHead] = useState('');
  const [divUnit, setDivUnit] = useState<UnitType>('masjid');
  const [divDesc, setDivDesc] = useState('');
  const [isDivisionModalOpen, setIsDivisionModalOpen] = useState(false);

  // User Form State
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState<UserRole>('Super Admin');
  const [userUnit, setUserUnit] = useState<UnitType | 'all'>('all');
  const [userStatus, setUserStatus] = useState<'Aktif' | 'Nonaktif'>('Aktif');
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isSyncingUsers, setIsSyncingUsers] = useState(false);
  const [userSyncFeedback, setUserSyncFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [activatingUser, setActivatingUser] = useState<SystemUser | null>(null);
  const [activationPassword, setActivationPassword] = useState('');
  const [activationConfirmPassword, setActivationConfirmPassword] = useState('');
  const [showActivationPassword, setShowActivationPassword] = useState(false);
  const [isActivatingUser, setIsActivatingUser] = useState(false);
  const [resettingUserId, setResettingUserId] = useState<string | null>(null);
  const [lastActivatedCredentials, setLastActivatedCredentials] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const [copiedCredentials, setCopiedCredentials] = useState(false);

  // Bank Account Form State
  const [editingBankId, setEditingBankId] = useState<string | null>(null);
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [bankUnit, setBankUnit] = useState<UnitType>('masjid');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);

  // Branch Form State
  const [branchName, setBranchName] = useState('');
  const [branchCity, setBranchCity] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchManager, setBranchManager] = useState('');
  const [branchStatus, setBranchStatus] = useState<'Pusat' | 'Cabang Utama' | 'Cabang Pembantu'>('Cabang Utama');
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);

  const openAddOfficial = () => {
    setEditingOfficialId(null);
    setOfficialName('');
    setOfficialPosition('');
    setOfficialPhone('');
    setOfficialUnit('yayasan');
    setIsOfficialModalOpen(true);
  };

  const openEditOfficial = (off: FoundationOfficial) => {
    setEditingOfficialId(off.id);
    setOfficialName(off.name);
    setOfficialPosition(off.position);
    setOfficialPhone(off.phone === '-' ? '' : off.phone);
    setOfficialUnit(off.unit || 'yayasan');
    setIsOfficialModalOpen(true);
  };

  const closeOfficialForm = () => {
    setEditingOfficialId(null);
    setOfficialName('');
    setOfficialPosition('');
    setOfficialPhone('');
    setOfficialUnit('yayasan');
    setIsOfficialModalOpen(false);
  };

  const openAddDivision = () => {
    setEditingDivisionId(null);
    setDivCode('');
    setDivName('');
    setDivHead('');
    setDivUnit('masjid');
    setDivDesc('');
    setIsDivisionModalOpen(true);
  };

  const openEditDivision = (div: FoundationDivision) => {
    setEditingDivisionId(div.id);
    setDivCode(div.code);
    setDivName(div.name);
    setDivHead(div.head === 'Belum ditentukan' ? '' : div.head);
    setDivUnit(div.unit);
    setDivDesc(div.description === '-' ? '' : div.description);
    setIsDivisionModalOpen(true);
  };

  const closeDivisionForm = () => {
    setEditingDivisionId(null);
    setDivCode('');
    setDivName('');
    setDivHead('');
    setDivUnit('masjid');
    setDivDesc('');
    setIsDivisionModalOpen(false);
  };

  const openAddUser = () => {
    setEditingUserId(null);
    setUserName('');
    setUserEmail('');
    setUserRole('Super Admin');
    setUserUnit('all');
    setUserStatus('Aktif');
    setIsUserModalOpen(true);
  };

  const openEditUser = (usr: SystemUser) => {
    setEditingUserId(usr.id);
    setUserName(usr.name);
    setUserEmail(usr.email);
    setUserRole(usr.role);
    setUserUnit(usr.unit);
    setUserStatus(usr.status);
    setIsUserModalOpen(true);
  };

  const closeUserForm = () => {
    setEditingUserId(null);
    setUserName('');
    setUserEmail('');
    setUserRole('Super Admin');
    setUserUnit('all');
    setUserStatus('Aktif');
    setIsUserModalOpen(false);
  };

  const openAddBank = () => {
    setEditingBankId(null);
    setBankName('');
    setAccountNumber('');
    setAccountHolder('');
    setBankUnit('masjid');
    setQrCodeUrl('');
    setIsBankModalOpen(true);
  };

  const openEditBank = (acc: BankAccount) => {
    setEditingBankId(acc.id);
    setBankName(acc.bankName);
    setAccountNumber(acc.accountNumber);
    setAccountHolder(acc.accountHolder);
    setBankUnit(acc.unit);
    setQrCodeUrl(acc.qrCodeUrl || '');
    setIsBankModalOpen(true);
  };

  const closeBankForm = () => {
    setEditingBankId(null);
    setBankName('');
    setAccountNumber('');
    setAccountHolder('');
    setBankUnit('masjid');
    setQrCodeUrl('');
    setIsBankModalOpen(false);
  };

  const handleBranchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName || !branchCity) return;
    const newBr: Branch = {
      id: `BR-${Date.now().toString().slice(-4)}`,
      name: branchName,
      city: branchCity,
      address: branchAddress || '-',
      manager: branchManager || '-',
      status: branchStatus
    };
    onSaveBranch(newBr);
    setBranchName('');
    setBranchCity('');
    setBranchAddress('');
    setBranchManager('');
    setIsBranchModalOpen(false);
  };

  const handleBankAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankName || !accountNumber) return;
    const savedAcc: BankAccount = {
      id: editingBankId || `BA-${Date.now().toString().slice(-4)}`,
      unit: bankUnit,
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      accountHolder: accountHolder.trim() || 'Yayasan Masjid Al Bilad',
      qrCodeUrl: qrCodeUrl || undefined
    };
    onSaveBankAccount(savedAcc);
    closeBankForm();
  };

  const handleQrisUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const MAX_SIZE = 320;
        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width *= MAX_SIZE / height;
            height = MAX_SIZE;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        setQrCodeUrl(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = uploadEvent.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const MAX_SIZE = 250;
          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
          setFormData({ ...formData, logoUrl: compressedDataUrl });
        };
        img.src = uploadEvent.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOfficialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!officialName || !officialPosition) return;
    const savedOff: FoundationOfficial = {
      id: editingOfficialId || `OFF-${Date.now().toString().slice(-4)}`,
      name: officialName.trim(),
      position: officialPosition.trim(),
      phone: officialPhone.trim() || '-',
      unit: officialUnit
    };
    onSaveOfficial(savedOff);
    closeOfficialForm();
  };

  const handleDivisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!divName || !divCode) return;
    const savedDiv: FoundationDivision = {
      id: editingDivisionId || `DIV-${Date.now().toString().slice(-4)}`,
      unit: divUnit,
      code: divCode.trim().toUpperCase(),
      name: divName.trim(),
      head: divHead.trim() || 'Belum ditentukan',
      description: divDesc.trim() || '-'
    };
    onSaveDivision(savedDiv);
    closeDivisionForm();
  };

  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName || !userEmail) return;
    const savedUser: SystemUser = {
      id: editingUserId || `USR-${Date.now().toString().slice(-4)}`,
      name: userName.trim(),
      email: userEmail.trim(),
      role: userRole,
      unit: userUnit,
      status: userStatus
    };
    onSaveUser(savedUser);
    closeUserForm();
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white font-serif">Pengaturan Sistem & Organisasi</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Kelola identitas yayasan, struktur pejabat, master divisi masjid & unit, serta master user</p>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveSubTab('identity')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeSubTab === 'identity'
              ? 'bg-emerald-700 text-white shadow'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Identitas & Logo</span>
        </button>
        <button
          onClick={() => setActiveSubTab('officials')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeSubTab === 'officials'
              ? 'bg-emerald-700 text-white shadow'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Struktur Pejabat</span>
        </button>
        <button
          onClick={() => setActiveSubTab('divisions')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeSubTab === 'divisions'
              ? 'bg-emerald-700 text-white shadow'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <GitBranch className="w-4 h-4" />
          <span>Master Divisi Masjid</span>
        </button>
        <button
          onClick={() => setActiveSubTab('users')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeSubTab === 'users'
              ? 'bg-emerald-700 text-white shadow'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Master User & Role</span>
        </button>
        <button
          onClick={() => setActiveSubTab('bank-accounts')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeSubTab === 'bank-accounts'
              ? 'bg-emerald-700 text-white shadow'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Nomor Rekening Bank</span>
        </button>
        <button
          onClick={() => setActiveSubTab('database')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
            activeSubTab === 'database'
              ? 'bg-emerald-700 text-white shadow'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Manajemen Database</span>
        </button>
      </div>

      {/* Tab 1: Identity & Logo */}
      {activeSubTab === 'identity' && (
        <form onSubmit={handleSettingsSubmit} className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">Profil, Identitas & Logo Yayasan Al Bilad</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Informasi ini akan tercetak otomatis pada kop surat dan laporan keuangan resmi</p>
            </div>
            {savedSuccess && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 animate-in fade-in">
                <Check className="w-3.5 h-3.5 mr-1" /> Berhasil Disimpan
              </span>
            )}
          </div>

          {/* Logo Upload Section */}
          <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center gap-6">
            <div className="h-24 px-2 rounded-2xl bg-white dark:bg-slate-800 shadow border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden relative">
              {formData.logoUrl ? (
                <img src={formData.logoUrl} alt="Logo Yayasan" className="max-h-20 w-auto object-contain" />
              ) : (
                <div className="text-3xl font-black text-emerald-800 dark:text-emerald-300">🕌</div>
              )}
            </div>
            <div className="space-y-2 text-center sm:text-left">
              <h4 className="font-bold text-slate-800 dark:text-white text-sm">Logo Resmi Yayasan</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">Unggah file gambar logo (.png, .jpg, .svg) untuk ditampilkan pada header aplikasi dan cetak laporan.</p>
              <label className="inline-flex items-center space-x-2 bg-emerald-700 hover:bg-emerald-600 text-white font-semibold px-4 py-2 rounded-xl text-xs shadow transition cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Pilih File Logo...</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Nama Yayasan</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Tagline / Motto</label>
              <input
                type="text"
                required
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Alamat Kantor Yayasan</label>
              <input
                type="text"
                required
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Nomor Telepon</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Email Resmi</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Website</label>
              <input
                type="text"
                value={formData.website}
                onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Tahun Berdiri</label>
              <input
                type="text"
                value={formData.establishedYear}
                onChange={(e) => setFormData({ ...formData, establishedYear: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Visi Yayasan</label>
              <textarea
                rows={3}
                value={formData.vision}
                onChange={(e) => setFormData({ ...formData, vision: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 resize-none"
              ></textarea>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-6 py-2.5 rounded-xl shadow-lg transition flex items-center space-x-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Perubahan Identitas</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Officials / Struktur Organisasi */}
      {activeSubTab === 'officials' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">Struktur Organisasi & Pejabat Yayasan</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Daftar pimpinan dan penanggung jawab unit lembaga Al Bilad</p>
            </div>
            <button
              onClick={openAddOfficial}
              className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center space-x-2 cursor-pointer text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pejabat</span>
            </button>
          </div>

          {isOfficialModalOpen && (
            <form onSubmit={handleOfficialSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border-2 border-emerald-200 dark:border-emerald-800 space-y-4">
              <h4 className="font-bold text-slate-800 dark:text-white">
                {editingOfficialId ? 'Edit Data Pejabat / Pimpinan' : 'Form Tambah Pejabat / Pimpinan'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Jabatan / Posisi</label>
                  <input
                    type="text"
                    required
                    placeholder="Mis: Kepala Sekolah TK"
                    value={officialPosition}
                    onChange={(e) => setOfficialPosition(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Nama Lengkap & Gelar</label>
                  <input
                    type="text"
                    required
                    placeholder="Mis: Dra. Hj. Aminah"
                    value={officialName}
                    onChange={(e) => setOfficialName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">No. HP / WhatsApp</label>
                  <input
                    type="text"
                    placeholder="08123456789"
                    value={officialPhone}
                    onChange={(e) => setOfficialPhone(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Unit Lembaga</label>
                  <select
                    value={officialUnit}
                    onChange={(e) => setOfficialUnit(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  >
                    <option value="yayasan">Yayasan Pusat</option>
                    <option value="masjid">Masjid Al Bilad</option>
                    <option value="tk">TK Islam Al Bilad</option>
                    <option value="pesantren">Pesantren Islam Al Bilad</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={closeOfficialForm}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingOfficialId ? 'Simpan Perubahan' : 'Simpan Pejabat'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {officials.map((off) => {
              const unitInfo = UNITS_DATA.find(u => u.id === off.unit);
              const isEditingThis = editingOfficialId === off.id && isOfficialModalOpen;
              return (
                <div
                  key={off.id}
                  className={`bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border flex flex-col justify-between transition ${
                    isEditingThis
                      ? 'border-amber-400 ring-2 ring-amber-400/30'
                      : 'border-slate-100 dark:border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${unitInfo?.badgeColor || 'bg-teal-100 text-teal-800'}`}>
                        {unitInfo?.shortName || 'Yayasan Pusat'}
                      </span>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => openEditOfficial(off)}
                          className="text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 p-1.5 rounded-lg transition cursor-pointer"
                          title="Edit Pejabat"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteOfficial(off.id)}
                          className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1.5 rounded-lg transition cursor-pointer"
                          title="Hapus Pejabat"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">{off.position}</p>
                    <h4 className="font-bold text-slate-900 dark:text-white text-lg mt-1">{off.name}</h4>
                  </div>
                  <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                    <span>Kontak:</span>
                    <span className="font-mono font-medium text-slate-700 dark:text-slate-300">{off.phone}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Master Divisi Masjid & Unit */}
      {activeSubTab === 'divisions' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">Master Divisi & Bidang Masjid Al Bilad & Unit</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Pengelolaan struktur bidang dan divisi operasional masjid, TK, dan pesantren</p>
            </div>
            <button
              onClick={openAddDivision}
              className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center space-x-2 cursor-pointer text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Divisi</span>
            </button>
          </div>

          {isDivisionModalOpen && (
            <form onSubmit={handleDivisionSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border-2 border-emerald-200 dark:border-emerald-800 space-y-4">
              <h4 className="font-bold text-slate-800 dark:text-white">
                {editingDivisionId ? 'Edit Data Divisi / Bidang' : 'Form Tambah Divisi / Bidang'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Kode Divisi</label>
                  <input
                    type="text"
                    required
                    placeholder="MSJ-KEU"
                    value={divCode}
                    onChange={(e) => setDivCode(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Nama Divisi</label>
                  <input
                    type="text"
                    required
                    placeholder="Divisi Keuangan & ZISWAF"
                    value={divName}
                    onChange={(e) => setDivName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Kepala Divisi</label>
                  <input
                    type="text"
                    placeholder="Ust. H. Abdullah"
                    value={divHead}
                    onChange={(e) => setDivHead(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Unit Lembaga</label>
                  <select
                    value={divUnit}
                    onChange={(e) => setDivUnit(e.target.value as UnitType)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  >
                    <option value="masjid">Masjid Al Bilad</option>
                    <option value="tk">TK Islam Al Bilad</option>
                    <option value="pesantren">Pesantren Islam Al Bilad</option>
                    <option value="yayasan">Yayasan Pusat</option>
                  </select>
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Deskripsi Tugas & Fungsi</label>
                  <input
                    type="text"
                    placeholder="Penjelasan singkat mengenai tugas dan tanggung jawab divisi..."
                    value={divDesc}
                    onChange={(e) => setDivDesc(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={closeDivisionForm}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingDivisionId ? 'Simpan Perubahan' : 'Simpan Divisi'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {divisions.map((div) => {
              const unitInfo = UNITS_DATA.find(u => u.id === div.unit);
              const isEditingThis = editingDivisionId === div.id && isDivisionModalOpen;
              return (
                <div
                  key={div.id}
                  className={`bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border flex flex-col justify-between transition ${
                    isEditingThis
                      ? 'border-amber-400 ring-2 ring-amber-400/30'
                      : 'border-slate-100 dark:border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${unitInfo?.badgeColor || 'bg-slate-100 text-slate-800'}`}>
                        {unitInfo?.shortName || div.unit}
                      </span>
                      <div className="flex items-center space-x-1">
                        <span className="text-xs font-mono font-bold text-slate-400 mr-1">{div.code}</span>
                        <button
                          onClick={() => openEditDivision(div)}
                          className="text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 p-1.5 rounded-lg transition cursor-pointer"
                          title="Edit Divisi"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteDivision(div.id)}
                          className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1.5 rounded-lg transition cursor-pointer"
                          title="Hapus Divisi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-base mb-1">{div.name}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{div.description}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Kepala Divisi:</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">{div.head}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 4: Master User & Roles */}
      {activeSubTab === 'users' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">Master User & Role Sistem Keuangan</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aktivasi akun login baru dan pengelolaan hak akses hanya dilakukan oleh Super Admin di halaman ini.
              </p>
            </div>
            {isSuperAdmin && (
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {onSyncUsersToAccess && (
                  <button
                    type="button"
                    disabled={isSyncingUsers}
                    onClick={async () => {
                      setIsSyncingUsers(true);
                      setUserSyncFeedback(null);
                      const result = await onSyncUsersToAccess();
                      setUserSyncFeedback({
                        ok: result.ok,
                        message: result.ok
                          ? `${result.count} akun user berhasil disinkronkan ke akses login Cloud.`
                          : result.error || 'Gagal menyinkronkan akses login user.',
                      });
                      setIsSyncingUsers(false);
                    }}
                    className="bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-2 cursor-pointer text-xs sm:text-sm disabled:opacity-60"
                  >
                    <Database className="w-4 h-4" />
                    <span>{isSyncingUsers ? 'Menyinkronkan...' : 'Sinkronkan Akses Login'}</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    setActivatingUser(null);
                    setActivationPassword('');
                    setActivationConfirmPassword('');
                    openAddUser();
                  }}
                  className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center space-x-2 cursor-pointer text-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah User Baru</span>
                </button>
              </div>
            )}
          </div>

          {!isSuperAdmin && (
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-300">
              Mode baca saja: Penambahan, pengeditan, penghapusan, dan aktivasi akun login baru hanya dapat dilakukan oleh <span className="font-bold">Super Admin</span>.
            </div>
          )}

          {userSyncFeedback && (
            <div
              className={`rounded-xl px-4 py-3 text-xs font-semibold border space-y-2 ${
                userSyncFeedback.ok
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
              }`}
            >
              <p className="leading-relaxed">{userSyncFeedback.message}</p>
              {userSyncFeedback.ok && lastActivatedCredentials && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-emerald-200/80 dark:border-emerald-800/70">
                  <div className="font-mono text-[11px] text-emerald-900 dark:text-emerald-200">
                    Email: <span className="font-bold">{lastActivatedCredentials.email}</span> · Password:{' '}
                    <span className="font-bold">{lastActivatedCredentials.password}</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const portalUrl =
                        typeof window !== 'undefined' ? window.location.origin : '';
                      const text = `Akun Login ${settings.name || 'Yayasan Masjid Al Bilad'}\nNama: ${lastActivatedCredentials.name}\nEmail: ${lastActivatedCredentials.email}\nPassword Awal: ${lastActivatedCredentials.password}${portalUrl ? `\nLink Portal: ${portalUrl}` : ''}`;
                      try {
                        await navigator.clipboard.writeText(text);
                        setCopiedCredentials(true);
                        setTimeout(() => setCopiedCredentials(false), 2500);
                      } catch {
                        // Clipboard API unavailable
                      }
                    }}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                  >
                    {copiedCredentials ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCredentials ? 'Info Login Disalin' : 'Salin Info Login'}</span>
                  </button>
                </div>
              )}
              {!userSyncFeedback.ok && userSyncFeedback.message.includes('Sign-in method') && (
                <a
                  href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block underline font-bold"
                >
                  Buka Firebase Console → Aktifkan Email/Password
                </a>
              )}
            </div>
          )}

          {/* Super Admin Account Activation Panel */}
          {isSuperAdmin && activatingUser && onActivateUserAccount && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setUserSyncFeedback(null);
                setLastActivatedCredentials(null);
                setCopiedCredentials(false);
                if (activationPassword.length < 6) {
                  setUserSyncFeedback({ ok: false, message: 'Password awal minimal 6 karakter.' });
                  return;
                }
                if (activationPassword !== activationConfirmPassword) {
                  setUserSyncFeedback({ ok: false, message: 'Konfirmasi password tidak cocok.' });
                  return;
                }
                setIsActivatingUser(true);
                const submittedPassword = activationPassword;
                const submittedUser = activatingUser;
                const result = await onActivateUserAccount(submittedUser, submittedPassword);
                setUserSyncFeedback(result);
                setIsActivatingUser(false);
                setActivationPassword('');
                setActivationConfirmPassword('');
                setShowActivationPassword(false);
                if (result.ok) {
                  setLastActivatedCredentials({
                    name: submittedUser.name,
                    email: submittedUser.email.trim().toLowerCase(),
                    password: submittedPassword,
                  });
                  setActivatingUser(null);
                }
              }}
              className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border-2 border-emerald-500/70 dark:border-emerald-700 space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                    <KeyRound className="w-4 h-4 text-emerald-600" />
                    <span>Aktivasi Akun Login (Khusus Super Admin)</span>
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Mengaktifkan kredensial Email & Password untuk{' '}
                    <span className="font-bold text-slate-800 dark:text-slate-200">{activatingUser.name}</span>{' '}
                    (<span className="font-mono">{activatingUser.email}</span> — {activatingUser.role}). Akun langsung aktif dan siap login tanpa harus menunggu email verifikasi. Jika akun ini sebelumnya sudah sempat diaktivasi namun email verifikasi tidak masuk, masukkan kembali password yang sama untuk menautkan akun secara langsung.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                    Password Awal (Min. 6 Karakter)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showActivationPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Buat password awal untuk user"
                      value={activationPassword}
                      onChange={(e) => setActivationPassword(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-10 py-2 text-sm text-slate-800 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowActivationPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      aria-label={showActivationPassword ? 'Sembunyikan password' : 'Lihat password'}
                    >
                      {showActivationPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                    Konfirmasi Password Awal
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showActivationPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Ulangi password awal"
                      value={activationConfirmPassword}
                      onChange={(e) => setActivationConfirmPassword(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sesi Super Admin Anda tetap aktif. Setelah aktivasi, berikan email & password awal ke user untuk langsung login.
                </p>
                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActivatingUser(null);
                      setActivationPassword('');
                      setActivationConfirmPassword('');
                      setShowActivationPassword(false);
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isActivatingUser}
                    className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-bold text-sm shadow flex items-center space-x-2 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>{isActivatingUser ? 'Mengaktifkan...' : 'Aktifkan Akun Sekarang'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {isUserModalOpen && (
            <form onSubmit={handleUserSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border-2 border-emerald-200 dark:border-emerald-800 space-y-4">
              <h4 className="font-bold text-slate-800 dark:text-white">
                {editingUserId ? 'Edit Master User & Role' : 'Form Tambah Master User'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    placeholder="Mis: Ahmad Bendahara"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Email / Username</label>
                  <input
                    type="email"
                    required
                    placeholder="ahmad@albilad.or.id"
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Role Sistem</label>
                  <select
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value as UserRole)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  >
                    <option value="Super Admin">Super Admin</option>
                    <option value="Bendahara Masjid">Bendahara Masjid</option>
                    <option value="Bendahara TK">Bendahara TK</option>
                    <option value="Bendahara Pesantren">Bendahara Pesantren</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Unit Akses</label>
                  <select
                    value={userUnit}
                    onChange={(e) => setUserUnit(e.target.value as UnitType | 'all')}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  >
                    <option value="all">Semua Unit (Yayasan Pusat)</option>
                    <option value="yayasan">Yayasan Pusat</option>
                    <option value="masjid">Masjid Al Bilad</option>
                    <option value="tk">TK Islam Al Bilad</option>
                    <option value="pesantren">Pesantren Islam Al Bilad</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Status</label>
                  <select
                    value={userStatus}
                    onChange={(e) => setUserStatus(e.target.value as 'Aktif' | 'Nonaktif')}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={closeUserForm}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingUserId ? 'Simpan Perubahan' : 'Simpan User'}</span>
                </button>
              </div>
            </form>
          )}

          <div className={TABLE_WRAPPER_CLASS}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={TABLE_THEAD_ROW_CLASS}>
                    <th className="py-4 px-4 whitespace-nowrap">Nama & Email</th>
                    <th className="py-4 px-4 whitespace-nowrap">Role / Hak Akses</th>
                    <th className="py-4 px-4 whitespace-nowrap">Unit Lingkup</th>
                    <th className="py-4 px-4 text-center whitespace-nowrap">Status</th>
                    <th className="py-4 px-4 text-center whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className={`${TABLE_TBODY_CLASS} text-sm`}>
                  {users.map((usr, index) => {
                    const isEditingThis = editingUserId === usr.id && isUserModalOpen;
                    const isActivatingThis = activatingUser?.id === usr.id;
                    return (
                      <tr
                        key={usr.id}
                        className={
                          isEditingThis || isActivatingThis
                            ? 'bg-amber-200/80 dark:bg-amber-950/30 text-black dark:text-slate-100 divide-x divide-slate-300/80 dark:divide-slate-800/80 transition'
                            : getAlternatingRowClass(index)
                        }
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-black dark:text-white">{usr.name}</div>
                          <div className="text-xs text-black/80 dark:text-slate-400 font-mono">{usr.email}</div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex px-2.5 py-1 rounded-md text-xs font-bold bg-white/85 dark:bg-amber-900/60 text-black dark:text-amber-300 border border-black/20 dark:border-amber-800">
                            {usr.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-black dark:text-slate-300 uppercase text-xs whitespace-nowrap">
                          {usr.unit}
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex flex-col items-center gap-1">
                            <span
                              className={`inline-flex px-2.5 py-1 rounded-md text-xs font-bold border ${
                                usr.status === 'Aktif'
                                  ? 'bg-white/85 dark:bg-emerald-900/60 text-black dark:text-emerald-300 border-black/25 dark:border-emerald-800'
                                  : 'bg-slate-300 dark:bg-slate-800 text-black dark:text-slate-400 border-slate-400 dark:border-slate-700'
                              }`}
                            >
                              {usr.status}
                            </span>
                            {usr.authUid && (
                              <span className="text-[10px] font-bold text-black/80 dark:text-emerald-400">
                                ✓ Login Teraktivasi
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          {isSuperAdmin ? (
                            <div className="inline-flex items-center space-x-1">
                              {onActivateUserAccount && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    closeUserForm();
                                    setUserSyncFeedback(null);
                                    setLastActivatedCredentials(null);
                                    setCopiedCredentials(false);
                                    setActivatingUser(usr);
                                    setActivationPassword('');
                                    setActivationConfirmPassword('');
                                    setShowActivationPassword(false);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-white/90 dark:bg-emerald-950/60 text-black dark:text-emerald-300 hover:bg-white dark:hover:bg-emerald-900/60 border border-black/25 dark:border-emerald-800 text-xs font-bold inline-flex items-center space-x-1 transition cursor-pointer"
                                  title="Aktivasi Akun Login Baru"
                                >
                                  <KeyRound className="w-3.5 h-3.5" />
                                  <span>Aktivasi</span>
                                </button>
                              )}
                              {onSendUserPasswordReset && (
                                <button
                                  type="button"
                                  disabled={resettingUserId === usr.id}
                                  onClick={async () => {
                                    setResettingUserId(usr.id);
                                    setUserSyncFeedback(null);
                                    setLastActivatedCredentials(null);
                                    setCopiedCredentials(false);
                                    const result = await onSendUserPasswordReset(usr.email);
                                    setUserSyncFeedback(result);
                                    setResettingUserId(null);
                                  }}
                                  className="p-1.5 rounded-lg text-black dark:text-slate-300 hover:text-emerald-900 hover:bg-white/75 dark:hover:text-emerald-400 dark:hover:bg-emerald-950/40 transition cursor-pointer disabled:opacity-50"
                                  title="Kirim Link Reset Password"
                                >
                                  <Mail className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setActivatingUser(null);
                                  openEditUser(usr);
                                }}
                                className="p-1.5 rounded-lg text-black dark:text-slate-300 hover:text-amber-800 hover:bg-white/75 dark:hover:text-amber-400 dark:hover:bg-amber-950/40 transition cursor-pointer"
                                title="Edit User"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteUser(usr.id)}
                                className="p-1.5 rounded-lg text-black dark:text-slate-300 hover:text-rose-700 hover:bg-white/75 dark:hover:text-rose-400 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                title="Hapus User"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-black/70 dark:text-slate-400">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Bank Accounts / Nomor Rekening */}
      {activeSubTab === 'bank-accounts' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">Master Nomor Rekening Bank Masing-Masing Lembaga</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Pengelolaan nomor rekening transfer & QRIS untuk Masjid, TK, Pesantren, dan Yayasan Pusat</p>
            </div>
            <button
              onClick={openAddBank}
              className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center space-x-2 cursor-pointer text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Rekening</span>
            </button>
          </div>

          {isBankModalOpen && (
            <form onSubmit={handleBankAccountSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border-2 border-emerald-200 dark:border-emerald-800 space-y-4">
              <h4 className="font-bold text-slate-800 dark:text-white">
                {editingBankId ? 'Edit Nomor Rekening Bank' : 'Form Tambah Nomor Rekening Bank'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Unit Lembaga</label>
                  <select
                    value={bankUnit}
                    onChange={(e) => setBankUnit(e.target.value as UnitType)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  >
                    {UNITS_DATA.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Nama Bank</label>
                  <input
                    type="text"
                    required
                    placeholder="Mis: Bank Syariah Indonesia (BSI)"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Nomor Rekening</label>
                  <input
                    type="text"
                    required
                    placeholder="7123456789"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm font-mono font-bold text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Atas Nama (Pemilik)</label>
                  <input
                    type="text"
                    required
                    placeholder="Masjid Al Bilad"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Optional QRIS Upload */}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center space-x-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold px-3.5 py-2 rounded-xl text-xs transition cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{qrCodeUrl ? 'Ganti Gambar QRIS' : 'Unggah Gambar QRIS (Opsional)'}</span>
                  <input type="file" accept="image/*" onChange={handleQrisUpload} className="hidden" />
                </label>
                {qrCodeUrl && (
                  <div className="flex items-center space-x-3">
                    <img src={qrCodeUrl} alt="Preview QRIS" className="h-12 w-12 object-contain rounded-lg border border-slate-200 dark:border-slate-700 bg-white" />
                    <button
                      type="button"
                      onClick={() => setQrCodeUrl('')}
                      className="text-xs text-rose-600 hover:underline font-semibold cursor-pointer"
                    >
                      Hapus QRIS
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={closeBankForm}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingBankId ? 'Simpan Perubahan' : 'Simpan Rekening'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {bankAccounts.map((acc) => {
              const unitInfo = UNITS_DATA.find(u => u.id === acc.unit);
              const isEditingThis = editingBankId === acc.id && isBankModalOpen;
              return (
                <div
                  key={acc.id}
                  className={`bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-sm border flex flex-col justify-between relative overflow-hidden transition ${
                    isEditingThis
                      ? 'border-amber-400 ring-2 ring-amber-400/30'
                      : 'border-slate-100 dark:border-slate-800'
                  }`}
                >
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-600"></div>
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className={`text-xs px-3 py-1 rounded-full font-semibold ${unitInfo?.badgeColor}`}>
                        {unitInfo?.name}
                      </span>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => openEditBank(acc)}
                          className="text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 p-1.5 rounded-lg transition cursor-pointer"
                          title="Edit Rekening"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteBankAccount(acc.id)}
                          className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1.5 rounded-lg transition cursor-pointer"
                          title="Hapus Rekening"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2">
                        <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">{acc.bankName}</p>
                        <p className="text-2xl font-mono font-bold text-slate-900 dark:text-white tracking-wider">{acc.accountNumber}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">a.n. <strong className="text-slate-900 dark:text-white">{acc.accountHolder}</strong></p>
                      </div>
                      {acc.qrCodeUrl && (
                        <img
                          src={acc.qrCodeUrl}
                          alt={`QRIS ${acc.bankName}`}
                          className="h-16 w-16 object-contain rounded-xl border border-slate-200 dark:border-slate-700 bg-white shrink-0"
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab: Database Management */}
      {activeSubTab === 'database' && (
        <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">Manajemen Database & Data Transaksi</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Kosongkan seluruh data transaksi di database cloud atau muat ulang data dummy awal untuk pengujian</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-rose-50 dark:bg-rose-950/30 p-6 rounded-2xl border border-rose-200 dark:border-rose-900/50 flex flex-col justify-between space-y-4">
              <div>
                <h4 className="font-bold text-rose-900 dark:text-rose-300 text-base mb-1">Kosongkan Semua Data Transaksi</h4>
                <p className="text-xs text-rose-700/80 dark:text-rose-400">Menghapus seluruh catatan kas masuk/keluar, ZISWAF, donatur, dan anggaran dari database cloud dan penyimpanan lokal.</p>
              </div>
              <button
                onClick={onClearTransactions}
                className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Kosongkan Data Transaksi</span>
              </button>
            </div>

            <div className="bg-amber-50 dark:bg-amber-950/30 p-6 rounded-2xl border border-amber-200 dark:border-amber-900/50 flex flex-col justify-between space-y-4">
              <div>
                <h4 className="font-bold text-amber-900 dark:text-amber-300 text-base mb-1">Muat Ulang Data Dummy / Contoh</h4>
                <p className="text-xs text-amber-700/80 dark:text-amber-400">Mengisi kembali database dengan data dummy awal (transaksi contoh, donatur, dan anggaran 2026).</p>
              </div>
              <button
                onClick={onResetToSeed}
                className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
              >
                <Database className="w-4 h-4" />
                <span>Muat Ulang Data Dummy</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
