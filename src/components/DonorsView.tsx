import React, { useState } from 'react';
import { Donor, UnitType } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { Users, Phone, Calendar, Wallet, Plus, Check } from 'lucide-react';

interface DonorsViewProps {
  donors: Donor[];
  onAddDonor: (donor: Donor) => void;
}

export const DonorsView: React.FC<DonorsViewProps> = ({ donors, onAddDonor }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [unit, setUnit] = useState<UnitType>('masjid');
  const [totalDonated, setTotalDonated] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    const newDonor: Donor = {
      id: `DNR-${Date.now().toString().slice(-4)}`,
      name,
      phone: phone || '-',
      unit,
      totalDonated: Number(totalDonated) || 0,
      lastDonationDate: new Date().toISOString().split('T')[0]
    };

    onAddDonor(newDonor);
    setName('');
    setPhone('');
    setTotalDonated('');
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 font-serif">Data Donatur & Dermawan Al Bilad</h2>
          <p className="text-sm text-slate-500">Daftar para dermawan, wakif, dan donatur tetap yang mendukung kemajuan unit lembaga Al Bilad</p>
        </div>
        <button
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-5 py-2.5 rounded-xl shadow-md transition flex items-center space-x-2 cursor-pointer text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{isFormOpen ? 'Tutup Form' : 'Tambah Donatur'}</span>
        </button>
      </div>

      {/* Form Add Donor */}
      {isFormOpen && (
        <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl shadow-sm border border-emerald-100 space-y-4 animate-in fade-in duration-200">
          <h3 className="font-bold text-slate-800 font-serif text-lg">Form Tambah Donatur Baru</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Nama Lengkap Donatur</label>
              <input
                type="text"
                required
                placeholder="Mis: H. Abdullah & Keluarga"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">No. Telepon / WhatsApp</label>
              <input
                type="text"
                placeholder="08123456789"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Unit Tujuan Utama</label>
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Total Donasi (Rp)</label>
              <input
                type="number"
                placeholder="5000000"
                value={totalDonated}
                onChange={(e) => setTotalDonated(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-mono font-bold text-slate-800"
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
              <span>Simpan Donatur</span>
            </button>
          </div>
        </form>
      )}

      {/* Donors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {donors.map((donor) => {
          const unitInfo = UNITS_DATA.find(u => u.id === donor.unit);
          return (
            <div key={donor.id} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between hover:shadow-md transition">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${unitInfo?.badgeColor}`}>
                    {unitInfo?.shortName}
                  </span>
                  <span className="text-xs font-mono text-slate-400">ID: {donor.id}</span>
                </div>

                <h3 className="font-bold text-slate-800 text-lg mb-1">{donor.name}</h3>
                
                <div className="space-y-1.5 text-xs text-slate-600 my-3">
                  <div className="flex items-center space-x-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{donor.phone}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Donasi Terakhir: {donor.lastDonationDate}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">Akumulasi Donasi:</span>
                <span className="font-mono font-bold text-emerald-700 text-base">{formatRupiah(donor.totalDonated)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
