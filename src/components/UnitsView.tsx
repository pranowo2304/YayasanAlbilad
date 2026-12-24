import React from 'react';
import { Transaction, UnitType } from '../types';
import { UNITS_DATA, INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../data/seedData';
import { 
  Building2, 
  GraduationCap, 
  BookOpen, 
  ShieldCheck, 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  Users, 
  FileText 
} from 'lucide-react';

interface UnitsViewProps {
  transactions: Transaction[];
  onSelectUnitFilter: (unit: UnitType) => void;
  setActiveTab: (tab: string) => void;
}

export const UnitsView: React.FC<UnitsViewProps> = ({
  transactions,
  onSelectUnitFilter,
  setActiveTab
}) => {
  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  const getUnitIcon = (unitId: UnitType) => {
    switch(unitId) {
      case 'masjid': return <Building2 className="w-8 h-8 text-emerald-600" />;
      case 'tk': return <GraduationCap className="w-8 h-8 text-amber-600" />;
      case 'pesantren': return <BookOpen className="w-8 h-8 text-indigo-600" />;
      case 'yayasan': return <ShieldCheck className="w-8 h-8 text-teal-600" />;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-800 font-serif">Unit Lembaga Terpadu Yayasan Al Bilad</h2>
        <p className="text-sm text-slate-500 mt-1">
          Yayasan Masjid Al Bilad menaungi 3 lembaga utama yang terintegrasi secara transparan dalam satu sistem akuntansi terpusat.
        </p>
      </div>

      {/* Unit Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {UNITS_DATA.map((unit) => {
          const unitTrx = transactions.filter(t => t.unit === unit.id);
          const totalIn = unitTrx.filter(t => t.type === 'in').reduce((sum, t) => sum + t.amount, 0);
          const totalOut = unitTrx.filter(t => t.type === 'out').reduce((sum, t) => sum + t.amount, 0);
          const balance = totalIn - totalOut;
          const incomeCats = INCOME_CATEGORIES[unit.id] || [];
          const expenseCats = EXPENSE_CATEGORIES[unit.id] || [];

          return (
            <div 
              key={unit.id}
              className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition"
            >
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-600 group-hover:bg-amber-500 transition"></div>
              
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-slate-50 rounded-2xl group-hover:bg-emerald-50 transition">
                    {getUnitIcon(unit.id)}
                  </div>
                  <span className={`text-xs px-3 py-1 rounded-full font-bold ${unit.badgeColor}`}>
                    {unit.shortName}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-slate-800 font-serif mb-1">{unit.name}</h3>
                <p className="text-sm text-slate-500 mb-4 leading-relaxed">{unit.description}</p>

                <div className="bg-slate-50 rounded-2xl p-4 mb-4 border border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 font-medium">Pimpinan / Kepala Unit</p>
                    <p className="text-sm font-bold text-slate-800">{unit.leader}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500 font-medium">Total Transaksi</p>
                    <p className="text-sm font-mono font-bold text-slate-800">{unitTrx.length} Catatan</p>
                  </div>
                </div>

                {/* Financial Summary Box */}
                <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100 mb-4 text-center">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Pemasukan</p>
                    <p className="text-xs sm:text-sm font-mono font-bold text-emerald-700">{formatRupiah(totalIn)}</p>
                  </div>
                  <div className="border-x border-slate-100">
                    <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Pengeluaran</p>
                    <p className="text-xs sm:text-sm font-mono font-bold text-rose-600">{formatRupiah(totalOut)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Saldo Kas</p>
                    <p className="text-xs sm:text-sm font-mono font-bold text-slate-900">{formatRupiah(balance)}</p>
                  </div>
                </div>

                {/* Categories tags */}
                <div className="space-y-2 mb-6">
                  <div>
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Kategori Pemasukan Utama:</span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {incomeCats.slice(0, 4).map(cat => (
                        <span key={cat} className="text-[11px] bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md font-medium">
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
