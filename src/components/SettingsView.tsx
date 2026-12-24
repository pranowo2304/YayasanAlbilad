import React, { useState } from 'react';
import { FoundationSettings, FoundationOfficial, FoundationDivision, SystemUser, UserRole, UnitType, BankAccount, Branch } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { Building, Users, Shield, Save, Plus, Trash2, Check, Award, Upload, GitBranch, CreditCard, Network, Database } from 'lucide-react';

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

  // Official Form State
  const [officialName, setOfficialName] = useState('');
  const [officialPosition, setOfficialPosition] = useState('');
  const [officialPhone, setOfficialPhone] = useState('');
  const [officialUnit, setOfficialUnit] = useState<string>('yayasan');
  const [isOfficialModalOpen, setIsOfficialModalOpen] = useState(false);

  // Division Form State
  const [divCode, setDivCode] = useState('');
  const [divName, setDivName] = useState('');
  const [divHead, setDivHead] = useState('');
  const [divUnit, setDivUnit] = useState<UnitType>('masjid');
  const [divDesc, setDivDesc] = useState('');
  const [isDivisionModalOpen, setIsDivisionModalOpen] = useState(false);

  // User Form State
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState<UserRole>('Super Admin');
  const [userUnit, setUserUnit] = useState<UnitType | 'all'>('all');
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);

  // Bank Account Form State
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
    const newAcc: BankAccount = {
      id: `BA-${Date.now().toString().slice(-4)}`,
      unit: bankUnit,
      bankName,
      accountNumber,
      accountHolder: accountHolder || 'Yayasan Masjid Al Bilad',
      qrCodeUrl: qrCodeUrl || undefined
    };
    onSaveBankAccount(newAcc);
    setBankName('');
    setAccountNumber('');
    setAccountHolder('');
    setQrCodeUrl('');
    setIsBankModalOpen(false);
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
    const newOff: FoundationOfficial = {
      id: `OFF-${Date.now().toString().slice(-4)}`,
      name: officialName,
      position: officialPosition,
      phone: officialPhone || '-',
      unit: officialUnit
    };
    onSaveOfficial(newOff);
    setOfficialName('');
    setOfficialPosition('');
    setOfficialPhone('');
    setIsOfficialModalOpen(false);
  };

  const handleDivisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!divName || !divCode) return;
    const newDiv: FoundationDivision = {
      id: `DIV-${Date.now().toString().slice(-4)}`,
      unit: divUnit,
      code: divCode,
      name: divName,
      head: divHead || 'Belum ditentukan',
      description: divDesc || '-'
    };
    onSaveDivision(newDiv);
    setDivCode('');
    setDivName('');
    setDivHead('');
    setDivDesc('');
    setIsDivisionModalOpen(false);
  };

  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName || !userEmail) return;
    const newUser: SystemUser = {
      id: `USR-${Date.now().toString().slice(-4)}`,
      name: userName,
      email: userEmail,
      role: userRole,
      unit: userUnit,
      status: 'Aktif'
    };
    onSaveUser(newUser);
    setUserName('');
    setUserEmail('');
    setIsUserModalOpen(false);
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
              onClick={() => setIsOfficialModalOpen(true)}
              className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center space-x-2 cursor-pointer text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pejabat</span>
            </button>
          </div>

          {isOfficialModalOpen && (
            <form onSubmit={handleOfficialSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-emerald-100 dark:border-emerald-900 space-y-4">
              <h4 className="font-bold text-slate-800 dark:text-white">Form Tambah Pejabat / Pimpinan</h4>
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
                  onClick={() => setIsOfficialModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan Pejabat</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {officials.map((off) => {
              const unitInfo = UNITS_DATA.find(u => u.id === off.unit);
              return (
                <div key={off.id} className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${unitInfo?.badgeColor || 'bg-teal-100 text-teal-800'}`}>
                        {unitInfo?.shortName || 'Yayasan Pusat'}
                      </span>
                      <button
                        onClick={() => onDeleteOfficial(off.id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Hapus Pejabat"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
              onClick={() => setIsDivisionModalOpen(true)}
              className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center space-x-2 cursor-pointer text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Divisi</span>
            </button>
          </div>

          {isDivisionModalOpen && (
            <form onSubmit={handleDivisionSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-emerald-100 dark:border-emerald-900 space-y-4">
              <h4 className="font-bold text-slate-800 dark:text-white">Form Tambah Divisi / Bidang</h4>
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
                  onClick={() => setIsDivisionModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan Divisi</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {divisions.map((div) => {
              const unitInfo = UNITS_DATA.find(u => u.id === div.unit);
              return (
                <div key={div.id} className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${unitInfo?.badgeColor || 'bg-slate-100 text-slate-800'}`}>
                        {unitInfo?.shortName || div.unit}
                      </span>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-mono font-bold text-slate-400">{div.code}</span>
                        <button
                          onClick={() => onDeleteDivision(div.id)}
                          className="text-slate-400 hover:text-rose-600 p-1"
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
          <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">Master User & Role Sistem Keuangan</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Pengelolaan hak akses administrator, bendahara yayasan, dan bendahara unit lembaga</p>
            </div>
            <button
              onClick={() => setIsUserModalOpen(true)}
              className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center space-x-2 cursor-pointer text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah User Baru</span>
            </button>
          </div>

          {isUserModalOpen && (
            <form onSubmit={handleUserSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-emerald-100 dark:border-emerald-900 space-y-4">
              <h4 className="font-bold text-slate-800 dark:text-white">Form Tambah Master User</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                    onChange={(e) => setUserUnit(e.target.value as any)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
                  >
                    <option value="all">Semua Unit (Yayasan Pusat)</option>
                    <option value="masjid">Masjid Al Bilad</option>
                    <option value="tk">TK Islam Al Bilad</option>
                    <option value="pesantren">Pesantren Islam Al Bilad</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan User</span>
                </button>
              </div>
            </form>
          )}

          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Nama & Email</th>
                    <th className="py-3.5 px-4">Role / Hak Akses</th>
                    <th className="py-3.5 px-4">Unit Lingkup</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {users.map((usr) => (
                    <tr key={usr.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">{usr.name}</div>
                        <div className="text-xs text-slate-400 font-mono">{usr.email}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300">
                          {usr.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300 uppercase text-xs">
                        {usr.unit}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300">
                          {usr.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => onDeleteUser(usr.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                          title="Hapus User"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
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
              onClick={() => setIsBankModalOpen(true)}
              className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center space-x-2 cursor-pointer text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Rekening</span>
            </button>
          </div>

          {isBankModalOpen && (
            <form onSubmit={handleBankAccountSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-emerald-100 dark:border-emerald-900 space-y-4">
              <h4 className="font-bold text-slate-800 dark:text-white">Form Tambah Nomor Rekening Bank</h4>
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
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBankModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan Rekening</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {bankAccounts.map((acc) => {
              const unitInfo = UNITS_DATA.find(u => u.id === acc.unit);
              return (
                <div key={acc.id} className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-600"></div>
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className={`text-xs px-3 py-1 rounded-full font-semibold ${unitInfo?.badgeColor}`}>
                        {unitInfo?.name}
                      </span>
                      <button
                        onClick={() => onDeleteBankAccount(acc.id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Hapus Rekening"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">{acc.bankName}</p>
                      <p className="text-2xl font-mono font-bold text-slate-900 dark:text-white tracking-wider">{acc.accountNumber}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">a.n. <strong className="text-slate-900 dark:text-white">{acc.accountHolder}</strong></p>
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
