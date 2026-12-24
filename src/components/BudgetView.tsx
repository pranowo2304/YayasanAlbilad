import React, { useState } from 'react';
import { Budget, Transaction, UnitType } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { PieChart, Plus, Check, Trash2 } from 'lucide-react';

interface BudgetViewProps {
  budgets: Budget[];
  transactions: Transaction[];
  onAddBudget: (budget: Budget) => void;
  onDeleteBudget: (id: string) => void;
}

export const BudgetView: React.FC<BudgetViewProps> = ({
  budgets,
  transactions,
  onAddBudget,
  onDeleteBudget
}) => {
  const [unit, setUnit] = useState<UnitType>('masjid');
  const [category, setCategory] = useState<string>('Honor Imam & Muadzin');
  const [allocated, setAllocated] = useState<string>('');
  const [period, setPeriod] = useState<string>('2026-12');
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocated || Number(allocated) <= 0) {
      alert('Masukkan alokasi anggaran yang valid.');
      return;
    }

    const newBudget: Budget = {
      id: `BG-${Date.now().toString().slice(-4)}`,
      unit,
      category,
      allocated: Number(allocated),
      period
    };

    onAddBudget(newBudget);
    setAllocated('');
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Add Button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 font-serif">Rencana Anggaran Biaya (RAB)</h2>
          <p className="text-sm text-slate-500">Monitoring target alokasi anggaran dan realisasi pengeluaran per unit lembaga</p>
        </div>
        <button
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-5 py-2.5 rounded-xl shadow-md transition flex items-center space-x-2 cursor-pointer text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{isFormOpen ? 'Tutup Form' : 'Tambah Anggaran RAB'}</span>
        </button>
      </div>

      {/* Form Add Budget */}
      {isFormOpen && (
        <form onSubmit={handleSaveBudget} className="bg-white p-6 rounded-2xl shadow-sm border border-emerald-100 space-y-4 animate-in fade-in duration-200">
          <h3 className="font-bold text-slate-800 font-serif text-lg">Form Tambah Anggaran RAB</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Nama Pos Anggaran</label>
              <input
                type="text"
                required
                placeholder="Mis: Honor Ustadz / Renovasi"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Alokasi (Rp)</label>
              <input
                type="number"
                required
                min="1000"
                placeholder="Contoh: 5000000"
                value={allocated}
                onChange={(e) => setAllocated(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-mono font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Periode (Bulan)</label>
              <input
                type="text"
                placeholder="2026-12"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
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
              <span>Simpan Anggaran</span>
            </button>
          </div>
        </form>
      )}

      {/* Budget List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {budgets.map((bg) => {
          const unitInfo = UNITS_DATA.find(u => u.id === bg.unit);
          // Calculate actual realized expense for this unit & category
          const realized = transactions
            .filter(t => t.unit === bg.unit && t.type === 'out' && t.category.toLowerCase().includes(bg.category.toLowerCase().split(' ')[0]))
            .reduce((sum, t) => sum + t.amount, 0);

          const percentage = Math.min(Math.round((realized / bg.allocated) * 100), 100);
          const isOver = realized > bg.allocated;

          return (
            <div key={bg.id} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${unitInfo?.badgeColor || 'bg-slate-100 text-slate-800'}`}>
                    {unitInfo?.shortName}
                  </span>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono text-slate-400">Periode: {bg.period}</span>
                    <button
                      onClick={() => onDeleteBudget(bg.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                      title="Hapus Anggaran"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="font-bold text-slate-800 text-lg mb-4">{bg.category}</h3>

                <div className="grid grid-cols-2 gap-4 mb-4 bg-slate-50 p-3.5 rounded-xl">
                  <div>
                    <p className="text-xs text-slate-500 font-medium">Alokasi (RAB)</p>
                    <p className="font-mono font-bold text-slate-800 text-sm">{formatRupiah(bg.allocated)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium">Realisasi Keluar</p>
                    <p className={`font-mono font-bold text-sm ${isOver ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {formatRupiah(realized)}
                    </p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5 mb-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-600">Persentase Penyerapan</span>
                    <span className={isOver ? 'text-rose-600 font-bold' : 'text-slate-800'}>{percentage}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${isOver ? 'bg-rose-600' : percentage > 80 ? 'bg-amber-500' : 'bg-emerald-600'}`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Sisa Anggaran:</span>
                <span className={`font-mono font-bold ${bg.allocated - realized < 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                  {formatRupiah(bg.allocated - realized)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
