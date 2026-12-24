import React, { useState } from 'react';
import { Transaction, UnitInfo, UnitType } from '../types';
import { INCOME_CATEGORIES } from '../data/seedData';
import {
  Building2,
  GraduationCap,
  BookOpen,
  ShieldCheck,
  FileText,
  Edit3,
  Check,
  X,
} from 'lucide-react';

interface UnitsViewProps {
  units: UnitInfo[];
  transactions: Transaction[];
  onSaveUnit: (unit: UnitInfo) => void;
  onSelectUnitFilter: (unit: UnitType) => void;
  setActiveTab: (tab: string) => void;
}

const UNIT_COLOR_OPTIONS = [
  {
    value: 'emerald',
    label: 'Hijau Emerald',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    accentBar: 'bg-emerald-600',
    iconText: 'text-emerald-600',
  },
  {
    value: 'amber',
    label: 'Kuning Emas',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    accentBar: 'bg-amber-500',
    iconText: 'text-amber-600',
  },
  {
    value: 'indigo',
    label: 'Biru Indigo',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    accentBar: 'bg-indigo-600',
    iconText: 'text-indigo-600',
  },
  {
    value: 'teal',
    label: 'Hijau Teal',
    badgeColor: 'bg-teal-100 text-teal-800 border-teal-200',
    accentBar: 'bg-teal-600',
    iconText: 'text-teal-600',
  },
  {
    value: 'sky',
    label: 'Biru Langit',
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
    accentBar: 'bg-sky-600',
    iconText: 'text-sky-600',
  },
  {
    value: 'rose',
    label: 'Merah Rose',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
    accentBar: 'bg-rose-600',
    iconText: 'text-rose-600',
  },
] as const;

const UNIT_ICON_OPTIONS = [
  { value: 'Building2', label: 'Masjid / Gedung' },
  { value: 'GraduationCap', label: 'Pendidikan / TK' },
  { value: 'BookOpen', label: 'Pesantren / Kitab' },
  { value: 'ShieldCheck', label: 'Yayasan / Pusat' },
] as const;

export const UnitsView: React.FC<UnitsViewProps> = ({
  units,
  transactions,
  onSaveUnit,
  onSelectUnitFilter,
  setActiveTab,
}) => {
  const [editingUnitId, setEditingUnitId] = useState<UnitType | null>(null);
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [leader, setLeader] = useState('');
  const [description, setDescription] = useState('');
  const [iconName, setIconName] = useState<string>('Building2');
  const [color, setColor] = useState<string>('emerald');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const getColorMeta = (colorKey: string) =>
    UNIT_COLOR_OPTIONS.find((c) => c.value === colorKey) || UNIT_COLOR_OPTIONS[0];

  const getUnitIcon = (unit: UnitInfo) => {
    const iconColor = getColorMeta(unit.color).iconText;
    switch (unit.iconName) {
      case 'Building2':
        return <Building2 className={`w-8 h-8 ${iconColor}`} />;
      case 'GraduationCap':
        return <GraduationCap className={`w-8 h-8 ${iconColor}`} />;
      case 'BookOpen':
        return <BookOpen className={`w-8 h-8 ${iconColor}`} />;
      case 'ShieldCheck':
        return <ShieldCheck className={`w-8 h-8 ${iconColor}`} />;
      default:
        return <Building2 className={`w-8 h-8 ${iconColor}`} />;
    }
  };

  const openEditUnit = (unit: UnitInfo) => {
    setEditingUnitId(unit.id);
    setName(unit.name);
    setShortName(unit.shortName);
    setLeader(unit.leader);
    setDescription(unit.description);
    setIconName(unit.iconName || 'Building2');
    setColor(unit.color || 'emerald');
    setSavedNotice(null);
  };

  const closeEditForm = () => {
    setEditingUnitId(null);
    setName('');
    setShortName('');
    setLeader('');
    setDescription('');
    setIconName('Building2');
    setColor('emerald');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUnitId) return;
    const trimmedName = name.trim().slice(0, 150);
    const trimmedShort = shortName.trim().slice(0, 60);
    const trimmedLeader = leader.trim().slice(0, 150);
    const trimmedDesc = description.trim().slice(0, 500);
    if (!trimmedName || !trimmedShort || !trimmedLeader) return;

    const colorMeta = getColorMeta(color);
    const validIcon = UNIT_ICON_OPTIONS.some((i) => i.value === iconName) ? iconName : 'Building2';

    const updatedUnit: UnitInfo = {
      id: editingUnitId,
      name: trimmedName,
      shortName: trimmedShort,
      leader: trimmedLeader,
      description: trimmedDesc,
      iconName: validIcon,
      color: colorMeta.value,
      badgeColor: colorMeta.badgeColor,
    };

    onSaveUnit(updatedUnit);
    closeEditForm();
    setSavedNotice(`Data unit "${trimmedName}" berhasil diperbarui dan disimpan.`);
    setTimeout(() => setSavedNotice(null), 3500);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white font-serif">
            Unit Lembaga Terpadu Yayasan Masjid Al Bilad
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Yayasan Masjid Al Bilad menaungi unit lembaga utama yang terintegrasi secara transparan dalam satu sistem akuntansi terpusat. Klik tombol edit pada kartu unit untuk memperbarui profil, pimpinan, atau deskripsi unit.
          </p>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 shrink-0">
            <Check className="w-4 h-4 mr-1.5" />
            {savedNotice}
          </span>
        )}
      </div>

      {/* Edit Unit Form */}
      {editingUnitId && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-md border-2 border-emerald-200 dark:border-emerald-800 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Edit Profil Unit Lembaga
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kode sistem unit: <span className="font-mono font-bold uppercase">{editingUnitId}</span> (tetap terhubung ke seluruh transaksi, COA, dan laporan)
              </p>
            </div>
            <button
              type="button"
              onClick={closeEditForm}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              title="Tutup Form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Nama Unit Lembaga
              </label>
              <input
                type="text"
                required
                maxLength={150}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mis: Masjid Al Bilad"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Nama Singkat / Label
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="Mis: Masjid"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Pimpinan / Kepala Unit
              </label>
              <input
                type="text"
                required
                maxLength={150}
                value={leader}
                onChange={(e) => setLeader(e.target.value)}
                placeholder="Mis: Ust. H. Ahmad Fauzi, Lc."
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Ikon Unit
              </label>
              <select
                value={iconName}
                onChange={(e) => setIconName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                {UNIT_ICON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Warna Tema Badge
              </label>
              <select
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                {UNIT_COLOR_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Deskripsi Unit Lembaga
              </label>
              <textarea
                rows={2}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Penjelasan singkat tentang kegiatan dan peran unit lembaga..."
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100 resize-none"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={closeEditForm}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Simpan Perubahan Unit</span>
            </button>
          </div>
        </form>
      )}

      {/* Unit Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {units.map((unit) => {
          const unitTrx = transactions.filter((t) => t.unit === unit.id);
          const totalIn = unitTrx.filter((t) => t.type === 'in').reduce((sum, t) => sum + t.amount, 0);
          const totalOut = unitTrx.filter((t) => t.type === 'out').reduce((sum, t) => sum + t.amount, 0);
          const balance = totalIn - totalOut;
          const incomeCats = INCOME_CATEGORIES[unit.id] || [];
          const isEditingThis = editingUnitId === unit.id;
          const colorMeta = getColorMeta(unit.color);

          return (
            <div
              key={unit.id}
              className={`bg-white dark:bg-slate-900 rounded-3xl shadow-sm border p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition ${
                isEditingThis
                  ? 'border-amber-400 ring-2 ring-amber-400/30'
                  : 'border-slate-100 dark:border-slate-800'
              }`}
            >
              <div className={`absolute top-0 left-0 right-0 h-1.5 ${colorMeta.accentBar} group-hover:bg-amber-500 transition`}></div>

              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl group-hover:bg-emerald-50 dark:group-hover:bg-emerald-950/40 transition">
                    {getUnitIcon(unit)}
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`text-xs px-3 py-1 rounded-full font-bold ${unit.badgeColor}`}>
                      {unit.shortName}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditUnit(unit)}
                      className="p-2 rounded-xl text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
                      title={`Edit ${unit.name}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="text-xl font-bold text-slate-800 dark:text-white font-serif mb-1">{unit.name}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">{unit.description}</p>

                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 mb-4 border border-slate-100 dark:border-slate-700 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Pimpinan / Kepala Unit</p>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{unit.leader}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total Transaksi</p>
                    <p className="text-sm font-mono font-bold text-slate-800 dark:text-slate-100">{unitTrx.length} Catatan</p>
                  </div>
                </div>

                {/* Financial Summary Box */}
                <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100 dark:border-slate-800 mb-4 text-center">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Pemasukan</p>
                    <p className="text-xs sm:text-sm font-mono font-bold text-emerald-700 dark:text-emerald-400">{formatRupiah(totalIn)}</p>
                  </div>
                  <div className="border-x border-slate-100 dark:border-slate-800">
                    <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Pengeluaran</p>
                    <p className="text-xs sm:text-sm font-mono font-bold text-rose-600 dark:text-rose-400">{formatRupiah(totalOut)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Saldo Kas</p>
                    <p className="text-xs sm:text-sm font-mono font-bold text-slate-900 dark:text-white">{formatRupiah(balance)}</p>
                  </div>
                </div>

                {/* Categories tags */}
                <div className="space-y-2 mb-6">
                  <div>
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Kategori Pemasukan Utama:</span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {incomeCats.slice(0, 4).map((cat) => (
                        <span key={cat} className="text-[11px] bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-md font-medium">
                          {cat}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => openEditUnit(unit)}
                  className="bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 font-semibold py-2.5 px-4 rounded-xl text-sm border border-amber-200 dark:border-amber-800 transition flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectUnitFilter(unit.id);
                    setActiveTab('transactions');
                  }}
                  className="flex-1 bg-emerald-700 hover:bg-emerald-600 text-white font-semibold py-2.5 px-4 rounded-xl text-sm shadow transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>Lihat Buku Kas {unit.shortName}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
