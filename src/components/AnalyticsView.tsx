import React, { useMemo, useState, useEffect } from 'react';
import {
  Transaction,
  Budget,
  CoaAccount,
  UnitInfo,
  UnitType,
  Donor,
  ZiswafRecord,
  FoundationSettings,
} from '../types';
import { resolveChartOfAccounts } from '../data/coaData';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  FileSpreadsheet,
  Printer,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  Plus,
  RotateCcw,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';

interface AnalyticsViewProps {
  transactions: Transaction[];
  budgets: Budget[];
  coaAccounts: CoaAccount[];
  units: UnitInfo[];
  donors: Donor[];
  ziswafList: ZiswafRecord[];
  settings: FoundationSettings;
  selectedUnitFilter: UnitType | 'all';
  onOpenAddModal: () => void;
  setActiveTab: (tab: string) => void;
}

type PeriodPreset = 'all' | '3m' | '6m' | '12m' | 'custom';

const MONTH_NAMES_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const CHART_PALETTE = ['#059669', '#0d9488', '#d97706', '#4f46e5', '#0284c7', '#e11d48', '#64748b'];

function formatMonthLabel(ym: string): string {
  const [year, month] = ym.split('-');
  const idx = Number(month) - 1;
  if (!year || Number.isNaN(idx) || idx < 0 || idx > 11) return ym;
  return `${MONTH_NAMES_ID[idx]} ${year.slice(-2)}`;
}

function formatRupiah(val: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val);
}

function formatShortRupiah(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)} M`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)} Jt`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(0)} Rb`;
  return `${sign}${abs}`;
}

function formatPct(val: number, digits = 1): string {
  if (!Number.isFinite(val)) return '0%';
  return `${val.toFixed(digits)}%`;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  transactions,
  budgets,
  coaAccounts,
  units,
  donors,
  ziswafList,
  settings,
  selectedUnitFilter,
  onOpenAddModal,
  setActiveTab,
}) => {
  const [unitFilter, setUnitFilter] = useState<UnitType | 'all'>(selectedUnitFilter);
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [chartMode, setChartMode] = useState<'cashflow' | 'net'>('cashflow');
  const [breakdownType, setBreakdownType] = useState<'out' | 'in'>('out');
  const [detailTab, setDetailTab] = useState<'rab' | 'channels' | 'outliers'>('rab');

  useEffect(() => {
    setUnitFilter(selectedUnitFilter);
  }, [selectedUnitFilter]);

  // Compute date bounds for presets based on latest transaction date (or today if empty)
  const dateBounds = useMemo(() => {
    if (periodPreset === 'all') return { start: '', end: '' };
    if (periodPreset === 'custom') return { start: customStart, end: customEnd };

    const validDates = transactions
      .map((t) => t.date)
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();
    const anchorStr = validDates[validDates.length - 1] || new Date().toISOString().split('T')[0];
    const anchor = new Date(`${anchorStr}T00:00:00`);
    const monthsBack = periodPreset === '3m' ? 3 : periodPreset === '6m' ? 6 : 12;
    const startDate = new Date(anchor.getFullYear(), anchor.getMonth() - (monthsBack - 1), 1);
    const pad = (n: number) => String(n).padStart(2, '0');
    const start = `${startDate.getFullYear()}-${pad(startDate.getMonth() + 1)}-01`;
    return { start, end: anchorStr };
  }, [periodPreset, customStart, customEnd, transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (unitFilter !== 'all' && t.unit !== unitFilter) return false;
      if (dateBounds.start && t.date < dateBounds.start) return false;
      if (dateBounds.end && t.date > dateBounds.end) return false;
      return true;
    });
  }, [transactions, unitFilter, dateBounds]);

  const resolvedCoa = useMemo(
    () => resolveChartOfAccounts(coaAccounts, filteredTransactions),
    [coaAccounts, filteredTransactions]
  );

  // Core financial totals & ratios
  const summary = useMemo(() => {
    const totalIn = filteredTransactions
      .filter((t) => t.type === 'in')
      .reduce((acc, t) => acc + t.amount, 0);
    const totalOut = filteredTransactions
      .filter((t) => t.type === 'out')
      .reduce((acc, t) => acc + t.amount, 0);
    const netSurplus = totalIn - totalOut;
    const surplusRatio = totalIn > 0 ? (netSurplus / totalIn) * 100 : 0;
    const operatingRatio = totalIn > 0 ? (totalOut / totalIn) * 100 : totalOut > 0 ? 100 : 0;

    const inCount = filteredTransactions.filter((t) => t.type === 'in').length;
    const outCount = filteredTransactions.filter((t) => t.type === 'out').length;
    const avgTrx = filteredTransactions.length > 0 ? (totalIn + totalOut) / filteredTransactions.length : 0;

    return {
      totalIn,
      totalOut,
      netSurplus,
      surplusRatio,
      operatingRatio,
      inCount,
      outCount,
      totalCount: filteredTransactions.length,
      avgTrx,
    };
  }, [filteredTransactions]);

  // Monthly time-series analysis
  const monthlySeries = useMemo(() => {
    const byMonth = new Map<string, { ym: string; income: number; expense: number; count: number }>();
    filteredTransactions.forEach((t) => {
      const ym = t.date && t.date.length >= 7 ? t.date.slice(0, 7) : 'Lainnya';
      const entry = byMonth.get(ym) || { ym, income: 0, expense: 0, count: 0 };
      if (t.type === 'in') entry.income += t.amount;
      else entry.expense += t.amount;
      entry.count += 1;
      byMonth.set(ym, entry);
    });

    const sorted = Array.from(byMonth.values()).sort((a, b) => a.ym.localeCompare(b.ym));
    let cumulative = 0;
    return sorted.map((m) => {
      const net = m.income - m.expense;
      cumulative += net;
      return {
        ym: m.ym,
        label: formatMonthLabel(m.ym),
        Pemasukan: m.income,
        Pengeluaran: m.expense,
        Surplus: net,
        SaldoKumulatif: cumulative,
        count: m.count,
      };
    });
  }, [filteredTransactions]);

  // Burn rate, runway, and MoM growth
  const velocityMetrics = useMemo(() => {
    const activeMonths = Math.max(monthlySeries.length, 1);
    const avgMonthlyIn = summary.totalIn / activeMonths;
    const avgMonthlyOut = summary.totalOut / activeMonths;
    const runwayMonths =
      avgMonthlyOut > 0 && summary.netSurplus > 0 ? summary.netSurplus / avgMonthlyOut : 0;

    let momInGrowth: number | null = null;
    let momOutGrowth: number | null = null;
    if (monthlySeries.length >= 2) {
      const prev = monthlySeries[monthlySeries.length - 2];
      const curr = monthlySeries[monthlySeries.length - 1];
      if (prev.Pemasukan > 0) {
        momInGrowth = ((curr.Pemasukan - prev.Pemasukan) / prev.Pemasukan) * 100;
      }
      if (prev.Pengeluaran > 0) {
        momOutGrowth = ((curr.Pengeluaran - prev.Pengeluaran) / prev.Pengeluaran) * 100;
      }
    }

    return {
      activeMonths: monthlySeries.length,
      avgMonthlyIn,
      avgMonthlyOut,
      runwayMonths,
      momInGrowth,
      momOutGrowth,
    };
  }, [monthlySeries, summary]);

  // Unit performance matrix (always uses date-filtered transactions across all units for comparison, highlighting active filter)
  const unitPerformance = useMemo(() => {
    const dateFilteredAll = transactions.filter((t) => {
      if (dateBounds.start && t.date < dateBounds.start) return false;
      if (dateBounds.end && t.date > dateBounds.end) return false;
      return true;
    });
    const grandIn = dateFilteredAll
      .filter((t) => t.type === 'in')
      .reduce((s, t) => s + t.amount, 0);

    return units.map((u) => {
      const uTrx = dateFilteredAll.filter((t) => t.unit === u.id);
      const income = uTrx.filter((t) => t.type === 'in').reduce((s, t) => s + t.amount, 0);
      const expense = uTrx.filter((t) => t.type === 'out').reduce((s, t) => s + t.amount, 0);
      const net = income - expense;
      const sharePct = grandIn > 0 ? (income / grandIn) * 100 : 0;
      const ratioPct = income > 0 ? (expense / income) * 100 : expense > 0 ? 100 : 0;
      const status =
        income === 0 && expense === 0
          ? 'Belum Ada Aktivitas'
          : net > 0
            ? 'Surplus'
            : net === 0
              ? 'Seimbang'
              : 'Defisit';

      return {
        unit: u,
        income,
        expense,
        net,
        count: uTrx.length,
        sharePct,
        ratioPct,
        status,
      };
    });
  }, [transactions, units, dateBounds]);

  // Category & COA Breakdown
  const categoryBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { key: string; coaCode: string; coaName: string; category: string; amount: number; count: number }
    >();

    const subset = filteredTransactions.filter((t) => t.type === breakdownType);
    const total = subset.reduce((s, t) => s + t.amount, 0);

    subset.forEach((t) => {
      const acc = resolvedCoa.getCategoryAccount(t.unit, t.type, t.category, t.coaCode);
      const key = `${acc.code}::${t.category}`;
      const item = map.get(key) || {
        key,
        coaCode: acc.code,
        coaName: acc.name,
        category: t.category,
        amount: 0,
        count: 0,
      };
      item.amount += t.amount;
      item.count += 1;
      map.set(key, item);
    });

    return Array.from(map.values())
      .sort((a, b) => b.amount - a.amount)
      .map((item) => ({
        ...item,
        sharePct: total > 0 ? (item.amount / total) * 100 : 0,
      }));
  }, [filteredTransactions, breakdownType, resolvedCoa]);

  // Budget (RAB) Realization Analysis
  const rabAnalysis = useMemo(() => {
    const relevantBudgets = budgets.filter((b) => unitFilter === 'all' || b.unit === unitFilter);
    const rows = relevantBudgets.map((b) => {
      const realized = filteredTransactions
        .filter(
          (t) =>
            t.type === 'out' &&
            t.unit === b.unit &&
            t.category.toLowerCase() === b.category.toLowerCase() &&
            (!b.period || t.date.startsWith(b.period))
        )
        .reduce((s, t) => s + t.amount, 0);
      const variance = b.allocated - realized;
      const pct = b.allocated > 0 ? (realized / b.allocated) * 100 : 0;
      const status = pct > 100 ? 'Melebihi RAB' : pct >= 85 ? 'Mendekati Batas' : 'Aman';
      const unitInfo = units.find((u) => u.id === b.unit);
      return {
        ...b,
        unitName: unitInfo?.shortName || b.unit,
        realized,
        variance,
        pct,
        status,
      };
    });

    const totalAllocated = rows.reduce((s, r) => s + r.allocated, 0);
    const totalRealized = rows.reduce((s, r) => s + r.realized, 0);
    const overallPct = totalAllocated > 0 ? (totalRealized / totalAllocated) * 100 : 0;
    const overBudgetCount = rows.filter((r) => r.pct > 100).length;

    return {
      rows: rows.sort((a, b) => b.pct - a.pct),
      totalAllocated,
      totalRealized,
      overallPct,
      overBudgetCount,
    };
  }, [budgets, filteredTransactions, unitFilter, units]);

  // Payment method mix & ZISWAF + Top Donors
  const channelAndZiswaf = useMemo(() => {
    const methods: Array<'Tunai' | 'Transfer Bank' | 'QRIS' | 'Kas'> = [
      'Transfer Bank',
      'Tunai',
      'QRIS',
      'Kas',
    ];
    const totalVolume = filteredTransactions.reduce((s, t) => s + t.amount, 0);
    const methodRows = methods
      .map((m) => {
        const subset = filteredTransactions.filter((t) => t.paymentMethod === m);
        const inflow = subset.filter((t) => t.type === 'in').reduce((s, t) => s + t.amount, 0);
        const outflow = subset.filter((t) => t.type === 'out').reduce((s, t) => s + t.amount, 0);
        const volume = inflow + outflow;
        return {
          method: m,
          inflow,
          outflow,
          volume,
          count: subset.length,
          sharePct: totalVolume > 0 ? (volume / totalVolume) * 100 : 0,
        };
      })
      .filter((r) => r.count > 0)
      .sort((a, b) => b.volume - a.volume);

    const filteredZiswaf = ziswafList.filter((z) => {
      if (unitFilter !== 'all' && z.unit !== unitFilter) return false;
      if (dateBounds.start && z.date < dateBounds.start) return false;
      if (dateBounds.end && z.date > dateBounds.end) return false;
      return true;
    });

    const ziswafReceived = filteredZiswaf
      .filter((z) => z.status === 'Diterima')
      .reduce((s, z) => s + z.amount, 0);
    const ziswafDistributed = filteredZiswaf
      .filter((z) => z.status === 'Disalurkan')
      .reduce((s, z) => s + z.amount, 0);
    const ziswafTotal = ziswafReceived + ziswafDistributed;

    const topDonors = donors
      .filter((d) => unitFilter === 'all' || d.unit === unitFilter)
      .slice()
      .sort((a, b) => b.totalDonated - a.totalDonated)
      .slice(0, 5);

    return {
      methodRows,
      ziswafCount: filteredZiswaf.length,
      ziswafReceived,
      ziswafDistributed,
      ziswafTotal,
      topDonors,
    };
  }, [filteredTransactions, ziswafList, donors, unitFilter, dateBounds]);

  // Large transaction / outlier detection
  const outlierTransactions = useMemo(() => {
    if (filteredTransactions.length === 0) return [];
    const amounts = filteredTransactions.map((t) => t.amount);
    const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const variance =
      amounts.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / amounts.length;
    const stdDev = Math.sqrt(variance);
    const threshold = Math.max(mean + stdDev, mean * 1.8);

    const flagged = filteredTransactions
      .map((t) => {
        const acc = resolvedCoa.getCategoryAccount(t.unit, t.type, t.category, t.coaCode);
        const ratio = mean > 0 ? t.amount / mean : 1;
        return {
          trx: t,
          coaCode: acc.code,
          coaName: acc.name,
          unitShort: units.find((u) => u.id === t.unit)?.shortName || t.unit,
          ratioToAvg: ratio,
          isStatisticalOutlier: t.amount >= threshold && filteredTransactions.length >= 3,
        };
      })
      .sort((a, b) => b.trx.amount - a.trx.amount)
      .slice(0, 10);

    return flagged;
  }, [filteredTransactions, resolvedCoa, units]);

  // Deterministic executive insights
  const insights = useMemo(() => {
    const list: Array<{ title: string; detail: string; tone: 'positive' | 'warning' | 'neutral' }> = [];

    if (filteredTransactions.length === 0) return list;

    if (summary.netSurplus >= 0) {
      list.push({
        title: 'Arus Kas Periode Positif',
        detail: `Surplus bersih tercatat ${formatRupiah(summary.netSurplus)} (${formatPct(summary.surplusRatio)} dari total pemasukan).`,
        tone: 'positive',
      });
    } else {
      list.push({
        title: 'Peringatan Defisit Arus Kas',
        detail: `Pengeluaran melampaui pemasukan sebesar ${formatRupiah(Math.abs(summary.netSurplus))}. Perlu evaluasi pos beban terbesar.`,
        tone: 'warning',
      });
    }

    if (monthlySeries.length > 0) {
      const peakIn = monthlySeries.reduce((best, cur) =>
        cur.Pemasukan > best.Pemasukan ? cur : best
      );
      if (peakIn.Pemasukan > 0) {
        list.push({
          title: `Pemasukan Tertinggi di ${peakIn.label}`,
          detail: `Total penerimaan mencapai ${formatRupiah(peakIn.Pemasukan)} dari ${peakIn.count} transaksi tercatat.`,
          tone: 'neutral',
        });
      }
    }

    const deficitUnits = unitPerformance.filter((u) => u.net < 0);
    if (deficitUnits.length > 0 && unitFilter === 'all') {
      list.push({
        title: `${deficitUnits.length} Unit Mengalami Defisit`,
        detail: `${deficitUnits.map((d) => `${d.unit.shortName} (${formatRupiah(d.net)})`).join(', ')} memerlukan perhatian atau subsidi silang.`,
        tone: 'warning',
      });
    }

    if (rabAnalysis.overBudgetCount > 0) {
      list.push({
        title: `${rabAnalysis.overBudgetCount} Pos RAB Melebihi Pagu`,
        detail: `Total serapan anggaran saat ini ${formatPct(rabAnalysis.overallPct)} dari total pagu ${formatRupiah(rabAnalysis.totalAllocated)}.`,
        tone: 'warning',
      });
    }

    const topExpense = filteredTransactions
      .filter((t) => t.type === 'out')
      .reduce<Record<string, number>>((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {});
    const sortedExp = Object.entries(topExpense).sort((a, b) => b[1] - a[1]);
    if (sortedExp.length > 0 && summary.totalOut > 0) {
      const [catName, catVal] = sortedExp[0];
      list.push({
        title: 'Pos Beban Dominan',
        detail: `"${catName}" menyerap ${formatRupiah(catVal)} (${formatPct((catVal / summary.totalOut) * 100)} dari total pengeluaran).`,
        tone: 'neutral',
      });
    }

    return list.slice(0, 5);
  }, [filteredTransactions, summary, monthlySeries, unitPerformance, unitFilter, rabAnalysis]);

  const activeUnitLabel =
    unitFilter === 'all'
      ? 'Konsolidasi Semua Unit'
      : units.find((u) => u.id === unitFilter)?.name || unitFilter;

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    const summarySheet = [
      { Indikator: 'Lembaga', Nilai: settings.name },
      { Indikator: 'Cakupan Unit', Nilai: activeUnitLabel },
      { Indikator: 'Total Pemasukan', Nilai: summary.totalIn },
      { Indikator: 'Total Pengeluaran', Nilai: summary.totalOut },
      { Indikator: 'Surplus / Defisit Bersih', Nilai: summary.netSurplus },
      { Indikator: 'Rasio Surplus (%)', Nilai: Number(summary.surplusRatio.toFixed(2)) },
      { Indikator: 'Rasio Efisiensi Biaya (%)', Nilai: Number(summary.operatingRatio.toFixed(2)) },
      { Indikator: 'Rata-rata Pengeluaran / Bulan', Nilai: Math.round(velocityMetrics.avgMonthlyOut) },
      { Indikator: 'Estimasi Ketahanan Kas (Bulan)', Nilai: Number(velocityMetrics.runwayMonths.toFixed(1)) },
      { Indikator: 'Jumlah Transaksi', Nilai: summary.totalCount },
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summarySheet), 'Ringkasan Rasio');

    const monthlySheet = monthlySeries.map((m) => ({
      Periode: m.ym,
      Pemasukan: m.Pemasukan,
      Pengeluaran: m.Pengeluaran,
      'Surplus/Defisit': m.Surplus,
      'Saldo Kumulatif': m.SaldoKumulatif,
      'Jumlah Transaksi': m.count,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(monthlySheet), 'Tren Bulanan');

    const unitSheet = unitPerformance.map((u) => ({
      Unit: u.unit.name,
      Pemasukan: u.income,
      Pengeluaran: u.expense,
      'Surplus/Defisit': u.net,
      'Kontribusi Pemasukan (%)': Number(u.sharePct.toFixed(2)),
      'Rasio Biaya (%)': Number(u.ratioPct.toFixed(2)),
      Status: u.status,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(unitSheet), 'Kinerja Per Unit');

    const catSheet = categoryBreakdown.map((c) => ({
      'Kode COA': c.coaCode,
      'Nama COA': c.coaName,
      Kategori: c.category,
      Jenis: breakdownType === 'in' ? 'Pemasukan' : 'Pengeluaran',
      Nominal: c.amount,
      'Porsi (%)': Number(c.sharePct.toFixed(2)),
      'Jumlah Transaksi': c.count,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(catSheet), 'Analisa Kategori COA');

    if (rabAnalysis.rows.length > 0) {
      const rabSheet = rabAnalysis.rows.map((r) => ({
        Unit: r.unitName,
        Periode: r.period,
        Kategori: r.category,
        Alokasi: r.allocated,
        Realisasi: r.realized,
        Selisih: r.variance,
        'Serapan (%)': Number(r.pct.toFixed(2)),
        Status: r.status,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rabSheet), 'Realisasi RAB');
    }

    XLSX.writeFile(
      wb,
      `Data_Analisa_Keuangan_${unitFilter}_${new Date().toISOString().split('T')[0]}.xlsx`
    );
  };

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: 'portrait' });
    doc.setFontSize(15);
    doc.setTextColor(6, 78, 59);
    doc.text(settings.name || 'Yayasan Masjid Al Bilad', 14, 16);

    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text(`Laporan Data Analisa Keuangan — ${activeUnitLabel}`, 14, 23);

    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Dicetak: ${new Date().toLocaleDateString('id-ID')} | Jumlah Transaksi: ${summary.totalCount}`,
      14,
      29
    );

    autoTable(doc, {
      startY: 34,
      head: [['Indikator Keuangan', 'Nilai', 'Keterangan']],
      body: [
        ['Total Pemasukan', formatRupiah(summary.totalIn), `${summary.inCount} transaksi masuk`],
        ['Total Pengeluaran', formatRupiah(summary.totalOut), `${summary.outCount} transaksi keluar`],
        ['Surplus / Defisit Bersih', formatRupiah(summary.netSurplus), `Rasio surplus ${formatPct(summary.surplusRatio)}`],
        ['Rasio Efisiensi Operasional', formatPct(summary.operatingRatio), summary.operatingRatio <= 80 ? 'Efisien / Sehat' : summary.operatingRatio <= 100 ? 'Waspada' : 'Defisit'],
        ['Burn Rate Bulanan', formatRupiah(velocityMetrics.avgMonthlyOut), `Ketahanan kas ± ${velocityMetrics.runwayMonths.toFixed(1)} bulan`],
      ],
      theme: 'grid',
      headStyles: { fillColor: [6, 78, 59], textColor: 255, fontSize: 9 },
      styles: { fontSize: 8.5 },
    });

    const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 82;

    autoTable(doc, {
      startY: afterSummaryY + 8,
      head: [['Unit Lembaga', 'Pemasukan', 'Pengeluaran', 'Surplus/Defisit', 'Rasio Biaya', 'Status']],
      body: unitPerformance.map((u) => [
        u.unit.name,
        formatRupiah(u.income),
        formatRupiah(u.expense),
        formatRupiah(u.net),
        formatPct(u.ratioPct),
        u.status,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [15, 118, 110], textColor: 255, fontSize: 8.5 },
      styles: { fontSize: 8 },
    });

    doc.save(`Analisa_Keuangan_${unitFilter}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const resetFilters = () => {
    setUnitFilter('all');
    setPeriodPreset('all');
    setCustomStart('');
    setCustomEnd('');
  };

  const healthLabel =
    summary.totalIn === 0 && summary.totalOut === 0
      ? 'Belum Ada Data'
      : summary.operatingRatio <= 80
        ? 'Sehat'
        : summary.operatingRatio <= 100
          ? 'Waspada'
          : 'Defisit';

  const healthTextColor =
    healthLabel === 'Sehat'
      ? 'text-emerald-700 dark:text-emerald-400'
      : healthLabel === 'Waspada'
        ? 'text-amber-600 dark:text-amber-400'
        : healthLabel === 'Defisit'
          ? 'text-rose-600 dark:text-rose-400'
          : 'text-slate-500 dark:text-slate-400';

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Actions */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-serif">
            Data Analisa Keuangan
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {activeUnitLabel} · {summary.totalCount} transaksi teranalisis · {velocityMetrics.activeMonths} bulan aktif
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={filteredTransactions.length === 0}
            className="bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 disabled:opacity-50 text-emerald-800 dark:text-emerald-300 font-semibold px-4 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 transition flex items-center space-x-2 text-sm cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Ekspor Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={filteredTransactions.length === 0}
            className="bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-xl transition flex items-center space-x-2 text-sm cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Unduh PDF</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value as UnitType | 'all')}
            aria-label="Filter Unit Lembaga"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <option value="all">Semua Unit (Konsolidasi)</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: '3m', label: '3 Bulan' },
                { id: '6m', label: '6 Bulan' },
                { id: '12m', label: '12 Bulan' },
                { id: 'custom', label: 'Kustom' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriodPreset(item.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                  periodPreset === item.id
                    ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {periodPreset === 'custom' && (
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <Calendar className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100"
              />
              <span>–</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100"
              />
            </div>
          )}

          {(unitFilter !== 'all' || periodPreset !== 'all') && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filteredTransactions.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">
            Belum Ada Data Transaksi untuk Dianalisa
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {transactions.length === 0
              ? 'Catat pemasukan atau pengeluaran pertama, atau impor rekening koran untuk melihat tren arus kas bulanan, rasio kesehatan keuangan, perbandingan unit, dan deteksi anomali.'
              : 'Tidak ada transaksi yang cocok dengan filter unit atau rentang tanggal yang dipilih.'}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            {transactions.length > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm cursor-pointer"
              >
                Reset Filter
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAddModal}
              className="bg-emerald-700 hover:bg-emerald-600 text-white font-semibold px-5 py-2.5 rounded-xl text-sm flex items-center space-x-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Catat Transaksi</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* 4-Column Financial Health KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Surplus / Defisit */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Surplus / Defisit Bersih</span>
                <span className="font-mono tabular-nums">Rasio {formatPct(summary.surplusRatio)}</span>
              </div>
              <p
                className={`text-2xl font-bold font-mono tabular-nums ${
                  summary.netSurplus >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {summary.netSurplus >= 0 ? '+' : ''}
                {formatRupiah(summary.netSurplus)}
              </p>
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 font-mono tabular-nums">
                <span>Masuk: {formatShortRupiah(summary.totalIn)}</span>
                <span>Keluar: {formatShortRupiah(summary.totalOut)}</span>
              </div>
            </div>

            {/* KPI 2: Operating Efficiency Ratio */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Rasio Biaya / Pemasukan</span>
                <span className={`font-semibold ${healthTextColor}`}>{healthLabel}</span>
              </div>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatPct(summary.operatingRatio)}
              </p>
              <div className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span>Target sehat ≤ 80%</span>
                {velocityMetrics.momOutGrowth !== null && (
                  <span
                    className={`font-mono tabular-nums inline-flex items-center ${
                      velocityMetrics.momOutGrowth <= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {velocityMetrics.momOutGrowth > 0 ? (
                      <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
                    )}
                    {Math.abs(velocityMetrics.momOutGrowth).toFixed(1)}% MoM
                  </span>
                )}
              </div>
            </div>

            {/* KPI 3: Monthly Burn Rate & Runway */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Rata-rata Pengeluaran / Bln</span>
                <span className="font-mono tabular-nums">{velocityMetrics.activeMonths} bln</span>
              </div>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatRupiah(velocityMetrics.avgMonthlyOut)}
              </p>
              <div className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span>Ketahanan Kas</span>
                <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                  {velocityMetrics.runwayMonths > 0
                    ? `± ${velocityMetrics.runwayMonths.toFixed(1)} bulan`
                    : '0 bulan'}
                </span>
              </div>
            </div>

            {/* KPI 4: RAB Realization or Avg Transaction */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{rabAnalysis.rows.length > 0 ? 'Serapan Anggaran (RAB)' : 'Rata-rata Nilai Transaksi'}</span>
                {velocityMetrics.momInGrowth !== null && (
                  <span
                    className={`font-mono tabular-nums inline-flex items-center ${
                      velocityMetrics.momInGrowth >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {velocityMetrics.momInGrowth >= 0 ? (
                      <TrendingUp className="w-3.5 h-3.5 mr-0.5" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5 mr-0.5" />
                    )}
                    {Math.abs(velocityMetrics.momInGrowth).toFixed(1)}%
                  </span>
                )}
              </div>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {rabAnalysis.rows.length > 0
                  ? formatPct(rabAnalysis.overallPct)
                  : formatRupiah(summary.avgTrx)}
              </p>
              <div className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between font-mono tabular-nums">
                {rabAnalysis.rows.length > 0 ? (
                  <>
                    <span>{rabAnalysis.rows.length} pos RAB</span>
                    <span>{rabAnalysis.overBudgetCount} melebihi pagu</span>
                  </>
                ) : (
                  <>
                    <span>{summary.inCount} masuk</span>
                    <span>{summary.outCount} keluar</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Section 1: Monthly Cashflow Trend + Automated Findings */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white font-serif">
                    Tren Arus Kas & Saldo Kumulatif
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Perbandingan bulanan pemasukan, pengeluaran, dan akumulasi kas bersih
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
                  <button
                    type="button"
                    onClick={() => setChartMode('cashflow')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer whitespace-nowrap ${
                      chartMode === 'cashflow'
                        ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Arus Kas
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode('net')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer whitespace-nowrap ${
                      chartMode === 'net'
                        ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Surplus Bersih
                  </button>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {chartMode === 'cashflow' ? (
                    <ComposedChart data={monthlySeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis
                        tickFormatter={formatShortRupiah}
                        tick={{ fill: '#64748b', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        width={60}
                      />
                      <Tooltip
                        formatter={(value) => formatRupiah(Number(value || 0))}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                      <Bar dataKey="Pemasukan" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={36} />
                      <Bar dataKey="Pengeluaran" fill="#e11d48" radius={[6, 6, 0, 0]} maxBarSize={36} />
                      <Line
                        type="monotone"
                        dataKey="SaldoKumulatif"
                        name="Saldo Kumulatif"
                        stroke="#d97706"
                        strokeWidth={2.5}
                        dot={{ r: 3.5 }}
                      />
                    </ComposedChart>
                  ) : (
                    <AreaChart data={monthlySeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis
                        tickFormatter={formatShortRupiah}
                        tick={{ fill: '#64748b', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        width={60}
                      />
                      <Tooltip
                        formatter={(value) => formatRupiah(Number(value || 0))}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="Surplus"
                        name="Surplus / Defisit Bulanan"
                        stroke="#059669"
                        fill="#059669"
                        fillOpacity={0.18}
                        strokeWidth={2.5}
                      />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>

            {/* Automated Financial Findings */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col">
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white font-serif">
                  Ringkasan Temuan Data
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Diagnosa otomatis berdasarkan transaksi & RAB periode aktif
                </p>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
                {insights.map((item, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </span>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          item.tone === 'positive'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : item.tone === 'warning'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.tone === 'positive'
                          ? 'Positif'
                          : item.tone === 'warning'
                            ? 'Perhatian'
                            : 'Info'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: Unit Performance Matrix & Category/COA Composition */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Unit Performance Matrix */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white font-serif">
                  Perbandingan Kinerja Unit Lembaga
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Klik baris unit untuk memfokuskan seluruh analisa ke unit tersebut
                </p>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className={TABLE_THEAD_ROW_CLASS}>
                      <th className="py-3 px-4">Unit Lembaga</th>
                      <th className="py-3 px-3 text-right">Pemasukan</th>
                      <th className="py-3 px-3 text-right">Pengeluaran</th>
                      <th className="py-3 px-3 text-right">Surplus / Defisit</th>
                      <th className="py-3 px-3 text-right">Kontribusi</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className={TABLE_TBODY_CLASS}>
                    {unitPerformance.map((row, index) => {
                      const isSelected = unitFilter === row.unit.id;
                      return (
                        <tr
                          key={row.unit.id}
                          onClick={() =>
                            setUnitFilter(isSelected ? 'all' : row.unit.id)
                          }
                          className={
                            isSelected
                              ? 'bg-amber-200/80 dark:bg-emerald-950/40 text-black dark:text-slate-100 divide-x divide-slate-300/80 dark:divide-slate-800/80 cursor-pointer transition'
                              : getAlternatingRowClass(index, 'cursor-pointer')
                          }
                        >
                          <td className="py-3 px-4">
                            <div className="font-semibold text-black dark:text-white">
                              {row.unit.name}
                            </div>
                            <div className="text-xs text-black/80 dark:text-slate-400 font-mono tabular-nums">
                              {row.count} transaksi · Rasio biaya {formatPct(row.ratioPct)}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-black dark:text-emerald-400 whitespace-nowrap">
                            {formatRupiah(row.income)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-black dark:text-rose-400 whitespace-nowrap">
                            {formatRupiah(row.expense)}
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                              row.net >= 0
                                ? 'text-black dark:text-white'
                                : 'text-black dark:text-rose-400'
                            }`}
                          >
                            {row.net >= 0 ? '+' : ''}
                            {formatRupiah(row.net)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-black dark:text-slate-300">
                            {formatPct(row.sharePct)}
                          </td>
                          <td className="py-3 px-4 text-right text-xs font-semibold whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md border ${
                                row.status === 'Surplus'
                                  ? 'bg-white/80 text-black border-black/20 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800'
                                  : row.status === 'Defisit'
                                    ? 'bg-white/80 text-black border-black/20 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800'
                                    : 'bg-white/70 text-black border-black/15 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Category & COA Breakdown */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white font-serif">
                    Komposisi Pos & Akun COA
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Konsentrasi pos terbesar periode terpilih
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setBreakdownType('out')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                      breakdownType === 'out'
                        ? 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Pengeluaran
                  </button>
                  <button
                    type="button"
                    onClick={() => setBreakdownType('in')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                      breakdownType === 'in'
                        ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Pemasukan
                  </button>
                </div>
              </div>

              {categoryBreakdown.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 py-10">
                  Tidak ada data {breakdownType === 'in' ? 'pemasukan' : 'pengeluaran'} pada periode ini.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryBreakdown.slice(0, 6)}
                          dataKey="amount"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={44}
                          outerRadius={72}
                          paddingAngle={2}
                        >
                          {categoryBreakdown.slice(0, 6).map((entry, i) => (
                            <Cell key={entry.key} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value) => formatRupiah(Number(value || 0))}
                          contentStyle={{
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '12px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
                    {categoryBreakdown.slice(0, 6).map((item, idx) => (
                      <div key={item.key} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {item.category}
                          </div>
                          <div className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            COA {item.coaCode} · {item.count} trx
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {formatRupiah(item.amount)}
                          </div>
                          <div
                            className="font-medium"
                            style={{ color: CHART_PALETTE[idx % CHART_PALETTE.length] }}
                          >
                            {formatPct(item.sharePct)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Deep-Dive Segmented Analysis (RAB Variance | Payment & ZISWAF | Outliers) */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white font-serif">
                  Analisa Lanjutan & Pengendalian
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Evaluasi deviasi anggaran RAB, kanal pembayaran, ZISWAF, dan audit transaksi bernilai besar
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setDetailTab('rab')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer whitespace-nowrap ${
                    detailTab === 'rab'
                      ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Realisasi RAB ({rabAnalysis.rows.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab('channels')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer whitespace-nowrap ${
                    detailTab === 'channels'
                      ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Kanal Bayar & ZISWAF
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab('outliers')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer whitespace-nowrap ${
                    detailTab === 'outliers'
                      ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Transaksi Terbesar / Anomali
                </button>
              </div>
            </div>

            {detailTab === 'rab' && (
              <>
                {rabAnalysis.rows.length === 0 ? (
                  <div className="py-8 text-center space-y-3">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Belum ada alokasi Anggaran (RAB) yang tercatat untuk unit yang dipilih.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('budget')}
                      className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Kelola Anggaran (RAB)
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className={TABLE_THEAD_ROW_CLASS}>
                          <th className="py-3 px-4">Pos Anggaran</th>
                          <th className="py-3 px-3">Unit / Periode</th>
                          <th className="py-3 px-3 text-right">Pagu RAB</th>
                          <th className="py-3 px-3 text-right">Realisasi</th>
                          <th className="py-3 px-3 text-right">Selisih</th>
                          <th className="py-3 px-3 text-right">Serapan</th>
                          <th className="py-3 px-4 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className={TABLE_TBODY_CLASS}>
                        {rabAnalysis.rows.map((r, index) => (
                          <tr key={r.id} className={getAlternatingRowClass(index)}>
                            <td className="py-3 px-4 font-semibold text-black dark:text-white">
                              {r.category}
                            </td>
                            <td className="py-3 px-3 text-xs text-black/85 dark:text-slate-400">
                              {r.unitName} · <span className="font-mono">{r.period}</span>
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-black dark:text-slate-300 whitespace-nowrap">
                              {formatRupiah(r.allocated)}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-black dark:text-white whitespace-nowrap">
                              {formatRupiah(r.realized)}
                            </td>
                            <td
                              className={`py-3 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                                r.variance >= 0
                                  ? 'text-black dark:text-emerald-400'
                                  : 'text-black dark:text-rose-400'
                              }`}
                            >
                              {r.variance >= 0 ? '+' : ''}
                              {formatRupiah(r.variance)}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-black dark:text-slate-100">
                              {formatPct(r.pct)}
                            </td>
                            <td className="py-3 px-4 text-right text-xs font-semibold whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-md border ${
                                  r.status === 'Melebihi RAB'
                                    ? 'bg-white/80 text-black border-black/20 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800'
                                    : r.status === 'Mendekati Batas'
                                      ? 'bg-white/80 text-black border-black/20 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800'
                                      : 'bg-white/80 text-black border-black/20 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800'
                                }`}
                              >
                                {r.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {detailTab === 'channels' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Payment Channels */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Distribusi Kanal Pembayaran
                  </h4>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {channelAndZiswaf.methodRows.map((m) => (
                      <div key={m.method} className="py-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {m.method} · <span className="text-slate-500 font-normal">{m.count} transaksi</span>
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                            {formatRupiah(m.volume)} ({formatPct(m.sharePct)})
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 rounded-full"
                            style={{ width: `${Math.min(100, m.sharePct)}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          <span>Masuk: {formatRupiah(m.inflow)}</span>
                          <span>Keluar: {formatRupiah(m.outflow)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ZISWAF & Top Donors */}
                <div className="space-y-5">
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Ringkasan ZISWAF Periode
                    </h4>
                    <div className="grid grid-cols-2 gap-4 pt-1">
                      <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5">
                        <div className="text-xs text-slate-500 dark:text-slate-400">Diterima</div>
                        <div className="text-base font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatRupiah(channelAndZiswaf.ziswafReceived)}
                        </div>
                      </div>
                      <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5">
                        <div className="text-xs text-slate-500 dark:text-slate-400">Disalurkan</div>
                        <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                          {formatRupiah(channelAndZiswaf.ziswafDistributed)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Donatur Teratas
                    </h4>
                    {channelAndZiswaf.topDonors.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Belum ada profil donatur tercatat untuk unit ini.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {channelAndZiswaf.topDonors.map((d) => (
                          <div key={d.id} className="py-2 flex items-center justify-between text-xs">
                            <div>
                              <span className="font-semibold text-slate-800 dark:text-slate-100">
                                {d.name}
                              </span>
                              <span className="text-slate-400 mx-1.5">·</span>
                              <span className="text-slate-500 dark:text-slate-400">
                                {units.find((u) => u.id === d.unit)?.shortName || d.unit}
                              </span>
                            </div>
                            <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                              {formatRupiah(d.totalDonated)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {detailTab === 'outliers' && (
              <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className={TABLE_THEAD_ROW_CLASS}>
                      <th className="py-3 px-4">Tanggal</th>
                      <th className="py-3 px-3">Unit & COA</th>
                      <th className="py-3 px-3">Kategori & Uraian</th>
                      <th className="py-3 px-3 text-right">Nominal</th>
                      <th className="py-3 px-4 text-right">Rasio vs Rata-rata</th>
                    </tr>
                  </thead>
                  <tbody className={TABLE_TBODY_CLASS}>
                    {outlierTransactions.map((row, index) => (
                      <tr key={row.trx.id} className={getAlternatingRowClass(index)}>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs font-medium text-black dark:text-slate-300 whitespace-nowrap">
                          {row.trx.date}
                        </td>
                        <td className="py-3 px-3 text-xs whitespace-nowrap">
                          <span className="font-semibold text-black dark:text-slate-100">
                            {row.unitShort}
                          </span>
                          <span className="text-black/60 dark:text-slate-400 mx-1">·</span>
                          <span className="font-mono text-black/85 dark:text-slate-400">
                            {row.coaCode}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-black dark:text-white text-xs">
                            {row.trx.category}
                          </div>
                          <div className="text-xs text-black/80 dark:text-slate-400 truncate max-w-sm">
                            {row.trx.description}
                          </div>
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                            row.trx.type === 'in'
                              ? 'text-black dark:text-emerald-400'
                              : 'text-black dark:text-rose-400'
                          }`}
                        >
                          {row.trx.type === 'in' ? '+' : '-'}
                          {formatRupiah(row.trx.amount)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                          <span
                            className={
                              row.isStatisticalOutlier
                                ? 'inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80 text-black border border-black/20 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800 font-semibold'
                                : 'text-black dark:text-slate-400'
                            }
                          >
                            {row.isStatisticalOutlier && <AlertTriangle className="w-3.5 h-3.5" />}
                            {row.ratioToAvg.toFixed(1)}× rata-rata
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
