import React, { useState, useMemo, useEffect } from 'react';
import { Transaction, UnitType, CoaAccount } from '../types';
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
  Layers,
  Check,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { ImportBankStatementModal } from './ImportBankStatementModal';

interface TransactionsViewProps {
  transactions: Transaction[];
  coaAccounts: CoaAccount[];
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
  const [quickCoaMode, setQuickCoaMode] = useState(false);
  const [editingCoaRowId, setEditingCoaRowId] = useState<string | null>(null);

  useEffect(() => {
    setUnitFilter(selectedUnitFilter);
  }, [selectedUnitFilter]);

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
            onClick={() => {
              setQuickCoaMode((v) => !v);
              setEditingCoaRowId(null);
            }}
            className={`flex-1 sm:flex-none font-semibold px-4 py-2.5 rounded-xl border transition flex items-center justify-center space-x-2 cursor-pointer text-sm ${
              quickCoaMode
                ? 'bg-emerald-900 text-amber-300 border-emerald-800 shadow'
                : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
            title="Aktifkan mode input cepat COA langsung di tabel transaksi"
          >
            <Layers className="w-4 h-4" />
            <span>{quickCoaMode ? 'Selesai Input COA' : 'Input COA Cepat'}</span>
          </button>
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

      {quickCoaMode && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <Layers className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>
              <strong>Mode Input COA Cepat aktif:</strong> Ubah akun COA Pos maupun COA Kas/Bank langsung pada setiap baris transaksi di bawah — perubahan langsung tersimpan ke Firestore dan memperbarui Buku Besar & Konsolidasi.
            </span>
          </div>
          <button
            onClick={() => setQuickCoaMode(false)}
            className="px-3 py-1 rounded-lg bg-emerald-700 text-white font-bold text-xs cursor-pointer shrink-0 flex items-center space-x-1"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Selesai</span>
          </button>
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

      {/* Transactions Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Tanggal & No</th>
                <th className="py-3.5 px-4">Unit</th>
                <th className="py-3.5 px-4">Akun COA (Pos & Kas)</th>
                <th className="py-3.5 px-4">Kategori & Uraian</th>
                <th className="py-3.5 px-4">Donatur / Penerima</th>
                <th className="py-3.5 px-4 text-right">Nominal</th>
                <th className="py-3.5 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filteredTransactions.map((trx) => {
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
                const isRowEditingCoa = quickCoaMode || editingCoaRowId === trx.id;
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
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition group align-top"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-800 dark:text-slate-100">{trx.date}</div>
                      <div className="text-xs font-mono text-slate-400">{trx.receiptNumber || trx.id}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                          unitInfo?.badgeColor || 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {unitInfo?.shortName || trx.unit}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 min-w-[220px]">
                      {isRowEditingCoa ? (
                        <div className="space-y-1.5">
                          <select
                            value={catAcc.code}
                            onChange={(e) => handleInlineCoaChange(trx, e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-emerald-400 dark:border-emerald-700 rounded-lg px-2 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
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
                              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px] font-mono text-slate-700 dark:text-slate-200 cursor-pointer"
                              title="Pilih Akun COA Kas / Bank"
                            >
                              {cashCoaOptions.map((acc) => (
                                <option key={acc.code} value={acc.code}>
                                  {acc.code} — {acc.name}
                                </option>
                              ))}
                            </select>
                            {!quickCoaMode && (
                              <button
                                onClick={() => setEditingCoaRowId(null)}
                                className="p-1 rounded-lg bg-emerald-700 text-white hover:bg-emerald-600 cursor-pointer"
                                title="Selesai edit COA baris ini"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingCoaRowId(trx.id)}
                          className="text-left group/coa cursor-pointer space-y-1 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30 p-1.5 -m-1.5 rounded-xl transition"
                          title="Klik untuk mengubah COA transaksi ini"
                        >
                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300">
                              {catAcc.code}
                            </span>
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate max-w-[160px]">
                              {catAcc.name}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 flex items-center space-x-1">
                            <span>Kas: {cashAcc.code}</span>
                            <span className="opacity-0 group-hover/coa:opacity-100 text-emerald-600 dark:text-emerald-400 font-sans font-semibold transition">
                              • Ubah COA
                            </span>
                          </div>
                        </button>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800 dark:text-slate-100">{trx.category}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">
                        {trx.description}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">Metode: {trx.paymentMethod}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 text-xs font-medium">
                      {trx.donorOrRecipient}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center font-mono font-bold text-base ${
                          isIn ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isIn ? '+' : '-'}
                        {formatRupiah(trx.amount)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center space-x-1">
                        <button
                          onClick={() => onSelectTransaction(trx)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition cursor-pointer"
                          title="Cetak Kwitansi"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onEditTransaction(trx)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition cursor-pointer"
                          title="Edit Transaksi"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Hapus transaksi ${trx.category} (${formatRupiah(trx.amount)})?`)) {
                              onDeleteTransaction(trx.id);
                            }
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer"
                          title="Hapus Transaksi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <p className="text-base font-medium">Tidak ada transaksi yang ditemukan.</p>
                    <p className="text-xs mt-1">Coba ubah rentang tanggal atau filter pencarian.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
