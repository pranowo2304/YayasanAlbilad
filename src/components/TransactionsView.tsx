import React, { useState, useMemo, useEffect } from 'react';
import { ClosedPeriod, Transaction, UnitType, CoaAccount } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { resolveChartOfAccounts } from '../data/coaData';
import {
  Search,
  Plus,
  Trash2,
  Edit3,
  Printer,
  FileSpreadsheet,
  Calendar,
  X,
  Upload,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { ImportBankStatementModal } from './ImportBankStatementModal';
import {
  TABLE_WRAPPER_CLASS,
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  TABLE_EMPTY_ROW_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';

interface TransactionsViewProps {
  transactions: Transaction[];
  coaAccounts: CoaAccount[];
  closedPeriods?: ClosedPeriod[];
  selectedUnitFilter: UnitType | 'all';
  onOpenAddModal: () => void;
  onEditTransaction: (trx: Transaction) => void;
  onUpdateTransaction: (trx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onSelectTransaction: (trx: Transaction) => void;
  onImportTransactions: (newTransactions: Transaction[]) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  coaAccounts,
  closedPeriods = [],
  selectedUnitFilter,
  onOpenAddModal,
  onEditTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onSelectTransaction,
  onImportTransactions,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'in' | 'out'>('all');
  const [unitFilter, setUnitFilter] = useState<UnitType | 'all'>(selectedUnitFilter);
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingCoaRowId, setEditingCoaRowId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    setUnitFilter(selectedUnitFilter);
  }, [selectedUnitFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, typeFilter, unitFilter, sortBy, startDate, endDate, pageSize]);

  const closedPeriodSet = useMemo(
    () => new Set(closedPeriods.map((cp) => cp.period)),
    [closedPeriods]
  );

  const isDateLocked = (dateStr: string) =>
    Boolean(dateStr && dateStr.length >= 7 && closedPeriodSet.has(dateStr.slice(0, 7)));

  const activeCoaAccounts = useMemo(
    () => coaAccounts.filter((a) => a.status === 'Aktif').sort((a, b) => a.code.localeCompare(b.code)),
    [coaAccounts]
  );

  const resolvedCoaEngine = useMemo(
    () => resolveChartOfAccounts(coaAccounts, transactions),
    [coaAccounts, transactions]
  );

  const nonCashCoaOptions = useMemo(
    () => activeCoaAccounts.filter((a) => a.consolidationCode !== '1-100'),
    [activeCoaAccounts]
  );

  const cashCoaOptions = useMemo(
    () => activeCoaAccounts.filter((a) => a.consolidationCode === '1-100'),
    [activeCoaAccounts]
  );

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Filter & Search logic (including COA code & name)
  const filteredTransactions = transactions
    .filter((t) => {
      const matchesUnit = unitFilter === 'all' || t.unit === unitFilter;
      const matchesType = typeFilter === 'all' || t.type === typeFilter;
      const catAcc = resolvedCoaEngine.getCategoryAccount(t.unit, t.type, t.category, t.coaCode);
      const cashAcc = resolvedCoaEngine.getCashAccount(t.unit, t.paymentMethod, t.cashCoaCode);
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.donorOrRecipient.toLowerCase().includes(q) ||
        (t.receiptNumber && t.receiptNumber.toLowerCase().includes(q)) ||
        catAcc.code.toLowerCase().includes(q) ||
        catAcc.name.toLowerCase().includes(q) ||
        cashAcc.code.toLowerCase().includes(q);

      const matchesStartDate = !startDate || t.date >= startDate;
      const matchesEndDate = !endDate || t.date <= endDate;

      return matchesUnit && matchesType && matchesSearch && matchesStartDate && matchesEndDate;
    })
    .sort((a, b) => {
      if (sortBy === 'date-desc') return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (sortBy === 'date-asc') return new Date(a.date).getTime() - new Date(b.date).getTime();
      if (sortBy === 'amount-desc') return b.amount - a.amount;
      return a.amount - b.amount;
    });

  const filteredTotals = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const t of filteredTransactions) {
      if (t.type === 'in') totalIn += t.amount;
      else totalOut += t.amount;
    }
    return {
      count: filteredTransactions.length,
      totalIn,
      totalOut,
      net: totalIn - totalOut,
    };
  }, [filteredTransactions]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageStartIndex = (safePage - 1) * pageSize;
  const paginatedTransactions = filteredTransactions.slice(
    pageStartIndex,
    pageStartIndex + pageSize
  );

  const handleInlineCoaChange = (trx: Transaction, newCoaCode: string) => {
    const matched = activeCoaAccounts.find((a) => a.code === newCoaCode);
    const updated: Transaction = {
      ...trx,
      coaCode: newCoaCode,
      category: matched?.mappedCategory || matched?.name || trx.category,
    };
    onUpdateTransaction(updated);
  };

  const handleInlineCashCoaChange = (trx: Transaction, newCashCoaCode: string) => {
    const updated: Transaction = {
      ...trx,
      cashCoaCode: newCashCoaCode,
    };
    onUpdateTransaction(updated);
  };

  const exportToExcel = () => {
    const dataToExport = filteredTransactions.map((t) => {
      const catAcc = resolvedCoaEngine.getCategoryAccount(t.unit, t.type, t.category, t.coaCode);
      const cashAcc = resolvedCoaEngine.getCashAccount(t.unit, t.paymentMethod, t.cashCoaCode);
      return {
        'ID Transaksi': t.id,
        Tanggal: t.date,
        'Unit Lembaga': UNITS_DATA.find((u) => u.id === t.unit)?.name || t.unit,
        Jenis: t.type === 'in' ? 'Pemasukan' : 'Pengeluaran',
        'Kode COA Pos': catAcc.code,
        'Nama Akun COA': catAcc.name,
        'Kode COA Kas/Bank': cashAcc.code,
        'Akun Kas/Bank': cashAcc.name,
        Kategori: t.category,
        Keterangan: t.description,
        'Donatur / Penerima': t.donorOrRecipient,
        'Metode Bayar': t.paymentMethod,
        'Nominal (IDR)': t.amount,
        'No. Kwitansi': t.receiptNumber || '-',
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Transaksi Al Bilad');
    XLSX.writeFile(
      workbook,
      `Laporan_Keuangan_Al_Bilad_${unitFilter}_${new Date().toISOString().split('T')[0]}.xlsx`
    );
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setUnitFilter('all');
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Title & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white font-serif">
            Pencatatan Transaksi Kas
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Kelola arus kas masuk & keluar, impor rekening koran, dan pemetaan akun COA setiap transaksi
          </p>
        </div>
        <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="flex-1 sm:flex-none bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 dark:hover:bg-teal-900/60 text-teal-800 dark:text-teal-300 font-semibold px-4 py-2.5 rounded-xl border border-teal-200 dark:border-teal-800 transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
            title="Import Rekening Koran"
          >
            <Upload className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>Import Rekening Koran</span>
          </button>
          <button
            onClick={exportToExcel}
            className="flex-1 sm:flex-none bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-semibold px-4 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Ekspor Excel</span>
          </button>
          <button
            onClick={onOpenAddModal}
            className="flex-1 sm:flex-none bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-5 py-2.5 rounded-xl shadow-md transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Transaksi</span>
          </button>
        </div>
      </div>

      {/* Active Closed Periods Notice */}
      {closedPeriods.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/80 rounded-2xl px-4 py-3 flex flex-wrap items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
          <Lock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
          <span className="font-bold">Periode Tutup Buku Aktif:</span>
          <span className="font-mono font-semibold">
            {closedPeriods
              .map((cp) => cp.period)
              .sort((a, b) => b.localeCompare(a))
              .join(', ')}
          </span>
          <span className="text-amber-800/80 dark:text-amber-300/80">
            — Transaksi pada bulan tersebut bersifat baca-saja (hubungi Super Admin untuk membuka kunci di menu Adjustment).
          </span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Cari uraian, kategori, donatur, kode COA..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {/* Unit Filter */}
          <div>
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value as UnitType | 'all')}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
            >
              <option value="all">🌟 Semua Unit Lembaga</option>
              <option value="masjid">🕌 Masjid Al Bilad</option>
              <option value="tk">🎨 TK Islam Al Bilad</option>
              <option value="pesantren">📖 Pesantren Islam Al Bilad</option>
              <option value="yayasan">🏛️ Yayasan Pusat</option>
            </select>
          </div>

          {/* Type Filter */}
          <div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | 'in' | 'out')}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
            >
              <option value="all">⚡ Semua Jenis (Masuk & Keluar)</option>
              <option value="in">➕ Pemasukan Saja</option>
              <option value="out">➖ Pengeluaran Saja</option>
            </select>
          </div>

          {/* Sort By */}
          <div>
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc')
              }
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
            >
              <option value="date-desc">🕒 Terbaru ke Terlama</option>
              <option value="date-asc">⏳ Terlama ke Terbaru</option>
              <option value="amount-desc">💰 Nominal Terbesar</option>
              <option value="amount-asc">🪙 Nominal Terkecil</option>
            </select>
          </div>
        </div>

        {/* Date Range Filters */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 gap-4">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span className="text-xs font-bold uppercase text-slate-600 dark:text-slate-400">
                Dari Tanggal:
              </span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase text-slate-600 dark:text-slate-400">Sampai:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          {(startDate || endDate || searchQuery || typeFilter !== 'all' || unitFilter !== 'all') && (
            <button
              onClick={handleResetFilters}
              className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 flex items-center space-x-1 cursor-pointer bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 rounded-xl border border-rose-100 dark:border-rose-900"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset Filter ({filteredTransactions.length} ditemukan)</span>
            </button>
          )}
        </div>
      </div>

      {/* Filtered Subtotal Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-3.5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Jumlah Transaksi (Terfilter)
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {filteredTotals.count.toLocaleString('id-ID')}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-3.5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Subtotal Pemasukan
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
            +{formatRupiah(filteredTotals.totalIn)}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-3.5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Subtotal Pengeluaran
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-rose-700 dark:text-rose-400 mt-1">
            -{formatRupiah(filteredTotals.totalOut)}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-3.5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Selisih Bersih (Netto)
          </div>
          <div
            className={`text-lg sm:text-xl font-bold font-mono tabular-nums mt-1 ${
              filteredTotals.net >= 0
                ? 'text-blue-900 dark:text-blue-300'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {filteredTotals.net >= 0 ? '+' : ''}
            {formatRupiah(filteredTotals.net)}
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className={TABLE_WRAPPER_CLASS}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={TABLE_THEAD_ROW_CLASS}>
                <th className="py-4 px-4 whitespace-nowrap">Tanggal & No</th>
                <th className="py-4 px-4 whitespace-nowrap">Unit</th>
                <th className="py-4 px-4 whitespace-nowrap">Akun COA (Pos & Kas)</th>
                <th className="py-4 px-4 whitespace-nowrap">Kategori & Uraian</th>
                <th className="py-4 px-4 whitespace-nowrap">Donatur / Penerima</th>
                <th className="py-4 px-4 text-right whitespace-nowrap">Nominal</th>
                <th className="py-4 px-4 text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className={`${TABLE_TBODY_CLASS} text-sm`}>
              {paginatedTransactions.map((trx, index) => {
                const unitInfo = UNITS_DATA.find((u) => u.id === trx.unit);
                const isIn = trx.type === 'in';
                const catAcc = resolvedCoaEngine.getCategoryAccount(
                  trx.unit,
                  trx.type,
                  trx.category,
                  trx.coaCode
                );
                const cashAcc = resolvedCoaEngine.getCashAccount(
                  trx.unit,
                  trx.paymentMethod,
                  trx.cashCoaCode
                );
                const isRowLocked = isDateLocked(trx.date);
                const isRowEditingCoa = !isRowLocked && editingCoaRowId === trx.id;
                const primaryGroup = trx.type === 'in' ? 'pendapatan' : 'beban';
                const unitPrimary = nonCashCoaOptions.filter(
                  (a) => a.unit === trx.unit && a.group === primaryGroup
                );
                const unitOther = nonCashCoaOptions.filter(
                  (a) => a.unit === trx.unit && a.group !== primaryGroup
                );
                const otherUnits = nonCashCoaOptions.filter((a) => a.unit !== trx.unit);

                return (
                  <tr
                    key={trx.id}
                    className={getAlternatingRowClass(index, 'group align-top')}
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-black dark:text-slate-100 tabular-nums">{trx.date}</span>
                        {isRowLocked && (
                          <span
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-200 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200 text-[10px] font-bold"
                            title={`Periode ${trx.date.slice(0, 7)} sudah Tutup Buku`}
                          >
                            <Lock className="w-2.5 h-2.5" />
                            <span>Kunci</span>
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono font-medium text-black/80 dark:text-slate-400">
                        {trx.receiptNumber || trx.id}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-white/80 text-black border border-black/20 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700">
                        {unitInfo?.shortName || trx.unit}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 min-w-[220px]">
                      {isRowEditingCoa ? (
                        <div className="space-y-1.5">
                          <select
                            value={catAcc.code}
                            onChange={(e) => handleInlineCoaChange(trx, e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-emerald-500 dark:border-emerald-700 rounded-lg px-2 py-1 text-xs font-medium text-black dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
                            title="Pilih Akun COA Pos Transaksi"
                          >
                            <optgroup label={`${isIn ? '4 - Pendapatan' : '5 - Beban'} (${unitInfo?.shortName || trx.unit})`}>
                              {unitPrimary.map((acc) => (
                                <option key={acc.code} value={acc.code}>
                                  {acc.code} — {acc.name}
                                </option>
                              ))}
                            </optgroup>
                            {unitOther.length > 0 && (
                              <optgroup label="Aset, Liabilitas & Aset Neto">
                                {unitOther.map((acc) => (
                                  <option key={acc.code} value={acc.code}>
                                    {acc.code} — {acc.name}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {otherUnits.length > 0 && (
                              <optgroup label="Unit Lain / Yayasan Pusat">
                                {otherUnits.map((acc) => (
                                  <option key={acc.code} value={acc.code}>
                                    {acc.code} — {acc.name} ({acc.unit.toUpperCase()})
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </select>
                          <div className="flex items-center gap-1.5">
                            <select
                              value={cashAcc.code}
                              onChange={(e) => handleInlineCashCoaChange(trx, e.target.value)}
                              className="flex-1 bg-white dark:bg-slate-800 border border-slate-400 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px] font-mono text-black dark:text-slate-200 cursor-pointer"
                              title="Pilih Akun COA Kas / Bank"
                            >
                              {cashCoaOptions.map((acc) => (
                                <option key={acc.code} value={acc.code}>
                                  {acc.code} — {acc.name}
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={() => setEditingCoaRowId(null)}
                              className="p-1 rounded-lg bg-emerald-700 text-white hover:bg-emerald-600 cursor-pointer"
                              title="Selesai edit COA baris ini"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isRowLocked}
                          onClick={() => !isRowLocked && setEditingCoaRowId(trx.id)}
                          className={`text-left group/coa space-y-1 p-1.5 -m-1.5 rounded-xl transition ${
                            isRowLocked
                              ? 'cursor-not-allowed opacity-85'
                              : 'cursor-pointer hover:bg-white/60 dark:hover:bg-emerald-950/30'
                          }`}
                          title={
                            isRowLocked
                              ? `Periode ${trx.date.slice(0, 7)} sudah Tutup Buku`
                              : 'Klik untuk mengubah COA transaksi ini'
                          }
                        >
                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-white/85 dark:bg-emerald-900/50 text-black dark:text-emerald-300 border border-black/20 dark:border-emerald-800">
                              {catAcc.code}
                            </span>
                            <span className="text-xs font-semibold text-black dark:text-slate-200 truncate max-w-[160px]">
                              {catAcc.name}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono font-medium text-black/80 dark:text-slate-400 flex items-center space-x-1">
                            <span>Kas: {cashAcc.code}</span>
                            {!isRowLocked && (
                              <span className="opacity-0 group-hover/coa:opacity-100 text-blue-900 dark:text-emerald-400 font-sans font-bold transition">
                                • Ubah COA
                              </span>
                            )}
                          </div>
                        </button>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-black dark:text-slate-100">{trx.category}</div>
                      <div className="text-xs font-medium text-black/90 dark:text-slate-400 truncate max-w-xs">
                        {trx.description}
                      </div>
                      <div className="text-[11px] font-medium text-black/75 dark:text-slate-400 mt-0.5">
                        Metode: {trx.paymentMethod}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-black dark:text-slate-300 text-xs font-semibold">
                      {trx.donorOrRecipient}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div
                        className={`inline-flex items-center font-mono font-bold text-base tabular-nums text-black ${
                          isIn ? 'dark:text-emerald-400' : 'dark:text-rose-400'
                        }`}
                      >
                        {isIn ? '+' : '-'}
                        {formatRupiah(trx.amount)}
                      </div>
                      <div className="text-[11px] font-semibold text-black/75 dark:text-slate-400">
                        {isIn ? 'Pemasukan' : 'Pengeluaran'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center space-x-1">
                        <button
                          onClick={() => onSelectTransaction(trx)}
                          className="p-1.5 rounded-lg text-black dark:text-slate-300 hover:text-emerald-900 hover:bg-white/75 dark:hover:text-emerald-400 dark:hover:bg-emerald-950/50 transition cursor-pointer"
                          title="Cetak Kwitansi"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => !isRowLocked && onEditTransaction(trx)}
                          disabled={isRowLocked}
                          className="p-1.5 rounded-lg text-black dark:text-slate-300 hover:text-amber-800 hover:bg-white/75 dark:hover:text-amber-400 dark:hover:bg-amber-950/50 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                          title={
                            isRowLocked
                              ? `Periode ${trx.date.slice(0, 7)} sudah Tutup Buku`
                              : 'Edit Transaksi'
                          }
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (isRowLocked) return;
                            if (confirm(`Hapus transaksi ${trx.category} (${formatRupiah(trx.amount)})?`)) {
                              onDeleteTransaction(trx.id);
                            }
                          }}
                          disabled={isRowLocked}
                          className="p-1.5 rounded-lg text-black dark:text-slate-300 hover:text-rose-700 hover:bg-white/75 dark:hover:text-rose-400 dark:hover:bg-rose-950/50 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                          title={
                            isRowLocked
                              ? `Periode ${trx.date.slice(0, 7)} sudah Tutup Buku`
                              : 'Hapus Transaksi'
                          }
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredTransactions.length === 0 && (
                <tr className={TABLE_EMPTY_ROW_CLASS}>
                  <td colSpan={7} className="py-12 text-center text-black dark:text-slate-400">
                    <p className="text-base font-semibold">Tidak ada transaksi yang ditemukan.</p>
                    <p className="text-xs mt-1 text-black/80 dark:text-slate-400">
                      Coba ubah rentang tanggal atau filter pencarian.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {filteredTransactions.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3.5 bg-slate-100 dark:bg-slate-900 border-t border-slate-300 dark:border-slate-800 text-xs sm:text-sm">
            <div className="flex items-center space-x-3 text-slate-700 dark:text-slate-300">
              <span className="tabular-nums">
                Menampilkan{' '}
                <strong className="text-slate-950 dark:text-white">
                  {pageStartIndex + 1}–
                  {Math.min(pageStartIndex + pageSize, filteredTransactions.length)}
                </strong>{' '}
                dari{' '}
                <strong className="text-slate-950 dark:text-white">
                  {filteredTransactions.length}
                </strong>{' '}
                transaksi
              </span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
                title="Jumlah baris per halaman"
              >
                <option value={10}>10 / hal</option>
                <option value={25}>25 / hal</option>
                <option value={50}>50 / hal</option>
                <option value={100}>100 / hal</option>
              </select>
            </div>

            <div className="flex items-center space-x-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-xs hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Sebelumnya</span>
              </button>
              <span className="px-3 py-1.5 rounded-lg bg-blue-900 dark:bg-slate-800 text-white dark:text-slate-100 font-mono font-bold text-xs tabular-nums">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-xs hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ImportBankStatementModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportTransactions={onImportTransactions}
        coaAccounts={coaAccounts}
      />
    </div>
  );
};
