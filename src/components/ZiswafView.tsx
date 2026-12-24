import React, { useState } from 'react';
import { ZiswafRecord, UnitType } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { HeartHandshake, Plus, Check, Trash2, Filter } from 'lucide-react';

interface ZiswafViewProps {
  ziswafList: ZiswafRecord[];
  onAddZiswaf: (item: ZiswafRecord) => void;
  onDeleteZiswaf: (id: string) => void;
}

export const ZiswafView: React.FC<ZiswafViewProps> = ({ ziswafList, onAddZiswaf, onDeleteZiswaf }) => {
  const [type, setType] = useState<'Zakat' | 'Infaq' | 'Shadaqah' | 'Wakaf'>('Zakat');
  const [unit, setUnit] = useState<UnitType>('masjid');
  const [donorName, setDonorName] = useState('');
  const [amount, setAmount] = useState('');
  const [beneficiaryOrPurpose, setBeneficiaryOrPurpose] = useState('');
  const [status, setStatus] = useState<'Diterima' | 'Disalurkan'>('Diterima');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  const filteredList = ziswafList.filter(item => typeFilter === 'all' || item.type === typeFilter);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      alert('Masukkan nominal yang valid.');
      return;
    }

    const newItem: ZiswafRecord = {
      id: `ZSW-${Date.now().toString().slice(-4)}`,
      type,
      unit,
      donorName: donorName || 'Hamba Allah',
      amount: Number(amount),
      date: new Date().toISOString().split('T')[0],
      beneficiaryOrPurpose: beneficiaryOrPurpose || 'Operasional & Kemaslahatan',
      status
    };

    onAddZiswaf(newItem);
    setDonorName('');
    setAmount('');
    setBeneficiaryOrPurpose('');
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 font-serif">Pengelolaan ZISWAF Al Bilad</h2>
          <p className="text-sm text-slate-500">Pencatatan zakat, infaq, shadaqah, dan wakaf beserta penyalurannya secara transparan</p>
        </div>
        <button
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-5 py-2.5 rounded-xl shadow-md transition flex items-center space-x-2 cursor-pointer text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{isFormOpen ? 'Tutup Form' : 'Catat ZISWAF Baru'}</span>
        </button>
      </div>

      {/* Form Add Ziswaf */}
      {isFormOpen && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-sm border border-emerald-100 space-y-4 animate-in fade-in duration-200">
          <h3 className="font-bold text-slate-800 font-serif text-lg">Form Pencatatan ZISWAF & Wakaf</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Jenis ZISWAF</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-800"
              >
                <option value="Zakat">Zakat (Maal / Fitrah)</option>
                <option value="Infaq">Infaq</option>
                <option value="Shadaqah">Shadaqah</option>
                <option value="Wakaf">Wakaf Tunai / Aset</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Unit Lembaga</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as UnitType)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-800"
              >
                {UNITS_DATA.map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Nama Muzaki / Wakif / Donatur</label>
              <input
                type="text"
                placeholder="Mis: H. Ahmad & Keluarga"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Nominal (Rp)</label>
              <input
                type="number"
                required
                min="1000"
                placeholder="Contoh: 5000000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-mono font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Status Dana</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-800"
              >
                <option value="Diterima">Dana Diterima</option>
                <option value="Disalurkan">Sudah Disalurkan</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Peruntukan / Mustahiq / Tujuan</label>
              <input
                type="text"
                required
                placeholder="Mis: Disalurkan kepada 20 anak yatim piatu dhuafa"
                value={beneficiaryOrPurpose}
                onChange={(e) => setBeneficiaryOrPurpose(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-800"
              />
            </div>
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2"
            >
              <Check className="w-4 h-4" />
              <span>Simpan ZISWAF</span>
            </button>
          </div>
        </form>
      )}

      {/* Filter by Type */}
      <div className="flex items-center space-x-2 bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <Filter className="w-4 h-4 text-slate-500" />
        <span className="text-xs font-bold text-slate-600 uppercase">Filter Kategori:</span>
        {['all', 'Zakat', 'Infaq', 'Shadaqah', 'Wakaf'].map(t => (
          <button
            key={t}
            onClick={() => setTypeFilter(t)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              typeFilter === t
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t === 'all' ? 'Semua' : t}
          </button>
        ))}
      </div>

      {/* Ziswaf Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Tanggal & ID</th>
                <th className="py-3.5 px-4">Jenis</th>
                <th className="py-3.5 px-4">Unit Lembaga</th>
                <th className="py-3.5 px-4">Muzaki / Wakif</th>
                <th className="py-3.5 px-4">Peruntukan / Penyaluran</th>
                <th className="py-3.5 px-4 text-right">Nominal</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredList.map((item) => {
                const unitInfo = UNITS_DATA.find(u => u.id === item.unit);
                const isDisbursed = item.status === 'Disalurkan';
                return (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{item.date}</div>
                      <div className="text-xs font-mono text-slate-400">{item.id}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                        {item.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${unitInfo?.badgeColor}`}>
                        {unitInfo?.shortName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">{item.donorName}</td>
                    <td className="py-3.5 px-4 text-slate-600 text-xs">{item.beneficiaryOrPurpose}</td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-700">
                      {formatRupiah(item.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${
                        isDisbursed ? 'bg-indigo-100 text-indigo-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => onDeleteZiswaf(item.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                        title="Hapus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredList.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Belum ada data ZISWAF untuk filter ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
