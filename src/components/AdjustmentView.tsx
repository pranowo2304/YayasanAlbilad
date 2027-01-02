import React, { useMemo, useState, useEffect } from 'react';
import {
  AdjustmentCategory,
  AdjustmentLine,
  ClosedPeriod,
  CoaAccount,
  FixedAsset,
  FoundationSettings,
  JournalAdjustment,
  Transaction,
  UnitInfo,
  UnitType,
} from '../types';
import { UNITS_DATA } from '../data/seedData';
import { resolveChartOfAccounts } from '../data/coaData';
import { calculateAssetValuation } from '../utils/assetDepreciation';
import {
  SlidersHorizontal,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  FileSpreadsheet,
  Printer,
  Search,
  Scale,
  Wallet,
  Calculator,
  Package,
  AlertCircle,
  X,
  Check,
  Clock,
  Sparkles,
  BookOpen,
  Lock,
  Unlock,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  TABLE_WRAPPER_CLASS,
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  TABLE_EMPTY_ROW_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';

interface AdjustmentViewProps {
  adjustments: JournalAdjustment[];
  transactions: Transaction[];
  coaAccounts: CoaAccount[];
  assets: FixedAsset[];
  units?: UnitInfo[];
  selectedUnitFilter: UnitType | 'all';
  settings: FoundationSettings;
  currentUserEmail?: string | null;
  closedPeriods?: ClosedPeriod[];
  isSuperAdmin?: boolean;
  onLockPeriod?: (period: string, notes?: string) => void;
  onUnlockPeriod?: (period: string) => void;
  onSaveAdjustment: (adj: JournalAdjustment) => void;
  onDeleteAdjustment: (id: string) => void;
  onNavigateToLedger?: (accountCode?: string) => void;
}

const CATEGORIES: AdjustmentCategory[] = [
  'Koreksi Kas',
  'Selisih Opname',
  'Depresiasi Aset',
  'Akrual / Beban',
  'Reklasifikasi Akun',
  'Penyesuaian Lainnya',
];

const UNIT_DIGIT: Record<UnitType, string> = {
  yayasan: '0',
  masjid: '1',
  tk: '2',
  pesantren: '3',
};

function getLastDayOfMonth(period: string): string {
  const [yStr, mStr] = period.split('-');
  const y = Number(yStr) || new Date().getFullYear();
  const m = Number(mStr) || new Date().getMonth() + 1;
  const lastDay = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}

function getCurrentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

interface EditableLine {
  accountCode: string;
  debit: string;
  credit: string;
  memo: string;
}

export const AdjustmentView: React.FC<AdjustmentViewProps> = ({
  adjustments,
  transactions,
  coaAccounts,
  assets,
  units = UNITS_DATA,
  selectedUnitFilter,
  settings,
  currentUserEmail,
  closedPeriods = [],
  isSuperAdmin = false,
  onLockPeriod,
  onUnlockPeriod,
  onSaveAdjustment,
  onDeleteAdjustment,
  onNavigateToLedger,
}) => {
  const [unitFilter, setUnitFilter] = useState<UnitType | 'all'>(selectedUnitFilter);
  const [categoryFilter, setCategoryFilter] = useState<'all' | AdjustmentCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Posted' | 'Draft'>('all');
  const [periodFilter, setPeriodFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [lockPeriodInput, setLockPeriodInput] = useState<string>(getCurrentPeriod());
  const [lockNotesInput, setLockNotesInput] = useState<string>('');
  const [lockFeedback, setLockFeedback] = useState<string>('');

  const closedPeriodSet = useMemo(
    () => new Set(closedPeriods.map((cp) => cp.period)),
    [closedPeriods]
  );

  const isPeriodLocked = (periodOrDate: string) =>
    Boolean(periodOrDate && periodOrDate.length >= 7 && closedPeriodSet.has(periodOrDate.slice(0, 7)));

  // Editor state
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formJournalNumber, setFormJournalNumber] = useState<string>('');
  const [formPeriod, setFormPeriod] = useState<string>(getCurrentPeriod());
  const [formDate, setFormDate] = useState<string>(getLastDayOfMonth(getCurrentPeriod()));
  const [formUnit, setFormUnit] = useState<UnitType>(
    selectedUnitFilter === 'all' ? 'masjid' : selectedUnitFilter
  );
  const [formCategory, setFormCategory] = useState<AdjustmentCategory>('Koreksi Kas');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formReference, setFormReference] = useState<string>('');
  const [formLines, setFormLines] = useState<EditableLine[]>([
    { accountCode: '1-111', debit: '', credit: '', memo: '' },
    { accountCode: '4-109', debit: '', credit: '', memo: '' },
  ]);
  const [formError, setFormError] = useState<string>('');

  // Quick helper inputs inside editor
  const [opnameCashCode, setOpnameCashCode] = useState<string>('1-111');
  const [opnamePhysicalInput, setOpnamePhysicalInput] = useState<string>('');
  const [cashCorrCode, setCashCorrCode] = useState<string>('1-111');
  const [cashCorrDirection, setCashCorrDirection] = useState<'increase' | 'decrease'>('decrease');
  const [cashCorrAmount, setCashCorrAmount] = useState<string>('');

  useEffect(() => {
    setUnitFilter(selectedUnitFilter);
    if (selectedUnitFilter !== 'all' && !isEditorOpen) {
      setFormUnit(selectedUnitFilter);
    }
  }, [selectedUnitFilter, isEditorOpen]);

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  const resolvedCoa = useMemo(
    () => resolveChartOfAccounts(coaAccounts, transactions),
    [coaAccounts, transactions]
  );

  const accountsByCode = useMemo(() => {
    const map = new Map<string, CoaAccount>();
    resolvedCoa.accounts.forEach((a) => map.set(a.code, a));
    return map;
  }, [resolvedCoa.accounts]);

  // Helper to get default COA codes per unit
  const getUnitAccountCodes = (u: UnitType) => {
    const d = UNIT_DIGIT[u];
    return {
      cashTunai: `1-1${d}1`,
      cashBank: `1-1${d}2`,
      cashQris: `1-1${d}3`,
      otherIncome: `4-${d}09`,
      otherExpense: `5-${d}09`,
      deprExpense: `5-${d}08`,
      accumDepr: `1-29${d}`,
    };
  };

  // Live book balance for each COA account (transactions + posted adjustments excluding the one being edited)
  const bookBalanceByCode = useMemo(() => {
    const bal = new Map<string, number>();
    resolvedCoa.accounts.forEach((acc) => {
      bal.set(acc.code, acc.openingBalance || 0);
    });

    const apply = (code: string, debit: number, credit: number) => {
      const acc = accountsByCode.get(code);
      if (!acc) return;
      const delta = acc.normalBalance === 'debit' ? debit - credit : credit - debit;
      bal.set(code, (bal.get(code) || 0) + delta);
    };

    transactions.forEach((trx) => {
      if (formDate && trx.date > formDate) return;
      const cashAcc = resolvedCoa.getCashAccount(trx.unit, trx.paymentMethod, trx.cashCoaCode);
      const catAcc = resolvedCoa.getCategoryAccount(trx.unit, trx.type, trx.category, trx.coaCode);
      if (trx.type === 'in') {
        apply(cashAcc.code, trx.amount, 0);
        apply(catAcc.code, 0, trx.amount);
      } else {
        apply(catAcc.code, trx.amount, 0);
        apply(cashAcc.code, 0, trx.amount);
      }
    });

    adjustments
      .filter((a) => a.status === 'Posted' && a.id !== editingId && (!formDate || a.date <= formDate))
      .forEach((adj) => {
        adj.lines.forEach((line) => {
          apply(line.accountCode, Number(line.debit) || 0, Number(line.credit) || 0);
        });
      });

    return bal;
  }, [resolvedCoa, accountsByCode, transactions, adjustments, editingId, formDate]);

  // Unit cash accounts for opname / cash correction selector
  const unitCashAccounts = useMemo(
    () =>
      resolvedCoa.accounts.filter(
        (a) => a.unit === formUnit && a.consolidationCode === '1-100' && a.status === 'Aktif'
      ),
    [resolvedCoa.accounts, formUnit]
  );

  // Keep opname/cashCorr selected account synced with chosen unit
  useEffect(() => {
    const defaults = getUnitAccountCodes(formUnit);
    if (!unitCashAccounts.some((a) => a.code === opnameCashCode)) {
      setOpnameCashCode(unitCashAccounts[0]?.code || defaults.cashTunai);
    }
    if (!unitCashAccounts.some((a) => a.code === cashCorrCode)) {
      setCashCorrCode(unitCashAccounts[0]?.code || defaults.cashTunai);
    }
  }, [formUnit, unitCashAccounts, opnameCashCode, cashCorrCode]);

  // Monthly depreciation calculation for formUnit as of formDate
  const unitMonthlyDepreciation = useMemo(() => {
    const scopedAssets = assets.filter((a) => a.unit === formUnit);
    let totalMonthly = 0;
    let activeCount = 0;
    scopedAssets.forEach((asset) => {
      const val = calculateAssetValuation(asset, formDate || getLastDayOfMonth(formPeriod));
      if (val.monthlyDepreciation > 0 && val.statusLabel === 'Aktif Menyusut') {
        totalMonthly += val.monthlyDepreciation;
        activeCount += 1;
      }
    });
    return {
      totalMonthly: Math.round(totalMonthly),
      activeCount,
      totalAssetsInUnit: scopedAssets.length,
    };
  }, [assets, formUnit, formDate, formPeriod]);

  // Sorted COA options (unit accounts first, then all others)
  const sortedCoaOptions = useMemo(() => {
    const unitAccs = resolvedCoa.accounts
      .filter((a) => a.unit === formUnit && a.status === 'Aktif')
      .sort((a, b) => a.code.localeCompare(b.code));
    const otherAccs = resolvedCoa.accounts
      .filter((a) => a.unit !== formUnit && a.status === 'Aktif')
      .sort((a, b) => a.code.localeCompare(b.code));
    return { unitAccs, otherAccs };
  }, [resolvedCoa.accounts, formUnit]);

  const generateNextJournalNumber = (period: string) => {
    const compact = period.replace('-', '');
    const prefix = `ADJ-${compact}-`;
    const existingNums = adjustments
      .filter((a) => a.journalNumber.startsWith(prefix))
      .map((a) => Number(a.journalNumber.slice(prefix.length)) || 0);
    const nextSeq = (existingNums.length > 0 ? Math.max(...existingNums) : 0) + 1;
    return `${prefix}${String(nextSeq).padStart(3, '0')}`;
  };

  const openEditorWithPreset = (preset?: AdjustmentCategory) => {
    const targetPeriod = periodFilter || getCurrentPeriod();
    const targetDate = getLastDayOfMonth(targetPeriod);
    const targetUnit: UnitType = unitFilter === 'all' ? 'masjid' : unitFilter;
    const category = preset || 'Koreksi Kas';
    const codes = getUnitAccountCodes(targetUnit);

    setEditingId(null);
    setFormPeriod(targetPeriod);
    setFormDate(targetDate);
    setFormUnit(targetUnit);
    setFormCategory(category);
    setFormJournalNumber(generateNextJournalNumber(targetPeriod));
    setFormError('');
    setOpnameCashCode(codes.cashTunai);
    setOpnamePhysicalInput('');
    setCashCorrCode(codes.cashTunai);
    setCashCorrAmount('');
    setCashCorrDirection('decrease');

    const unitName = units.find((u) => u.id === targetUnit)?.shortName || targetUnit;

    if (category === 'Depresiasi Aset') {
      const scopedAssets = assets.filter((a) => a.unit === targetUnit);
      let monthlySum = 0;
      let count = 0;
      scopedAssets.forEach((a) => {
        const val = calculateAssetValuation(a, targetDate);
        if (val.monthlyDepreciation > 0 && val.statusLabel === 'Aktif Menyusut') {
          monthlySum += val.monthlyDepreciation;
          count += 1;
        }
      });
      const rounded = Math.round(monthlySum);
      setFormReference(`DEP-${targetPeriod}`);
      setFormDescription(
        `Penyusutan aset tetap bulan ${targetPeriod} — ${unitName}${count > 0 ? ` (${count} aset aktif)` : ''}`
      );
      setFormLines([
        {
          accountCode: codes.deprExpense,
          debit: rounded > 0 ? String(rounded) : '',
          credit: '',
          memo: `Beban penyusutan periode ${targetPeriod}`,
        },
        {
          accountCode: codes.accumDepr,
          debit: '',
          credit: rounded > 0 ? String(rounded) : '',
          memo: `Akumulasi penyusutan periode ${targetPeriod}`,
        },
      ]);
    } else if (category === 'Selisih Opname') {
      setFormReference(`BA-OPNAME-${targetPeriod}`);
      setFormDescription(`Penyesuaian selisih cash opname akhir bulan ${targetPeriod} — ${unitName}`);
      setFormLines([
        { accountCode: codes.otherExpense, debit: '', credit: '', memo: 'Selisih kas opname' },
        { accountCode: codes.cashTunai, debit: '', credit: '', memo: 'Penyesuaian saldo kas tunai' },
      ]);
    } else if (category === 'Koreksi Kas') {
      setFormReference(`KOR-KAS-${targetPeriod}`);
      setFormDescription(`Koreksi saldo kas/bank periode ${targetPeriod} — ${unitName}`);
      setFormLines([
        { accountCode: codes.otherExpense, debit: '', credit: '', memo: 'Koreksi / biaya admin bank' },
        { accountCode: codes.cashBank, debit: '', credit: '', memo: 'Penyesuaian saldo kas/bank' },
      ]);
    } else {
      setFormReference(`MEMO-${targetPeriod}`);
      setFormDescription(`Jurnal penyesuaian akhir bulan ${targetPeriod} — ${unitName}`);
      setFormLines([
        { accountCode: codes.otherExpense, debit: '', credit: '', memo: '' },
        { accountCode: codes.cashTunai, debit: '', credit: '', memo: '' },
      ]);
    }

    setIsEditorOpen(true);
  };

  const openEditAdjustment = (adj: JournalAdjustment) => {
    setEditingId(adj.id);
    setFormJournalNumber(adj.journalNumber);
    setFormPeriod(adj.period);
    setFormDate(adj.date);
    setFormUnit(adj.unit);
    setFormCategory(adj.category);
    setFormDescription(adj.description);
    setFormReference(adj.reference || '');
    setFormLines(
      adj.lines.map((l) => ({
        accountCode: l.accountCode,
        debit: l.debit > 0 ? String(l.debit) : '',
        credit: l.credit > 0 ? String(l.credit) : '',
        memo: l.memo || '',
      }))
    );
    setFormError('');
    setIsEditorOpen(true);
  };

  const applyOpnameCalculator = () => {
    const physical = Number(opnamePhysicalInput);
    if (!Number.isFinite(physical) || physical < 0) {
      setFormError('Masukkan saldo fisik hasil opname berupa angka valid (>= 0).');
      return;
    }
    const bookBal = bookBalanceByCode.get(opnameCashCode) || 0;
    const diff = physical - bookBal;
    if (Math.abs(diff) < 0.01) {
      setFormError('Saldo fisik sudah sama persis dengan saldo buku (selisih Rp 0).');
      return;
    }
    setFormError('');
    const codes = getUnitAccountCodes(formUnit);
    const cashAccName = accountsByCode.get(opnameCashCode)?.name || opnameCashCode;
    const absDiff = Math.abs(diff);

    if (diff > 0) {
      // Cash surplus: Debit Kas, Kredit Penerimaan Lain-lain
      setFormDescription(
        `Penyesuaian selisih lebih cash opname ${cashAccName} (Buku ${formatRupiah(bookBal)} → Fisik ${formatRupiah(physical)})`
      );
      setFormLines([
        {
          accountCode: opnameCashCode,
          debit: String(absDiff),
          credit: '',
          memo: 'Selisih lebih kas hasil opname fisik',
        },
        {
          accountCode: codes.otherIncome,
          debit: '',
          credit: String(absDiff),
          memo: 'Pengakuan selisih lebih kas opname',
        },
      ]);
    } else {
      // Cash shortage: Debit Beban Lain-lain, Kredit Kas
      setFormDescription(
        `Penyesuaian selisih kurang cash opname ${cashAccName} (Buku ${formatRupiah(bookBal)} → Fisik ${formatRupiah(physical)})`
      );
      setFormLines([
        {
          accountCode: codes.otherExpense,
          debit: String(absDiff),
          credit: '',
          memo: 'Pengakuan selisih kurang kas opname',
        },
        {
          accountCode: opnameCashCode,
          debit: '',
          credit: String(absDiff),
          memo: 'Penurunan saldo kas sesuai opname fisik',
        },
      ]);
    }
  };

  const applyCashCorrectionHelper = () => {
    const amt = Number(cashCorrAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError('Masukkan nominal koreksi kas lebih dari 0.');
      return;
    }
    setFormError('');
    const codes = getUnitAccountCodes(formUnit);
    const cashAccName = accountsByCode.get(cashCorrCode)?.name || cashCorrCode;

    if (cashCorrDirection === 'increase') {
      setFormDescription(`Koreksi penambahan saldo ${cashAccName} periode ${formPeriod}`);
      setFormLines([
        {
          accountCode: cashCorrCode,
          debit: String(amt),
          credit: '',
          memo: 'Koreksi penambahan saldo kas/bank',
        },
        {
          accountCode: codes.otherIncome,
          debit: '',
          credit: String(amt),
          memo: 'Pos penyeimbang koreksi kas bertambah',
        },
      ]);
    } else {
      setFormDescription(`Koreksi pengurangan saldo / biaya admin ${cashAccName} periode ${formPeriod}`);
      setFormLines([
        {
          accountCode: codes.otherExpense,
          debit: String(amt),
          credit: '',
          memo: 'Beban koreksi / biaya administrasi bank',
        },
        {
          accountCode: cashCorrCode,
          debit: '',
          credit: String(amt),
          memo: 'Koreksi pengurangan saldo kas/bank',
        },
      ]);
    }
  };

  const applyAutoDepreciation = () => {
    if (unitMonthlyDepreciation.totalMonthly <= 0) {
      setFormError(
        'Belum ada aset aktif yang menyusut pada unit ini di modul Aset & Depresiasi. Anda tetap bisa mengisi nominal penyusutan secara manual di bawah.'
      );
      return;
    }
    setFormError('');
    const codes = getUnitAccountCodes(formUnit);
    const unitName = units.find((u) => u.id === formUnit)?.shortName || formUnit;
    setFormDescription(
      `Penyusutan aset tetap bulan ${formPeriod} — ${unitName} (${unitMonthlyDepreciation.activeCount} aset aktif)`
    );
    setFormLines([
      {
        accountCode: codes.deprExpense,
        debit: String(unitMonthlyDepreciation.totalMonthly),
        credit: '',
        memo: `Beban penyusutan ${unitMonthlyDepreciation.activeCount} aset (${formPeriod})`,
      },
      {
        accountCode: codes.accumDepr,
        debit: '',
        credit: String(unitMonthlyDepreciation.totalMonthly),
        memo: `Akumulasi penyusutan aset tetap (${formPeriod})`,
      },
    ]);
  };

  const lineTotals = useMemo(() => {
    let totalDebit = 0;
    let totalCredit = 0;
    formLines.forEach((l) => {
      const d = Number(l.debit) || 0;
      const c = Number(l.credit) || 0;
      if (d > 0) totalDebit += d;
      if (c > 0) totalCredit += c;
    });
    const diff = Math.round((totalDebit - totalCredit) * 100) / 100;
    return {
      totalDebit,
      totalCredit,
      diff,
      isBalanced: totalDebit > 0 && Math.abs(diff) < 0.01,
    };
  }, [formLines]);

  const handleSave = (targetStatus: 'Posted' | 'Draft') => {
    setFormError('');
    const targetPeriodCheck = formPeriod || formDate.slice(0, 7);
    if (isPeriodLocked(targetPeriodCheck) || isPeriodLocked(formDate)) {
      setFormError(
        `Periode ${targetPeriodCheck} sudah Tutup Buku (Terkunci). Buka kunci periode terlebih dahulu melalui panel Tutup Buku Bulanan (Super Admin).`
      );
      return;
    }
    if (!formJournalNumber.trim()) {
      setFormError('Nomor jurnal wajib diisi.');
      return;
    }
    if (!formDate) {
      setFormError('Tanggal jurnal wajib diisi.');
      return;
    }
    if (!formDescription.trim()) {
      setFormError('Uraian penyesuaian wajib diisi.');
      return;
    }

    const cleanedLines: AdjustmentLine[] = [];
    for (let i = 0; i < formLines.length; i++) {
      const raw = formLines[i];
      const debit = Number(raw.debit) || 0;
      const credit = Number(raw.credit) || 0;
      if (debit < 0 || credit < 0 || !Number.isFinite(debit) || !Number.isFinite(credit)) {
        setFormError(`Nominal pada baris ${i + 1} tidak valid.`);
        return;
      }
      if (debit === 0 && credit === 0) continue;
      if (debit > 0 && credit > 0) {
        setFormError(`Baris ${i + 1}: isi salah satu saja (Debit ATAU Kredit) per baris akun.`);
        return;
      }
      const acc = accountsByCode.get(raw.accountCode);
      if (!acc) {
        setFormError(`Akun COA pada baris ${i + 1} belum dipilih.`);
        return;
      }
      cleanedLines.push({
        accountCode: acc.code,
        accountName: acc.name,
        debit,
        credit,
        ...(raw.memo.trim() ? { memo: raw.memo.trim().slice(0, 200) } : {}),
      });
    }

    if (cleanedLines.length < 2) {
      setFormError('Minimal harus ada 2 baris akun (Debit dan Kredit) dengan nominal > 0.');
      return;
    }
    if (cleanedLines.length > 20) {
      setFormError('Maksimal 20 baris akun per jurnal penyesuaian.');
      return;
    }

    const sumD = cleanedLines.reduce((s, l) => s + l.debit, 0);
    const sumC = cleanedLines.reduce((s, l) => s + l.credit, 0);
    if (Math.abs(sumD - sumC) >= 0.01 || sumD <= 0) {
      setFormError(
        `Jurnal belum seimbang (Total Debit ${formatRupiah(sumD)} ≠ Total Kredit ${formatRupiah(sumC)}).`
      );
      return;
    }

    const payload: JournalAdjustment = {
      id: editingId || `ADJ-${Date.now()}`,
      journalNumber: formJournalNumber.trim().slice(0, 60),
      date: formDate,
      period: formPeriod || formDate.slice(0, 7),
      unit: formUnit,
      category: formCategory,
      description: formDescription.trim().slice(0, 500),
      ...(formReference.trim() ? { reference: formReference.trim().slice(0, 120) } : {}),
      status: targetStatus,
      lines: cleanedLines,
      totalAmount: sumD,
      ...(currentUserEmail ? { createdBy: currentUserEmail.slice(0, 150) } : {}),
    };

    onSaveAdjustment(payload);
    setIsEditorOpen(false);
    setEditingId(null);
  };

  // Filtered list of adjustments
  const filteredAdjustments = useMemo(() => {
    return adjustments
      .filter((adj) => {
        if (unitFilter !== 'all' && adj.unit !== unitFilter) return false;
        if (categoryFilter !== 'all' && adj.category !== categoryFilter) return false;
        if (statusFilter !== 'all' && adj.status !== statusFilter) return false;
        if (periodFilter && adj.period !== periodFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const lineHit = adj.lines.some(
            (l) =>
              l.accountCode.toLowerCase().includes(q) ||
              l.accountName.toLowerCase().includes(q) ||
              (l.memo || '').toLowerCase().includes(q)
          );
          return (
            adj.journalNumber.toLowerCase().includes(q) ||
            adj.description.toLowerCase().includes(q) ||
            (adj.reference || '').toLowerCase().includes(q) ||
            adj.category.toLowerCase().includes(q) ||
            lineHit
          );
        }
        return true;
      })
      .sort((a, b) => {
        const d = b.date.localeCompare(a.date);
        return d !== 0 ? d : b.journalNumber.localeCompare(a.journalNumber);
      });
  }, [adjustments, unitFilter, categoryFilter, statusFilter, periodFilter, searchQuery]);

  // KPIs
  const kpis = useMemo(() => {
    const posted = filteredAdjustments.filter((a) => a.status === 'Posted');
    const drafts = filteredAdjustments.filter((a) => a.status === 'Draft');
    const totalPosted = posted.reduce((s, a) => s + a.totalAmount, 0);
    const totalCashAndOpname = posted
      .filter((a) => a.category === 'Koreksi Kas' || a.category === 'Selisih Opname')
      .reduce((s, a) => s + a.totalAmount, 0);
    const totalDepreciation = posted
      .filter((a) => a.category === 'Depresiasi Aset')
      .reduce((s, a) => s + a.totalAmount, 0);
    return {
      totalCount: filteredAdjustments.length,
      postedCount: posted.length,
      draftCount: drafts.length,
      totalPosted,
      totalCashAndOpname,
      totalDepreciation,
    };
  }, [filteredAdjustments]);

  const handleExportExcel = () => {
    const rows: Record<string, string | number>[] = [];
    filteredAdjustments.forEach((adj) => {
      const unitName = units.find((u) => u.id === adj.unit)?.shortName || adj.unit;
      adj.lines.forEach((line) => {
        rows.push({
          'No. Jurnal': adj.journalNumber,
          Tanggal: adj.date,
          Periode: adj.period,
          Unit: unitName,
          Kategori: adj.category,
          Status: adj.status,
          Referensi: adj.reference || '-',
          'Kode Akun': line.accountCode,
          'Nama Akun': line.accountName,
          'Uraian / Memo': line.memo || adj.description,
          Debit: line.debit,
          Kredit: line.credit,
        });
      });
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Jurnal Penyesuaian');
    XLSX.writeFile(
      wb,
      `Jurnal_Penyesuaian_${periodFilter || 'Semua_Periode'}.xlsx`
    );
  };

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14);
    doc.text(`${settings.name || 'Yayasan Masjid Al Bilad'} — Daftar Jurnal Penyesuaian (Adjustment)`, 14, 15);
    doc.setFontSize(9);
    doc.text(
      `Periode: ${periodFilter || 'Semua Periode'} | Total Terposting: ${formatRupiah(kpis.totalPosted)} (${kpis.postedCount} jurnal)`,
      14,
      21
    );

    const body: string[][] = [];
    filteredAdjustments.forEach((adj) => {
      const unitName = units.find((u) => u.id === adj.unit)?.shortName || adj.unit;
      adj.lines.forEach((line, idx) => {
        body.push([
          idx === 0 ? `${adj.journalNumber}\n${adj.date}` : '',
          idx === 0 ? `${unitName}\n${adj.category}` : '',
          `${line.accountCode} — ${line.accountName}`,
          line.memo || adj.description,
          line.debit > 0 ? formatRupiah(line.debit) : '-',
          line.credit > 0 ? formatRupiah(line.credit) : '-',
          idx === 0 ? adj.status : '',
        ]);
      });
    });

    autoTable(doc, {
      startY: 26,
      head: [['No. Jurnal / Tgl', 'Unit / Kategori', 'Akun COA', 'Uraian', 'Debit', 'Kredit', 'Status']],
      body,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [30, 58, 138] },
    });

    doc.save(`Jurnal_Penyesuaian_${periodFilter || 'Semua'}.pdf`);
  };

  const selectedOpnameBookBalance = bookBalanceByCode.get(opnameCashCode) || 0;
  const opnamePreviewDiff =
    opnamePhysicalInput !== '' && Number.isFinite(Number(opnamePhysicalInput))
      ? Number(opnamePhysicalInput) - selectedOpnameBookBalance
      : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white font-serif flex items-center gap-2.5">
            <SlidersHorizontal className="w-6 h-6 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>Adjustment & Jurnal Penyesuaian Akhir Bulan</span>
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Catat koreksi kas/bank, selisih cash opname, depresiasi aset bulanan, dan penyesuaian non-kas yang langsung terhubung ke Buku Besar, Neraca Saldo & Konsolidasi ISAK 35.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openEditorWithPreset('Koreksi Kas')}
            className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold px-4 py-2.5 rounded-xl shadow-sm transition flex items-center space-x-2 text-sm cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Jurnal Penyesuaian</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={filteredAdjustments.length === 0}
            className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-semibold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 text-sm cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={filteredAdjustments.length === 0}
            className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-semibold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 text-sm cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total Jurnal Penyesuaian
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
              {kpis.totalCount}
            </span>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {kpis.postedCount} Posted · {kpis.draftCount} Draft
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total Nominal Terposting
          </div>
          <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {formatRupiah(kpis.totalPosted)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Masuk ke Buku Besar & Neraca Saldo
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Koreksi Kas & Selisih Opname
          </div>
          <div className="mt-1 text-xl font-bold text-blue-900 dark:text-blue-400 font-mono tabular-nums">
            {formatRupiah(kpis.totalCashAndOpname)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Penyesuaian saldo kas/bank & opname
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Depresiasi Aset Terposting
          </div>
          <div className="mt-1 text-xl font-bold text-amber-700 dark:text-amber-400 font-mono tabular-nums">
            {formatRupiah(kpis.totalDepreciation)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Beban penyusutan aset tetap
          </div>
        </div>
      </div>

      {/* Tutup Buku Bulanan (Period Lock) Management Panel */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white font-serif flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Tutup Buku Bulanan (Period Lock)</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Mengunci bulan yang sudah diaudit agar transaksi kas, jurnal penyesuaian, dan pinjaman antar-unit di bulan tersebut tidak dapat diubah atau dihapus.
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 self-start lg:self-auto">
            {closedPeriods.length} Periode Terkunci
          </span>
        </div>

        {isSuperAdmin && onLockPeriod && (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Pilih Bulan Tutup Buku
              </label>
              <input
                type="month"
                value={lockPeriodInput}
                onChange={(e) => {
                  setLockPeriodInput(e.target.value);
                  setLockFeedback('');
                }}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div className="sm:col-span-6">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Catatan Tutup Buku (Opsional)
              </label>
              <input
                type="text"
                maxLength={250}
                placeholder="Mis: Rekonsiliasi bank & opname kas sudah disetujui Ketua Yayasan"
                value={lockNotesInput}
                onChange={(e) => setLockNotesInput(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="button"
                onClick={() => {
                  if (!/^\d{4}-\d{2}$/.test(lockPeriodInput)) {
                    setLockFeedback('Pilih bulan valid (YYYY-MM) terlebih dahulu.');
                    return;
                  }
                  if (closedPeriodSet.has(lockPeriodInput)) {
                    setLockFeedback(`Periode ${lockPeriodInput} sudah berstatus terkunci.`);
                    return;
                  }
                  onLockPeriod(lockPeriodInput, lockNotesInput.trim() || undefined);
                  setLockNotesInput('');
                  setLockFeedback(`Periode ${lockPeriodInput} berhasil dikunci (Tutup Buku).`);
                }}
                className="w-full bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2 rounded-lg text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Kunci Periode</span>
              </button>
            </div>
            {lockFeedback && (
              <div className="sm:col-span-12 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {lockFeedback}
              </div>
            )}
          </div>
        )}

        {closedPeriods.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {[...closedPeriods]
              .sort((a, b) => b.period.localeCompare(a.period))
              .map((cp) => (
                <div
                  key={cp.id}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-xs"
                  title={cp.notes ? `${cp.notes} (oleh ${cp.closedBy})` : `Ditutup oleh ${cp.closedBy}`}
                >
                  <Lock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                  <div>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {cp.period}
                    </span>
                    <span className="text-[11px] text-slate-600 dark:text-slate-400 ml-1.5">
                      • {cp.closedAt}
                    </span>
                  </div>
                  {isSuperAdmin && onUnlockPeriod && (
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Buka kembali kunci Tutup Buku periode ${cp.period}? Data bulan tersebut akan bisa diedit lagi.`
                          )
                        ) {
                          onUnlockPeriod(cp.period);
                        }
                      }}
                      className="ml-1 p-1 rounded-md bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-400 border border-slate-200 dark:border-slate-700 cursor-pointer"
                      title={`Buka kunci periode ${cp.period}`}
                    >
                      <Unlock className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Belum ada periode bulan yang dikunci.{' '}
            {isSuperAdmin
              ? 'Pilih bulan di atas lalu klik Kunci Periode setelah selesai opname dan penyusutan.'
              : 'Hanya Super Admin yang dapat mengunci atau membuka periode tutup buku.'}
          </p>
        )}
      </div>

      {/* Quick-Start Adjustment Presets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => openEditorWithPreset('Koreksi Kas')}
          className="text-left bg-white dark:bg-slate-900 hover:bg-emerald-50/70 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-700 rounded-2xl p-4 transition shadow-xs cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 group-hover:translate-x-0.5 transition">
              Buat →
            </span>
          </div>
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            Koreksi Kas / Biaya Admin Bank
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
            Penyesuaian saldo kas/rekening karena biaya administrasi bank, bagi hasil/jasa giro, atau koreksi salah catat.
          </p>
        </button>

        <button
          type="button"
          onClick={() => openEditorWithPreset('Selisih Opname')}
          className="text-left bg-white dark:bg-slate-900 hover:bg-blue-50/70 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-700 rounded-2xl p-4 transition shadow-xs cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 flex items-center justify-center">
              <Calculator className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-blue-700 dark:text-blue-400 group-hover:translate-x-0.5 transition">
              Hitung Opname →
            </span>
          </div>
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            Selisih Cash Opname Akhir Bulan
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
            Bandingkan otomatis saldo buku kas unit vs uang fisik hasil opname, lalu buat jurnal selisih lebih/kurang secara seimbang.
          </p>
        </button>

        <button
          type="button"
          onClick={() => openEditorWithPreset('Depresiasi Aset')}
          className="text-left bg-white dark:bg-slate-900 hover:bg-amber-50/70 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-700 rounded-2xl p-4 transition shadow-xs cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 group-hover:translate-x-0.5 transition">
              Generate Otomatis →
            </span>
          </div>
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            Depresiasi Aset Tetap Bulanan
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
            Tarik beban penyusutan bulanan otomatis dari modul Aset & Depresiasi ke Debit Beban Penyusutan & Kredit Akumulasi Penyusutan.
          </p>
        </button>
      </div>

      {/* Adjustment Journal Editor */}
      {isEditorOpen && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-emerald-600/80 dark:border-emerald-700 shadow-lg p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif flex items-center gap-2">
                <Scale className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <span>
                  {editingId ? 'Edit Jurnal Penyesuaian' : 'Form Jurnal Penyesuaian Baru'}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pastikan Total Debit dan Total Kredit seimbang (Balance) agar laporan Neraca Saldo & Konsolidasi tetap akurat.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsEditorOpen(false);
                setEditingId(null);
              }}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Tutup form"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {formError && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 rounded-xl px-4 py-3 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {/* Header fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                No. Jurnal
              </label>
              <input
                type="text"
                value={formJournalNumber}
                onChange={(e) => setFormJournalNumber(e.target.value)}
                placeholder="ADJ-202604-001"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Periode Tutup Buku
              </label>
              <input
                type="month"
                value={formPeriod}
                onChange={(e) => {
                  const p = e.target.value;
                  setFormPeriod(p);
                  if (p) {
                    setFormDate(getLastDayOfMonth(p));
                    if (!editingId) setFormJournalNumber(generateNextJournalNumber(p));
                  }
                }}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Tanggal Jurnal
              </label>
              <input
                type="date"
                value={formDate}
                onChange={(e) => {
                  setFormDate(e.target.value);
                  if (e.target.value.length >= 7) {
                    setFormPeriod(e.target.value.slice(0, 7));
                  }
                }}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Unit Lembaga
              </label>
              <select
                value={formUnit}
                onChange={(e) => setFormUnit(e.target.value as UnitType)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 dark:text-slate-100"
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
                Jenis Adjustment
              </label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as AdjustmentCategory)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Contextual Smart Helper Panel */}
          {formCategory === 'Selisih Opname' && (
            <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-900 dark:text-blue-300">
                  <Calculator className="w-4 h-4" />
                  <span>Kalkulator Cash Opname Otomatis</span>
                </div>
                <span className="text-xs font-mono font-bold text-blue-900 dark:text-blue-200">
                  Saldo Buku per {formDate}: {formatRupiah(selectedOpnameBookBalance)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-blue-900 dark:text-blue-300 mb-1">
                    Akun Kas / Bank Diopname
                  </label>
                  <select
                    value={opnameCashCode}
                    onChange={(e) => setOpnameCashCode(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-700 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {unitCashAccounts.map((acc) => (
                      <option key={acc.code} value={acc.code}>
                        {acc.code} — {acc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-blue-900 dark:text-blue-300 mb-1">
                    Saldo Fisik Hasil Hitung (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    placeholder="Masukkan nominal fisik"
                    value={opnamePhysicalInput}
                    onChange={(e) => setOpnamePhysicalInput(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={applyOpnameCalculator}
                    className="w-full bg-blue-900 hover:bg-blue-800 text-white font-bold px-3.5 py-2 rounded-lg text-xs transition cursor-pointer"
                  >
                    Terapkan Selisih ke Jurnal
                  </button>
                </div>
              </div>
              {opnamePreviewDiff !== null && (
                <div className="text-xs font-semibold text-blue-950 dark:text-blue-200">
                  Hasil Perbandingan:{' '}
                  <span className="font-mono font-bold">
                    {opnamePreviewDiff === 0
                      ? 'Klop (Selisih Rp 0)'
                      : opnamePreviewDiff > 0
                        ? `Selisih Lebih +${formatRupiah(opnamePreviewDiff)} (Debit Kas)`
                        : `Selisih Kurang ${formatRupiah(opnamePreviewDiff)} (Kredit Kas)`}
                  </span>
                </div>
              )}
            </div>
          )}

          {formCategory === 'Depresiasi Aset' && (
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-300">
                  <Sparkles className="w-4 h-4" />
                  <span>Generator Depresiasi Bulanan dari Modul Aset</span>
                </div>
                <p className="text-xs text-amber-900/90 dark:text-amber-200/90">
                  Unit terpilih memiliki{' '}
                  <span className="font-bold">{unitMonthlyDepreciation.activeCount} aset aktif menyusut</span>{' '}
                  (dari {unitMonthlyDepreciation.totalAssetsInUnit} total aset) dengan estimasi penyusutan bulanan{' '}
                  <span className="font-mono font-bold">{formatRupiah(unitMonthlyDepreciation.totalMonthly)}</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={applyAutoDepreciation}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded-lg text-xs transition shrink-0 cursor-pointer"
              >
                Isi Jurnal Penyusutan Otomatis
              </button>
            </div>
          )}

          {formCategory === 'Koreksi Kas' && (
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-300">
                <Wallet className="w-4 h-4" />
                <span>Bantu Isi Cepat Koreksi Kas / Bank</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-emerald-900 dark:text-emerald-300 mb-1">
                    Akun Kas / Bank
                  </label>
                  <select
                    value={cashCorrCode}
                    onChange={(e) => setCashCorrCode(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {unitCashAccounts.map((acc) => (
                      <option key={acc.code} value={acc.code}>
                        {acc.code} — {acc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-emerald-900 dark:text-emerald-300 mb-1">
                    Arah Koreksi
                  </label>
                  <select
                    value={cashCorrDirection}
                    onChange={(e) =>
                      setCashCorrDirection(e.target.value as 'increase' | 'decrease')
                    }
                    className="w-full bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="decrease">Kas Berkurang (Biaya Admin / Koreksi -)</option>
                    <option value="increase">Kas Bertambah (Bagi Hasil / Koreksi +)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-emerald-900 dark:text-emerald-300 mb-1">
                    Nominal Koreksi (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    placeholder="Contoh: 25000"
                    value={cashCorrAmount}
                    onChange={(e) => setCashCorrAmount(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={applyCashCorrectionHelper}
                  className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold px-3.5 py-2 rounded-lg text-xs transition cursor-pointer"
                >
                  Terapkan ke Baris Jurnal
                </button>
              </div>
            </div>
          )}

          {/* Description & Reference */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Uraian / Keterangan Penyesuaian
              </label>
              <input
                type="text"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Mis: Penyesuaian beban penyusutan gedung & inventaris bulan berjalan"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                No. Referensi / Berita Acara
              </label>
              <input
                type="text"
                value={formReference}
                onChange={(e) => setFormReference(e.target.value)}
                placeholder="Mis: BA-OPNAME-2026-04"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Double-Entry Lines Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Baris Akun Debit & Kredit (Minimal 2 Baris, Wajib Balance)
              </h4>
              <button
                type="button"
                disabled={formLines.length >= 20}
                onClick={() =>
                  setFormLines((prev) => [
                    ...prev,
                    {
                      accountCode: sortedCoaOptions.unitAccs[0]?.code || '1-111',
                      debit: '',
                      credit: '',
                      memo: '',
                    },
                  ])
                }
                className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Baris Akun</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-700">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-blue-900 text-white text-xs font-bold uppercase tracking-wider">
                    <th className="py-2.5 px-3">Akun COA</th>
                    <th className="py-2.5 px-3">Memo Baris (Opsional)</th>
                    <th className="py-2.5 px-3 text-right w-40">Debit (Rp)</th>
                    <th className="py-2.5 px-3 text-right w-40">Kredit (Rp)</th>
                    <th className="py-2.5 px-2 text-center w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {formLines.map((line, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="p-2.5 min-w-[240px]">
                        <select
                          value={line.accountCode}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormLines((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, accountCode: val } : item))
                            );
                          }}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                        >
                          <optgroup label={`Akun Unit ${units.find((u) => u.id === formUnit)?.shortName || formUnit}`}>
                            {sortedCoaOptions.unitAccs.map((acc) => (
                              <option key={acc.code} value={acc.code}>
                                {acc.code} — {acc.name}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Akun Unit Lainnya">
                            {sortedCoaOptions.otherAccs.map((acc) => (
                              <option key={acc.code} value={acc.code}>
                                {acc.code} — {acc.name}
                              </option>
                            ))}
                          </optgroup>
                        </select>
                      </td>
                      <td className="p-2.5 min-w-[160px]">
                        <input
                          type="text"
                          value={line.memo}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormLines((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, memo: val } : item))
                            );
                          }}
                          placeholder="Catatan singkat"
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={line.debit}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormLines((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, debit: val, credit: val ? '' : item.credit }
                                  : item
                              )
                            );
                          }}
                          placeholder="0"
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-right text-slate-900 dark:text-slate-100"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={line.credit}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormLines((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, credit: val, debit: val ? '' : item.debit }
                                  : item
                              )
                            );
                          }}
                          placeholder="0"
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-right text-slate-900 dark:text-slate-100"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          disabled={formLines.length <= 2}
                          onClick={() =>
                            setFormLines((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                          title="Hapus baris"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 font-bold text-xs">
                    <td colSpan={2} className="py-3 px-3 text-slate-700 dark:text-slate-200">
                      <div className="flex items-center gap-2">
                        <span>Total Jurnal Penyesuaian</span>
                        {lineTotals.isBalanced ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            SEIMBANG (BALANCE)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-300">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Selisih: {formatRupiah(Math.abs(lineTotals.diff))}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatRupiah(lineTotals.totalDebit)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatRupiah(lineTotals.totalCredit)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Submit buttons */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setIsEditorOpen(false);
                setEditingId(null);
              }}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!lineTotals.isBalanced}
              onClick={() => handleSave('Draft')}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-900 dark:text-slate-100 text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Clock className="w-4 h-4" />
              <span>Simpan sebagai Draft</span>
            </button>
            <button
              type="button"
              disabled={!lineTotals.isBalanced}
              onClick={() => handleSave('Posted')}
              className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-sm font-bold shadow flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Simpan & Posting ke Buku Besar</span>
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari no. jurnal, uraian, kode/nama akun..."
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        <input
          type="month"
          value={periodFilter}
          onChange={(e) => setPeriodFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-mono text-slate-800 dark:text-slate-100"
          title="Filter Periode Bulan"
        />

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | AdjustmentCategory)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100"
        >
          <option value="all">Semua Kategori</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'Posted' | 'Draft')}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100"
        >
          <option value="all">Semua Status</option>
          <option value="Posted">Posted (Aktif di Buku Besar)</option>
          <option value="Draft">Draft (Belum Diposting)</option>
        </select>

        {(searchQuery || periodFilter || categoryFilter !== 'all' || statusFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setPeriodFilter('');
              setCategoryFilter('all');
              setStatusFilter('all');
            }}
            className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline px-2 py-1 cursor-pointer"
          >
            Reset Filter
          </button>
        )}
      </div>

      {/* High-Contrast Adjustments Table */}
      <div className={TABLE_WRAPPER_CLASS}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className={TABLE_THEAD_ROW_CLASS}>
                <th className="py-3.5 px-4 whitespace-nowrap">No. Jurnal & Tanggal</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Unit & Kategori</th>
                <th className="py-3.5 px-4">Uraian & Referensi</th>
                <th className="py-3.5 px-4">Rincian Debit / Kredit</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Nominal</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">Status</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className={TABLE_TBODY_CLASS}>
              {filteredAdjustments.length === 0 ? (
                <tr className={TABLE_EMPTY_ROW_CLASS}>
                  <td colSpan={7} className="py-12 px-4 text-center">
                    <div className="space-y-2">
                      <p className="font-bold text-slate-800 dark:text-slate-200">
                        Belum ada jurnal penyesuaian (adjustment) yang tercatat.
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Gunakan tombol cepat di atas untuk mencatat Koreksi Kas, Selisih Opname, atau Depresiasi Aset Bulanan.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredAdjustments.map((adj, index) => {
                  const unitShort = units.find((u) => u.id === adj.unit)?.shortName || adj.unit;
                  const adjLocked = isPeriodLocked(adj.period) || isPeriodLocked(adj.date);
                  return (
                    <tr key={adj.id} className={getAlternatingRowClass(index)}>
                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-xs text-black dark:text-white">
                            {adj.journalNumber}
                          </span>
                          {adjLocked && (
                            <span
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-200 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200 text-[10px] font-bold"
                              title={`Periode ${adj.period} sudah Tutup Buku`}
                            >
                              <Lock className="w-2.5 h-2.5" />
                              <span>Kunci</span>
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-xs text-black/80 dark:text-slate-400 mt-0.5">
                          {adj.date}
                        </div>
                        <div className="text-[11px] font-semibold text-black/70 dark:text-slate-400">
                          Periode {adj.period}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <div className="font-bold text-xs text-black dark:text-white">
                          {unitShort}
                        </div>
                        <span className="inline-flex mt-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-white/85 dark:bg-slate-800 text-black dark:text-slate-200 border border-black/20 dark:border-slate-700">
                          {adj.category}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 align-top max-w-xs">
                        <div className="font-semibold text-xs text-black dark:text-white leading-relaxed">
                          {adj.description}
                        </div>
                        {adj.reference && (
                          <div className="text-[11px] font-mono text-black/75 dark:text-slate-400 mt-1">
                            Ref: {adj.reference}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 align-top min-w-[260px]">
                        <div className="space-y-1">
                          {adj.lines.map((line, lIdx) => (
                            <div
                              key={lIdx}
                              className={`flex items-center justify-between gap-2 text-xs ${
                                line.credit > 0 ? 'pl-4' : ''
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => onNavigateToLedger?.(line.accountCode)}
                                className="text-left hover:underline font-medium text-black dark:text-slate-200 truncate cursor-pointer"
                                title="Lihat di Buku Besar"
                              >
                                <span className="font-mono font-bold">{line.accountCode}</span>{' '}
                                {line.accountName}
                              </button>
                              <span className="font-mono tabular-nums font-bold text-black dark:text-slate-100 whitespace-nowrap shrink-0">
                                {line.debit > 0
                                  ? `D ${formatRupiah(line.debit)}`
                                  : `K ${formatRupiah(line.credit)}`}
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-black dark:text-white whitespace-nowrap align-top">
                        {formatRupiah(adj.totalAmount)}
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap align-top">
                        <button
                          type="button"
                          disabled={adjLocked}
                          onClick={() =>
                            !adjLocked &&
                            onSaveAdjustment({
                              ...adj,
                              status: adj.status === 'Posted' ? 'Draft' : 'Posted',
                            })
                          }
                          title={
                            adjLocked
                              ? `Periode ${adj.period} sudah Tutup Buku`
                              : 'Klik untuk ubah status Posted / Draft'
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                            adj.status === 'Posted'
                              ? 'bg-white/90 dark:bg-emerald-900/60 text-black dark:text-emerald-300 border-black/25 dark:border-emerald-700'
                              : 'bg-amber-100 dark:bg-amber-900/50 text-black dark:text-amber-300 border-black/25 dark:border-amber-700'
                          }`}
                        >
                          {adj.status === 'Posted' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          <span>{adj.status}</span>
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap align-top">
                        <div className="inline-flex items-center gap-1">
                          {onNavigateToLedger && adj.status === 'Posted' && (
                            <button
                              type="button"
                              onClick={() => onNavigateToLedger(adj.lines[0]?.accountCode)}
                              className="p-1.5 rounded-lg bg-white/85 dark:bg-slate-800 text-black dark:text-blue-300 hover:bg-white border border-black/20 dark:border-slate-700 cursor-pointer"
                              title="Buka di Buku Besar"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={adjLocked}
                            onClick={() => !adjLocked && openEditAdjustment(adj)}
                            className="p-1.5 rounded-lg bg-white/85 dark:bg-slate-800 text-black dark:text-amber-300 hover:bg-white border border-black/20 dark:border-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            title={adjLocked ? `Periode ${adj.period} sudah Tutup Buku` : 'Edit Jurnal'}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={adjLocked}
                            onClick={() => {
                              if (adjLocked) return;
                              if (
                                window.confirm(
                                  `Hapus jurnal penyesuaian ${adj.journalNumber} (${adj.description})?`
                                )
                              ) {
                                onDeleteAdjustment(adj.id);
                              }
                            }}
                            className="p-1.5 rounded-lg bg-white/85 dark:bg-slate-800 text-black dark:text-rose-400 hover:bg-white border border-black/20 dark:border-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            title={adjLocked ? `Periode ${adj.period} sudah Tutup Buku` : 'Hapus Jurnal'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
