import React, { useEffect, useMemo, useState } from 'react';
import { Budget, CoaAccount, Transaction, UnitInfo, UnitType } from '../types';
import { EXPENSE_CATEGORIES, UNITS_DATA } from '../data/seedData';
import { INITIAL_COA_ACCOUNTS } from '../data/coaData';
import {
  Plus,
  Check,
  Trash2,
  Edit3,
  Search,
  AlertCircle,
  AlertTriangle,
  Calendar,
  X,
} from 'lucide-react';

interface BudgetViewProps {
  budgets: Budget[];
  transactions: Transaction[];
  coaAccounts?: CoaAccount[];
  units?: UnitInfo[];
  selectedUnitFilter?: UnitType | 'all';
  onSaveBudget: (budget: Budget) => void;
  onDeleteBudget: (id: string) => void;
}

const getCurrentMonthYm = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

export const BudgetView: React.FC<BudgetViewProps> = ({
  budgets,
  transactions,
  coaAccounts = INITIAL_COA_ACCOUNTS,
  units = UNITS_DATA,
  selectedUnitFilter = 'all',
  onSaveBudget,
  onDeleteBudget,
}) => {
  // Filters
  const [unitFilter, setUnitFilter] = useState<UnitType | 'all'>(selectedUnitFilter);
  const [periodFilter, setPeriodFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Form state (supports both Create & Edit)
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [unit, setUnit] = useState<UnitType>(
    selectedUnitFilter === 'all' ? 'masjid' : selectedUnitFilter
  );
  const [category, setCategory] = useState<string>('');
  const [allocated, setAllocated] = useState<string>('');
  const [period, setPeriod] = useState<string>(getCurrentMonthYm());
  const [formError, setFormError] = useState<string>('');

  useEffect(() => {
    setUnitFilter(selectedUnitFilter);
    if (selectedUnitFilter !== 'all' && !isFormOpen) {
      setUnit(selectedUnitFilter);
    }
  }, [selectedUnitFilter, isFormOpen]);

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  const coaByCode = useMemo(() => {
    const map = new Map<string, CoaAccount>();
    coaAccounts.forEach((a) => map.set(a.code, a));
    return map;
  }, [coaAccounts]);

  // Distinct available periods for filter dropdown
  const availablePeriods = useMemo(() => {
    const set = new Set<string>();
    budgets.forEach((b) => {
      if (b.period) set.add(b.period);
    });
    transactions.forEach((t) => {
      if (t.date && t.date.length >= 7) set.add(t.date.slice(0, 7));
    });
    set.add(getCurrentMonthYm());
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [budgets, transactions]);

  // Expense category suggestions per unit (Seed Expense Categories + Active Expense COA Accounts)
  const categorySuggestions = useMemo(() => {
    const set = new Set<string>(EXPENSE_CATEGORIES[unit] || []);
    coaAccounts
      .filter((a) => a.status === 'Aktif' && a.group === 'beban' && a.unit === unit)
      .forEach((a) => {
        if (a.mappedCategory) set.add(a.mappedCategory);
        else set.add(a.name);
      });
    return Array.from(set);
  }, [unit, coaAccounts]);

  // Accurate monthly realization matcher: strict unit + type 'out' + YYYY-MM period + exact category or COA match
  const computeRealization = (bg: Budget) => {
    const targetCat = bg.category.trim().toLowerCase();
    let realized = 0;
    let txCount = 0;

    transactions.forEach((t) => {
      if (t.unit !== bg.unit || t.type !== 'out') return;
      if (!t.date || !t.date.startsWith(bg.period)) return;

      const trxCat = t.category.trim().toLowerCase();
      const matchedCoa = t.coaCode ? coaByCode.get(t.coaCode) : undefined;
      const coaMapped = matchedCoa?.mappedCategory?.trim().toLowerCase() || '';
      const coaName = matchedCoa?.name.trim().toLowerCase() || '';

      const isCategoryMatch =
        trxCat === targetCat ||
        (coaMapped !== '' && coaMapped === targetCat) ||
        (coaName !== '' && coaName === targetCat);

      if (isCategoryMatch) {
        realized += t.amount;
        txCount += 1;
      }
    });

    return { realized, txCount };
  };

  // Filtered budgets with calculated metrics
  const enrichedBudgets = useMemo(() => {
    return budgets
      .filter((bg) => {
        if (unitFilter !== 'all' && bg.unit !== unitFilter) return false;
        if (periodFilter !== 'all' && bg.period !== periodFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const unitName = units.find((u) => u.id === bg.unit)?.name.toLowerCase() || '';
          return (
            bg.category.toLowerCase().includes(q) ||
            bg.period.toLowerCase().includes(q) ||
            unitName.includes(q)
          );
        }
        return true;
      })
      .map((bg) => {
        const { realized, txCount } = computeRealization(bg);
        const rawPct = bg.allocated > 0 ? Math.round((realized / bg.allocated) * 100) : 0;
        return {
          ...bg,
          realized,
          txCount,
          rawPct,
          remaining: bg.allocated - realized,
          isOver: realized > bg.allocated,
        };
      })
      .sort((a, b) => {
        const p = b.period.localeCompare(a.period);
        return p !== 0 ? p : a.category.localeCompare(b.category);
      });
  }, [budgets, transactions, coaByCode, unitFilter, periodFilter, searchQuery, units]);

  // KPI summary
  const summary = useMemo(() => {
    const totalAllocated = enrichedBudgets.reduce((s, b) => s + b.allocated, 0);
    const totalRealized = enrichedBudgets.reduce((s, b) => s + b.realized, 0);
    const totalRemaining = totalAllocated - totalRealized;
    const overCount = enrichedBudgets.filter((b) => b.isOver).length;
    const pct = totalAllocated > 0 ? Math.round((totalRealized / totalAllocated) * 100) : 0;
    return { totalAllocated, totalRealized, totalRemaining, overCount, pct };
  }, [enrichedBudgets]);

  const openCreateForm = () => {
    const targetUnit: UnitType = unitFilter !== 'all' ? unitFilter : 'masjid';
    setEditingId(null);
    setUnit(targetUnit);
    setCategory(EXPENSE_CATEGORIES[targetUnit]?.[0] || '');
    setAllocated('');
    setPeriod(periodFilter !== 'all' ? periodFilter : getCurrentMonthYm());
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (bg: Budget) => {
    setEditingId(bg.id);
    setUnit(bg.unit);
    setCategory(bg.category);
    setAllocated(String(bg.allocated));
    setPeriod(bg.period);
    setFormError('');
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const trimmedCat = category.trim().slice(0, 150);
    const numAllocated = Number(allocated);
    const trimmedPeriod = period.trim();

    if (!trimmedCat) {
      setFormError('Nama pos anggaran wajib diisi.');
      return;
    }
    if (!Number.isFinite(numAllocated) || numAllocated <= 0) {
      setFormError('Masukkan nominal alokasi anggaran yang valid (lebih dari Rp 0).');
      return;
    }
    if (!/^\d{4}-\d{2}$/.test(trimmedPeriod)) {
      setFormError('Periode bulan harus dalam format YYYY-MM (contoh: 2026-12).');
      return;
    }

    const payload: Budget = {
      id: editingId || `BG-${Date.now().toString().slice(-6)}`,
      unit,
      category: trimmedCat,
      allocated: numAllocated,
      period: trimmedPeriod,
    };

    onSaveBudget(payload);
    setAllocated('');
    setEditingId(null);
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Add Button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-serif">
            Rencana Anggaran Biaya (RAB)
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Monitoring alokasi anggaran dan realisasi pengeluaran akurat per unit, kategori, dan bulan
          </p>
        </div>
        <button
          type="button"
          onClick={() => (isFormOpen ? handleCloseForm() : openCreateForm())}
          className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-5 py-2.5 rounded-xl shadow-md transition flex items-center space-x-2 cursor-pointer text-sm"
        >
          {isFormOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{isFormOpen ? 'Tutup Form' : 'Tambah Anggaran RAB'}</span>
        </button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Alokasi RAB
          </p>
          <p className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
            {formatRupiah(summary.totalAllocated)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {enrichedBudgets.length} pos anggaran aktif
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-emerald-200/80 dark:border-emerald-900/60">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Total Realisasi Keluar
            </p>
            <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
              {summary.pct}%
            </span>
          </div>
          <p className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            {formatRupiah(summary.totalRealized)}
          </p>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2">
            <div
              className={`h-full rounded-full transition-all ${
                summary.pct > 100
                  ? 'bg-rose-600'
                  : summary.pct > 80
                  ? 'bg-amber-500'
                  : 'bg-emerald-600'
              }`}
              style={{ width: `${Math.min(summary.pct, 100)}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Sisa Anggaran Bersih
          </p>
          <p
            className={`text-xl font-bold font-mono mt-1 tabular-nums ${
              summary.totalRemaining < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {formatRupiah(summary.totalRemaining)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {summary.totalRemaining < 0 ? 'Melebihi pagu anggaran' : 'Tersedia untuk diserap'}
          </p>
        </div>

        <div
          className={`p-5 rounded-2xl shadow-sm border ${
            summary.overCount > 0
              ? 'bg-rose-950 text-white border-rose-800'
              : 'bg-emerald-950 text-white border-emerald-800/80'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Pos Over-Budget
            </p>
            {summary.overCount > 0 && <AlertTriangle className="w-4 h-4 text-rose-400" />}
          </div>
          <p className="text-xl font-bold font-mono text-white mt-1 tabular-nums">
            {summary.overCount} Pos
          </p>
          <p className="text-xs text-emerald-200/80 mt-1">
            {summary.overCount > 0
              ? 'Perlu evaluasi atau revisi alokasi RAB'
              : 'Seluruh pos dalam batas pagu RAB'}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari pos anggaran atau unit..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <select
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value as UnitType | 'all')}
          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
        >
          <option value="all">Semua Unit Lembaga</option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>

        <div className="relative">
          <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 absolute left-3.5 top-3 pointer-events-none" />
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
          >
            <option value="all">Semua Periode Bulan</option>
            {availablePeriods.map((p) => (
              <option key={p} value={p}>
                Periode {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Form Add / Edit Budget */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-md border-2 border-emerald-500/70 dark:border-emerald-700 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-bold text-slate-900 dark:text-white font-serif text-lg">
              {editingId ? 'Edit Anggaran RAB' : 'Form Tambah Anggaran RAB'}
            </h3>
            <button
              type="button"
              onClick={handleCloseForm}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              aria-label="Tutup form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold px-4 py-3 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Unit Lembaga
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as UnitType)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Nama Pos Anggaran (Beban)
              </label>
              <input
                type="text"
                required
                list="rab-expense-categories"
                placeholder="Mis: Honor Imam & Muadzin"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100"
              />
              <datalist id="rab-expense-categories">
                {categorySuggestions.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Alokasi (Rp)
              </label>
              <input
                type="number"
                required
                min="1"
                step="any"
                placeholder="Contoh: 5000000"
                value={allocated}
                onChange={(e) => setAllocated(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Periode (Bulan)
              </label>
              <input
                type="month"
                required
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-mono font-medium text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Tips: Pilih nama pos dari daftar saran kategori/COA beban agar realisasi pengeluaran bulanan cocok otomatis dengan Transaksi Kas di bulan yang sama.
          </p>

          <div className="flex justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={handleCloseForm}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{editingId ? 'Perbarui Anggaran' : 'Simpan Anggaran'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Budget List Grid */}
      {enrichedBudgets.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-12 text-center border border-slate-200/80 dark:border-slate-800">
          <p className="text-base font-bold text-slate-800 dark:text-white">
            Belum ada pos anggaran RAB untuk filter ini.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Klik tombol "Tambah Anggaran RAB" untuk menyusun pagu pengeluaran bulanan unit.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {enrichedBudgets.map((bg) => {
            const unitInfo = units.find((u) => u.id === bg.unit);
            const barWidth = Math.min(bg.rawPct, 100);

            return (
              <div
                key={bg.id}
                className={`bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border flex flex-col justify-between transition ${
                  bg.isOver
                    ? 'border-rose-300 dark:border-rose-800/80'
                    : 'border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3 gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-md font-semibold ${
                          unitInfo?.badgeColor || 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {unitInfo?.shortName || bg.unit}
                      </span>
                      <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                        {bg.period}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={() => openEditForm(bg)}
                        className="text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                        title="Edit Anggaran RAB"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Hapus pos anggaran "${bg.category}" (${bg.period})?`)) {
                            onDeleteBudget(bg.id);
                          }
                        }}
                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                        title="Hapus Anggaran"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-bold text-slate-900 dark:text-white text-lg mb-4">
                    {bg.category}
                  </h3>

                  <div className="grid grid-cols-2 gap-4 mb-4 bg-slate-50 dark:bg-slate-800/70 p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/70">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                        Alokasi (RAB)
                      </p>
                      <p className="font-mono font-bold text-slate-900 dark:text-white text-sm tabular-nums mt-0.5">
                        {formatRupiah(bg.allocated)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                        Realisasi ({bg.txCount} trx)
                      </p>
                      <p
                        className={`font-mono font-bold text-sm tabular-nums mt-0.5 ${
                          bg.isOver
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {formatRupiah(bg.realized)}
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5 mb-3">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-600 dark:text-slate-400">
                        Penyerapan Bulan {bg.period}
                      </span>
                      <span
                        className={
                          bg.isOver
                            ? 'text-rose-600 dark:text-rose-400 font-bold'
                            : 'text-slate-800 dark:text-slate-200 font-mono'
                        }
                      >
                        {bg.rawPct}% {bg.isOver ? '(Over-Budget)' : ''}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          bg.isOver
                            ? 'bg-rose-600'
                            : bg.rawPct > 80
                            ? 'bg-amber-500'
                            : 'bg-emerald-600'
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{bg.remaining < 0 ? 'Kelebihan Realisasi:' : 'Sisa Anggaran:'}</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      bg.remaining < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {formatRupiah(bg.remaining)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
