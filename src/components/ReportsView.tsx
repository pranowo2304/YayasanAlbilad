import React, { useState } from 'react';
import { Transaction, UnitType } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { FileText, Printer, Download, FileSpreadsheet, ShieldCheck, BarChart3 } from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts';
import {
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  TABLE_EMPTY_ROW_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';

interface ReportsViewProps {
  transactions: Transaction[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ transactions }) => {
  const [selectedUnit, setSelectedUnit] = useState<UnitType | 'all'>('all');
  const [reportType, setReportType] = useState<'bku' | 'summary' | 'unit-breakdown'>('bku');

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  const filteredTrx = selectedUnit === 'all' 
    ? transactions 
    : transactions.filter(t => t.unit === selectedUnit);

  const totalIn = filteredTrx.filter(t => t.type === 'in').reduce((sum, t) => sum + t.amount, 0);
  const totalOut = filteredTrx.filter(t => t.type === 'out').reduce((sum, t) => sum + t.amount, 0);
  const netBalance = totalIn - totalOut;

  // Chart data per unit for trend visualization
  const chartData = UNITS_DATA.map(u => {
    const unitTrx = transactions.filter(t => t.unit === u.id);
    const inSum = unitTrx.filter(t => t.type === 'in').reduce((acc, t) => acc + t.amount, 0);
    const outSum = unitTrx.filter(t => t.type === 'out').reduce((acc, t) => acc + t.amount, 0);
    return {
      name: u.shortName,
      fullName: u.name,
      Pemasukan: inSum,
      Pengeluaran: outSum,
      Saldo: inSum - outSum
    };
  });

  // Export to Excel
  const exportExcel = () => {
    const data = filteredTrx.map(t => ({
      'Tanggal': t.date,
      'No. Bukti': t.receiptNumber || t.id,
      'Unit': UNITS_DATA.find(u => u.id === t.unit)?.name || t.unit,
      'Uraian / Keterangan': `${t.category} - ${t.description}`,
      'Pihak / Donatur': t.donorOrRecipient,
      'Pemasukan (Masuk)': t.type === 'in' ? t.amount : 0,
      'Pengeluaran (Keluar)': t.type === 'out' ? t.amount : 0,
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan Keuangan Al Bilad");
    XLSX.writeFile(workbook, `Laporan_Keuangan_Al_Bilad_${selectedUnit}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // Export to PDF using jspdf-autotable
  const exportPDF = () => {
    const doc = new jsPDF();
    
    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("YAYASAN MASJID AL BILAD", 14, 20);
    
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text("Laporan Keuangan Terpadu (Masjid, TK Islam, Pesantren)", 14, 26);
    doc.text(`Dicetak pada: ${new Date().toLocaleDateString('id-ID')} | Unit: ${selectedUnit === 'all' ? 'Semua Unit Gabungan' : UNITS_DATA.find(u => u.id === selectedUnit)?.name}`, 14, 32);

    // Summary table
    autoTable(doc, {
      startY: 38,
      head: [['Ringkasan Keuangan', 'Jumlah (IDR)']],
      body: [
        ['Total Pemasukan', formatRupiah(totalIn)],
        ['Total Pengeluaran', formatRupiah(totalOut)],
        ['Saldo Kas Bersih', formatRupiah(netBalance)]
      ],
      theme: 'grid',
      headStyles: { fillColor: [5, 150, 105] }
    });

    // Transaction rows
    const tableRows = filteredTrx.map(t => [
      t.date,
      t.receiptNumber || t.id,
      UNITS_DATA.find(u => u.id === t.unit)?.shortName || t.unit,
      `${t.category}: ${t.description}`,
      t.type === 'in' ? formatRupiah(t.amount) : '-',
      t.type === 'out' ? formatRupiah(t.amount) : '-'
    ]);

    const finalY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY + 10 : 70;

    autoTable(doc, {
      startY: finalY,
      head: [['Tanggal', 'No. Bukti', 'Unit', 'Uraian Keterangan', 'Masuk', 'Keluar']],
      body: tableRows,
      theme: 'striped',
      headStyles: { fillColor: [5, 150, 105] },
      styles: { fontSize: 8 }
    });

    doc.save(`Laporan_Keuangan_Al_Bilad_${selectedUnit}.pdf`);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Controls */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 font-serif">Pusat Laporan Keuangan Transparan</h2>
          <p className="text-sm text-slate-500">Cetak laporan resmi Buku Kas Umum (BKU) dan ekspor ke PDF atau Excel</p>
        </div>
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <button
            onClick={exportExcel}
            className="flex-1 sm:flex-none bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold px-4 py-2.5 rounded-xl border border-emerald-200 transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Unduh Excel (.xlsx)</span>
          </button>
          <button
            onClick={exportPDF}
            className="flex-1 sm:flex-none bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Unduh PDF Resmi</span>
          </button>
        </div>
      </div>

      {/* Report Filter Controls */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Pilih Unit Lembaga</label>
          <select
            value={selectedUnit}
            onChange={(e) => setSelectedUnit(e.target.value as any)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 cursor-pointer"
          >
            <option value="all">🌟 Semua Unit (Konsolidasi Yayasan Masjid Al Bilad)</option>
            <option value="masjid">🕌 Masjid Al Bilad</option>
            <option value="tk">🎨 TK Islam Al Bilad</option>
            <option value="pesantren">📖 Pesantren Islam Al Bilad</option>
            <option value="yayasan">🏛️ Yayasan Pusat</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">Jenis Laporan</label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as any)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 cursor-pointer"
          >
            <option value="bku">📖 Buku Kas Umum (BKU)</option>
            <option value="summary">📊 Ringkasan Laba/Rugi & Arus Kas</option>
          </select>
        </div>
      </div>

      {/* Recharts Trend Visualization Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800 font-serif">Grafik Tren Pemasukan & Pengeluaran Per Unit</h3>
              <p className="text-xs text-slate-500">Visualisasi Recharts perbandingan keuangan Masjid, TK Islam, dan Pesantren</p>
            </div>
          </div>
        </div>

        <div className="h-80 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#64748b" />
              <YAxis tick={{ fontSize: 11 }} stroke="#64748b" tickFormatter={(val) => `${val / 1000000}jt`} />
              <Tooltip 
                formatter={(value: any) => [formatRupiah(Number(value) || 0), '']}
                contentStyle={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', border: 'none', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Bar dataKey="Pemasukan" fill="#059669" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Pengeluaran" fill="#e11d48" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Report Preview Document */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-slate-100 space-y-6">
        {/* Official Header */}
        <div className="text-center border-b border-slate-200 pb-6">
          <div className="w-16 h-16 bg-emerald-900 text-amber-300 rounded-2xl mx-auto flex items-center justify-center text-2xl font-bold mb-3 shadow-lg">
            🕌
          </div>
          <h3 className="text-xl sm:text-2xl font-serif font-bold text-slate-900 uppercase">Yayasan Masjid Al Bilad</h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">Komplek Pendidikan & Dakwah Islam Terpadu Al Bilad</p>
          <p className="text-xs text-slate-400 font-mono mt-0.5">Laporan Keuangan Transparan Resmi — Periode Desember 2026</p>
        </div>

        {/* Summary Mini Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl">
            <p className="text-xs font-semibold text-emerald-800 uppercase">Total Pemasukan</p>
            <p className="text-lg font-bold font-mono text-emerald-700 mt-1">{formatRupiah(totalIn)}</p>
          </div>
          <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl">
            <p className="text-xs font-semibold text-rose-800 uppercase">Total Pengeluaran</p>
            <p className="text-lg font-bold font-mono text-rose-600 mt-1">{formatRupiah(totalOut)}</p>
          </div>
          <div className="bg-slate-900 text-white p-4 rounded-2xl">
            <p className="text-xs font-semibold text-slate-300 uppercase">Saldo Kas Akhir</p>
            <p className="text-lg font-bold font-mono text-amber-300 mt-1">{formatRupiah(netBalance)}</p>
          </div>
        </div>

        {/* Table Preview */}
        <div className="overflow-x-auto mt-4 rounded-xl border border-slate-300 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className={TABLE_THEAD_ROW_CLASS}>
                <th className="py-3.5 px-3 whitespace-nowrap">Tanggal</th>
                <th className="py-3.5 px-3 whitespace-nowrap">No. Bukti</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Unit</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Uraian Keterangan</th>
                <th className="py-3.5 px-3 text-right whitespace-nowrap">Pemasukan</th>
                <th className="py-3.5 px-3 text-right whitespace-nowrap">Pengeluaran</th>
              </tr>
            </thead>
            <tbody className={TABLE_TBODY_CLASS}>
              {filteredTrx.map((t, index) => {
                const isIn = t.type === 'in';
                const unitInfo = UNITS_DATA.find(u => u.id === t.unit);
                return (
                  <tr key={t.id} className={getAlternatingRowClass(index)}>
                    <td className="py-3 px-3 font-bold text-black dark:text-slate-100 whitespace-nowrap tabular-nums">{t.date}</td>
                    <td className="py-3 px-3 font-mono font-medium text-black/85 dark:text-slate-300 whitespace-nowrap">{t.receiptNumber || t.id}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-white/80 text-black border border-black/20 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700">
                        {unitInfo?.shortName}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-black dark:text-slate-100">{t.category}</div>
                      <div className="text-xs font-medium text-black/85 dark:text-slate-400">{t.description} ({t.donorOrRecipient})</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-black dark:text-emerald-400 whitespace-nowrap">
                      {isIn ? formatRupiah(t.amount) : '-'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-black dark:text-rose-400 whitespace-nowrap">
                      {!isIn ? formatRupiah(t.amount) : '-'}
                    </td>
                  </tr>
                );
              })}
              {filteredTrx.length === 0 && (
                <tr className={TABLE_EMPTY_ROW_CLASS}>
                  <td colSpan={6} className="py-8 text-center font-medium">
                    Belum ada transaksi pada laporan ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Signature */}
        <div className="pt-12 grid grid-cols-2 sm:grid-cols-3 gap-6 text-center text-xs text-slate-600 border-t border-slate-200 mt-8">
          <div>
            <p>Mengetahui,</p>
            <p className="font-bold text-slate-800 mt-1">Ketua Yayasan Al Bilad</p>
            <div className="h-16"></div>
            <p className="font-semibold text-slate-900 border-b border-slate-400 inline-block px-4">Dr. Ir. H. M. Ridwan, M.M.</p>
          </div>
          <div>
            <p>Disetujui Oleh,</p>
            <p className="font-bold text-slate-800 mt-1">Bendahara Yayasan</p>
            <div className="h-16"></div>
            <p className="font-semibold text-slate-900 border-b border-slate-400 inline-block px-4">Hj. Fatimah Zahra, S.E.</p>
          </div>
          <div className="hidden sm:block">
            <p>Dibuat Oleh,</p>
            <p className="font-bold text-slate-800 mt-1">Staff Keuangan Terpadu</p>
            <div className="h-16"></div>
            <p className="font-semibold text-slate-900 border-b border-slate-400 inline-block px-4">Muhammad Ihsan, S.Ak.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
