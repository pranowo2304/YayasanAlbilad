import React, { useState, useMemo, useEffect } from 'react';
import {
  Transaction,
  JournalAdjustment,
  InterUnitLoan,
  UnitType,
  FoundationSettings,
  CoaAccount,
  CoaCategoryGroup,
  CoaNormalBalance,
} from '../types';
import { UNITS_DATA } from '../data/seedData';
import { resolveChartOfAccounts } from '../data/coaData';
import { generateInterUnitLoanPostings } from '../utils/interUnitLoanPostings';
import {
  BookOpen,
  FileSpreadsheet,
  Printer,
  Search,
  Calendar,
  X,
  Scale,
  ListTree,
  CheckCircle2,
  Receipt,
  ArrowUpDown,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  TABLE_TFOOT_ROW_CLASS,
  TABLE_EMPTY_ROW_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';

interface GeneralLedgerViewProps {
  transactions: Transaction[];
  adjustments?: JournalAdjustment[];
  interUnitLoans?: InterUnitLoan[];
  coaAccounts: CoaAccount[];
  selectedUnitFilter: UnitType | 'all';
  settings: FoundationSettings;
  onSelectTransaction: (trx: Transaction) => void;
  onOpenAdjustments?: () => void;
  onOpenInterUnitLoans?: () => void;
  initialAccountCode?: string;
}

interface JournalPosting {
  id: string;
  transaction?: Transaction;
  unit: UnitType;
  isAdjustment?: boolean;
  adjustmentCategory?: string;
  isInterUnitLoan?: boolean;
  isLoanRepayment?: boolean;
  date: string;
  ref: string;
  accountCode: string;
  accountName: string;
  contraAccountCode: string;
  contraAccountName: string;
  description: string;
  debit: number;
  credit: number;
}

interface LedgerRow extends JournalPosting {
  runningBalance: number;
}

export const GeneralLedgerView: React.FC<GeneralLedgerViewProps> = ({
  transactions,
  adjustments = [],
  interUnitLoans = [],
  coaAccounts,
  selectedUnitFilter,
  settings,
  onSelectTransaction,
  onOpenAdjustments,
  onOpenInterUnitLoans,
  initialAccountCode,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'ledger' | 'journal' | 'trial-balance'>('ledger');
  const [unitFilter, setUnitFilter] = useState<UnitType | 'all'>(selectedUnitFilter);
  const [groupFilter, setGroupFilter] = useState<'all' | CoaCategoryGroup>('all');
  const [selectedAccountCode, setSelectedAccountCode] = useState<string>(initialAccountCode || '1-111');
  const [accountSearch, setAccountSearch] = useState('');
  const [entrySearch, setEntrySearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [onlyActiveAccounts, setOnlyActiveAccounts] = useState<boolean>(false);

  useEffect(() => {
    setUnitFilter(selectedUnitFilter);
  }, [selectedUnitFilter]);

  useEffect(() => {
    if (initialAccountCode) {
      setSelectedAccountCode(initialAccountCode);
      setActiveSubTab('ledger');
    }
  }, [initialAccountCode]);

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const formatBalanceLabel = (balance: number, normalBalance: CoaNormalBalance) => {
    if (balance === 0) return formatRupiah(0);
    const isNormal = balance >= 0;
    const side = isNormal
      ? normalBalance === 'debit'
        ? 'D'
        : 'K'
      : normalBalance === 'debit'
      ? 'K'
      : 'D';
    return `${formatRupiah(Math.abs(balance))} (${side})`;
  };

  // Build COA & double-entry postings scoped by selected unit
  const { accounts, allPostings } = useMemo(() => {
    const unitScopedTrx =
      unitFilter === 'all' ? transactions : transactions.filter((t) => t.unit === unitFilter);

    const { accounts: coa, getCashAccount, getCategoryAccount } = resolveChartOfAccounts(
      coaAccounts,
      transactions
    );

    const coaByCode = new Map<string, CoaAccount>();
    coa.forEach((a) => coaByCode.set(a.code, a));

    // Sort chronologically ascending for accurate running balance calculation
    const sortedTrx = [...unitScopedTrx].sort((a, b) => {
      const dateDiff = a.date.localeCompare(b.date);
      if (dateDiff !== 0) return dateDiff;
      return a.id.localeCompare(b.id);
    });

    const postings: JournalPosting[] = [];

    sortedTrx.forEach((trx) => {
      const cashAcc = getCashAccount(trx.unit, trx.paymentMethod, trx.cashCoaCode);
      const catAcc = getCategoryAccount(trx.unit, trx.type, trx.category, trx.coaCode);
      const ref = trx.receiptNumber || trx.id;
      const baseDesc = `${trx.description} (${trx.donorOrRecipient})`;

      if (trx.type === 'in') {
        // Debit Kas/Bank, Kredit Pendapatan
        postings.push({
          id: `${trx.id}-D`,
          transaction: trx,
          unit: trx.unit,
          date: trx.date,
          ref,
          accountCode: cashAcc.code,
          accountName: cashAcc.name,
          contraAccountCode: catAcc.code,
          contraAccountName: catAcc.name,
          description: baseDesc,
          debit: trx.amount,
          credit: 0,
        });
        postings.push({
          id: `${trx.id}-K`,
          transaction: trx,
          unit: trx.unit,
          date: trx.date,
          ref,
          accountCode: catAcc.code,
          accountName: catAcc.name,
          contraAccountCode: cashAcc.code,
          contraAccountName: cashAcc.name,
          description: baseDesc,
          debit: 0,
          credit: trx.amount,
        });
      } else {
        // Debit Beban, Kredit Kas/Bank
        postings.push({
          id: `${trx.id}-D`,
          transaction: trx,
          unit: trx.unit,
          date: trx.date,
          ref,
          accountCode: catAcc.code,
          accountName: catAcc.name,
          contraAccountCode: cashAcc.code,
          contraAccountName: cashAcc.name,
          description: baseDesc,
          debit: trx.amount,
          credit: 0,
        });
        postings.push({
          id: `${trx.id}-K`,
          transaction: trx,
          unit: trx.unit,
          date: trx.date,
          ref,
          accountCode: cashAcc.code,
          accountName: cashAcc.name,
          contraAccountCode: catAcc.code,
          contraAccountName: catAcc.name,
          description: baseDesc,
          debit: 0,
          credit: trx.amount,
        });
      }
    });

    // Merge Posted Adjusting Journal Entries (Adjustment)
    const postedAdjustments = adjustments
      .filter((a) => a.status === 'Posted' && (unitFilter === 'all' || a.unit === unitFilter))
      .sort((a, b) => {
        const d = a.date.localeCompare(b.date);
        return d !== 0 ? d : a.journalNumber.localeCompare(b.journalNumber);
      });

    postedAdjustments.forEach((adj) => {
      // Ensure Debit lines precede Credit lines for clean Jurnal Umum formatting
      const orderedLines = [...adj.lines].sort((a, b) => (b.debit > 0 ? 1 : 0) - (a.debit > 0 ? 1 : 0));
      orderedLines.forEach((line, idx) => {
        const acc = coaByCode.get(line.accountCode);
        const oppositeLine = orderedLines.find((other) =>
          line.debit > 0 ? other.credit > 0 : other.debit > 0
        );
        postings.push({
          id: `${adj.id}-L${idx}`,
          unit: adj.unit,
          isAdjustment: true,
          adjustmentCategory: adj.category,
          date: adj.date,
          ref: adj.journalNumber,
          accountCode: line.accountCode,
          accountName: acc?.name || line.accountName,
          contraAccountCode: oppositeLine?.accountCode || 'ADJ',
          contraAccountName: oppositeLine?.accountName || 'Jurnal Penyesuaian',
          description: line.memo ? `[ADJ] ${adj.description} — ${line.memo}` : `[ADJ] ${adj.description}`,
          debit: Number(line.debit) || 0,
          credit: Number(line.credit) || 0,
        });
      });
    });

    // Merge Inter-Unit Loans & Repayments double-entry postings
    const loanLegs = generateInterUnitLoanPostings(interUnitLoans, coaByCode);
    loanLegs
      .filter((leg) => unitFilter === 'all' || leg.unit === unitFilter)
      .forEach((leg) => {
        postings.push({
          id: leg.id,
          unit: leg.unit,
          isInterUnitLoan: true,
          isLoanRepayment: leg.isRepayment,
          date: leg.date,
          ref: leg.ref,
          accountCode: leg.accountCode,
          accountName: leg.accountName,
          contraAccountCode: leg.contraAccountCode,
          contraAccountName: leg.contraAccountName,
          description: leg.description,
          debit: leg.debit,
          credit: leg.credit,
        });
      });

    // Maintain chronological order across cash entries, adjustments, and inter-unit loans
    postings.sort((a, b) => {
      const dateDiff = a.date.localeCompare(b.date);
      if (dateDiff !== 0) return dateDiff;
      return a.ref.localeCompare(b.ref);
    });

    return { accounts: coa, allPostings: postings };
  }, [coaAccounts, transactions, adjustments, interUnitLoans, unitFilter]);

  // Compute per-account summary (Opening, Period Debit/Credit, Ending Balance, Entry Count)
  const accountSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        account: CoaAccount;
        openingBalance: number;
        periodDebit: number;
        periodCredit: number;
        endingBalance: number;
        entryCount: number;
        rows: LedgerRow[];
      }
    >();

    accounts.forEach((acc) => {
      map.set(acc.code, {
        account: acc,
        openingBalance: acc.openingBalance || 0,
        periodDebit: 0,
        periodCredit: 0,
        endingBalance: acc.openingBalance || 0,
        entryCount: 0,
        rows: [],
      });
    });

    allPostings.forEach((post) => {
      const bucket = map.get(post.accountCode);
      if (!bucket) return;

      const delta =
        bucket.account.normalBalance === 'debit'
          ? post.debit - post.credit
          : post.credit - post.debit;

      if (startDate && post.date < startDate) {
        bucket.openingBalance += delta;
        return;
      }
      if (endDate && post.date > endDate) {
        return;
      }

      bucket.periodDebit += post.debit;
      bucket.periodCredit += post.credit;
      bucket.entryCount += 1;
      bucket.rows.push({ ...post, runningBalance: 0 });
    });

    map.forEach((bucket) => {
      let running = bucket.openingBalance;
      bucket.rows = bucket.rows.map((row) => {
        const delta =
          bucket.account.normalBalance === 'debit'
            ? row.debit - row.credit
            : row.credit - row.debit;
        running += delta;
        return { ...row, runningBalance: running };
      });
      bucket.endingBalance = running;
    });

    return map;
  }, [accounts, allPostings, startDate, endDate]);

  // Filtered accounts list for sidebar & trial balance
  const visibleAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      if (unitFilter !== 'all' && acc.unit && acc.unit !== unitFilter) return false;
      if (groupFilter !== 'all' && acc.group !== groupFilter) return false;
      const summary = accountSummaries.get(acc.code);
      if (onlyActiveAccounts && summary && summary.entryCount === 0 && summary.openingBalance === 0) {
        return false;
      }
      if (accountSearch) {
        const q = accountSearch.toLowerCase();
        return acc.code.toLowerCase().includes(q) || acc.name.toLowerCase().includes(q);
      }
      return true;
    });
  }, [accounts, unitFilter, groupFilter, onlyActiveAccounts, accountSearch, accountSummaries]);

  // Ensure selectedAccountCode stays valid
  const activeAccountSummary =
    accountSummaries.get(selectedAccountCode) ||
    (visibleAccounts.length > 0 ? accountSummaries.get(visibleAccounts[0].code) : undefined);

  const filteredLedgerRows = useMemo(() => {
    if (!activeAccountSummary) return [];
    if (!entrySearch) return activeAccountSummary.rows;
    const q = entrySearch.toLowerCase();
    return activeAccountSummary.rows.filter(
      (r) =>
        r.description.toLowerCase().includes(q) ||
        r.ref.toLowerCase().includes(q) ||
        r.contraAccountName.toLowerCase().includes(q) ||
        r.contraAccountCode.toLowerCase().includes(q)
    );
  }, [activeAccountSummary, entrySearch]);

  // Period-filtered Journal postings
  const periodJournalPostings = useMemo(() => {
    return allPostings.filter((p) => {
      if (startDate && p.date < startDate) return false;
      if (endDate && p.date > endDate) return false;
      if (entrySearch) {
        const q = entrySearch.toLowerCase();
        return (
          p.description.toLowerCase().includes(q) ||
          p.ref.toLowerCase().includes(q) ||
          p.accountName.toLowerCase().includes(q) ||
          p.accountCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allPostings, startDate, endDate, entrySearch]);

  // Trial Balance calculations (only accounts with movement or non-zero balance, or all filtered)
  const trialBalanceRows = useMemo(() => {
    return visibleAccounts
      .map((acc) => {
        const s = accountSummaries.get(acc.code)!;
        const end = s.endingBalance;
        let debitEnding = 0;
        let creditEnding = 0;
        if (acc.normalBalance === 'debit') {
          if (end >= 0) debitEnding = end;
          else creditEnding = Math.abs(end);
        } else {
          if (end >= 0) creditEnding = end;
          else debitEnding = Math.abs(end);
        }
        return {
          ...s,
          debitEnding,
          creditEnding,
        };
      })
      .filter((r) => r.entryCount > 0 || r.openingBalance !== 0);
  }, [visibleAccounts, accountSummaries]);

  const totals = useMemo(() => {
    const journalDebit = periodJournalPostings.reduce((s, p) => s + p.debit, 0);
    const journalCredit = periodJournalPostings.reduce((s, p) => s + p.credit, 0);
    const tbDebit = trialBalanceRows.reduce((s, r) => s + r.debitEnding, 0);
    const tbCredit = trialBalanceRows.reduce((s, r) => s + r.creditEnding, 0);
    const totalCash = accounts
      .filter(
        (acc) =>
          acc.consolidationCode === '1-100' &&
          (unitFilter === 'all' || acc.unit === unitFilter)
      )
      .reduce((sum, acc) => sum + (accountSummaries.get(acc.code)?.endingBalance || 0), 0);
    return {
      journalDebit,
      journalCredit,
      tbDebit,
      tbCredit,
      isBalanced: tbDebit === tbCredit,
      totalCash,
      activeAccountCount: trialBalanceRows.length,
    };
  }, [accounts, unitFilter, periodJournalPostings, trialBalanceRows, accountSummaries]);

  const handleResetFilters = () => {
    setUnitFilter('all');
    setGroupFilter('all');
    setAccountSearch('');
    setEntrySearch('');
    setStartDate('');
    setEndDate('');
    setOnlyActiveAccounts(false);
  };

  // Multi-sheet Excel export
  const exportExcel = () => {
    const workbook = XLSX.utils.book_new();

    // Sheet 1: Buku Besar Akun Terpilih
    if (activeAccountSummary) {
      const acc = activeAccountSummary.account;
      const ledgerData = [
        {
          Tanggal: startDate || '-',
          'No. Bukti': 'SALDO AWAL',
          'Akun Lawan': '-',
          Uraian: `Saldo Awal ${acc.code} - ${acc.name}`,
          Debit: 0,
          Kredit: 0,
          Saldo: activeAccountSummary.openingBalance,
        },
        ...activeAccountSummary.rows.map((r) => ({
          Tanggal: r.date,
          'No. Bukti': r.ref,
          'Akun Lawan': `${r.contraAccountCode} ${r.contraAccountName}`,
          Uraian: r.description,
          Debit: r.debit,
          Kredit: r.credit,
          Saldo: r.runningBalance,
        })),
      ];
      const wsLedger = XLSX.utils.json_to_sheet(ledgerData);
      XLSX.utils.book_append_sheet(workbook, wsLedger, `BB ${acc.code}`);
    }

    // Sheet 2: Jurnal Umum
    const journalData = periodJournalPostings.map((p) => ({
      Tanggal: p.date,
      'No. Bukti': p.ref,
      'Kode Akun': p.accountCode,
      'Nama Akun': p.accountName,
      Unit: UNITS_DATA.find((u) => u.id === p.unit)?.shortName || p.unit,
      Uraian: p.description,
      Debit: p.debit,
      Kredit: p.credit,
    }));
    const wsJournal = XLSX.utils.json_to_sheet(journalData);
    XLSX.utils.book_append_sheet(workbook, wsJournal, 'Jurnal Umum');

    // Sheet 3: Neraca Saldo
    const tbData = trialBalanceRows.map((r) => ({
      'Kode Akun': r.account.code,
      'Nama Akun': r.account.name,
      Klasifikasi: r.account.group.toUpperCase(),
      'Saldo Awal': r.openingBalance,
      'Mutasi Debit': r.periodDebit,
      'Mutasi Kredit': r.periodCredit,
      'Saldo Akhir Debit': r.debitEnding,
      'Saldo Akhir Kredit': r.creditEnding,
    }));
    const wsTB = XLSX.utils.json_to_sheet(tbData);
    XLSX.utils.book_append_sheet(workbook, wsTB, 'Neraca Saldo');

    XLSX.writeFile(
      workbook,
      `Buku_Besar_Al_Bilad_${unitFilter}_${new Date().toISOString().split('T')[0]}.xlsx`
    );
  };

  // Official PDF export
  const exportPDF = () => {
    const doc = new jsPDF();
    const periodLabel =
      startDate || endDate
        ? `Periode: ${startDate || 'Awal'} s/d ${endDate || 'Sekarang'}`
        : 'Periode: Seluruh Transaksi';
    const unitLabel =
      unitFilter === 'all'
        ? 'Semua Unit (Konsolidasi)'
        : UNITS_DATA.find((u) => u.id === unitFilter)?.name || unitFilter;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text((settings.name || 'YAYASAN MASJID AL BILAD').toUpperCase(), 14, 18);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const titleMap = {
      ledger: `BUKU BESAR (GENERAL LEDGER) — ${activeAccountSummary?.account.code || ''} ${activeAccountSummary?.account.name || ''}`,
      journal: 'JURNAL UMUM (DOUBLE-ENTRY JOURNAL)',
      'trial-balance': 'NERACA SALDO (TRIAL BALANCE)',
    };
    doc.text(titleMap[activeSubTab], 14, 24);
    doc.setFontSize(9);
    doc.text(`${periodLabel} | Unit: ${unitLabel} | Dicetak: ${new Date().toLocaleDateString('id-ID')}`, 14, 30);

    if (activeSubTab === 'ledger' && activeAccountSummary) {
      const acc = activeAccountSummary.account;
      const bodyRows = [
        [
          startDate || '-',
          'SALDO AWAL',
          '-',
          'Saldo Awal Periode',
          '-',
          '-',
          formatBalanceLabel(activeAccountSummary.openingBalance, acc.normalBalance),
        ],
        ...filteredLedgerRows.map((r) => [
          r.date,
          r.ref,
          `${r.contraAccountCode} ${r.contraAccountName}`,
          r.description,
          r.debit > 0 ? formatRupiah(r.debit) : '-',
          r.credit > 0 ? formatRupiah(r.credit) : '-',
          formatBalanceLabel(r.runningBalance, acc.normalBalance),
        ]),
        [
          '',
          '',
          '',
          'TOTAL MUTASI & SALDO AKHIR',
          formatRupiah(activeAccountSummary.periodDebit),
          formatRupiah(activeAccountSummary.periodCredit),
          formatBalanceLabel(activeAccountSummary.endingBalance, acc.normalBalance),
        ],
      ];

      autoTable(doc, {
        startY: 36,
        head: [['Tanggal', 'No. Bukti', 'Akun Lawan', 'Uraian', 'Debit', 'Kredit', 'Saldo']],
        body: bodyRows,
        theme: 'striped',
        headStyles: { fillColor: [5, 150, 105] },
        styles: { fontSize: 7.5 },
      });
    } else if (activeSubTab === 'journal') {
      const bodyRows = [
        ...periodJournalPostings.map((p) => [
          p.date,
          p.ref,
          p.accountCode,
          p.credit > 0 ? `   ${p.accountName}` : p.accountName,
          p.description,
          p.debit > 0 ? formatRupiah(p.debit) : '-',
          p.credit > 0 ? formatRupiah(p.credit) : '-',
        ]),
        [
          '',
          '',
          '',
          'TOTAL JURNAL',
          '',
          formatRupiah(totals.journalDebit),
          formatRupiah(totals.journalCredit),
        ],
      ];
      autoTable(doc, {
        startY: 36,
        head: [['Tanggal', 'No. Bukti', 'Kode', 'Akun', 'Uraian', 'Debit', 'Kredit']],
        body: bodyRows,
        theme: 'striped',
        headStyles: { fillColor: [5, 150, 105] },
        styles: { fontSize: 7.5 },
      });
    } else {
      const bodyRows = [
        ...trialBalanceRows.map((r) => [
          r.account.code,
          r.account.name,
          formatRupiah(r.periodDebit),
          formatRupiah(r.periodCredit),
          r.debitEnding > 0 ? formatRupiah(r.debitEnding) : '-',
          r.creditEnding > 0 ? formatRupiah(r.creditEnding) : '-',
        ]),
        [
          '',
          'TOTAL NERACA SALDO',
          formatRupiah(trialBalanceRows.reduce((s, r) => s + r.periodDebit, 0)),
          formatRupiah(trialBalanceRows.reduce((s, r) => s + r.periodCredit, 0)),
          formatRupiah(totals.tbDebit),
          formatRupiah(totals.tbCredit),
        ],
      ];
      autoTable(doc, {
        startY: 36,
        head: [['Kode', 'Nama Akun', 'Mutasi Debit', 'Mutasi Kredit', 'Saldo Debit', 'Saldo Kredit']],
        body: bodyRows,
        theme: 'grid',
        headStyles: { fillColor: [5, 150, 105] },
        styles: { fontSize: 8 },
      });
    }

    doc.save(`Buku_Besar_Al_Bilad_${activeSubTab}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const groupBadgeStyle: Record<CoaCategoryGroup, string> = {
    aset: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
    liabilitas: 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300',
    aset_neto: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300',
    pendapatan: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300',
    beban: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300',
  };

  const groupLabel: Record<CoaCategoryGroup, string> = {
    aset: 'Aset',
    liabilitas: 'Liabilitas',
    aset_neto: 'Aset Neto (ISAK 35)',
    pendapatan: 'Pendapatan',
    beban: 'Beban / Biaya',
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Export Actions */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white font-serif flex items-center space-x-2.5">
            <BookOpen className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>Buku Besar & Jurnal Akuntansi</span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Pembukuan berpasangan (double-entry), rincian mutasi saldo berjalan per akun, dan neraca saldo otomatis
          </p>
        </div>
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <button
            onClick={exportExcel}
            className="flex-1 sm:flex-none bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-semibold px-4 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Ekspor Excel</span>
          </button>
          <button
            onClick={exportPDF}
            className="flex-1 sm:flex-none bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Mutasi Debit</p>
          <p className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-1">
            {formatRupiah(totals.journalDebit)}
          </p>
          <p className="text-xs text-slate-400 mt-1">{periodJournalPostings.length / 2} transaksi terjurnal</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Mutasi Kredit</p>
          <p className="text-xl font-bold font-mono text-slate-800 dark:text-white mt-1">
            {formatRupiah(totals.journalCredit)}
          </p>
          <p className="text-xs text-slate-400 mt-1">{totals.activeAccountCount} akun aktif</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Kas & Bank (1-1xx)</p>
          <p className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-1">
            {formatRupiah(totals.totalCash)}
          </p>
          <p className="text-xs text-slate-400 mt-1">Tunai + Bank + QRIS</p>
        </div>
        <div className="bg-emerald-950 text-white p-5 rounded-2xl shadow-sm border border-emerald-800/60">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">Status Neraca Saldo</p>
            <CheckCircle2 className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-xl font-bold font-serif text-amber-300 mt-1">
            {totals.isBalanced ? 'Seimbang (Balance)' : 'Selisih Terdeteksi'}
          </p>
          <p className="text-xs text-emerald-200/80 font-mono mt-1">
            D/K: {formatRupiah(totals.tbDebit)}
          </p>
        </div>
      </div>

      {/* Sub-tab Switcher & Period Filters */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          {/* Sub-tabs */}
          <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-emerald-950 dark:bg-slate-950 border border-emerald-900/80 dark:border-emerald-800/60 shadow-md shadow-emerald-950/15 overflow-x-auto no-scrollbar max-w-full">
            <button
              type="button"
              onClick={() => setActiveSubTab('ledger')}
              className={`group flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                activeSubTab === 'ledger'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-emerald-950 font-bold shadow-md shadow-amber-500/25 ring-1 ring-amber-300'
                  : 'bg-emerald-900/55 hover:bg-emerald-800/85 text-emerald-50 hover:text-white border border-emerald-800/70 hover:border-amber-400/50 font-semibold'
              }`}
            >
              <BookOpen
                className={`w-4 h-4 shrink-0 ${
                  activeSubTab === 'ledger'
                    ? 'text-emerald-950'
                    : 'text-amber-300 group-hover:text-amber-200'
                }`}
              />
              <span>Buku Besar Per Akun</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('journal')}
              className={`group flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                activeSubTab === 'journal'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-emerald-950 font-bold shadow-md shadow-amber-500/25 ring-1 ring-amber-300'
                  : 'bg-emerald-900/55 hover:bg-emerald-800/85 text-emerald-50 hover:text-white border border-emerald-800/70 hover:border-amber-400/50 font-semibold'
              }`}
            >
              <ListTree
                className={`w-4 h-4 shrink-0 ${
                  activeSubTab === 'journal'
                    ? 'text-emerald-950'
                    : 'text-amber-300 group-hover:text-amber-200'
                }`}
              />
              <span>Jurnal Umum</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('trial-balance')}
              className={`group flex items-center space-x-2 px-4 py-2.5 rounded-xl text-sm transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                activeSubTab === 'trial-balance'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-emerald-950 font-bold shadow-md shadow-amber-500/25 ring-1 ring-amber-300'
                  : 'bg-emerald-900/55 hover:bg-emerald-800/85 text-emerald-50 hover:text-white border border-emerald-800/70 hover:border-amber-400/50 font-semibold'
              }`}
            >
              <Scale
                className={`w-4 h-4 shrink-0 ${
                  activeSubTab === 'trial-balance'
                    ? 'text-emerald-950'
                    : 'text-amber-300 group-hover:text-amber-200'
                }`}
              />
              <span>Neraca Saldo</span>
            </button>
          </div>

          {/* Unit & Group Selectors */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value as UnitType | 'all')}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <option value="all">Semua Unit Lembaga</option>
              <option value="masjid">Masjid Al Bilad</option>
              <option value="tk">TK Islam Al Bilad</option>
              <option value="pesantren">Pesantren Islam Al Bilad</option>
              <option value="yayasan">Yayasan Pusat</option>
            </select>

            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as 'all' | CoaCategoryGroup)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <option value="all">Semua Klasifikasi Akun</option>
              <option value="aset">1 - Aset (Kas, Bank & Tetap)</option>
              <option value="liabilitas">2 - Liabilitas / Kewajiban</option>
              <option value="aset_neto">3 - Aset Neto (ISAK 35)</option>
              <option value="pendapatan">4 - Pendapatan / Penerimaan</option>
              <option value="beban">5 - Beban / Pengeluaran</option>
            </select>
          </div>
        </div>

        {/* Date Range & Search Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Periode:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100"
              />
              <span className="text-xs text-slate-400">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100"
              />
            </div>

            <label className="inline-flex items-center space-x-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyActiveAccounts}
                onChange={(e) => setOnlyActiveAccounts(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Hanya akun bermutasi</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Cari no. bukti atau uraian..."
                value={entrySearch}
                onChange={(e) => setEntrySearch(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            {(startDate || endDate || entrySearch || accountSearch || groupFilter !== 'all' || onlyActiveAccounts) && (
              <button
                onClick={handleResetFilters}
                className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900 flex items-center space-x-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TAB 1: BUKU BESAR PER AKUN */}
      {activeSubTab === 'ledger' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Account Directory Sidebar */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-800 dark:text-white font-serif text-sm">
                  Daftar Akun (COA)
                </h3>
                <span className="text-xs font-mono text-slate-400">{visibleAccounts.length} akun</span>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari kode atau nama akun..."
                  value={accountSearch}
                  onChange={(e) => setAccountSearch(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div className="max-h-[560px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {visibleAccounts.map((acc) => {
                const summary = accountSummaries.get(acc.code)!;
                const isSelected = activeAccountSummary?.account.code === acc.code;
                return (
                  <button
                    key={acc.code}
                    onClick={() => setSelectedAccountCode(acc.code)}
                    className={`w-full text-left px-4 py-3 transition cursor-pointer flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-l-4 border-emerald-600'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 border-l-4 border-transparent'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          {acc.code}
                        </span>
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${groupBadgeStyle[acc.group]}`}>
                          {acc.group}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate mt-1">
                        {acc.name}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {summary.entryCount} mutasi
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                        {formatRupiah(Math.abs(summary.endingBalance))}
                      </p>
                      <p className="text-[10px] text-slate-400 uppercase">
                        {summary.endingBalance === 0
                          ? '-'
                          : summary.endingBalance > 0
                          ? acc.normalBalance
                          : acc.normalBalance === 'debit'
                          ? 'kredit'
                          : 'debit'}
                      </p>
                    </div>
                  </button>
                );
              })}
              {visibleAccounts.length === 0 && (
                <div className="p-8 text-center text-xs text-slate-400">
                  Tidak ada akun yang cocok dengan filter.
                </div>
              )}
            </div>
          </div>

          {/* Account Ledger Table */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
            {activeAccountSummary ? (
              <>
                <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-sm font-black px-2.5 py-0.5 rounded-lg bg-emerald-900 text-amber-300">
                          {activeAccountSummary.account.code}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                            groupBadgeStyle[activeAccountSummary.account.group]
                          }`}
                        >
                          {groupLabel[activeAccountSummary.account.group]}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Saldo Normal: <strong className="uppercase">{activeAccountSummary.account.normalBalance}</strong>
                        </span>
                      </div>
                      <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white font-serif mt-2">
                        {activeAccountSummary.account.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Konsolidasi Yayasan:{' '}
                        <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                          {activeAccountSummary.account.consolidationCode}
                        </span>{' '}
                        — {activeAccountSummary.account.consolidationName}
                      </p>
                    </div>
                    <div className="sm:text-right bg-white dark:bg-slate-900 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Saldo Akhir Akun</p>
                      <p className="text-lg font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {formatBalanceLabel(
                          activeAccountSummary.endingBalance,
                          activeAccountSummary.account.normalBalance
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className={TABLE_THEAD_ROW_CLASS}>
                        <th className="py-3.5 px-4 whitespace-nowrap">Tanggal & Ref</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Uraian & Akun Lawan</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">Debit</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">Kredit</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">Saldo Berjalan</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_TBODY_CLASS}>
                      {/* Opening Balance Row */}
                      <tr className="bg-amber-200/75 dark:bg-amber-950/30 font-bold text-black dark:text-slate-100 divide-x divide-slate-300/80 dark:divide-slate-800/80">
                        <td className="py-3 px-4 font-mono text-xs text-black dark:text-slate-300">
                          {startDate || 'Awal'}
                        </td>
                        <td className="py-3 px-4 text-black dark:text-slate-200">
                          Saldo Awal Periode
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-black/70 dark:text-slate-400">-</td>
                        <td className="py-3 px-4 text-right font-mono text-black/70 dark:text-slate-400">-</td>
                        <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-black dark:text-white">
                          {formatBalanceLabel(
                            activeAccountSummary.openingBalance,
                            activeAccountSummary.account.normalBalance
                          )}
                        </td>
                      </tr>

                      {filteredLedgerRows.map((row, index) => {
                        const unitInfo = UNITS_DATA.find((u) => u.id === row.unit);
                        return (
                          <tr
                            key={row.id}
                            onClick={() => {
                              if (row.transaction) {
                                onSelectTransaction(row.transaction);
                              } else if (row.isInterUnitLoan && onOpenInterUnitLoans) {
                                onOpenInterUnitLoans();
                              } else if (row.isAdjustment && onOpenAdjustments) {
                                onOpenAdjustments();
                              }
                            }}
                            className={getAlternatingRowClass(index, 'cursor-pointer')}
                            title={
                              row.isInterUnitLoan
                                ? 'Entri Pinjaman Antar-Lembaga (Klik untuk buka modul Pinjaman Antar-Unit)'
                                : row.isAdjustment
                                ? 'Entri Jurnal Penyesuaian (Klik untuk buka modul Adjustment)'
                                : 'Klik untuk melihat kwitansi transaksi'
                            }
                          >
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="font-bold text-black dark:text-slate-100 tabular-nums">{row.date}</div>
                              <div className="text-[11px] font-mono font-medium text-black/80 dark:text-slate-400 flex items-center space-x-1">
                                <Receipt className="w-3 h-3" />
                                <span>{row.ref}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-bold text-black dark:text-slate-100">{row.description}</div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                {row.isInterUnitLoan && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-200 dark:bg-teal-900/60 text-black dark:text-teal-300 border border-black/20 dark:border-teal-700">
                                    {row.isLoanRepayment ? 'Pelunasan Pinjaman' : 'Pinjaman Antar-Unit'}
                                  </span>
                                )}
                                {row.isAdjustment && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-200 dark:bg-amber-900/60 text-black dark:text-amber-300 border border-black/20 dark:border-amber-700">
                                    Adjustment{row.adjustmentCategory ? `: ${row.adjustmentCategory}` : ''}
                                  </span>
                                )}
                                <span className="text-[10px] font-mono font-semibold bg-white/80 dark:bg-slate-800 text-black dark:text-slate-300 border border-black/20 dark:border-slate-700 px-1.5 py-0.5 rounded">
                                  Lawan: {row.contraAccountCode} {row.contraAccountName}
                                </span>
                                {unitInfo && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/80 text-black border border-black/20 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700">
                                    {unitInfo.shortName}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-black dark:text-emerald-400 whitespace-nowrap">
                              {row.debit > 0 ? formatRupiah(row.debit) : '-'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-black dark:text-rose-400 whitespace-nowrap">
                              {row.credit > 0 ? formatRupiah(row.credit) : '-'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-black dark:text-white whitespace-nowrap">
                              {formatBalanceLabel(
                                row.runningBalance,
                                activeAccountSummary.account.normalBalance
                              )}
                            </td>
                          </tr>
                        );
                      })}

                      {filteredLedgerRows.length === 0 && (
                        <tr className={TABLE_EMPTY_ROW_CLASS}>
                          <td colSpan={5} className="py-10 text-center font-medium text-xs">
                            Belum ada mutasi transaksi pada akun ini untuk periode yang dipilih.
                          </td>
                        </tr>
                      )}
                    </tbody>
                    <tfoot>
                      <tr className={TABLE_TFOOT_ROW_CLASS}>
                        <td colSpan={2} className="py-3.5 px-4 text-xs uppercase tracking-wider">
                          Total Mutasi & Saldo Akhir
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-amber-300 dark:text-emerald-400">
                          {formatRupiah(activeAccountSummary.periodDebit)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-amber-200 dark:text-rose-400">
                          {formatRupiah(activeAccountSummary.periodCredit)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                          {formatBalanceLabel(
                            activeAccountSummary.endingBalance,
                            activeAccountSummary.account.normalBalance
                          )}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </>
            ) : (
              <div className="p-12 text-center text-slate-400">
                Pilih akun dari Daftar Akun di sebelah kiri untuk melihat rincian Buku Besar.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: JURNAL UMUM */}
      {activeSubTab === 'journal' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white font-serif text-lg">
                Jurnal Umum (Double-Entry)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Setiap transaksi kas otomatis dijurnal berpasangan pada posisi Debit dan Kredit
              </p>
            </div>
            <div className="flex items-center space-x-2 text-xs font-mono">
              <ArrowUpDown className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-slate-500 dark:text-slate-400">{periodJournalPostings.length} baris jurnal</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className={TABLE_THEAD_ROW_CLASS}>
                  <th className="py-3.5 px-4 whitespace-nowrap">Tanggal & No. Bukti</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Kode Akun</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Akun & Uraian</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Debit</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Kredit</th>
                </tr>
              </thead>
              <tbody className={TABLE_TBODY_CLASS}>
                {periodJournalPostings.map((p, index) => {
                  const isCreditLine = p.credit > 0;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => {
                        if (p.transaction) {
                          onSelectTransaction(p.transaction);
                        } else if (p.isInterUnitLoan && onOpenInterUnitLoans) {
                          onOpenInterUnitLoans();
                        } else if (p.isAdjustment && onOpenAdjustments) {
                          onOpenAdjustments();
                        }
                      }}
                      className={getAlternatingRowClass(index, 'cursor-pointer')}
                    >
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {!isCreditLine ? (
                          <>
                            <div className="font-bold text-black dark:text-slate-100 tabular-nums">{p.date}</div>
                            <div className="text-[11px] font-mono font-medium text-black/80 dark:text-slate-400">{p.ref}</div>
                          </>
                        ) : (
                          <span className="text-[11px] text-black/60 dark:text-slate-500 font-mono">↳</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs font-bold text-black dark:text-emerald-400 whitespace-nowrap">
                        {p.accountCode}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className={`font-bold text-black dark:text-slate-100 ${isCreditLine ? 'pl-6' : ''}`}>
                          {p.accountName}
                        </div>
                        {!isCreditLine && (
                          <div className="text-xs font-medium text-black/85 dark:text-slate-400 mt-0.5">{p.description}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-black dark:text-emerald-400 whitespace-nowrap">
                        {p.debit > 0 ? formatRupiah(p.debit) : '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-black dark:text-rose-400 whitespace-nowrap">
                        {p.credit > 0 ? formatRupiah(p.credit) : '-'}
                      </td>
                    </tr>
                  );
                })}
                {periodJournalPostings.length === 0 && (
                  <tr className={TABLE_EMPTY_ROW_CLASS}>
                    <td colSpan={5} className="py-12 text-center font-medium text-sm">
                      Belum ada entri jurnal pada periode ini.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className={TABLE_TFOOT_ROW_CLASS}>
                  <td colSpan={3} className="py-3.5 px-4 text-xs uppercase tracking-wider">
                    Total Jurnal Umum
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-amber-300 dark:text-emerald-400">
                    {formatRupiah(totals.journalDebit)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-amber-200 dark:text-rose-400">
                    {formatRupiah(totals.journalCredit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: NERACA SALDO (TRIAL BALANCE) */}
      {activeSubTab === 'trial-balance' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white font-serif text-lg">
                Neraca Saldo (Trial Balance)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ringkasan saldo akhir seluruh akun Buku Besar — klik baris akun untuk membuka rincian mutasi
              </p>
            </div>
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{totals.isBalanced ? 'Neraca Seimbang' : 'Periksa Selisih'}</span>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className={TABLE_THEAD_ROW_CLASS}>
                  <th className="py-3.5 px-4 whitespace-nowrap">Kode</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Nama Akun</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Klasifikasi</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Mutasi Debit</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Mutasi Kredit</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Saldo Akhir (D)</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Saldo Akhir (K)</th>
                </tr>
              </thead>
              <tbody className={TABLE_TBODY_CLASS}>
                {trialBalanceRows.map((row, index) => (
                  <tr
                    key={row.account.code}
                    onClick={() => {
                      setSelectedAccountCode(row.account.code);
                      setActiveSubTab('ledger');
                    }}
                    className={getAlternatingRowClass(index, 'cursor-pointer')}
                  >
                    <td className="py-3 px-4 font-mono text-xs font-bold text-black dark:text-emerald-400 whitespace-nowrap">
                      {row.account.code}
                    </td>
                    <td className="py-3 px-4 font-bold text-black dark:text-slate-100">
                      {row.account.name}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white/80 text-black border border-black/20 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700">
                        {groupLabel[row.account.group]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium tabular-nums text-black dark:text-slate-300 whitespace-nowrap">
                      {row.periodDebit > 0 ? formatRupiah(row.periodDebit) : '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium tabular-nums text-black dark:text-slate-300 whitespace-nowrap">
                      {row.periodCredit > 0 ? formatRupiah(row.periodCredit) : '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-black dark:text-emerald-400 whitespace-nowrap">
                      {row.debitEnding > 0 ? formatRupiah(row.debitEnding) : '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-black dark:text-white whitespace-nowrap">
                      {row.creditEnding > 0 ? formatRupiah(row.creditEnding) : '-'}
                    </td>
                  </tr>
                ))}
                {trialBalanceRows.length === 0 && (
                  <tr className={TABLE_EMPTY_ROW_CLASS}>
                    <td colSpan={7} className="py-12 text-center font-medium text-sm">
                      Belum ada transaksi untuk membentuk Neraca Saldo.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className={TABLE_TFOOT_ROW_CLASS}>
                  <td colSpan={3} className="py-3.5 px-4 text-xs uppercase tracking-wider">
                    Total Neraca Saldo
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatRupiah(trialBalanceRows.reduce((s, r) => s + r.periodDebit, 0))}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatRupiah(trialBalanceRows.reduce((s, r) => s + r.periodCredit, 0))}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-amber-300 dark:text-emerald-400">
                    {formatRupiah(totals.tbDebit)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatRupiah(totals.tbCredit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
