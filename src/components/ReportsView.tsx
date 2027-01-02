import React, { useEffect, useMemo, useState } from 'react';
import {
  CoaAccount,
  FoundationOfficial,
  FoundationSettings,
  InterUnitLoan,
  JournalAdjustment,
  Transaction,
  UnitInfo,
  UnitType,
} from '../types';
import {
  INITIAL_FOUNDATION_SETTINGS,
  INITIAL_OFFICIALS,
  UNITS_DATA,
} from '../data/seedData';
import {
  CONSOLIDATION_GROUPS,
  INITIAL_COA_ACCOUNTS,
  resolveChartOfAccounts,
} from '../data/coaData';
import { generateInterUnitLoanPostings } from '../utils/interUnitLoanPostings';
import {
  FileText,
  Printer,
  FileSpreadsheet,
  BarChart3,
  Scale,
  TrendingUp,
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Info,
  X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import {
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  TABLE_TFOOT_ROW_CLASS,
  TABLE_SUBTOTAL_ROW_CLASS,
  TABLE_EMPTY_ROW_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';

type ReportType = 'bku' | 'activity' | 'balance-sheet' | 'cashflow';

interface ReportsViewProps {
  transactions: Transaction[];
  adjustments?: JournalAdjustment[];
  interUnitLoans?: InterUnitLoan[];
  coaAccounts?: CoaAccount[];
  units?: UnitInfo[];
  settings?: FoundationSettings;
  officials?: FoundationOfficial[];
  selectedUnitFilter?: UnitType | 'all';
}

interface BkuRow {
  id: string;
  date: string;
  ref: string;
  unit: UnitType;
  source: 'Transaksi' | 'Adjustment' | 'Pinjaman Antar-Unit';
  accountCode: string;
  title: string;
  subtitle: string;
  cashIn: number;
  cashOut: number;
  runningBalance: number;
}

interface GroupedStatementLine {
  consolidationCode: string;
  consolidationName: string;
  amount: number;
  accounts: Array<{ code: string; name: string; unit: UnitType; amount: number }>;
}

const REPORT_TABS: Array<{
  id: ReportType;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'bku',
    label: 'Buku Kas Umum (BKU)',
    shortLabel: 'Buku Kas Umum',
    subtitle: 'Mutasi kronologis seluruh akun Kas, Bank & QRIS dengan saldo berjalan',
    icon: FileText,
  },
  {
    id: 'activity',
    label: 'Laporan Aktivitas (ISAK 35)',
    shortLabel: 'Laporan Aktivitas',
    subtitle: 'Penghasilan komprehensif: Pendapatan vs Beban & Surplus/(Defisit) Bersih',
    icon: TrendingUp,
  },
  {
    id: 'balance-sheet',
    label: 'Posisi Keuangan / Neraca (ISAK 35)',
    shortLabel: 'Neraca ISAK 35',
    subtitle: 'Posisi Aset (Neto Penyusutan), Liabilitas, dan Aset Neto dengan eliminasi antar-unit',
    icon: Scale,
  },
  {
    id: 'cashflow',
    label: 'Laporan Arus Kas (ISAK 35)',
    shortLabel: 'Arus Kas',
    subtitle: 'Arus kas Operasional, Pinjaman Antar-Unit, dan rekonsiliasi saldo Tunai/Bank/QRIS',
    icon: ArrowLeftRight,
  },
];

export const ReportsView: React.FC<ReportsViewProps> = ({
  transactions,
  adjustments = [],
  interUnitLoans = [],
  coaAccounts = INITIAL_COA_ACCOUNTS,
  units = UNITS_DATA,
  settings = INITIAL_FOUNDATION_SETTINGS,
  officials = INITIAL_OFFICIALS,
  selectedUnitFilter = 'all',
}) => {
  const [selectedUnit, setSelectedUnit] = useState<UnitType | 'all'>(selectedUnitFilter);
  const [reportType, setReportType] = useState<ReportType>('bku');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  useEffect(() => {
    setSelectedUnit(selectedUnitFilter);
  }, [selectedUnitFilter]);

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  const getUnitShort = (uid: UnitType) => units.find((u) => u.id === uid)?.shortName || uid;
  const getUnitName = (uid: UnitType) => units.find((u) => u.id === uid)?.name || uid;

  // Resolve full COA & master postings
  const resolvedCoa = useMemo(
    () => resolveChartOfAccounts(coaAccounts, transactions),
    [coaAccounts, transactions]
  );

  const coaByCode = useMemo(() => {
    const m = new Map<string, CoaAccount>();
    resolvedCoa.accounts.forEach((a) => m.set(a.code, a));
    return m;
  }, [resolvedCoa.accounts]);

  const allLoanLegs = useMemo(
    () => generateInterUnitLoanPostings(interUnitLoans, coaByCode, units),
    [interUnitLoans, coaByCode, units]
  );

  const isConsolidated = selectedUnit === 'all';

  // Period label for official header
  const periodLabel = useMemo(() => {
    if (startDate && endDate) return `${startDate} s.d. ${endDate}`;
    if (startDate) return `Mulai ${startDate}`;
    if (endDate) return `Sampai dengan ${endDate}`;
    const allDates = [
      ...transactions.map((t) => t.date),
      ...adjustments.filter((a) => a.status === 'Posted').map((a) => a.date),
      ...interUnitLoans.map((l) => l.date),
    ]
      .filter(Boolean)
      .sort();
    if (allDates.length === 0) {
      return new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    }
    if (allDates[0] === allDates[allDates.length - 1]) return allDates[0];
    return `${allDates[0]} s.d. ${allDates[allDates.length - 1]}`;
  }, [startDate, endDate, transactions, adjustments, interUnitLoans]);

  // Official signatories dynamically derived from settings/officials
  const signatories = useMemo(() => {
    const findByKeyword = (keywords: string[], fallbackPos: string, fallbackName: string) => {
      const unitMatched =
        selectedUnit !== 'all'
          ? officials.find(
              (o) =>
                o.unit.toLowerCase() === selectedUnit &&
                keywords.some((k) => o.position.toLowerCase().includes(k))
            )
          : undefined;
      if (unitMatched) return { position: unitMatched.position, name: unitMatched.name };

      const anyMatched = officials.find((o) =>
        keywords.some((k) => o.position.toLowerCase().includes(k))
      );
      if (anyMatched) return { position: anyMatched.position, name: anyMatched.name };

      return { position: fallbackPos, name: fallbackName };
    };

    const ketua = findByKeyword(['ketua', 'pimpinan', 'pengasuh', 'kepala'], 'Ketua Yayasan', 'Pengurus Inti');
    const bendahara = findByKeyword(['bendahara'], 'Bendahara Umum', 'Bendahara Yayasan');
    const sekretaris = findByKeyword(
      ['sekretaris', 'keuangan', 'akuntansi', 'staff', 'admin'],
      'Sekretaris / Akuntansi',
      'Bagian Keuangan'
    );
    return { ketua, bendahara, sekretaris };
  }, [officials, selectedUnit]);

  // ---------------------------------------------------------------------------
  // 1. BUKU KAS UMUM (BKU) — Chronological cash register with opening & running balance
  // ---------------------------------------------------------------------------
  const bkuData = useMemo(() => {
    const isCashAccount = (code: string) => coaByCode.get(code)?.consolidationCode === '1-100';

    let openingBalance = resolvedCoa.accounts
      .filter((a) => a.consolidationCode === '1-100' && (isConsolidated || a.unit === selectedUnit))
      .reduce((sum, a) => sum + (a.openingBalance || 0), 0);

    const rawEntries: Array<Omit<BkuRow, 'runningBalance'>> = [];

    // 1. Regular Transactions
    transactions.forEach((trx) => {
      if (!isConsolidated && trx.unit !== selectedUnit) return;
      const cashAcc = resolvedCoa.getCashAccount(trx.unit, trx.paymentMethod, trx.cashCoaCode);
      const cashIn = trx.type === 'in' ? trx.amount : 0;
      const cashOut = trx.type === 'out' ? trx.amount : 0;
      if (startDate && trx.date < startDate) {
        openingBalance += cashIn - cashOut;
        return;
      }
      if (endDate && trx.date > endDate) return;
      rawEntries.push({
        id: trx.id,
        date: trx.date,
        ref: trx.receiptNumber || trx.id,
        unit: trx.unit,
        source: 'Transaksi',
        accountCode: cashAcc.code,
        title: trx.category,
        subtitle: `${trx.description}${trx.donorOrRecipient ? ` (${trx.donorOrRecipient})` : ''}`,
        cashIn,
        cashOut,
      });
    });

    // 2. Posted Adjustments affecting cash accounts
    adjustments
      .filter((adj) => adj.status === 'Posted')
      .forEach((adj) => {
        if (!isConsolidated && adj.unit !== selectedUnit) return;
        adj.lines.forEach((line, idx) => {
          if (!isCashAccount(line.accountCode)) return;
          const cashIn = Number(line.debit) || 0;
          const cashOut = Number(line.credit) || 0;
          if (startDate && adj.date < startDate) {
            openingBalance += cashIn - cashOut;
            return;
          }
          if (endDate && adj.date > endDate) return;
          rawEntries.push({
            id: `${adj.id}-L${idx}`,
            date: adj.date,
            ref: adj.journalNumber,
            unit: adj.unit,
            source: 'Adjustment',
            accountCode: line.accountCode,
            title: `[ADJ] ${adj.category}`,
            subtitle: line.memo || adj.description,
            cashIn,
            cashOut,
          });
        });
      });

    // 3. Inter-Unit Loans affecting cash accounts
    allLoanLegs.forEach((leg) => {
      if (!isCashAccount(leg.accountCode)) return;
      if (!isConsolidated && leg.unit !== selectedUnit) return;
      const cashIn = leg.debit;
      const cashOut = leg.credit;
      if (startDate && leg.date < startDate) {
        openingBalance += cashIn - cashOut;
        return;
      }
      if (endDate && leg.date > endDate) return;
      rawEntries.push({
        id: leg.id,
        date: leg.date,
        ref: leg.ref,
        unit: leg.unit,
        source: 'Pinjaman Antar-Unit',
        accountCode: leg.accountCode,
        title: leg.isRepayment ? 'Pelunasan Pinjaman Antar-Unit' : 'Pinjaman Antar-Unit',
        subtitle: leg.description,
        cashIn,
        cashOut,
      });
    });

    rawEntries.sort((a, b) => {
      const cmp = a.date.localeCompare(b.date);
      return cmp !== 0 ? cmp : a.ref.localeCompare(b.ref);
    });

    let running = openingBalance;
    let totalIn = 0;
    let totalOut = 0;
    const rows: BkuRow[] = rawEntries.map((item) => {
      totalIn += item.cashIn;
      totalOut += item.cashOut;
      running += item.cashIn - item.cashOut;
      return { ...item, runningBalance: running };
    });

    return {
      openingBalance,
      totalIn,
      totalOut,
      closingBalance: running,
      rows,
    };
  }, [transactions, adjustments, allLoanLegs, resolvedCoa, coaByCode, isConsolidated, selectedUnit, startDate, endDate]);

  // ---------------------------------------------------------------------------
  // 2. ISAK 35 LEDGER ENGINE FOR LAPORAN AKTIVITAS (Period) & NERACA (Cumulative as of endDate)
  // ---------------------------------------------------------------------------
  const statementsData = useMemo(() => {
    const periodDeltas = new Map<string, number>();
    const cumulativeBalances = new Map<string, number>();

    resolvedCoa.accounts.forEach((acc) => {
      periodDeltas.set(acc.code, 0);
      cumulativeBalances.set(acc.code, acc.openingBalance || 0);
    });

    const applyToMap = (
      target: Map<string, number>,
      code: string,
      debit: number,
      credit: number
    ) => {
      const acc = coaByCode.get(code);
      if (!acc) return;
      const delta = acc.normalBalance === 'debit' ? debit - credit : credit - debit;
      target.set(code, (target.get(code) || 0) + delta);
    };

    const inPeriod = (date: string) =>
      (!startDate || date >= startDate) && (!endDate || date <= endDate);
    const upToEndDate = (date: string) => !endDate || date <= endDate;

    // Transactions
    transactions.forEach((trx) => {
      const cashAcc = resolvedCoa.getCashAccount(trx.unit, trx.paymentMethod, trx.cashCoaCode);
      const catAcc = resolvedCoa.getCategoryAccount(trx.unit, trx.type, trx.category, trx.coaCode);
      const applyBoth = (map: Map<string, number>) => {
        if (trx.type === 'in') {
          applyToMap(map, cashAcc.code, trx.amount, 0);
          applyToMap(map, catAcc.code, 0, trx.amount);
        } else {
          applyToMap(map, catAcc.code, trx.amount, 0);
          applyToMap(map, cashAcc.code, 0, trx.amount);
        }
      };
      if (inPeriod(trx.date)) applyBoth(periodDeltas);
      if (upToEndDate(trx.date)) applyBoth(cumulativeBalances);
    });

    // Posted Adjustments
    adjustments
      .filter((a) => a.status === 'Posted')
      .forEach((adj) => {
        const applyLines = (map: Map<string, number>) => {
          adj.lines.forEach((l) => {
            applyToMap(map, l.accountCode, Number(l.debit) || 0, Number(l.credit) || 0);
          });
        };
        if (inPeriod(adj.date)) applyLines(periodDeltas);
        if (upToEndDate(adj.date)) applyLines(cumulativeBalances);
      });

    // Inter-Unit Loans
    allLoanLegs.forEach((leg) => {
      if (inPeriod(leg.date)) applyToMap(periodDeltas, leg.accountCode, leg.debit, leg.credit);
      if (upToEndDate(leg.date))
        applyToMap(cumulativeBalances, leg.accountCode, leg.debit, leg.credit);
    });

    // Helper to build consolidated statement sections
    const buildGroupedSection = (
      group: CoaAccount['group'],
      sourceMap: Map<string, number>,
      applyContraSign = false
    ): { lines: GroupedStatementLine[]; total: number; eliminatedAmount: number } => {
      const grouped = new Map<string, GroupedStatementLine>();
      let eliminatedAmount = 0;

      CONSOLIDATION_GROUPS.filter((g) => g.group === group).forEach((g) => {
        grouped.set(g.code, {
          consolidationCode: g.code,
          consolidationName: g.name,
          amount: 0,
          accounts: [],
        });
      });

      resolvedCoa.accounts
        .filter((acc) => acc.group === group && (isConsolidated || acc.unit === selectedUnit))
        .forEach((acc) => {
          const rawVal = sourceMap.get(acc.code) || 0;
          if (Math.abs(rawVal) < 0.01) return;

          if (isConsolidated && acc.isInterUnitElimination) {
            eliminatedAmount += Math.abs(rawVal);
            return;
          }

          // Contra-asset (e.g. Akumulasi Penyusutan: group 'aset' with normalBalance 'kredit') reduces Assets
          const signedVal =
            applyContraSign && group === 'aset' && acc.normalBalance === 'kredit'
              ? -rawVal
              : rawVal;

          const key = acc.consolidationCode;
          if (!grouped.has(key)) {
            grouped.set(key, {
              consolidationCode: key,
              consolidationName: acc.consolidationName,
              amount: 0,
              accounts: [],
            });
          }
          const entry = grouped.get(key)!;
          entry.amount += signedVal;
          entry.accounts.push({
            code: acc.code,
            name: acc.name,
            unit: acc.unit,
            amount: signedVal,
          });
        });

      const lines = Array.from(grouped.values()).filter(
        (l) => l.accounts.length > 0 || Math.abs(l.amount) >= 0.01
      );
      const total = lines.reduce((s, l) => s + l.amount, 0);
      return { lines, total, eliminatedAmount };
    };

    // Laporan Aktivitas (Period-scoped)
    const activityRevenue = buildGroupedSection('pendapatan', periodDeltas, false);
    const activityExpense = buildGroupedSection('beban', periodDeltas, false);
    const netSurplusPeriod = activityRevenue.total - activityExpense.total;

    // Neraca / Posisi Keuangan (Cumulative up to endDate)
    const bsAssets = buildGroupedSection('aset', cumulativeBalances, true);
    const bsLiabilities = buildGroupedSection('liabilitas', cumulativeBalances, false);
    const bsNetAssets = buildGroupedSection('aset_neto', cumulativeBalances, false);

    // Cumulative Surplus/(Defisit) Berjalan up to endDate (closes Revenue & Expense into Net Assets)
    const cumRevenue = buildGroupedSection('pendapatan', cumulativeBalances, false);
    const cumExpense = buildGroupedSection('beban', cumulativeBalances, false);
    const cumulativeSurplus = cumRevenue.total - cumExpense.total;

    const totalAssets = bsAssets.total;
    const totalLiabilities = bsLiabilities.total;
    const totalNetAssetsWithSurplus = bsNetAssets.total + cumulativeSurplus;
    const totalLiabAndNetAssets = totalLiabilities + totalNetAssetsWithSurplus;
    const balanceDiff = Math.round((totalAssets - totalLiabAndNetAssets) * 100) / 100;

    // Cash channels as of endDate (for Cash Flow reconciliation)
    let endTunai = 0;
    let endBank = 0;
    let endQris = 0;
    resolvedCoa.accounts
      .filter((a) => a.consolidationCode === '1-100' && (isConsolidated || a.unit === selectedUnit))
      .forEach((acc) => {
        const val = cumulativeBalances.get(acc.code) || 0;
        if (acc.mappedPaymentMethod === 'Transfer Bank' || acc.code.endsWith('2')) endBank += val;
        else if (acc.mappedPaymentMethod === 'QRIS' || acc.code.endsWith('3')) endQris += val;
        else endTunai += val;
      });

    // Cash Flow Categorization (Operasional vs Pinjaman Antar-Unit)
    let opCashIn = 0;
    let opCashOut = 0;
    const opInByGroup = new Map<string, number>();
    const opOutByGroup = new Map<string, number>();

    transactions.forEach((trx) => {
      if (!isConsolidated && trx.unit !== selectedUnit) return;
      if (!inPeriod(trx.date)) return;
      const catAcc = resolvedCoa.getCategoryAccount(trx.unit, trx.type, trx.category, trx.coaCode);
      const label = catAcc.consolidationName || trx.category;
      if (trx.type === 'in') {
        opCashIn += trx.amount;
        opInByGroup.set(label, (opInByGroup.get(label) || 0) + trx.amount);
      } else {
        opCashOut += trx.amount;
        opOutByGroup.set(label, (opOutByGroup.get(label) || 0) + trx.amount);
      }
    });

    let adjCashNet = 0;
    adjustments
      .filter((a) => a.status === 'Posted' && (isConsolidated || a.unit === selectedUnit))
      .forEach((adj) => {
        if (!inPeriod(adj.date)) return;
        adj.lines.forEach((l) => {
          if (coaByCode.get(l.accountCode)?.consolidationCode === '1-100') {
            adjCashNet += (Number(l.debit) || 0) - (Number(l.credit) || 0);
          }
        });
      });

    let loanCashIn = 0;
    let loanCashOut = 0;
    allLoanLegs.forEach((leg) => {
      if (!isConsolidated && leg.unit !== selectedUnit) return;
      if (!inPeriod(leg.date)) return;
      if (coaByCode.get(leg.accountCode)?.consolidationCode === '1-100') {
        loanCashIn += leg.debit;
        loanCashOut += leg.credit;
      }
    });

    const netOperatingCash = opCashIn - opCashOut + adjCashNet;
    const netLoanCash = loanCashIn - loanCashOut;
    const netCashChange = netOperatingCash + netLoanCash;

    return {
      activity: {
        revenue: activityRevenue,
        expense: activityExpense,
        netSurplus: netSurplusPeriod,
      },
      balanceSheet: {
        assets: bsAssets,
        liabilities: bsLiabilities,
        netAssets: bsNetAssets,
        cumulativeSurplus,
        totalAssets,
        totalLiabilities,
        totalNetAssetsWithSurplus,
        totalLiabAndNetAssets,
        balanceDiff,
        isBalanced: Math.abs(balanceDiff) < 1,
        eliminatedTotal: bsAssets.eliminatedAmount + bsLiabilities.eliminatedAmount,
      },
      cashflow: {
        opCashIn,
        opCashOut,
        opInGroups: Array.from(opInByGroup.entries()).sort((a, b) => b[1] - a[1]),
        opOutGroups: Array.from(opOutByGroup.entries()).sort((a, b) => b[1] - a[1]),
        adjCashNet,
        netOperatingCash,
        loanCashIn,
        loanCashOut,
        netLoanCash,
        netCashChange,
        openingCash: bkuData.openingBalance,
        closingCash: bkuData.closingBalance,
        channels: { tunai: endTunai, bank: endBank, qris: endQris },
      },
    };
  }, [
    resolvedCoa,
    coaByCode,
    transactions,
    adjustments,
    allLoanLegs,
    isConsolidated,
    selectedUnit,
    startDate,
    endDate,
    bkuData.openingBalance,
    bkuData.closingBalance,
  ]);

  // Chart data per unit (scoped to date filters)
  const chartData = useMemo(
    () =>
      units.map((u) => {
        const unitTrx = transactions.filter(
          (t) =>
            t.unit === u.id &&
            (!startDate || t.date >= startDate) &&
            (!endDate || t.date <= endDate)
        );
        const inSum = unitTrx.filter((t) => t.type === 'in').reduce((acc, t) => acc + t.amount, 0);
        const outSum = unitTrx.filter((t) => t.type === 'out').reduce((acc, t) => acc + t.amount, 0);
        return {
          name: u.shortName,
          fullName: u.name,
          Pemasukan: inSum,
          Pengeluaran: outSum,
        };
      }),
    [units, transactions, startDate, endDate]
  );

  // ---------------------------------------------------------------------------
  // EXPORTS (Matched dynamically to the active report type)
  // ---------------------------------------------------------------------------
  const activeTabMeta = REPORT_TABS.find((t) => t.id === reportType) || REPORT_TABS[0];

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    const todayStr = new Date().toISOString().split('T')[0];

    if (reportType === 'bku') {
      const rows = [
        {
          Tanggal: startDate || '-',
          'No. Bukti': 'SALDO-AWAL',
          Unit: isConsolidated ? 'Konsolidasi' : getUnitShort(selectedUnit),
          Sumber: 'Saldo Awal',
          'Akun Kas': '-',
          Uraian: 'Saldo Awal Kas & Setara Kas',
          'Masuk (Debit)': 0,
          'Keluar (Kredit)': 0,
          'Saldo Berjalan': bkuData.openingBalance,
        },
        ...bkuData.rows.map((r) => ({
          Tanggal: r.date,
          'No. Bukti': r.ref,
          Unit: getUnitShort(r.unit),
          Sumber: r.source,
          'Akun Kas': r.accountCode,
          Uraian: `${r.title} — ${r.subtitle}`,
          'Masuk (Debit)': r.cashIn,
          'Keluar (Kredit)': r.cashOut,
          'Saldo Berjalan': r.runningBalance,
        })),
      ];
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Buku Kas Umum');
      XLSX.writeFile(wb, `BKU_${selectedUnit}_${todayStr}.xlsx`);
      return;
    }

    if (reportType === 'activity') {
      const rows: Array<Record<string, string | number>> = [];
      statementsData.activity.revenue.lines.forEach((g) => {
        rows.push({
          Kelompok: 'PENDAPATAN',
          Kode: g.consolidationCode,
          'Pos Laporan ISAK 35': g.consolidationName,
          Jumlah: g.amount,
        });
        g.accounts.forEach((a) => {
          rows.push({
            Kelompok: '  Rincian',
            Kode: a.code,
            'Pos Laporan ISAK 35': `${a.name} (${getUnitShort(a.unit)})`,
            Jumlah: a.amount,
          });
        });
      });
      rows.push({
        Kelompok: 'TOTAL PENDAPATAN',
        Kode: '',
        'Pos Laporan ISAK 35': 'Jumlah Pendapatan & Penerimaan',
        Jumlah: statementsData.activity.revenue.total,
      });
      statementsData.activity.expense.lines.forEach((g) => {
        rows.push({
          Kelompok: 'BEBAN',
          Kode: g.consolidationCode,
          'Pos Laporan ISAK 35': g.consolidationName,
          Jumlah: g.amount,
        });
        g.accounts.forEach((a) => {
          rows.push({
            Kelompok: '  Rincian',
            Kode: a.code,
            'Pos Laporan ISAK 35': `${a.name} (${getUnitShort(a.unit)})`,
            Jumlah: a.amount,
          });
        });
      });
      rows.push({
        Kelompok: 'TOTAL BEBAN',
        Kode: '',
        'Pos Laporan ISAK 35': 'Jumlah Beban & Pengeluaran',
        Jumlah: statementsData.activity.expense.total,
      });
      rows.push({
        Kelompok: 'SURPLUS / (DEFISIT)',
        Kode: '',
        'Pos Laporan ISAK 35': 'Kenaikan / (Penurunan) Aset Neto Periode',
        Jumlah: statementsData.activity.netSurplus,
      });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Laporan Aktivitas');
      XLSX.writeFile(wb, `Laporan_Aktivitas_ISAK35_${selectedUnit}_${todayStr}.xlsx`);
      return;
    }

    if (reportType === 'balance-sheet') {
      const rows: Array<Record<string, string | number>> = [];
      const pushGroup = (label: string, lines: GroupedStatementLine[]) => {
        lines.forEach((g) => {
          rows.push({
            Bagian: label,
            Kode: g.consolidationCode,
            'Pos Neraca ISAK 35': g.consolidationName,
            Saldo: g.amount,
          });
          g.accounts.forEach((a) => {
            rows.push({
              Bagian: '  Rincian',
              Kode: a.code,
              'Pos Neraca ISAK 35': `${a.name} (${getUnitShort(a.unit)})`,
              Saldo: a.amount,
            });
          });
        });
      };
      pushGroup('ASET', statementsData.balanceSheet.assets.lines);
      rows.push({ Bagian: 'TOTAL ASET', Kode: '', 'Pos Neraca ISAK 35': 'TOTAL ASET', Saldo: statementsData.balanceSheet.totalAssets });
      pushGroup('LIABILITAS', statementsData.balanceSheet.liabilities.lines);
      rows.push({ Bagian: 'TOTAL LIABILITAS', Kode: '', 'Pos Neraca ISAK 35': 'TOTAL LIABILITAS', Saldo: statementsData.balanceSheet.totalLiabilities });
      pushGroup('ASET NETO', statementsData.balanceSheet.netAssets.lines);
      rows.push({
        Bagian: 'ASET NETO',
        Kode: '3-999',
        'Pos Neraca ISAK 35': 'Surplus / (Defisit) Akumulasi Periode Berjalan',
        Saldo: statementsData.balanceSheet.cumulativeSurplus,
      });
      rows.push({
        Bagian: 'TOTAL LIABILITAS & ASET NETO',
        Kode: '',
        'Pos Neraca ISAK 35': 'TOTAL LIABILITAS & ASET NETO',
        Saldo: statementsData.balanceSheet.totalLiabAndNetAssets,
      });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Neraca ISAK 35');
      XLSX.writeFile(wb, `Neraca_ISAK35_${selectedUnit}_${todayStr}.xlsx`);
      return;
    }

    // Cashflow
    const cf = statementsData.cashflow;
    const cfRows: Array<Record<string, string | number>> = [
      { Aktivitas: 'OPERASIONAL', Pos: 'Penerimaan Kas Operasional', Jumlah: cf.opCashIn },
      { Aktivitas: 'OPERASIONAL', Pos: 'Pengeluaran Kas Operasional', Jumlah: -cf.opCashOut },
      { Aktivitas: 'OPERASIONAL', Pos: 'Koreksi Kas & Penyesuaian Opname', Jumlah: cf.adjCashNet },
      { Aktivitas: 'SUBTOTAL', Pos: 'Arus Kas Neto dari Aktivitas Operasional', Jumlah: cf.netOperatingCash },
      { Aktivitas: 'ANTAR-UNIT', Pos: 'Penerimaan Pinjaman / Pelunasan Antar-Unit', Jumlah: cf.loanCashIn },
      { Aktivitas: 'ANTAR-UNIT', Pos: 'Pencairan Pinjaman / Pembayaran Antar-Unit', Jumlah: -cf.loanCashOut },
      { Aktivitas: 'SUBTOTAL', Pos: 'Arus Kas Neto Pinjaman Antar-Unit', Jumlah: cf.netLoanCash },
      { Aktivitas: 'REKONSILIASI', Pos: 'Saldo Kas Awal Periode', Jumlah: cf.openingCash },
      { Aktivitas: 'REKONSILIASI', Pos: 'Kenaikan / (Penurunan) Bersih Kas', Jumlah: cf.netCashChange },
      { Aktivitas: 'REKONSILIASI', Pos: 'Saldo Kas Akhir Periode', Jumlah: cf.closingCash },
      { Aktivitas: 'RINCIAN KAS', Pos: 'Kas Tunai', Jumlah: cf.channels.tunai },
      { Aktivitas: 'RINCIAN KAS', Pos: 'Kas di Bank', Jumlah: cf.channels.bank },
      { Aktivitas: 'RINCIAN KAS', Pos: 'Kas QRIS', Jumlah: cf.channels.qris },
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cfRows), 'Arus Kas');
    XLSX.writeFile(wb, `Arus_Kas_ISAK35_${selectedUnit}_${todayStr}.xlsx`);
  };

  const exportPDF = () => {
    const doc = new jsPDF({ orientation: reportType === 'bku' ? 'landscape' : 'portrait' });
    const titleName = (settings.name || 'YAYASAN MASJID AL BILAD').toUpperCase();
    const scopeLabel = isConsolidated ? 'Konsolidasi Semua Unit Lembaga' : getUnitName(selectedUnit);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(titleName, 14, 16);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(activeTabMeta.label.toUpperCase(), 14, 22);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(
      `Unit: ${scopeLabel} | Periode: ${periodLabel} | Dicetak: ${new Date().toLocaleDateString('id-ID')}`,
      14,
      28
    );

    if (reportType === 'bku') {
      const body = [
        [
          startDate || '-',
          'SALDO-AWAL',
          isConsolidated ? 'Semua' : getUnitShort(selectedUnit),
          'Saldo Awal Kas & Setara Kas',
          '-',
          '-',
          formatRupiah(bkuData.openingBalance),
        ],
        ...bkuData.rows.map((r) => [
          r.date,
          r.ref,
          getUnitShort(r.unit),
          `${r.title}: ${r.subtitle}`,
          r.cashIn > 0 ? formatRupiah(r.cashIn) : '-',
          r.cashOut > 0 ? formatRupiah(r.cashOut) : '-',
          formatRupiah(r.runningBalance),
        ]),
        [
          'TOTAL',
          '',
          '',
          `${bkuData.rows.length} mutasi kas`,
          formatRupiah(bkuData.totalIn),
          formatRupiah(bkuData.totalOut),
          formatRupiah(bkuData.closingBalance),
        ],
      ];
      autoTable(doc, {
        startY: 33,
        head: [['Tanggal', 'No. Bukti', 'Unit', 'Uraian', 'Masuk', 'Keluar', 'Saldo']],
        body,
        theme: 'grid',
        headStyles: { fillColor: [5, 150, 105] },
        styles: { fontSize: 7.5 },
      });
    } else if (reportType === 'activity') {
      const body: string[][] = [];
      body.push(['PENDAPATAN & PENERIMAAN', '', '']);
      statementsData.activity.revenue.lines.forEach((g) => {
        body.push([g.consolidationCode, g.consolidationName, formatRupiah(g.amount)]);
      });
      body.push(['', 'TOTAL PENDAPATAN', formatRupiah(statementsData.activity.revenue.total)]);
      body.push(['BEBAN & PENGELUARAN', '', '']);
      statementsData.activity.expense.lines.forEach((g) => {
        body.push([g.consolidationCode, g.consolidationName, formatRupiah(g.amount)]);
      });
      body.push(['', 'TOTAL BEBAN', formatRupiah(statementsData.activity.expense.total)]);
      body.push([
        '',
        'SURPLUS / (DEFISIT) BERSIH PERIODE',
        formatRupiah(statementsData.activity.netSurplus),
      ]);

      autoTable(doc, {
        startY: 33,
        head: [['Kode Pos', 'Uraian Pos ISAK 35', 'Jumlah (IDR)']],
        body,
        theme: 'grid',
        headStyles: { fillColor: [5, 150, 105] },
        styles: { fontSize: 8.5 },
      });
    } else if (reportType === 'balance-sheet') {
      const bs = statementsData.balanceSheet;
      const body: string[][] = [
        ['ASET', '', ''],
        ...bs.assets.lines.map((g) => [g.consolidationCode, g.consolidationName, formatRupiah(g.amount)]),
        ['', 'TOTAL ASET', formatRupiah(bs.totalAssets)],
        ['LIABILITAS', '', ''],
        ...bs.liabilities.lines.map((g) => [g.consolidationCode, g.consolidationName, formatRupiah(g.amount)]),
        ['', 'TOTAL LIABILITAS', formatRupiah(bs.totalLiabilities)],
        ['ASET NETO (ISAK 35)', '', ''],
        ...bs.netAssets.lines.map((g) => [g.consolidationCode, g.consolidationName, formatRupiah(g.amount)]),
        ['3-999', 'Surplus / (Defisit) Akumulasi Periode Berjalan', formatRupiah(bs.cumulativeSurplus)],
        ['', 'TOTAL ASET NETO', formatRupiah(bs.totalNetAssetsWithSurplus)],
        ['', 'TOTAL LIABILITAS & ASET NETO', formatRupiah(bs.totalLiabAndNetAssets)],
      ];
      autoTable(doc, {
        startY: 33,
        head: [['Kode Pos', 'Pos Posisi Keuangan (ISAK 35)', 'Saldo (IDR)']],
        body,
        theme: 'grid',
        headStyles: { fillColor: [5, 150, 105] },
        styles: { fontSize: 8.5 },
      });
    } else {
      const cf = statementsData.cashflow;
      const body: string[][] = [
        ['AKTIVITAS OPERASIONAL', ''],
        ['  Penerimaan Kas Operasional', formatRupiah(cf.opCashIn)],
        ['  Pengeluaran Kas Operasional', formatRupiah(-cf.opCashOut)],
        ['  Koreksi Kas / Opname (Adjustment)', formatRupiah(cf.adjCashNet)],
        ['Arus Kas Neto Operasional', formatRupiah(cf.netOperatingCash)],
        ['PINJAMAN ANTAR-UNIT', ''],
        ['  Penerimaan Pinjaman & Pelunasan Masuk', formatRupiah(cf.loanCashIn)],
        ['  Pencairan Pinjaman & Pembayaran Keluar', formatRupiah(-cf.loanCashOut)],
        ['Arus Kas Neto Pinjaman Antar-Unit', formatRupiah(cf.netLoanCash)],
        ['REKONSILIASI SALDO KAS', ''],
        ['  Saldo Kas Awal Periode', formatRupiah(cf.openingCash)],
        ['  Kenaikan / (Penurunan) Bersih Kas', formatRupiah(cf.netCashChange)],
        ['  Saldo Kas Akhir Periode', formatRupiah(cf.closingCash)],
      ];
      autoTable(doc, {
        startY: 33,
        head: [['Uraian Arus Kas', 'Jumlah (IDR)']],
        body,
        theme: 'grid',
        headStyles: { fillColor: [5, 150, 105] },
        styles: { fontSize: 8.5 },
      });
    }

    const finalY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 120) + 14;
    const pageH = doc.internal.pageSize.getHeight();
    const sigY = finalY + 26 > pageH ? 25 : finalY;
    if (finalY + 26 > pageH) doc.addPage();

    doc.setFontSize(8.5);
    doc.text(`Mengetahui, ${signatories.ketua.position}`, 20, sigY);
    doc.text(`Disetujui, ${signatories.bendahara.position}`, 95, sigY);
    doc.text(`Dibuat, ${signatories.sekretaris.position}`, 160, sigY);
    doc.setFont('helvetica', 'bold');
    doc.text(signatories.ketua.name, 20, sigY + 18);
    doc.text(signatories.bendahara.name, 95, sigY + 18);
    doc.text(signatories.sekretaris.name, 160, sigY + 18);

    doc.save(`Laporan_${reportType}_${selectedUnit}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header & Export Actions */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-serif">
            Pusat Laporan Keuangan Resmi (ISAK 35)
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Buku Kas Umum, Laporan Aktivitas, Neraca Posisi Keuangan, dan Arus Kas terintegrasi penuh dengan Adjustment & Pinjaman Antar-Unit
          </p>
        </div>
        <div className="flex items-center space-x-2.5 w-full lg:w-auto">
          <button
            type="button"
            onClick={exportExcel}
            className="flex-1 lg:flex-none bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-semibold px-4 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Unduh Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={exportPDF}
            className="flex-1 lg:flex-none bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Unduh PDF Resmi</span>
          </button>
        </div>
      </div>

      {/* Report Type Tabs + Unit & Date Range Filter Controls */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {REPORT_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = reportType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReportType(tab.id)}
                className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                  active
                    ? 'bg-emerald-800 text-white border-emerald-700 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-700'
                }`}
              >
                <div className="flex items-center space-x-2 mb-1">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-amber-300' : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  />
                  <span className="font-bold text-xs sm:text-sm truncate">{tab.shortLabel}</span>
                </div>
                <p
                  className={`text-[11px] line-clamp-2 ${
                    active ? 'text-emerald-100/90' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tab.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 items-end">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
              Unit Lembaga
            </label>
            <select
              value={selectedUnit}
              onChange={(e) => setSelectedUnit(e.target.value as UnitType | 'all')}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              <option value="all">Semua Unit (Konsolidasi Yayasan)</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Dari Tanggal</span>
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Sampai Tanggal
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 hover:bg-rose-100 cursor-pointer"
                title="Reset Rentang Tanggal"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Unit Trend Visualization */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-800 space-y-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 rounded-xl">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-serif">
              Perbandingan Pemasukan & Pengeluaran Per Unit
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Periode: {periodLabel}
            </p>
          </div>
        </div>

        <div className="h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 10, left: -10, bottom: 0 }}>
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
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <Bar dataKey="Pemasukan" fill="#059669" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Pengeluaran" fill="#e11d48" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Official Financial Statement Document */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-10 shadow-sm border border-slate-200/80 dark:border-slate-800 space-y-6">
        {/* Official Dynamic Header */}
        <div className="text-center border-b border-slate-200 dark:border-slate-800 pb-6">
          <div className="w-16 h-16 bg-emerald-900 text-amber-300 rounded-2xl mx-auto flex items-center justify-center text-2xl font-bold mb-3 shadow-lg overflow-hidden">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="max-h-12 w-auto object-contain" />
            ) : (
              <span>🕌</span>
            )}
          </div>
          <h3 className="text-xl sm:text-2xl font-serif font-bold text-slate-900 dark:text-white uppercase">
            {settings.name || 'Yayasan Masjid Al Bilad'}
          </h3>
          {settings.tagline && (
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              {settings.tagline}
            </p>
          )}
          <div className="mt-3 inline-flex flex-col sm:flex-row items-center gap-1 sm:gap-2 px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <span className="uppercase tracking-wide font-bold text-emerald-800 dark:text-emerald-400">
              {activeTabMeta.label}
            </span>
            <span className="hidden sm:inline text-slate-400">|</span>
            <span>{isConsolidated ? 'Konsolidasi Semua Unit' : getUnitName(selectedUnit)}</span>
            <span className="hidden sm:inline text-slate-400">|</span>
            <span className="font-mono">Periode: {periodLabel}</span>
          </div>
        </div>

        {/* ---------------- TAB 1: BUKU KAS UMUM (BKU) ---------------- */}
        {reportType === 'bku' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
              <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 rounded-2xl">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">
                  Saldo Kas Awal
                </p>
                <p className="text-lg font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
                  {formatRupiah(bkuData.openingBalance)}
                </p>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900 p-4 rounded-2xl">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 uppercase">
                  Total Kas Masuk
                </p>
                <p className="text-lg font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                  +{formatRupiah(bkuData.totalIn)}
                </p>
              </div>
              <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900 p-4 rounded-2xl">
                <p className="text-xs font-semibold text-rose-800 dark:text-rose-300 uppercase">
                  Total Kas Keluar
                </p>
                <p className="text-lg font-bold font-mono text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
                  -{formatRupiah(bkuData.totalOut)}
                </p>
              </div>
              <div className="bg-slate-900 dark:bg-emerald-950 text-white border border-slate-800 dark:border-emerald-800 p-4 rounded-2xl">
                <p className="text-xs font-semibold text-slate-300 uppercase">Saldo Kas Akhir</p>
                <p className="text-lg font-bold font-mono text-amber-300 mt-1 tabular-nums">
                  {formatRupiah(bkuData.closingBalance)}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className={TABLE_THEAD_ROW_CLASS}>
                    <th className="py-3.5 px-3 whitespace-nowrap">Tanggal</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">No. Bukti</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Unit / Kas</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Uraian Mutasi</th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Masuk (Debit)</th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Keluar (Kredit)</th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Saldo Berjalan</th>
                  </tr>
                </thead>
                <tbody className={TABLE_TBODY_CLASS}>
                  <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                    <td className="py-2.5 px-3 font-mono">{startDate || '-'}</td>
                    <td className="py-2.5 px-3 font-mono">SALDO-AWAL</td>
                    <td className="py-2.5 px-3">{isConsolidated ? 'Konsolidasi' : getUnitShort(selectedUnit)}</td>
                    <td className="py-2.5 px-3">Saldo Awal Kas, Bank & QRIS</td>
                    <td className="py-2.5 px-3 text-right font-mono">-</td>
                    <td className="py-2.5 px-3 text-right font-mono">-</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatRupiah(bkuData.openingBalance)}
                    </td>
                  </tr>
                  {bkuData.rows.map((r, index) => (
                    <tr key={r.id} className={getAlternatingRowClass(index)}>
                      <td className="py-3 px-3 font-bold text-black dark:text-slate-100 whitespace-nowrap tabular-nums">
                        {r.date}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-black/85 dark:text-slate-300 whitespace-nowrap">
                        {r.ref}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-white/80 text-black border border-black/20 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700">
                          {getUnitShort(r.unit)} · {r.accountCode}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-black dark:text-slate-100">{r.title}</div>
                        <div className="text-xs font-medium text-black/80 dark:text-slate-400">
                          {r.subtitle}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-black dark:text-emerald-400 whitespace-nowrap">
                        {r.cashIn > 0 ? formatRupiah(r.cashIn) : '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-black dark:text-rose-400 whitespace-nowrap">
                        {r.cashOut > 0 ? formatRupiah(r.cashOut) : '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-black dark:text-slate-100 whitespace-nowrap">
                        {formatRupiah(r.runningBalance)}
                      </td>
                    </tr>
                  ))}
                  {bkuData.rows.length === 0 && (
                    <tr className={TABLE_EMPTY_ROW_CLASS}>
                      <td colSpan={7} className="py-8 text-center font-medium">
                        Belum ada mutasi kas pada rentang tanggal & unit ini.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className={TABLE_TFOOT_ROW_CLASS}>
                    <td colSpan={4} className="py-3 px-3 text-right uppercase text-xs tracking-wider">
                      Total Mutasi & Saldo Akhir ({bkuData.rows.length} baris)
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatRupiah(bkuData.totalIn)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatRupiah(bkuData.totalOut)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-300 whitespace-nowrap">
                      {formatRupiah(bkuData.closingBalance)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* ---------------- TAB 2: LAPORAN AKTIVITAS (ISAK 35) ---------------- */}
        {reportType === 'activity' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900 p-4 rounded-2xl">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 uppercase">
                  Total Pendapatan & Penerimaan
                </p>
                <p className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                  {formatRupiah(statementsData.activity.revenue.total)}
                </p>
              </div>
              <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900 p-4 rounded-2xl">
                <p className="text-xs font-semibold text-rose-800 dark:text-rose-300 uppercase">
                  Total Beban & Pengeluaran
                </p>
                <p className="text-xl font-bold font-mono text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
                  {formatRupiah(statementsData.activity.expense.total)}
                </p>
              </div>
              <div className="bg-slate-900 dark:bg-emerald-950 text-white border border-slate-800 dark:border-emerald-800 p-4 rounded-2xl">
                <p className="text-xs font-semibold text-slate-300 uppercase">
                  Surplus / (Defisit) Bersih
                </p>
                <p
                  className={`text-xl font-bold font-mono mt-1 tabular-nums ${
                    statementsData.activity.netSurplus >= 0 ? 'text-amber-300' : 'text-rose-300'
                  }`}
                >
                  {formatRupiah(statementsData.activity.netSurplus)}
                </p>
              </div>
            </div>

            {isConsolidated &&
              statementsData.activity.revenue.eliminatedAmount +
                statementsData.activity.expense.eliminatedAmount >
                0 && (
                <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl px-4 py-3 text-xs text-blue-900 dark:text-blue-200 flex items-center gap-2">
                  <Info className="w-4 h-4 shrink-0" />
                  <span>
                    Eliminasi Subsidi Silang Antar-Unit (ISAK 35) aktif pada tampilan konsolidasi sehingga transfer internal tidak menggandakan pendapatan maupun beban yayasan.
                  </span>
                </div>
              )}

            <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className={TABLE_THEAD_ROW_CLASS}>
                    <th className="py-3.5 px-4 whitespace-nowrap">Kode Pos / COA</th>
                    <th className="py-3.5 px-4">Pos Laporan Penghasilan Komprehensif (ISAK 35)</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Jumlah (IDR)</th>
                  </tr>
                </thead>
                <tbody className={TABLE_TBODY_CLASS}>
                  <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                    <td colSpan={3} className="py-2.5 px-4 uppercase text-xs tracking-wider">
                      A. Pendapatan & Penerimaan
                    </td>
                  </tr>
                  {statementsData.activity.revenue.lines.map((g) => (
                    <React.Fragment key={g.consolidationCode}>
                      <tr className="bg-emerald-50/70 dark:bg-emerald-950/25 font-bold text-slate-900 dark:text-white divide-x divide-slate-300/80 dark:divide-slate-800">
                        <td className="py-2.5 px-4 font-mono">{g.consolidationCode}</td>
                        <td className="py-2.5 px-4">{g.consolidationName}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {formatRupiah(g.amount)}
                        </td>
                      </tr>
                      {g.accounts.map((acc, idx) => (
                        <tr key={acc.code} className={getAlternatingRowClass(idx)}>
                          <td className="py-2 px-4 pl-8 font-mono text-xs">{acc.code}</td>
                          <td className="py-2 px-4 text-xs">
                            {acc.name}{' '}
                            <span className="text-slate-600 dark:text-slate-400">
                              ({getUnitShort(acc.unit)})
                            </span>
                          </td>
                          <td className="py-2 px-4 text-right font-mono text-xs tabular-nums">
                            {formatRupiah(acc.amount)}
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                  <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                    <td colSpan={2} className="py-2.5 px-4 text-right">
                      Total Pendapatan & Penerimaan
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {formatRupiah(statementsData.activity.revenue.total)}
                    </td>
                  </tr>

                  <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                    <td colSpan={3} className="py-2.5 px-4 uppercase text-xs tracking-wider">
                      B. Beban & Pengeluaran (Termasuk Penyusutan & Adjustment)
                    </td>
                  </tr>
                  {statementsData.activity.expense.lines.map((g) => (
                    <React.Fragment key={g.consolidationCode}>
                      <tr className="bg-rose-50/70 dark:bg-rose-950/25 font-bold text-slate-900 dark:text-white divide-x divide-slate-300/80 dark:divide-slate-800">
                        <td className="py-2.5 px-4 font-mono">{g.consolidationCode}</td>
                        <td className="py-2.5 px-4">{g.consolidationName}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {formatRupiah(g.amount)}
                        </td>
                      </tr>
                      {g.accounts.map((acc, idx) => (
                        <tr key={acc.code} className={getAlternatingRowClass(idx)}>
                          <td className="py-2 px-4 pl-8 font-mono text-xs">{acc.code}</td>
                          <td className="py-2 px-4 text-xs">
                            {acc.name}{' '}
                            <span className="text-slate-600 dark:text-slate-400">
                              ({getUnitShort(acc.unit)})
                            </span>
                          </td>
                          <td className="py-2 px-4 text-right font-mono text-xs tabular-nums">
                            {formatRupiah(acc.amount)}
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                  <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                    <td colSpan={2} className="py-2.5 px-4 text-right">
                      Total Beban & Pengeluaran
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {formatRupiah(statementsData.activity.expense.total)}
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className={TABLE_TFOOT_ROW_CLASS}>
                    <td colSpan={2} className="py-3.5 px-4 text-right uppercase text-xs tracking-wider">
                      Kenaikan / (Penurunan) Aset Neto (Surplus / Defisit Bersih)
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-base tabular-nums text-amber-300">
                      {formatRupiah(statementsData.activity.netSurplus)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* ---------------- TAB 3: NERACA / POSISI KEUANGAN (ISAK 35) ---------------- */}
        {reportType === 'balance-sheet' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900 p-4 rounded-2xl">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 uppercase">
                  Total Aset
                </p>
                <p className="text-lg font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                  {formatRupiah(statementsData.balanceSheet.totalAssets)}
                </p>
              </div>
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900 p-4 rounded-2xl">
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 uppercase">
                  Total Liabilitas
                </p>
                <p className="text-lg font-bold font-mono text-amber-700 dark:text-amber-300 mt-1 tabular-nums">
                  {formatRupiah(statementsData.balanceSheet.totalLiabilities)}
                </p>
              </div>
              <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900 p-4 rounded-2xl">
                <p className="text-xs font-semibold text-blue-800 dark:text-blue-300 uppercase">
                  Total Aset Neto
                </p>
                <p className="text-lg font-bold font-mono text-blue-900 dark:text-blue-300 mt-1 tabular-nums">
                  {formatRupiah(statementsData.balanceSheet.totalNetAssetsWithSurplus)}
                </p>
              </div>
              <div
                className={`p-4 rounded-2xl border ${
                  statementsData.balanceSheet.isBalanced
                    ? 'bg-emerald-950 text-white border-emerald-800'
                    : 'bg-rose-950 text-white border-rose-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-amber-300 uppercase">Cek Neraca</p>
                  {statementsData.balanceSheet.isBalanced ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                  )}
                </div>
                <p className="text-base font-bold mt-1">
                  {statementsData.balanceSheet.isBalanced
                    ? 'SEIMBANG (BALANCE)'
                    : `Selisih ${formatRupiah(statementsData.balanceSheet.balanceDiff)}`}
                </p>
              </div>
            </div>

            {isConsolidated && statementsData.balanceSheet.eliminatedTotal > 0 && (
              <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl px-4 py-3 text-xs text-blue-900 dark:text-blue-200 flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0" />
                <span>
                  Eliminasi Konsolidasi ISAK 35 aktif: Piutang & Utang Pinjaman Antar-Unit telah dieliminasi otomatis pada Neraca Konsolidasi Yayasan.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column: ASET */}
              <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className={TABLE_THEAD_ROW_CLASS}>
                      <th className="py-3 px-3">Kode</th>
                      <th className="py-3 px-3">ASET (Per {endDate || 'Hari Ini'})</th>
                      <th className="py-3 px-3 text-right">Saldo (IDR)</th>
                    </tr>
                  </thead>
                  <tbody className={TABLE_TBODY_CLASS}>
                    {statementsData.balanceSheet.assets.lines.map((g) => (
                      <React.Fragment key={g.consolidationCode}>
                        <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                          <td className="py-2.5 px-3 font-mono">{g.consolidationCode}</td>
                          <td className="py-2.5 px-3">{g.consolidationName}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {formatRupiah(g.amount)}
                          </td>
                        </tr>
                        {g.accounts.map((acc, idx) => (
                          <tr key={acc.code} className={getAlternatingRowClass(idx)}>
                            <td className="py-2 px-3 pl-6 font-mono text-xs">{acc.code}</td>
                            <td className="py-2 px-3 text-xs">
                              {acc.name}{' '}
                              <span className="text-slate-600 dark:text-slate-400">
                                ({getUnitShort(acc.unit)})
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-xs tabular-nums">
                              {formatRupiah(acc.amount)}
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className={TABLE_TFOOT_ROW_CLASS}>
                      <td colSpan={2} className="py-3 px-3 text-right uppercase text-xs">
                        TOTAL ASET
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-300">
                        {formatRupiah(statementsData.balanceSheet.totalAssets)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Right Column: LIABILITAS & ASET NETO */}
              <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className={TABLE_THEAD_ROW_CLASS}>
                      <th className="py-3 px-3">Kode</th>
                      <th className="py-3 px-3">LIABILITAS & ASET NETO</th>
                      <th className="py-3 px-3 text-right">Saldo (IDR)</th>
                    </tr>
                  </thead>
                  <tbody className={TABLE_TBODY_CLASS}>
                    <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                      <td colSpan={3} className="py-2 px-3 uppercase text-xs">
                        Liabilitas / Kewajiban
                      </td>
                    </tr>
                    {statementsData.balanceSheet.liabilities.lines.length === 0 ? (
                      <tr className={TABLE_EMPTY_ROW_CLASS}>
                        <td colSpan={3} className="py-3 px-3 text-center text-xs">
                          Tidak ada saldo liabilitas berjalan (Rp 0)
                        </td>
                      </tr>
                    ) : (
                      statementsData.balanceSheet.liabilities.lines.map((g) => (
                        <React.Fragment key={g.consolidationCode}>
                          <tr className="bg-amber-50/70 dark:bg-amber-950/20 font-bold text-slate-900 dark:text-white divide-x divide-slate-300/80 dark:divide-slate-800">
                            <td className="py-2 px-3 font-mono">{g.consolidationCode}</td>
                            <td className="py-2 px-3">{g.consolidationName}</td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">
                              {formatRupiah(g.amount)}
                            </td>
                          </tr>
                          {g.accounts.map((acc, idx) => (
                            <tr key={acc.code} className={getAlternatingRowClass(idx)}>
                              <td className="py-2 px-3 pl-6 font-mono text-xs">{acc.code}</td>
                              <td className="py-2 px-3 text-xs">
                                {acc.name} ({getUnitShort(acc.unit)})
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-xs tabular-nums">
                                {formatRupiah(acc.amount)}
                              </td>
                            </tr>
                          ))}
                        </React.Fragment>
                      ))
                    )}

                    <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                      <td colSpan={3} className="py-2 px-3 uppercase text-xs">
                        Aset Neto (Ekuitas Dana ISAK 35)
                      </td>
                    </tr>
                    {statementsData.balanceSheet.netAssets.lines.map((g) => (
                      <tr key={g.consolidationCode} className={getAlternatingRowClass(0)}>
                        <td className="py-2 px-3 font-mono text-xs">{g.consolidationCode}</td>
                        <td className="py-2 px-3 text-xs font-semibold">{g.consolidationName}</td>
                        <td className="py-2 px-3 text-right font-mono text-xs font-bold tabular-nums">
                          {formatRupiah(g.amount)}
                        </td>
                      </tr>
                    ))}
                    <tr className={getAlternatingRowClass(1)}>
                      <td className="py-2.5 px-3 font-mono text-xs">3-999</td>
                      <td className="py-2.5 px-3 text-xs font-bold">
                        Surplus / (Defisit) Akumulasi Periode Berjalan
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs font-bold tabular-nums">
                        {formatRupiah(statementsData.balanceSheet.cumulativeSurplus)}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className={TABLE_TFOOT_ROW_CLASS}>
                      <td colSpan={2} className="py-3 px-3 text-right uppercase text-xs">
                        TOTAL LIABILITAS & ASET NETO
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-300">
                        {formatRupiah(statementsData.balanceSheet.totalLiabAndNetAssets)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 4: LAPORAN ARUS KAS (ISAK 35) ---------------- */}
        {reportType === 'cashflow' && (
          <div className="space-y-6">
            <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className={TABLE_THEAD_ROW_CLASS}>
                    <th className="py-3.5 px-4">Uraian Arus Kas (Metode Langsung — ISAK 35)</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Jumlah (IDR)</th>
                  </tr>
                </thead>
                <tbody className={TABLE_TBODY_CLASS}>
                  <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                    <td colSpan={2} className="py-2.5 px-4 uppercase text-xs tracking-wider">
                      A. Arus Kas dari Aktivitas Operasional
                    </td>
                  </tr>
                  {statementsData.cashflow.opInGroups.map(([label, amt], idx) => (
                    <tr key={`in-${label}`} className={getAlternatingRowClass(idx)}>
                      <td className="py-2.5 px-4 pl-8">Penerimaan: {label}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-black dark:text-emerald-400">
                        +{formatRupiah(amt)}
                      </td>
                    </tr>
                  ))}
                  {statementsData.cashflow.opOutGroups.map(([label, amt], idx) => (
                    <tr key={`out-${label}`} className={getAlternatingRowClass(idx + 1)}>
                      <td className="py-2.5 px-4 pl-8">Pembayaran: {label}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-black dark:text-rose-400">
                        -{formatRupiah(amt)}
                      </td>
                    </tr>
                  ))}
                  {Math.abs(statementsData.cashflow.adjCashNet) >= 0.01 && (
                    <tr className={getAlternatingRowClass(0)}>
                      <td className="py-2.5 px-4 pl-8">
                        Koreksi Kas / Selisih Opname (Jurnal Adjustment)
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">
                        {formatRupiah(statementsData.cashflow.adjCashNet)}
                      </td>
                    </tr>
                  )}
                  <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                    <td className="py-2.5 px-4">Arus Kas Neto dari Aktivitas Operasional</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {formatRupiah(statementsData.cashflow.netOperatingCash)}
                    </td>
                  </tr>

                  <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                    <td colSpan={2} className="py-2.5 px-4 uppercase text-xs tracking-wider">
                      B. Arus Kas dari Pinjaman & Pengembalian Antar-Unit
                    </td>
                  </tr>
                  <tr className={getAlternatingRowClass(0)}>
                    <td className="py-2.5 px-4 pl-8">
                      Penerimaan Pinjaman Masuk / Pengembalian Piutang Antar-Unit
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">
                      +{formatRupiah(statementsData.cashflow.loanCashIn)}
                    </td>
                  </tr>
                  <tr className={getAlternatingRowClass(1)}>
                    <td className="py-2.5 px-4 pl-8">
                      Pencairan Pinjaman Keluar / Pembayaran Utang Antar-Unit
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">
                      -{formatRupiah(statementsData.cashflow.loanCashOut)}
                    </td>
                  </tr>
                  <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                    <td className="py-2.5 px-4">
                      Arus Kas Neto Aktivitas Antar-Unit {isConsolidated ? '(Neto Eliminasi Rp 0)' : ''}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {formatRupiah(statementsData.cashflow.netLoanCash)}
                    </td>
                  </tr>

                  <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                    <td colSpan={2} className="py-2.5 px-4 uppercase text-xs tracking-wider">
                      C. Rekonsiliasi Saldo Kas & Setara Kas
                    </td>
                  </tr>
                  <tr className={getAlternatingRowClass(0)}>
                    <td className="py-2.5 px-4 pl-8">Kenaikan / (Penurunan) Bersih Kas Periode</td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">
                      {formatRupiah(statementsData.cashflow.netCashChange)}
                    </td>
                  </tr>
                  <tr className={getAlternatingRowClass(1)}>
                    <td className="py-2.5 px-4 pl-8">Saldo Kas & Setara Kas Awal Periode</td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">
                      {formatRupiah(statementsData.cashflow.openingCash)}
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className={TABLE_TFOOT_ROW_CLASS}>
                    <td className="py-3.5 px-4 uppercase text-xs tracking-wider">
                      Saldo Kas & Setara Kas Akhir Periode
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-base tabular-nums text-amber-300">
                      {formatRupiah(statementsData.cashflow.closingCash)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Channel Breakdown Reconciliation */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                  Saldo Kas Tunai
                </p>
                <p className="text-base font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {formatRupiah(statementsData.cashflow.channels.tunai)}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                  Saldo Kas di Bank
                </p>
                <p className="text-base font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {formatRupiah(statementsData.cashflow.channels.bank)}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                  Saldo Kas QRIS
                </p>
                <p className="text-base font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {formatRupiah(statementsData.cashflow.channels.qris)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Official Dynamic Signature Block */}
        <div className="pt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center text-xs text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 mt-8">
          <div>
            <p>Mengetahui,</p>
            <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">
              {signatories.ketua.position}
            </p>
            <div className="h-16" />
            <p className="font-semibold text-slate-900 dark:text-white border-b border-slate-400 dark:border-slate-600 inline-block px-4 pb-0.5">
              {signatories.ketua.name}
            </p>
          </div>
          <div>
            <p>Disetujui Oleh,</p>
            <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">
              {signatories.bendahara.position}
            </p>
            <div className="h-16" />
            <p className="font-semibold text-slate-900 dark:text-white border-b border-slate-400 dark:border-slate-600 inline-block px-4 pb-0.5">
              {signatories.bendahara.name}
            </p>
          </div>
          <div>
            <p>Dibuat Oleh,</p>
            <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">
              {signatories.sekretaris.position}
            </p>
            <div className="h-16" />
            <p className="font-semibold text-slate-900 dark:text-white border-b border-slate-400 dark:border-slate-600 inline-block px-4 pb-0.5">
              {signatories.sekretaris.name}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
