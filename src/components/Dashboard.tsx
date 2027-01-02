import React, { useMemo } from 'react';
import {
  ClosedPeriod,
  CoaAccount,
  InterUnitLoan,
  JournalAdjustment,
  Transaction,
  UnitInfo,
  UnitType,
} from '../types';
import { UNITS_DATA } from '../data/seedData';
import { INITIAL_COA_ACCOUNTS, resolveChartOfAccounts } from '../data/coaData';
import { generateInterUnitLoanPostings } from '../utils/interUnitLoanPostings';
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
  Printer,
  Banknote,
  Landmark,
  QrCode,
  ArrowLeftRight,
  Lock,
  AlertTriangle,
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
  Cell,
} from 'recharts';

interface DashboardProps {
  transactions: Transaction[];
  adjustments?: JournalAdjustment[];
  interUnitLoans?: InterUnitLoan[];
  coaAccounts?: CoaAccount[];
  closedPeriods?: ClosedPeriod[];
  units?: UnitInfo[];
  selectedUnitFilter: UnitType | 'all';
  setActiveTab: (tab: string) => void;
  onOpenAddModal: () => void;
  onSelectTransaction: (trx: Transaction) => void;
}

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function formatPeriodLabel(ym: string): string {
  const [yStr, mStr] = ym.split('-');
  const monthIdx = Number(mStr) - 1;
  if (!yStr || monthIdx < 0 || monthIdx > 11) return ym;
  return `${MONTH_NAMES_ID[monthIdx]} ${yStr}`;
}

export const Dashboard: React.FC<DashboardProps> = ({
  transactions,
  adjustments = [],
  interUnitLoans = [],
  coaAccounts = INITIAL_COA_ACCOUNTS,
  closedPeriods = [],
  units = UNITS_DATA,
  selectedUnitFilter,
  setActiveTab,
  onOpenAddModal,
  onSelectTransaction,
}) => {
  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  // Filter transactions by unit if selected
  const filteredTrx = useMemo(
    () =>
      selectedUnitFilter === 'all'
        ? transactions
        : transactions.filter((t) => t.unit === selectedUnitFilter),
    [transactions, selectedUnitFilter]
  );

  // Dynamic active period derived from latest transaction / adjustment or current month
  const activePeriodInfo = useMemo(() => {
    const dates: string[] = [];
    filteredTrx.forEach((t) => {
      if (t.date && t.date.length >= 7) dates.push(t.date.slice(0, 7));
    });
    adjustments
      .filter((a) => selectedUnitFilter === 'all' || a.unit === selectedUnitFilter)
      .forEach((a) => {
        if (a.period && a.period.length >= 7) dates.push(a.period.slice(0, 7));
      });
    dates.sort();
    const now = new Date();
    const currentYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const latestYm = dates.length > 0 ? dates[dates.length - 1] : currentYm;
    const isLocked = closedPeriods.some((cp) => cp.period === latestYm);
    return {
      ym: latestYm,
      label: formatPeriodLabel(latestYm),
      isLocked,
    };
  }, [filteredTrx, adjustments, selectedUnitFilter, closedPeriods]);

  // Live COA cash engine: Opening Balance + Transactions + Posted Adjustments + Inter-Unit Loans
  const liveCashAnalytics = useMemo(() => {
    const resolved = resolveChartOfAccounts(coaAccounts, transactions);
    const coaByCode = new Map<string, CoaAccount>();
    resolved.accounts.forEach((acc) => coaByCode.set(acc.code, acc));

    const balances = new Map<string, number>();
    resolved.accounts.forEach((acc) => balances.set(acc.code, acc.openingBalance || 0));

    const applyDelta = (code: string, debit: number, credit: number) => {
      const acc = coaByCode.get(code);
      if (!acc) return;
      const cur = balances.get(code) || 0;
      const delta = acc.normalBalance === 'debit' ? debit - credit : credit - debit;
      balances.set(code, cur + delta);
    };

    transactions.forEach((trx) => {
      const cashAcc = resolved.getCashAccount(trx.unit, trx.paymentMethod, trx.cashCoaCode);
      const catAcc = resolved.getCategoryAccount(trx.unit, trx.type, trx.category, trx.coaCode);
      if (trx.type === 'in') {
        applyDelta(cashAcc.code, trx.amount, 0);
        applyDelta(catAcc.code, 0, trx.amount);
      } else {
        applyDelta(catAcc.code, trx.amount, 0);
        applyDelta(cashAcc.code, 0, trx.amount);
      }
    });

    adjustments
      .filter((a) => a.status === 'Posted')
      .forEach((adj) => {
        adj.lines.forEach((line) => {
          applyDelta(line.accountCode, Number(line.debit) || 0, Number(line.credit) || 0);
        });
      });

    const loanLegs = generateInterUnitLoanPostings(interUnitLoans, coaByCode, units);
    loanLegs.forEach((leg) => {
      applyDelta(leg.accountCode, leg.debit, leg.credit);
    });

    const cashByUnit: Record<UnitType, number> = {
      masjid: 0,
      tk: 0,
      pesantren: 0,
      yayasan: 0,
    };

    let tunai = 0;
    let bank = 0;
    let qris = 0;

    resolved.accounts
      .filter((acc) => acc.consolidationCode === '1-100')
      .forEach((acc) => {
        const bal = balances.get(acc.code) || 0;
        cashByUnit[acc.unit] = (cashByUnit[acc.unit] || 0) + bal;

        if (selectedUnitFilter === 'all' || acc.unit === selectedUnitFilter) {
          if (acc.mappedPaymentMethod === 'Transfer Bank' || acc.code.endsWith('2')) {
            bank += bal;
          } else if (acc.mappedPaymentMethod === 'QRIS' || acc.code.endsWith('3')) {
            qris += bal;
          } else {
            tunai += bal;
          }
        }
      });

    const scopedLiveCash =
      selectedUnitFilter === 'all'
        ? cashByUnit.masjid + cashByUnit.tk + cashByUnit.pesantren + cashByUnit.yayasan
        : cashByUnit[selectedUnitFilter] || 0;

    return {
      cashByUnit,
      scopedLiveCash,
      channels: { tunai, bank, qris },
    };
  }, [coaAccounts, transactions, adjustments, interUnitLoans, units, selectedUnitFilter]);

  // Active Inter-Unit Loans summary
  const loanSummary = useMemo(() => {
    const todayIso = new Date().toISOString().split('T')[0];
    const scopedLoans =
      selectedUnitFilter === 'all'
        ? interUnitLoans
        : interUnitLoans.filter(
            (l) => l.lenderUnit === selectedUnitFilter || l.borrowerUnit === selectedUnitFilter
          );

    const activeLoans = scopedLoans.filter((l) => l.status !== 'Lunas');
    const totalOutstanding = activeLoans.reduce(
      (sum, l) => sum + Math.max(0, (Number(l.principalAmount) || 0) - (Number(l.repaidAmount) || 0)),
      0
    );
    const overdueCount = activeLoans.filter((l) => l.dueDate && l.dueDate < todayIso).length;

    let receivable = 0;
    let payable = 0;
    if (selectedUnitFilter !== 'all') {
      activeLoans.forEach((l) => {
        const rem = Math.max(0, (Number(l.principalAmount) || 0) - (Number(l.repaidAmount) || 0));
        if (l.lenderUnit === selectedUnitFilter) receivable += rem;
        if (l.borrowerUnit === selectedUnitFilter) payable += rem;
      });
    }

    return {
      activeCount: activeLoans.length,
      totalCount: scopedLoans.length,
      totalOutstanding,
      overdueCount,
      receivable,
      payable,
    };
  }, [interUnitLoans, selectedUnitFilter]);

  // Calculate transaction totals
  const totalIn = filteredTrx.filter((t) => t.type === 'in').reduce((sum, t) => sum + t.amount, 0);
  const totalOut = filteredTrx.filter((t) => t.type === 'out').reduce((sum, t) => sum + t.amount, 0);

  // Per-unit cards incorporating live cash (transactions + adjustments + inter-unit loans)
  const unitBalances = useMemo(
    () =>
      units.map((unit) => {
        const unitTrx = transactions.filter((t) => t.unit === unit.id);
        const inSum = unitTrx.filter((t) => t.type === 'in').reduce((acc, t) => acc + t.amount, 0);
        const outSum = unitTrx.filter((t) => t.type === 'out').reduce((acc, t) => acc + t.amount, 0);
        const liveCash = liveCashAnalytics.cashByUnit[unit.id] ?? inSum - outSum;
        return {
          ...unit,
          balance: liveCash,
          income: inSum,
          expense: outSum,
        };
      }),
    [units, transactions, liveCashAnalytics.cashByUnit]
  );

  // Chart data for unit comparison
  const unitChartData = unitBalances.map((u) => ({
    name: u.shortName,
    Pemasukan: u.income,
    Pengeluaran: u.expense,
    Saldo: u.balance,
  }));

  // Expense categories pie data
  const expenseTrx = filteredTrx.filter((t) => t.type === 'out');
  const expenseByCategory: Record<string, number> = {};
  expenseTrx.forEach((t) => {
    expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
  });

  const pieData = Object.keys(expenseByCategory)
    .map((cat) => ({
      name: cat,
      value: expenseByCategory[cat],
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const COLORS = ['#059669', '#d97706', '#4f46e5', '#0d9488', '#ea580c'];

  const getUnitIcon = (unitId: UnitType) => {
    switch (unitId) {
      case 'masjid':
        return <Building2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
      case 'tk':
        return <GraduationCap className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
      case 'pesantren':
        return <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />;
      case 'yayasan':
        return <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400" />;
    }
  };

  const getUnitName = (unitId: UnitType) => {
    const found = units.find((u) => u.id === unitId);
    return found ? found.name : unitId;
  };

  const postedAdjCount = adjustments.filter(
    (a) => a.status === 'Posted' && (selectedUnitFilter === 'all' || a.unit === selectedUnitFilter)
  ).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 dark:from-emerald-950 dark:via-emerald-900 dark:to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-emerald-700/40 dark:border-emerald-800/60">
        <div className="absolute right-0 top-0 opacity-10 translate-x-12 -translate-y-12 pointer-events-none">
          <Building2 className="w-96 h-96 text-white" />
        </div>
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center space-x-2 bg-emerald-950/60 border border-emerald-400/30 px-3 py-1 rounded-lg text-xs font-semibold text-amber-300 mb-3">
            <span>Sistem Keuangan Terintegrasi ISAK 35</span>
            <span className="text-emerald-300/70">•</span>
            <span>Periode {activePeriodInfo.label}</span>
            {activePeriodInfo.isLocked && (
              <span className="inline-flex items-center gap-1 text-amber-200 ml-1">
                <Lock className="w-3 h-3" />
                Tutup Buku
              </span>
            )}
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight mb-2">
            {selectedUnitFilter === 'all'
              ? 'Laporan Konsolidasi Yayasan Masjid Al Bilad'
              : `Laporan Keuangan ${getUnitName(selectedUnitFilter)}`}
          </h2>
          <p className="text-emerald-100/90 text-sm sm:text-base leading-relaxed mb-6">
            Saldo kas real-time terhubung langsung dengan Transaksi Kas, Jurnal Adjustment, dan Pinjaman Dana Antar-Lembaga secara akurat.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-5 py-2.5 rounded-xl shadow-lg transition flex items-center space-x-2 cursor-pointer text-sm"
            >
              <span>+ Catat Pemasukan / Pengeluaran</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className="bg-emerald-950/70 hover:bg-emerald-950 text-white font-medium px-5 py-2.5 rounded-xl border border-emerald-500/40 shadow transition flex items-center space-x-2 cursor-pointer text-sm"
            >
              <Printer className="w-4 h-4 text-emerald-300" />
              <span>Laporan Resmi ISAK 35</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inter-unit-loans')}
              className="bg-white/10 hover:bg-white/20 text-white font-medium px-4 py-2.5 rounded-xl border border-white/20 transition flex items-center space-x-2 cursor-pointer text-sm"
            >
              <ArrowLeftRight className="w-4 h-4 text-amber-300" />
              <span>Pinjaman Antar-Unit</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Saldo Kas Live
            </p>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums truncate">
              {formatRupiah(liveCashAnalytics.scopedLiveCash)}
            </h3>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 font-medium flex items-center truncate">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-1.5 shrink-0" />
              <span className="truncate">
                {selectedUnitFilter === 'all' ? 'Konsolidasi 4 Unit' : getUnitName(selectedUnitFilter)}
              </span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 ml-3">
            <Wallet className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Total Pemasukan
            </p>
            <h3 className="text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums truncate">
              {formatRupiah(totalIn)}
            </h3>
            <p className="text-xs text-emerald-600 dark:text-emerald-400/90 mt-1 font-medium flex items-center">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5 shrink-0" />
              {filteredTrx.filter((t) => t.type === 'in').length} Transaksi Masuk
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 ml-3">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Total Pengeluaran
            </p>
            <h3 className="text-xl sm:text-2xl font-bold text-rose-600 dark:text-rose-400 font-mono tabular-nums truncate">
              {formatRupiah(totalOut)}
            </h3>
            <p className="text-xs text-rose-500 dark:text-rose-400/90 mt-1 font-medium flex items-center">
              <ArrowDownRight className="w-3.5 h-3.5 mr-0.5 shrink-0" />
              {filteredTrx.filter((t) => t.type === 'out').length} Transaksi Keluar
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 ml-3">
            <TrendingDown className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Aktivitas Pembukuan
            </p>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
              {filteredTrx.length} Trx
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium truncate">
              {activePeriodInfo.label} · {postedAdjCount} Adj Posted
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 ml-3">
            {activePeriodInfo.isLocked ? (
              <Lock className="w-5 h-5" />
            ) : (
              <Wallet className="w-6 h-6" />
            )}
          </div>
        </div>
      </div>

      {/* Cash Channel Breakdown (Tunai / Bank / QRIS) + Active Inter-Unit Loans Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Cash Channels */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Komposisi Kas & Bank Live
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Termasuk mutasi transaksi, koreksi adjustment, dan pinjaman antar-unit
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('general-ledger')}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Buku Besar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/70">
              <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 mb-1.5">
                <span className="text-xs font-bold uppercase tracking-wider">Kas Tunai</span>
                <Banknote className="w-4 h-4" />
              </div>
              <div className="text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {formatRupiah(liveCashAnalytics.channels.tunai)}
              </div>
            </div>

            <div className="rounded-xl p-3.5 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/70">
              <div className="flex items-center justify-between text-blue-800 dark:text-blue-300 mb-1.5">
                <span className="text-xs font-bold uppercase tracking-wider">Kas di Bank</span>
                <Landmark className="w-4 h-4" />
              </div>
              <div className="text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {formatRupiah(liveCashAnalytics.channels.bank)}
              </div>
            </div>

            <div className="rounded-xl p-3.5 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/70">
              <div className="flex items-center justify-between text-amber-800 dark:text-amber-300 mb-1.5">
                <span className="text-xs font-bold uppercase tracking-wider">Kas QRIS</span>
                <QrCode className="w-4 h-4" />
              </div>
              <div className="text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {formatRupiah(liveCashAnalytics.channels.qris)}
              </div>
            </div>
          </div>
        </div>

        {/* Inter-Unit Loans Quick Summary */}
        <div
          onClick={() => setActiveTab('inter-unit-loans')}
          className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-600 transition cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                <ArrowLeftRight className="w-4 h-4" />
                <span>Pinjaman Antar-Unit Aktif</span>
              </span>
              {loanSummary.overdueCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/70 px-2 py-0.5 rounded-md">
                  <AlertTriangle className="w-3 h-3" />
                  {loanSummary.overdueCount} Lewat Tempo
                </span>
              )}
            </div>
            <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {formatRupiah(loanSummary.totalOutstanding)}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {loanSummary.activeCount > 0
                ? `${loanSummary.activeCount} pinjaman berjalan dari ${loanSummary.totalCount} total catatan`
                : 'Belum ada sisa pinjaman antar-unit aktif'}
            </p>
            {selectedUnitFilter !== 'all' && (loanSummary.receivable > 0 || loanSummary.payable > 0) && (
              <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-emerald-700 dark:text-emerald-400">
                  Piutang: {formatRupiah(loanSummary.receivable)}
                </span>
                <span className="text-rose-600 dark:text-rose-400">
                  Utang: {formatRupiah(loanSummary.payable)}
                </span>
              </div>
            )}
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <span>Kelola Piutang & Cicilan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* Unit Breakdown Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">
            Saldo Kas Live Per Unit Lembaga Al Bilad
          </h3>
          <button
            type="button"
            onClick={() => setActiveTab('units')}
            className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 flex items-center space-x-1 cursor-pointer"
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
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-800 hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-700 transition cursor-pointer relative overflow-hidden group"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-600 group-hover:bg-amber-500 transition" />
              <div className="flex items-center justify-between mb-3">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-950/60 transition">
                  {getUnitIcon(unit.id)}
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-md font-semibold ${unit.badgeColor}`}>
                  {unit.shortName}
                </span>
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white text-base mb-1">{unit.name}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mb-3">
                {unit.description}
              </p>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">Saldo Kas Live:</span>
                <span
                  className={`font-mono font-bold text-sm tabular-nums ${
                    unit.balance >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatRupiah(unit.balance)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Unit Comparison Bar Chart */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-800 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">
                Grafik Arus Kas Per Unit
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Perbandingan pemasukan dan pengeluaran tiap lembaga
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={unitChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" strokeOpacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} stroke="#64748b" />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  stroke="#64748b"
                  tickFormatter={(val) => `${val / 1000000}jt`}
                />
                <Tooltip
                  formatter={(value: unknown) => [formatRupiah(Number(value) || 0), '']}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    color: '#fff',
                    borderRadius: '12px',
                    border: '1px solid #334155',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="Pemasukan" fill="#059669" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Pengeluaran" fill="#e11d48" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Distribution Pie Chart */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif mb-1">
              Komposisi Pengeluaran
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              5 kategori pengeluaran terbesar
            </p>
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
                    formatter={(value: unknown) => [formatRupiah(Number(value) || 0), 'Jumlah']}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      color: '#fff',
                      borderRadius: '10px',
                      border: '1px solid #334155',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm">
              Belum ada data pengeluaran
            </div>
          )}
          <div className="space-y-1.5 mt-2">
            {pieData.map((item, index) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2 min-w-0">
                  <div
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span className="text-slate-600 dark:text-slate-300 truncate max-w-[150px]">
                    {item.name}
                  </span>
                </div>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                  {formatRupiah(item.value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">
              Transaksi Kas Terbaru
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daftar transaksi mutasi kas masuk dan keluar terakhir
            </p>
          </div>
          <button
            type="button"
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
                const unitInfo = units.find((u) => u.id === trx.unit);
                const isIn = trx.type === 'in';
                return (
                  <tr
                    key={trx.id}
                    onClick={() => onSelectTransaction(trx)}
                    className={getAlternatingRowClass(index, 'cursor-pointer')}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-bold text-black dark:text-slate-100 tabular-nums">
                        {trx.date}
                      </div>
                      <div className="text-xs font-mono font-medium text-black/80 dark:text-slate-400">
                        {trx.receiptNumber || trx.id}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-white/80 text-black border border-black/20 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700">
                        {unitInfo?.shortName || trx.unit}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-black dark:text-slate-100">{trx.category}</div>
                      <div className="text-xs font-medium text-black/85 dark:text-slate-400 truncate max-w-xs">
                        {trx.description}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-black dark:text-slate-300 text-xs font-semibold">
                      {trx.donorOrRecipient}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center font-mono font-bold tabular-nums text-black ${
                          isIn ? 'dark:text-emerald-400' : 'dark:text-rose-400'
                        }`}
                      >
                        {isIn ? '+' : '-'}
                        {formatRupiah(trx.amount)}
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
