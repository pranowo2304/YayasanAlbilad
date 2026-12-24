import React, { useState } from 'react';
import { Transaction, UnitType, TransactionType } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { 
  Search, 
  Filter, 
  Plus, 
  Trash2, 
  Edit3, 
  Printer, 
  Download, 
  ArrowUpRight, 
  ArrowDownRight,
  FileSpreadsheet,
  Calendar,
  X,
  Upload
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { ImportBankStatementModal } from './ImportBankStatementModal';

interface TransactionsViewProps {
  transactions: Transaction[];
  selectedUnitFilter: UnitType | 'all';
  onOpenAddModal: () => void;
  onEditTransaction: (trx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onSelectTransaction: (trx: Transaction) => void;
  onImportTransactions: (newTransactions: Transaction[]) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  selectedUnitFilter,
  onOpenAddModal,
  onEditTransaction,
  onDeleteTransaction,
  onSelectTransaction,
  onImportTransactions
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'in' | 'out'>('all');
  const [unitFilter, setUnitFilter] = useState<UnitType | 'all'>(selectedUnitFilter);
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  // Filter & Search logic
  const filteredTransactions = transactions.filter(t => {
    const matchesUnit = unitFilter === 'all' || t.unit === unitFilter;
    const matchesType = typeFilter === 'all' || t.type === typeFilter;
    const matchesSearch = 
      t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.donorOrRecipient.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.receiptNumber && t.receiptNumber.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesStartDate = !startDate || t.date >= startDate;
    const matchesEndDate = !endDate || t.date <= endDate;
    
    return matchesUnit && matchesType && matchesSearch && matchesStartDate && matchesEndDate;
  }).sort((a, b) => {
    if (sortBy === 'date-desc') return new Date(b.date).getTime() - new Date(a.date).getTime();
    if (sortBy === 'date-asc') return new Date(a.date).getTime() - new Date(b.date).getTime();
    if (sortBy === 'amount-desc') return b.amount - a.amount;
    return a.amount - b.amount;
  });

  const exportToExcel = () => {
    const dataToExport = filteredTransactions.map(t => ({
      'ID Transaksi': t.id,
      'Tanggal': t.date,
      'Unit Lembaga': UNITS_DATA.find(u => u.id === t.unit)?.name || t.unit,
      'Jenis': t.type === 'in' ? 'Pemasukan' : 'Pengeluaran',
      'Kategori': t.category,
      'Keterangan': t.description,
      'Donatur / Penerima': t.donorOrRecipient,
      'Metode Bayar': t.paymentMethod,
      'Nominal (IDR)': t.amount,
      'No. Kwitansi': t.receiptNumber || '-'
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Transaksi Al Bilad");
    XLSX.writeFile(workbook, `Laporan_Keuangan_Al_Bilad_${unitFilter}_${new Date().toISOString().split('T')[0]}.xlsx`);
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 font-serif">Pencatatan Transaksi Kas</h2>
          <p className="text-sm text-slate-500">Kelola dan pantau seluruh arus kas masuk & keluar unit lembaga Yayasan Al Bilad</p>
        </div>
        <div className="flex items-center space-x-3 w-full sm:w-auto flex-wrap gap-y-2">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="flex-1 sm:flex-none bg-teal-50 hover:bg-teal-100 text-teal-800 font-semibold px-4 py-2.5 rounded-xl border border-teal-200 transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
            title="Import Rekening Koran"
          >
            <Upload className="w-4 h-4 text-teal-600" />
            <span>Import Rekening Koran</span>
          </button>
          <button
            onClick={exportToExcel}
            className="flex-1 sm:flex-none bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold px-4 py-2.5 rounded-xl border border-emerald-200 transition flex items-center justify-center space-x-2 cursor-pointer text-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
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

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Cari keterangan, kategori, donatur..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {/* Unit Filter */}
          <div>
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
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
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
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
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
            >
              <option value="date-desc">🕒 Terbaru ke Terlama</option>
              <option value="date-asc">⏳ Terlama ke Terbaru</option>
              <option value="amount-desc">💰 Nominal Terbesar</option>
              <option value="amount-asc">🪙 Nominal Terkecil</option>
            </select>
          </div>
        </div>

        {/* Date Range Filters */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-2 border-t border-slate-100 gap-4">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-emerald-700" />
              <span className="text-xs font-bold uppercase text-slate-600">Dari Tanggal:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase text-slate-600">Sampai:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          {(startDate || endDate || searchQuery || typeFilter !== 'all' || unitFilter !== 'all') && (
            <button
              onClick={handleResetFilters}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center space-x-1 cursor-pointer bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-100"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset Filter ({filteredTransactions.length} ditemukan)</span>
            </button>
          )}
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Tanggal & No</th>
                <th className="py-3.5 px-4">Unit Lembaga</th>
                <th className="py-3.5 px-4">Kategori & Uraian</th>
                <th className="py-3.5 px-4">Donatur / Penerima</th>
                <th className="py-3.5 px-4 text-right">Nominal</th>
                <th className="py-3.5 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredTransactions.map((trx) => {
                const unitInfo = UNITS_DATA.find(u => u.id === trx.unit);
                const isIn = trx.type === 'in';
                return (
                  <tr 
                    key={trx.id}
                    className="hover:bg-slate-50/80 transition group"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{trx.date}</div>
                      <div className="text-xs font-mono text-slate-400">{trx.receiptNumber || trx.id}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${unitInfo?.badgeColor || 'bg-slate-100 text-slate-800'}`}>
                        {unitInfo?.shortName || trx.unit}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">{trx.category}</div>
                      <div className="text-xs text-slate-500 truncate max-w-sm">{trx.description}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">Metode: {trx.paymentMethod}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 text-xs font-medium">
                      {trx.donorOrRecipient}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className={`inline-flex items-center font-mono font-bold text-base ${isIn ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {isIn ? '+' : '-'}{formatRupiah(trx.amount)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <button
                          onClick={() => onSelectTransaction(trx)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition"
                          title="Cetak Kwitansi"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onEditTransaction(trx)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition"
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
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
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
                  <td colSpan={6} className="py-12 text-center text-slate-400">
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
      />
    </div>
  );
};
