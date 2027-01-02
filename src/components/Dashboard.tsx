import React from 'react';
import { 
  Transaction, 
  UnitInfo,
  UnitType 
} from '../types';
import { UNITS_DATA } from '../data/seedData';
import {
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  TABLE_EMPTY_ROW_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownRight, 
  Building2, 
  GraduationCap, 
  BookOpen, 
  ShieldCheck, 
  ArrowRight,
  Printer
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';

interface DashboardProps {
  transactions: Transaction[];
  units?: UnitInfo[];
  selectedUnitFilter: UnitType | 'all';
  setActiveTab: (tab: string) => void;
  onOpenAddModal: () => void;
  onSelectTransaction: (trx: Transaction) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  transactions,
  units = UNITS_DATA,
  selectedUnitFilter,
  setActiveTab,
  onOpenAddModal,
  onSelectTransaction
}) => {
  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  // Filter transactions by unit if selected
  const filteredTrx = selectedUnitFilter === 'all' 
    ? transactions 
    : transactions.filter(t => t.unit === selectedUnitFilter);

  // Calculate totals
  const totalIn = filteredTrx.filter(t => t.type === 'in').reduce((sum, t) => sum + t.amount, 0);
  const totalOut = filteredTrx.filter(t => t.type === 'out').reduce((sum, t) => sum + t.amount, 0);
  const netBalance = totalIn - totalOut;

  // Calculate per-unit balances for summary cards
  const unitBalances = units.map(unit => {
    const unitTrx = transactions.filter(t => t.unit === unit.id);
    const inSum = unitTrx.filter(t => t.type === 'in').reduce((acc, t) => acc + t.amount, 0);
    const outSum = unitTrx.filter(t => t.type === 'out').reduce((acc, t) => acc + t.amount, 0);
    return {
      ...unit,
      balance: inSum - outSum,
      income: inSum,
      expense: outSum
    };
  });

  // Chart data for unit comparison
  const unitChartData = unitBalances.map(u => ({
    name: u.shortName,
    Pemasukan: u.income,
    Pengeluaran: u.expense,
    Saldo: u.balance
  }));

  // Expense categories pie data
  const expenseTrx = filteredTrx.filter(t => t.type === 'out');
  const expenseByCategory: Record<string, number> = {};
  expenseTrx.forEach(t => {
    expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
  });

  const pieData = Object.keys(expenseByCategory).map(cat => ({
    name: cat,
    value: expenseByCategory[cat]
  })).sort((a, b) => b.value - a.value).slice(0, 5);

  const COLORS = ['#059669', '#d97706', '#4f46e5', '#0d9488', '#ea580c'];

  const getUnitIcon = (unitId: UnitType) => {
    switch(unitId) {
      case 'masjid': return <Building2 className="w-5 h-5 text-emerald-600" />;
      case 'tk': return <GraduationCap className="w-5 h-5 text-amber-600" />;
      case 'pesantren': return <BookOpen className="w-5 h-5 text-indigo-600" />;
      case 'yayasan': return <ShieldCheck className="w-5 h-5 text-teal-600" />;
    }
  };

  const getUnitName = (unitId: UnitType) => {
    const found = units.find(u => u.id === unitId);
    return found ? found.name : unitId;
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 translate-x-12 -translate-y-12">
          <Building2 className="w-96 h-96 text-white" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center space-x-2 bg-emerald-900/60 border border-emerald-500/40 px-3 py-1 rounded-full text-xs font-semibold text-amber-300 mb-3">
            <span>✨ Sistem Keuangan Terintegrasi & Transparan</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight mb-2">
            {selectedUnitFilter === 'all' 
              ? 'Laporan Konsolidasi Yayasan Masjid Al Bilad' 
              : `Laporan Keuangan ${getUnitName(selectedUnitFilter)}`}
          </h2>
          <p className="text-emerald-100 text-sm sm:text-base leading-relaxed mb-6">
            Pencatatan keuangan transparan untuk Masjid, TK Islam, dan Pesantren Islam Al Bilad. Pantau arus kas harian, bulanan, dan anggaran dengan akurat.
          </p>
          <div className="flex flex-wrap gap-3">
            {selectedUnitFilter !== 'all' && (
              <button
                onClick={onOpenAddModal}
                className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-5 py-2.5 rounded-xl shadow-lg transition flex items-center space-x-2 cursor-pointer"
              >
                <span>+ Catat Pemasukan / Pengeluaran</span>
              </button>
            )}
            <button
              onClick={() => setActiveTab('reports')}
              className="bg-emerald-900/80 hover:bg-emerald-900 text-white font-medium px-5 py-2.5 rounded-xl border border-emerald-600/50 shadow transition flex items-center space-x-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-emerald-300" />
              <span>Cetak / Ekspor Laporan</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Total Saldo Bersih</p>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-800 font-mono">{formatRupiah(netBalance)}</h3>
            <p className="text-xs text-emerald-600 mt-1 font-medium flex items-center">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-1"></span>
              {selectedUnitFilter === 'all' ? 'Seluruh Unit Aktif' : getUnitName(selectedUnitFilter)}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner">
            <Wallet className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Total Pemasukan</p>
            <h3 className="text-xl sm:text-2xl font-bold text-emerald-700 font-mono">{formatRupiah(totalIn)}</h3>
            <p className="text-xs text-emerald-600 mt-1 font-medium flex items-center">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5 text-emerald-500" />
              {filteredTrx.filter(t => t.type === 'in').length} Transaksi Masuk
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Total Pengeluaran</p>
            <h3 className="text-xl sm:text-2xl font-bold text-rose-600 font-mono">{formatRupiah(totalOut)}</h3>
            <p className="text-xs text-rose-500 mt-1 font-medium flex items-center">
              <ArrowDownRight className="w-3.5 h-3.5 mr-0.5 text-rose-500" />
              {filteredTrx.filter(t => t.type === 'out').length} Transaksi Keluar
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shadow-inner">
            <TrendingDown className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Total Transaksi</p>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-800 font-mono">{filteredTrx.length}</h3>
            <p className="text-xs text-slate-500 mt-1 font-medium">Periode Aktif Desember 2026</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shadow-inner">
            <Wallet className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Unit Breakdown Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-800 font-serif">Saldo Per Unit Lembaga Al Bilad</h3>
          <button 
            onClick={() => setActiveTab('units')}
            className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 flex items-center space-x-1"
          >
            <span>Kelola Unit</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {unitBalances.map((unit) => (
            <div 
              key={unit.id}
              onClick={() => setActiveTab('units')}
              className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 hover:shadow-md transition cursor-pointer relative overflow-hidden group"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-600 group-hover:bg-amber-500 transition"></div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2.5 rounded-xl bg-slate-50 group-hover:bg-emerald-50 transition">
                  {getUnitIcon(unit.id)}
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${unit.badgeColor}`}>
                  {unit.shortName}
                </span>
              </div>
              <h4 className="font-bold text-slate-800 text-base mb-1">{unit.name}</h4>
              <p className="text-xs text-slate-500 line-clamp-1 mb-3">{unit.description}</p>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">Saldo Kas:</span>
                <span className="font-mono font-bold text-emerald-700 text-sm">{formatRupiah(unit.balance)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Unit Comparison Bar Chart */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-800 font-serif">Grafik Arus Kas Per Unit</h3>
              <p className="text-xs text-slate-500">Perbandingan pemasukan dan pengeluaran tiap lembaga</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={unitChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" tickFormatter={(val) => `${val / 1000000}jt`} />
                <Tooltip 
                  formatter={(value: any) => [formatRupiah(Number(value) || 0), '']}
                  contentStyle={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '12px', border: 'none', fontSize: '12px' }}
                />
                <Bar dataKey="Pemasukan" fill="#059669" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Pengeluaran" fill="#e11d48" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Distribution Pie Chart */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-800 font-serif mb-1">Komposisi Pengeluaran</h3>
            <p className="text-xs text-slate-500 mb-4">Kategori pengeluaran terbesar</p>
          </div>
          {pieData.length > 0 ? (
            <div className="h-48 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: any) => [formatRupiah(Number(value) || 0), 'Jumlah']}
                    contentStyle={{ backgroundColor: '#0f172a', color: '#fff', borderRadius: '10px', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">
              Belum ada data pengeluaran
            </div>
          )}
          <div className="space-y-1.5 mt-2">
            {pieData.map((item, index) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                  <span className="text-slate-600 truncate max-w-[140px]">{item.name}</span>
                </div>
                <span className="font-mono font-semibold text-slate-800">{formatRupiah(item.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">Transaksi Kas Terbaru</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Daftar transaksi mutasi kas masuk dan keluar terakhir</p>
          </div>
          <button
            onClick={() => setActiveTab('transactions')}
            className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 flex items-center space-x-1 cursor-pointer"
          >
            <span>Lihat Semua ({transactions.length})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={TABLE_THEAD_ROW_CLASS}>
                <th className="py-3.5 px-4 whitespace-nowrap">Tanggal & No</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Unit Lembaga</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Kategori & Keterangan</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Donatur / Penerima</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Nominal</th>
              </tr>
            </thead>
            <tbody className={`${TABLE_TBODY_CLASS} text-sm`}>
              {filteredTrx.slice(0, 5).map((trx, index) => {
                const unitInfo = units.find(u => u.id === trx.unit);
                const isIn = trx.type === 'in';
                return (
                  <tr
                    key={trx.id}
                    onClick={() => onSelectTransaction(trx)}
                    className={getAlternatingRowClass(index, 'cursor-pointer')}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-bold text-black dark:text-slate-100 tabular-nums">{trx.date}</div>
                      <div className="text-xs font-mono font-medium text-black/80 dark:text-slate-400">{trx.receiptNumber || trx.id}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-white/80 text-black border border-black/20 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700">
                        {unitInfo?.shortName || trx.unit}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-black dark:text-slate-100">{trx.category}</div>
                      <div className="text-xs font-medium text-black/85 dark:text-slate-400 truncate max-w-xs">{trx.description}</div>
                    </td>
                    <td className="py-3 px-4 text-black dark:text-slate-300 text-xs font-semibold">
                      {trx.donorOrRecipient}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span className={`inline-flex items-center font-mono font-bold tabular-nums text-black ${isIn ? 'dark:text-emerald-400' : 'dark:text-rose-400'}`}>
                        {isIn ? '+' : '-'}{formatRupiah(trx.amount)}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {filteredTrx.length === 0 && (
                <tr className={TABLE_EMPTY_ROW_CLASS}>
                  <td colSpan={5} className="py-8 text-center font-medium">
                    Tidak ada data transaksi untuk filter ini.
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
