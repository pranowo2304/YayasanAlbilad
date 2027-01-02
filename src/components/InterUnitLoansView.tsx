import React, { useMemo, useState, useEffect } from 'react';
import {
  ClosedPeriod,
  CoaAccount,
  FoundationSettings,
  InterUnitLoan,
  InterUnitLoanRepayment,
  InterUnitLoanStatus,
  JournalAdjustment,
  Transaction,
  UnitInfo,
  UnitType,
} from '../types';
import {
  getDefaultCashCoa,
  getInterUnitPayableCode,
  getInterUnitReceivableCode,
  resolveChartOfAccounts,
} from '../data/coaData';
import { UNITS_DATA } from '../data/seedData';
import { generateInterUnitLoanPostings } from '../utils/interUnitLoanPostings';
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  FileSpreadsheet,
  History,
  Plus,
  Printer,
  Search,
  Trash2,
  Wallet,
  X,
  AlertTriangle,
  RefreshCw,
  Banknote,
  Lock,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  TABLE_WRAPPER_CLASS,
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  TABLE_TFOOT_ROW_CLASS,
  TABLE_EMPTY_ROW_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';

interface InterUnitLoansViewProps {
  loans: InterUnitLoan[];
  transactions: Transaction[];
  adjustments: JournalAdjustment[];
  coaAccounts: CoaAccount[];
  units: UnitInfo[];
  selectedUnitFilter: UnitType | 'all';
  settings: FoundationSettings;
  currentUserEmail?: string | null;
  closedPeriods?: ClosedPeriod[];
  onSaveLoan: (loan: InterUnitLoan) => void;
  onDeleteLoan: (id: string) => void;
  onNavigateToLedger?: (accountCode?: string) => void;
}

const PAYMENT_METHODS: Array<InterUnitLoan['paymentMethod']> = [
  'Transfer Bank',
  'Tunai',
  'QRIS',
  'Kas',
];

const formatRupiah = (val: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val);

const getTodayIso = () => new Date().toISOString().split('T')[0];

const computeLoanStatus = (principal: number, repaid: number): InterUnitLoanStatus => {
  if (repaid >= principal && principal > 0) return 'Lunas';
  if (repaid > 0) return 'Cicilan';
  return 'Aktif';
};

export const InterUnitLoansView: React.FC<InterUnitLoansViewProps> = ({
  loans,
  transactions,
  adjustments,
  coaAccounts,
  units = UNITS_DATA,
  selectedUnitFilter,
  settings,
  currentUserEmail,
  closedPeriods = [],
  onSaveLoan,
  onDeleteLoan,
  onNavigateToLedger,
}) => {
  // Filters
  const [unitFilter, setUnitFilter] = useState<UnitType | 'all'>(selectedUnitFilter);
  const [roleFilter, setRoleFilter] = useState<'all' | 'lender' | 'borrower'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | InterUnitLoanStatus | 'overdue'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const closedPeriodSet = useMemo(
    () => new Set(closedPeriods.map((cp) => cp.period)),
    [closedPeriods]
  );

  const isDateLocked = (dateStr?: string) =>
    Boolean(dateStr && dateStr.length >= 7 && closedPeriodSet.has(dateStr.slice(0, 7)));

  // Create / Edit Loan Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<InterUnitLoan | null>(null);
  const [formLoanNumber, setFormLoanNumber] = useState('');
  const [formDate, setFormDate] = useState(getTodayIso());
  const [formDueDate, setFormDueDate] = useState('');
  const [formLenderUnit, setFormLenderUnit] = useState<UnitType>('masjid');
  const [formBorrowerUnit, setFormBorrowerUnit] = useState<UnitType>('pesantren');
  const [formPaymentMethod, setFormPaymentMethod] =
    useState<InterUnitLoan['paymentMethod']>('Transfer Bank');
  const [formLenderCashCoa, setFormLenderCashCoa] = useState('1-112');
  const [formBorrowerCashCoa, setFormBorrowerCashCoa] = useState('1-132');
  const [formPrincipal, setFormPrincipal] = useState('');
  const [formPurpose, setFormPurpose] = useState('');
  const [formReference, setFormReference] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Repayment Modal State
  const [repayLoanId, setRepayLoanId] = useState<string | null>(null);
  const [repDate, setRepDate] = useState(getTodayIso());
  const [repAmount, setRepAmount] = useState('');
  const [repMethod, setRepMethod] = useState<InterUnitLoan['paymentMethod']>('Transfer Bank');
  const [repBorrowerCashCoa, setRepBorrowerCashCoa] = useState('');
  const [repLenderCashCoa, setRepLenderCashCoa] = useState('');
  const [repReference, setRepReference] = useState('');
  const [repNotes, setRepNotes] = useState('');
  const [repError, setRepError] = useState('');

  // Detail & History Modal State
  const [detailLoanId, setDetailLoanId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'history' | 'journal'>('history');

  useEffect(() => {
    setUnitFilter(selectedUnitFilter);
  }, [selectedUnitFilter]);

  const todayIso = getTodayIso();

  const getUnitShort = (u: UnitType) => units.find((item) => item.id === u)?.shortName || u;
  const getUnitName = (u: UnitType) => units.find((item) => item.id === u)?.name || u;

  // Resolve full COA & live cash balances across transactions + adjustments + inter-unit loans
  const { resolvedAccounts, coaByCode, cashBalancesByCode } = useMemo(() => {
    const resolved = resolveChartOfAccounts(coaAccounts, transactions);
    const map = new Map<string, CoaAccount>();
    resolved.accounts.forEach((acc) => map.set(acc.code, acc));

    const balances = new Map<string, number>();
    resolved.accounts.forEach((acc) => balances.set(acc.code, acc.openingBalance || 0));

    const applyDelta = (code: string, debit: number, credit: number) => {
      const acc = map.get(code);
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

    const loanLegs = generateInterUnitLoanPostings(loans, map, units);
    loanLegs.forEach((leg) => {
      applyDelta(leg.accountCode, leg.debit, leg.credit);
    });

    return { resolvedAccounts: resolved.accounts, coaByCode: map, cashBalancesByCode: balances };
  }, [coaAccounts, transactions, adjustments, loans, units]);

  const getCashAccountsForUnit = (unit: UnitType) =>
    resolvedAccounts.filter(
      (a) => a.status === 'Aktif' && a.consolidationCode === '1-100' && a.unit === unit
    );

  // Per-unit Net Position Matrix (Piutang vs Utang Antar-Unit)
  const unitPositions = useMemo(() => {
    const unitIds: UnitType[] = ['masjid', 'tk', 'pesantren', 'yayasan'];
    return unitIds.map((uid) => {
      let receivableOutstanding = 0;
      let payableOutstanding = 0;
      let lentCount = 0;
      let borrowedCount = 0;

      loans.forEach((loan) => {
        const remaining = Math.max(0, (Number(loan.principalAmount) || 0) - (Number(loan.repaidAmount) || 0));
        if (loan.lenderUnit === uid) {
          receivableOutstanding += remaining;
          if (remaining > 0) lentCount += 1;
        }
        if (loan.borrowerUnit === uid) {
          payableOutstanding += remaining;
          if (remaining > 0) borrowedCount += 1;
        }
      });

      return {
        unit: uid,
        shortName: getUnitShort(uid),
        receivableOutstanding,
        payableOutstanding,
        netPosition: receivableOutstanding - payableOutstanding,
        lentCount,
        borrowedCount,
        receivableCode: getInterUnitReceivableCode(uid),
        payableCode: getInterUnitPayableCode(uid),
      };
    });
  }, [loans, units]);

  const isOverdue = (loan: InterUnitLoan) =>
    Boolean(loan.dueDate && loan.status !== 'Lunas' && loan.dueDate < todayIso);

  // Filtered loans sorted newest first
  const filteredLoans = useMemo(() => {
    return loans
      .filter((loan) => {
        if (unitFilter !== 'all') {
          if (roleFilter === 'lender' && loan.lenderUnit !== unitFilter) return false;
          if (roleFilter === 'borrower' && loan.borrowerUnit !== unitFilter) return false;
          if (
            roleFilter === 'all' &&
            loan.lenderUnit !== unitFilter &&
            loan.borrowerUnit !== unitFilter
          ) {
            return false;
          }
        }
        if (statusFilter === 'overdue') {
          if (!isOverdue(loan)) return false;
        } else if (statusFilter !== 'all' && loan.status !== statusFilter) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const lenderName = getUnitName(loan.lenderUnit).toLowerCase();
          const borrowerName = getUnitName(loan.borrowerUnit).toLowerCase();
          return (
            loan.loanNumber.toLowerCase().includes(q) ||
            loan.purpose.toLowerCase().includes(q) ||
            (loan.reference || '').toLowerCase().includes(q) ||
            (loan.notes || '').toLowerCase().includes(q) ||
            lenderName.includes(q) ||
            borrowerName.includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const d = b.date.localeCompare(a.date);
        return d !== 0 ? d : b.loanNumber.localeCompare(a.loanNumber);
      });
  }, [loans, unitFilter, roleFilter, statusFilter, searchQuery, units, todayIso]);

  // KPI Metrics (scoped to filtered list)
  const kpi = useMemo(() => {
    const totalPrincipal = filteredLoans.reduce((s, l) => s + (Number(l.principalAmount) || 0), 0);
    const totalRepaid = filteredLoans.reduce((s, l) => s + (Number(l.repaidAmount) || 0), 0);
    const totalRemaining = Math.max(0, totalPrincipal - totalRepaid);
    const activeCount = filteredLoans.filter((l) => l.status !== 'Lunas').length;
    const paidOffCount = filteredLoans.filter((l) => l.status === 'Lunas').length;
    const overdueCount = filteredLoans.filter((l) => isOverdue(l)).length;
    const repaymentPct = totalPrincipal > 0 ? Math.min(100, (totalRepaid / totalPrincipal) * 100) : 0;

    return {
      totalPrincipal,
      totalRepaid,
      totalRemaining,
      activeCount,
      paidOffCount,
      overdueCount,
      repaymentPct,
    };
  }, [filteredLoans, todayIso]);

  const generateNextLoanNumber = (dateStr: string) => {
    const ym = (dateStr || getTodayIso()).slice(0, 7).replace('-', '');
    const prefix = `PAL-${ym}-`;
    const seq =
      loans.filter((l) => l.loanNumber.startsWith(prefix)).length + 1;
    return `${prefix}${String(seq).padStart(3, '0')}`;
  };

  const openCreateForm = () => {
    const today = getTodayIso();
    const defaultLender: UnitType = unitFilter !== 'all' ? unitFilter : 'masjid';
    const defaultBorrower: UnitType = defaultLender === 'pesantren' ? 'tk' : 'pesantren';
    const method: InterUnitLoan['paymentMethod'] = 'Transfer Bank';

    setEditingLoan(null);
    setFormLoanNumber(generateNextLoanNumber(today));
    setFormDate(today);
    setFormDueDate('');
    setFormLenderUnit(defaultLender);
    setFormBorrowerUnit(defaultBorrower);
    setFormPaymentMethod(method);
    setFormLenderCashCoa(getDefaultCashCoa(resolvedAccounts, defaultLender, method).code);
    setFormBorrowerCashCoa(getDefaultCashCoa(resolvedAccounts, defaultBorrower, method).code);
    setFormPrincipal('');
    setFormPurpose('');
    setFormReference('');
    setFormNotes('');
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (loan: InterUnitLoan) => {
    setEditingLoan(loan);
    setFormLoanNumber(loan.loanNumber);
    setFormDate(loan.date);
    setFormDueDate(loan.dueDate || '');
    setFormLenderUnit(loan.lenderUnit);
    setFormBorrowerUnit(loan.borrowerUnit);
    setFormPaymentMethod(loan.paymentMethod);
    setFormLenderCashCoa(loan.lenderCashCoaCode);
    setFormBorrowerCashCoa(loan.borrowerCashCoaCode);
    setFormPrincipal(String(loan.principalAmount));
    setFormPurpose(loan.purpose);
    setFormReference(loan.reference || '');
    setFormNotes(loan.notes || '');
    setFormError('');
    setIsFormOpen(true);
  };

  const handleLenderUnitChange = (nextLender: UnitType) => {
    setFormLenderUnit(nextLender);
    setFormLenderCashCoa(getDefaultCashCoa(resolvedAccounts, nextLender, formPaymentMethod).code);
    if (nextLender === formBorrowerUnit) {
      const alt: UnitType = nextLender === 'pesantren' ? 'masjid' : 'pesantren';
      setFormBorrowerUnit(alt);
      setFormBorrowerCashCoa(getDefaultCashCoa(resolvedAccounts, alt, formPaymentMethod).code);
    }
  };

  const handleBorrowerUnitChange = (nextBorrower: UnitType) => {
    setFormBorrowerUnit(nextBorrower);
    setFormBorrowerCashCoa(
      getDefaultCashCoa(resolvedAccounts, nextBorrower, formPaymentMethod).code
    );
    if (nextBorrower === formLenderUnit) {
      const alt: UnitType = nextBorrower === 'masjid' ? 'yayasan' : 'masjid';
      setFormLenderUnit(alt);
      setFormLenderCashCoa(getDefaultCashCoa(resolvedAccounts, alt, formPaymentMethod).code);
    }
  };

  const handleMethodChange = (nextMethod: InterUnitLoan['paymentMethod']) => {
    setFormPaymentMethod(nextMethod);
    setFormLenderCashCoa(getDefaultCashCoa(resolvedAccounts, formLenderUnit, nextMethod).code);
    setFormBorrowerCashCoa(getDefaultCashCoa(resolvedAccounts, formBorrowerUnit, nextMethod).code);
  };

  const handleSwapUnits = () => {
    const prevLender = formLenderUnit;
    const prevBorrower = formBorrowerUnit;
    const prevLenderCash = formLenderCashCoa;
    const prevBorrowerCash = formBorrowerCashCoa;
    setFormLenderUnit(prevBorrower);
    setFormBorrowerUnit(prevLender);
    setFormLenderCashCoa(prevBorrowerCash);
    setFormBorrowerCashCoa(prevLenderCash);
  };

  const handleSaveLoanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const principalNum = Number(formPrincipal);
    const trimmedNumber = formLoanNumber.trim().slice(0, 60);
    const trimmedPurpose = formPurpose.trim().slice(0, 400);
    const trimmedRef = formReference.trim().slice(0, 120);
    const trimmedNotes = formNotes.trim().slice(0, 500);

    if (!trimmedNumber) {
      setFormError('Nomor bukti pinjaman wajib diisi.');
      return;
    }
    if (!formDate) {
      setFormError('Tanggal pencairan wajib diisi.');
      return;
    }
    if (isDateLocked(formDate) || (editingLoan && isDateLocked(editingLoan.date))) {
      setFormError(
        `Periode ${formDate.slice(0, 7)} sudah Tutup Buku (Terkunci). Hubungi Super Admin di menu Adjustment jika perlu membuka kunci periode.`
      );
      return;
    }
    if (formLenderUnit === formBorrowerUnit) {
      setFormError('Lembaga pemberi pinjaman dan lembaga peminjam tidak boleh sama.');
      return;
    }
    if (!Number.isFinite(principalNum) || principalNum <= 0) {
      setFormError('Nominal pinjaman harus lebih besar dari Rp 0.');
      return;
    }
    if (!trimmedPurpose) {
      setFormError('Keperluan / uraian pinjaman wajib diisi.');
      return;
    }

    const existingRepayments = editingLoan?.repayments || [];
    const existingRepaidTotal = existingRepayments.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    if (principalNum < existingRepaidTotal) {
      setFormError(
        `Nominal pinjaman tidak boleh lebih kecil dari total pengembalian yang sudah tercatat (${formatRupiah(existingRepaidTotal)}).`
      );
      return;
    }

    const loanId = editingLoan?.id || `LOAN-${Date.now()}`;
    const payload: InterUnitLoan = {
      id: loanId,
      loanNumber: trimmedNumber,
      date: formDate.slice(0, 32),
      lenderUnit: formLenderUnit,
      borrowerUnit: formBorrowerUnit,
      lenderCashCoaCode: formLenderCashCoa.slice(0, 32),
      borrowerCashCoaCode: formBorrowerCashCoa.slice(0, 32),
      paymentMethod: formPaymentMethod,
      principalAmount: principalNum,
      repaidAmount: existingRepaidTotal,
      status: computeLoanStatus(principalNum, existingRepaidTotal),
      purpose: trimmedPurpose,
      repayments: existingRepayments.slice(0, 60),
      ...(formDueDate ? { dueDate: formDueDate.slice(0, 32) } : {}),
      ...(trimmedRef ? { reference: trimmedRef } : {}),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      ...(editingLoan?.createdBy
        ? { createdBy: editingLoan.createdBy.slice(0, 150) }
        : currentUserEmail
        ? { createdBy: currentUserEmail.slice(0, 150) }
        : {}),
    };

    onSaveLoan(payload);
    setIsFormOpen(false);
    setEditingLoan(null);
  };

  // Repayment Modal handlers
  const activeRepayLoan = useMemo(
    () => (repayLoanId ? loans.find((l) => l.id === repayLoanId) || null : null),
    [repayLoanId, loans]
  );

  const openRepayModal = (loan: InterUnitLoan) => {
    const remaining = Math.max(0, loan.principalAmount - loan.repaidAmount);
    setRepayLoanId(loan.id);
    setRepDate(getTodayIso());
    setRepAmount(String(remaining));
    setRepMethod(loan.paymentMethod);
    setRepBorrowerCashCoa(loan.borrowerCashCoaCode);
    setRepLenderCashCoa(loan.lenderCashCoaCode);
    setRepReference('');
    setRepNotes('');
    setRepError('');
  };

  const handleRepayMethodChange = (nextMethod: InterUnitLoan['paymentMethod']) => {
    setRepMethod(nextMethod);
    if (activeRepayLoan) {
      setRepBorrowerCashCoa(
        getDefaultCashCoa(resolvedAccounts, activeRepayLoan.borrowerUnit, nextMethod).code
      );
      setRepLenderCashCoa(
        getDefaultCashCoa(resolvedAccounts, activeRepayLoan.lenderUnit, nextMethod).code
      );
    }
  };

  const handleSaveRepaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRepayLoan) return;

    const remaining = Math.max(0, activeRepayLoan.principalAmount - activeRepayLoan.repaidAmount);
    const payNum = Number(repAmount);

    if (!repDate) {
      setRepError('Tanggal pengembalian wajib diisi.');
      return;
    }
    if (isDateLocked(repDate)) {
      setRepError(
        `Periode ${repDate.slice(0, 7)} sudah Tutup Buku (Terkunci). Pilih tanggal di periode terbuka.`
      );
      return;
    }
    if (!Number.isFinite(payNum) || payNum <= 0) {
      setRepError('Nominal pengembalian harus lebih besar dari Rp 0.');
      return;
    }
    if (payNum > remaining) {
      setRepError(
        `Nominal pengembalian melebihi sisa pinjaman (${formatRupiah(remaining)}).`
      );
      return;
    }
    if ((activeRepayLoan.repayments || []).length >= 60) {
      setRepError('Batas maksimal 60 kali riwayat cicilan per pinjaman telah tercapai.');
      return;
    }

    const trimmedRef = repReference.trim().slice(0, 120);
    const trimmedNotes = repNotes.trim().slice(0, 300);

    const newRepayment: InterUnitLoanRepayment = {
      id: `REP-${Date.now()}`,
      date: repDate.slice(0, 32),
      amount: payNum,
      paymentMethod: repMethod,
      lenderCashCoaCode: repLenderCashCoa.slice(0, 32),
      borrowerCashCoaCode: repBorrowerCashCoa.slice(0, 32),
      ...(trimmedRef ? { reference: trimmedRef } : {}),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      ...(currentUserEmail ? { recordedBy: currentUserEmail.slice(0, 150) } : {}),
    };

    const nextRepayments = [...(activeRepayLoan.repayments || []), newRepayment];
    const nextRepaidTotal = nextRepayments.reduce((s, r) => s + (Number(r.amount) || 0), 0);

    const updatedLoan: InterUnitLoan = {
      ...activeRepayLoan,
      repayments: nextRepayments,
      repaidAmount: nextRepaidTotal,
      status: computeLoanStatus(activeRepayLoan.principalAmount, nextRepaidTotal),
    };

    onSaveLoan(updatedLoan);
    setRepayLoanId(null);
  };

  const handleDeleteRepayment = (loan: InterUnitLoan, repaymentId: string) => {
    if (!window.confirm('Hapus catatan pengembalian ini? Sisa piutang/utang dan jurnal Buku Besar akan disesuaikan otomatis.')) {
      return;
    }
    const nextRepayments = (loan.repayments || []).filter((r) => r.id !== repaymentId);
    const nextRepaidTotal = nextRepayments.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const updatedLoan: InterUnitLoan = {
      ...loan,
      repayments: nextRepayments,
      repaidAmount: nextRepaidTotal,
      status: computeLoanStatus(loan.principalAmount, nextRepaidTotal),
    };
    onSaveLoan(updatedLoan);
  };

  const handleDeleteLoanClick = (loan: InterUnitLoan) => {
    if (
      !window.confirm(
        `Hapus data pinjaman ${loan.loanNumber} (${getUnitShort(loan.lenderUnit)} → ${getUnitShort(loan.borrowerUnit)} sebesar ${formatRupiah(loan.principalAmount)})? Jurnal terkait di Buku Besar dan Konsolidasi juga akan dihapus.`
      )
    ) {
      return;
    }
    if (detailLoanId === loan.id) setDetailLoanId(null);
    if (repayLoanId === loan.id) setRepayLoanId(null);
    onDeleteLoan(loan.id);
  };

  // Detail modal data
  const detailLoan = useMemo(
    () => (detailLoanId ? loans.find((l) => l.id === detailLoanId) || null : null),
    [detailLoanId, loans]
  );

  const detailJournalLegs = useMemo(() => {
    if (!detailLoan) return [];
    return generateInterUnitLoanPostings([detailLoan], coaByCode, units);
  }, [detailLoan, coaByCode, units]);

  // Excel Export (2 sheets: Daftar Pinjaman + Riwayat Pengembalian)
  const exportExcel = () => {
    const wb = XLSX.utils.book_new();

    const loanRows = filteredLoans.map((l) => ({
      'No. Bukti': l.loanNumber,
      'Tanggal Pinjam': l.date,
      'Jatuh Tempo': l.dueDate || '-',
      'Lembaga Pemberi (Piutang)': getUnitName(l.lenderUnit),
      'Akun Sumber (Pemberi)': `${l.lenderCashCoaCode} ${coaByCode.get(l.lenderCashCoaCode)?.name || ''}`,
      'Lembaga Peminjam (Utang)': getUnitName(l.borrowerUnit),
      'Akun Tujuan (Peminjam)': `${l.borrowerCashCoaCode} ${coaByCode.get(l.borrowerCashCoaCode)?.name || ''}`,
      Metode: l.paymentMethod,
      Keperluan: l.purpose,
      'Pokok Pinjaman': l.principalAmount,
      'Sudah Dikembalikan': l.repaidAmount,
      'Sisa Piutang / Utang': Math.max(0, l.principalAmount - l.repaidAmount),
      Status: l.status,
      Referensi: l.reference || '-',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(loanRows), 'Daftar Pinjaman');

    const repaymentRows: Array<Record<string, string | number>> = [];
    filteredLoans.forEach((l) => {
      (l.repayments || []).forEach((r, idx) => {
        repaymentRows.push({
          'No. Pinjaman': l.loanNumber,
          'Cicilan Ke': idx + 1,
          'Tanggal Bayar': r.date,
          'Dari (Peminjam)': getUnitShort(l.borrowerUnit),
          'Ke (Pemberi)': getUnitShort(l.lenderUnit),
          Metode: r.paymentMethod,
          Nominal: r.amount,
          Referensi: r.reference || '-',
          Catatan: r.notes || '-',
        });
      });
    });
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        repaymentRows.length > 0
          ? repaymentRows
          : [{ Info: 'Belum ada riwayat pengembalian pada filter ini.' }]
      ),
      'Riwayat Pengembalian'
    );

    XLSX.writeFile(wb, `Pinjaman_Antar_Lembaga_Al_Bilad_${todayIso}.xlsx`);
  };

  // Official PDF Export
  const exportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text((settings.name || 'YAYASAN MASJID AL BILAD').toUpperCase(), 14, 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('DAFTAR PINJAMAN DANA ANTAR-LEMBAGA (PIUTANG & UTANG INTERNAL — ELIMINASI ISAK 35)', 14, 22);
    doc.setFontSize(8.5);
    doc.text(
      `Filter Unit: ${unitFilter === 'all' ? 'Semua Lembaga' : getUnitName(unitFilter)} | Dicetak: ${new Date().toLocaleDateString('id-ID')}`,
      14,
      27
    );

    const rows = [
      ...filteredLoans.map((l) => [
        `${l.loanNumber}\n${l.date}`,
        `${getUnitShort(l.lenderUnit)} (${l.lenderCashCoaCode})`,
        `${getUnitShort(l.borrowerUnit)} (${l.borrowerCashCoaCode})`,
        l.purpose,
        formatRupiah(l.principalAmount),
        formatRupiah(l.repaidAmount),
        formatRupiah(Math.max(0, l.principalAmount - l.repaidAmount)),
        l.dueDate ? `${l.status}\nJT: ${l.dueDate}` : l.status,
      ]),
      [
        'TOTAL',
        '',
        '',
        `${filteredLoans.length} pinjaman`,
        formatRupiah(kpi.totalPrincipal),
        formatRupiah(kpi.totalRepaid),
        formatRupiah(kpi.totalRemaining),
        '',
      ],
    ];

    autoTable(doc, {
      startY: 32,
      head: [
        [
          'No. Bukti & Tgl',
          'Pemberi (Piutang)',
          'Peminjam (Utang)',
          'Keperluan',
          'Pokok',
          'Dikembalikan',
          'Sisa',
          'Status',
        ],
      ],
      body: rows,
      theme: 'grid',
      headStyles: { fillColor: [5, 150, 105] },
      styles: { fontSize: 7.5 },
    });

    doc.save(`Pinjaman_Antar_Lembaga_Al_Bilad_${todayIso}.pdf`);
  };

  const lenderCashAccounts = getCashAccountsForUnit(formLenderUnit);
  const borrowerCashAccounts = getCashAccountsForUnit(formBorrowerUnit);
  const previewPrincipal = Math.max(0, Number(formPrincipal) || 0);
  const selectedLenderCashBal = cashBalancesByCode.get(formLenderCashCoa) || 0;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white font-serif flex items-center space-x-2.5">
            <ArrowLeftRight className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>Pinjaman Dana Antar-Lembaga</span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Catat & pantau pinjaman kas/bank antar-unit (Masjid, TK Islam, Pesantren, Yayasan) lengkap dengan jurnal otomatis 2 sisi & eliminasi Konsolidasi ISAK 35
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <button
            type="button"
            onClick={openCreateForm}
            className="flex-1 sm:flex-none bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Pinjaman Baru</span>
          </button>
          <button
            type="button"
            onClick={exportExcel}
            className="flex-1 sm:flex-none bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-semibold px-4 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={exportPDF}
            className="flex-1 sm:flex-none bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Total Dana Dipinjamkan
          </p>
          <p className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
            {formatRupiah(kpi.totalPrincipal)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {filteredLoans.length} transaksi pinjaman ({kpi.paidOffCount} lunas)
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-amber-200 dark:border-amber-900/60">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Sisa Piutang / Utang Aktif
          </p>
          <p className="text-xl font-bold font-mono text-amber-700 dark:text-amber-300 mt-1 tabular-nums">
            {formatRupiah(kpi.totalRemaining)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {kpi.activeCount} pinjaman berjalan
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-emerald-200 dark:border-emerald-900/60">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Total Sudah Dikembalikan
            </p>
            <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
              {kpi.repaymentPct.toFixed(0)}%
            </span>
          </div>
          <p className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            {formatRupiah(kpi.totalRepaid)}
          </p>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all"
              style={{ width: `${kpi.repaymentPct}%` }}
            />
          </div>
        </div>

        <div
          className={`p-5 rounded-2xl shadow-sm border ${
            kpi.overdueCount > 0
              ? 'bg-rose-950 text-white border-rose-800'
              : 'bg-emerald-950 text-white border-emerald-800/70'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Status Jatuh Tempo
            </p>
            {kpi.overdueCount > 0 ? (
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            )}
          </div>
          <p className="text-xl font-bold font-serif text-white mt-1">
            {kpi.overdueCount > 0 ? `${kpi.overdueCount} Lewat Tempo` : 'Semua Terkendali'}
          </p>
          <p className="text-xs text-emerald-200/80 mt-1">
            Eliminasi ISAK 35 otomatis aktif
          </p>
        </div>
      </div>

      {/* Per-Unit Receivable & Payable Position Matrix */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white font-serif text-base">
              Posisi Piutang & Utang Antar-Unit per Lembaga
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Piutang (dana dipinjamkan ke unit lain) & Utang (dana dipinjam dari unit lain) saling meniadakan (Rp 0) di Konsolidasi Yayasan
            </p>
          </div>
          {unitFilter !== 'all' && (
            <button
              type="button"
              onClick={() => {
                setUnitFilter('all');
                setRoleFilter('all');
              }}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer self-start sm:self-auto"
            >
              Tampilkan Semua Lembaga
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {unitPositions.map((pos) => {
            const isSelected = unitFilter === pos.unit;
            return (
              <div
                key={pos.unit}
                className={`p-4 rounded-xl border transition ${
                  isSelected
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500'
                    : 'bg-slate-50/80 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setUnitFilter(isSelected ? 'all' : pos.unit);
                      setRoleFilter('all');
                    }}
                    className="font-bold text-sm text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-300 text-left truncate cursor-pointer"
                  >
                    {pos.shortName}
                  </button>
                  <span
                    className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      pos.netPosition > 0
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                        : pos.netPosition < 0
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {pos.netPosition === 0
                      ? 'Netral'
                      : pos.netPosition > 0
                      ? 'Kreditur'
                      : 'Debitur'}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-400">
                      Piutang ({pos.receivableCode})
                    </span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {formatRupiah(pos.receivableOutstanding)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-400">
                      Utang ({pos.payableCode})
                    </span>
                    <span className="font-mono font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                      {formatRupiah(pos.payableOutstanding)}
                    </span>
                  </div>
                </div>

                {onNavigateToLedger && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigateToLedger(pos.receivableCode)}
                      className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center space-x-1 cursor-pointer"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>BB Piutang</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateToLedger(pos.payableCode)}
                      className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 hover:underline flex items-center space-x-1 cursor-pointer"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>BB Utang</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Create / Edit Inter-Unit Loan Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSaveLoanSubmit}
          className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-md border-2 border-emerald-300 dark:border-emerald-800 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white font-serif text-lg">
                {editingLoan
                  ? `Edit Pinjaman Antar-Lembaga (${editingLoan.loanNumber})`
                  : 'Catat Pinjaman Dana Antar-Lembaga Baru'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Satu kali pencatatan otomatis membentuk jurnal di pembukuan Pemberi (Piutang Antar-Unit) dan Peminjam (Utang Antar-Unit)
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                setEditingLoan(null);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              aria-label="Tutup form"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {formError && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold px-4 py-3 rounded-xl">
              {formError}
            </div>
          )}

          {/* Row 1: Document Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                No. Bukti Pinjaman
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={formLoanNumber}
                onChange={(e) => setFormLoanNumber(e.target.value)}
                placeholder="PAL-202701-001"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Tanggal Pencairan
              </label>
              <input
                type="date"
                required
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Target Jatuh Tempo (Opsional)
              </label>
              <input
                type="date"
                value={formDueDate}
                onChange={(e) => setFormDueDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Metode Penyaluran
              </label>
              <select
                value={formPaymentMethod}
                onChange={(e) =>
                  handleMethodChange(e.target.value as InterUnitLoan['paymentMethod'])
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Lender <-> Borrower Flow */}
          <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-stretch">
            {/* Lender Card */}
            <div className="lg:col-span-5 p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  1. Lembaga Pemberi (Kreditur / Piutang)
                </span>
                <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
                  {getInterUnitReceivableCode(formLenderUnit)}
                </span>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Unit Pemberi Dana
                </label>
                <select
                  value={formLenderUnit}
                  onChange={(e) => handleLenderUnitChange(e.target.value as UnitType)}
                  className="w-full bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Rekening / Akun Kas Sumber
                </label>
                <select
                  value={formLenderCashCoa}
                  onChange={(e) => setFormLenderCashCoa(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 dark:text-white cursor-pointer"
                >
                  {lenderCashAccounts.map((acc) => (
                    <option key={acc.code} value={acc.code}>
                      {acc.code} — {acc.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-300 font-mono mt-1.5 flex items-center space-x-1">
                  <Wallet className="w-3 h-3" />
                  <span>Saldo saat ini: {formatRupiah(selectedLenderCashBal)}</span>
                </p>
              </div>
            </div>

            {/* Swap Button */}
            <div className="lg:col-span-1 flex items-center justify-center">
              <button
                type="button"
                onClick={handleSwapUnits}
                title="Tukar Lembaga Pemberi & Peminjam"
                className="p-2.5 rounded-full bg-slate-100 hover:bg-amber-100 dark:bg-slate-800 dark:hover:bg-amber-900/40 text-slate-700 dark:text-amber-300 border border-slate-300 dark:border-slate-700 shadow-xs transition cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {/* Borrower Card */}
            <div className="lg:col-span-5 p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  2. Lembaga Peminjam (Debitur / Utang)
                </span>
                <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-400">
                  {getInterUnitPayableCode(formBorrowerUnit)}
                </span>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Unit Penerima Pinjaman
                </label>
                <select
                  value={formBorrowerUnit}
                  onChange={(e) => handleBorrowerUnitChange(e.target.value as UnitType)}
                  className="w-full bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Rekening / Akun Kas Tujuan
                </label>
                <select
                  value={formBorrowerCashCoa}
                  onChange={(e) => setFormBorrowerCashCoa(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 dark:text-white cursor-pointer"
                >
                  {borrowerCashAccounts.map((acc) => (
                    <option key={acc.code} value={acc.code}>
                      {acc.code} — {acc.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-amber-800 dark:text-amber-300 font-mono mt-1.5 flex items-center space-x-1">
                  <Wallet className="w-3 h-3" />
                  <span>
                    Saldo saat ini: {formatRupiah(cashBalancesByCode.get(formBorrowerCashCoa) || 0)}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Row 3: Amount, Purpose, Reference, Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Nominal Pinjaman (IDR)
              </label>
              <input
                type="number"
                required
                min="0"
                step="any"
                placeholder="Mis: 15000000"
                value={formPrincipal}
                onChange={(e) => setFormPrincipal(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Keperluan / Uraian Pinjaman
              </label>
              <input
                type="text"
                required
                maxLength={400}
                placeholder="Mis: Talangan belanja konsumsi & operasional asrama bulan ini"
                value={formPurpose}
                onChange={(e) => setFormPurpose(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                No. Ref Transfer / Bukti (Opsional)
              </label>
              <input
                type="text"
                maxLength={120}
                placeholder="Mis: TRF-BSI-88291"
                value={formReference}
                onChange={(e) => setFormReference(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Catatan Kesepakatan / Skema Pengembalian (Opsional)
              </label>
              <input
                type="text"
                maxLength={500}
                placeholder="Mis: Dikembalikan setelah dana syahriyah / BOS cair maksimal 30 hari"
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Live 2-Side Journal Preview */}
          {previewPrincipal > 0 && formLenderUnit !== formBorrowerUnit && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Pratinjau Jurnal Otomatis (2 Sisi Lembaga)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                  <p className="font-bold text-emerald-800 dark:text-emerald-300">
                    Pembukuan {getUnitShort(formLenderUnit)} (Pemberi)
                  </p>
                  <div className="flex justify-between font-mono">
                    <span>D: {getInterUnitReceivableCode(formLenderUnit)} Piutang Antar-Unit</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {formatRupiah(previewPrincipal)}
                    </span>
                  </div>
                  <div className="flex justify-between font-mono pl-3 text-slate-600 dark:text-slate-400">
                    <span>K: {formLenderCashCoa} {coaByCode.get(formLenderCashCoa)?.name || 'Kas/Bank'}</span>
                    <span className="font-bold">{formatRupiah(previewPrincipal)}</span>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                  <p className="font-bold text-amber-800 dark:text-amber-300">
                    Pembukuan {getUnitShort(formBorrowerUnit)} (Peminjam)
                  </p>
                  <div className="flex justify-between font-mono">
                    <span>D: {formBorrowerCashCoa} {coaByCode.get(formBorrowerCashCoa)?.name || 'Kas/Bank'}</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {formatRupiah(previewPrincipal)}
                    </span>
                  </div>
                  <div className="flex justify-between font-mono pl-3 text-slate-600 dark:text-slate-400">
                    <span>K: {getInterUnitPayableCode(formBorrowerUnit)} Utang Antar-Unit</span>
                    <span className="font-bold">{formatRupiah(previewPrincipal)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                setEditingLoan(null);
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{editingLoan ? 'Simpan Perubahan' : 'Simpan & Posting Jurnal'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value as UnitType | 'all')}
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <option value="all">Semua Lembaga</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.shortName}
              </option>
            ))}
          </select>

          {unitFilter !== 'all' && (
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | 'lender' | 'borrower')}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <option value="all">Semua Peran (Piutang & Utang)</option>
              <option value="lender">Sebagai Pemberi (Piutang)</option>
              <option value="borrower">Sebagai Peminjam (Utang)</option>
            </select>
          )}

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | InterUnitLoanStatus | 'overdue')
            }
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="Aktif">Aktif (Belum Dibayar)</option>
            <option value="Cicilan">Dalam Cicilan</option>
            <option value="Lunas">Lunas</option>
            <option value="overdue">Lewat Jatuh Tempo</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari no. bukti, keperluan, unit..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          {(unitFilter !== 'all' ||
            roleFilter !== 'all' ||
            statusFilter !== 'all' ||
            searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setUnitFilter('all');
                setRoleFilter('all');
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900 flex items-center space-x-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Main High-Contrast Loans Table */}
      <div className={TABLE_WRAPPER_CLASS}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className={TABLE_THEAD_ROW_CLASS}>
                <th className="py-3.5 px-4 whitespace-nowrap">Tanggal & No. Bukti</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Pemberi → Peminjam</th>
                <th className="py-3.5 px-4 min-w-[200px]">Keperluan</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Pokok Pinjaman</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Dikembalikan</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Sisa Piutang/Utang</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className={TABLE_TBODY_CLASS}>
              {filteredLoans.map((loan, index) => {
                const remaining = Math.max(0, loan.principalAmount - loan.repaidAmount);
                const pct =
                  loan.principalAmount > 0
                    ? Math.min(100, (loan.repaidAmount / loan.principalAmount) * 100)
                    : 0;
                const overdue = isOverdue(loan);
                const repCount = (loan.repayments || []).length;

                return (
                  <tr key={loan.id} className={getAlternatingRowClass(index)}>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-bold text-black dark:text-slate-100 tabular-nums">
                        {loan.date}
                      </div>
                      <div className="text-[11px] font-mono font-semibold text-black/80 dark:text-emerald-400">
                        {loan.loanNumber}
                      </div>
                      {loan.dueDate && (
                        <div
                          className={`text-[10px] font-mono mt-0.5 flex items-center space-x-1 ${
                            overdue
                              ? 'text-rose-800 dark:text-rose-400 font-bold'
                              : 'text-black/75 dark:text-slate-400'
                          }`}
                        >
                          <Calendar className="w-3 h-3" />
                          <span>JT: {loan.dueDate}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center space-x-1.5 font-bold text-black dark:text-white">
                        <span className="px-2 py-0.5 rounded bg-white/85 dark:bg-emerald-950/70 text-black dark:text-emerald-300 border border-black/20 dark:border-emerald-700 text-[11px]">
                          {getUnitShort(loan.lenderUnit)}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-black/70 dark:text-slate-400 shrink-0" />
                        <span className="px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-950/70 text-black dark:text-amber-300 border border-black/20 dark:border-amber-700 text-[11px]">
                          {getUnitShort(loan.borrowerUnit)}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-black/80 dark:text-slate-400 mt-1">
                        {loan.lenderCashCoaCode} → {loan.borrowerCashCoaCode} ({loan.paymentMethod})
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-black dark:text-slate-100 line-clamp-2">
                        {loan.purpose}
                      </div>
                      {(loan.reference || repCount > 0) && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px]">
                          {loan.reference && (
                            <span className="font-mono px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-800 text-black dark:text-slate-300 border border-black/20 dark:border-slate-700">
                              Ref: {loan.reference}
                            </span>
                          )}
                          {repCount > 0 && (
                            <span className="font-semibold px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-800 text-black dark:text-emerald-300 border border-black/20 dark:border-slate-700">
                              {repCount}x pembayaran
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-black dark:text-white whitespace-nowrap">
                      {formatRupiah(loan.principalAmount)}
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="font-mono font-bold tabular-nums text-black dark:text-emerald-400">
                        {formatRupiah(loan.repaidAmount)}
                      </div>
                      <div className="w-24 ml-auto h-1.5 bg-white/90 dark:bg-slate-700 rounded-full overflow-hidden mt-1 border border-black/15 dark:border-slate-600">
                        <div
                          className="h-full bg-emerald-700 dark:bg-emerald-400 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-extrabold tabular-nums text-black dark:text-amber-300 whitespace-nowrap">
                      {formatRupiah(remaining)}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                            loan.status === 'Lunas'
                              ? 'bg-emerald-700 text-white border-emerald-900 dark:bg-emerald-900/70 dark:text-emerald-300 dark:border-emerald-700'
                              : loan.status === 'Cicilan'
                              ? 'bg-amber-400 text-black border-amber-700 dark:bg-amber-900/60 dark:text-amber-300 dark:border-amber-700'
                              : 'bg-white text-black border-black/40 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600'
                          }`}
                        >
                          {loan.status === 'Lunas' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          <span>{loan.status}</span>
                        </span>
                        {overdue && (
                          <span className="inline-flex items-center space-x-1 text-[10px] font-extrabold px-2 py-0.5 rounded bg-rose-700 text-white">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Lewat Tempo</span>
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        {loan.status !== 'Lunas' && (
                          <button
                            type="button"
                            onClick={() => openRepayModal(loan)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold shadow-xs flex items-center space-x-1 cursor-pointer"
                            title="Catat Pengembalian / Pelunasan"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            <span>Bayar</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setDetailLoanId(loan.id);
                            setDetailTab('history');
                          }}
                          className="p-1.5 rounded-lg bg-white/90 hover:bg-white dark:bg-slate-800 dark:hover:bg-slate-700 text-black dark:text-slate-200 border border-black/25 dark:border-slate-600 cursor-pointer"
                          title="Lihat Riwayat Pengembalian & Jurnal Otomatis"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isDateLocked(loan.date)}
                          onClick={() => !isDateLocked(loan.date) && openEditForm(loan)}
                          className="p-1.5 rounded-lg bg-white/90 hover:bg-white dark:bg-slate-800 dark:hover:bg-slate-700 text-black dark:text-amber-300 border border-black/25 dark:border-slate-600 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          title={
                            isDateLocked(loan.date)
                              ? `Periode ${loan.date.slice(0, 7)} sudah Tutup Buku`
                              : 'Edit Pinjaman'
                          }
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            isDateLocked(loan.date) ||
                            (loan.repayments || []).some((r) => isDateLocked(r.date))
                          }
                          onClick={() => {
                            if (
                              isDateLocked(loan.date) ||
                              (loan.repayments || []).some((r) => isDateLocked(r.date))
                            )
                              return;
                            handleDeleteLoanClick(loan);
                          }}
                          className="p-1.5 rounded-lg bg-white/90 hover:bg-rose-100 dark:bg-slate-800 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-black/25 dark:border-slate-600 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          title={
                            isDateLocked(loan.date) ||
                            (loan.repayments || []).some((r) => isDateLocked(r.date))
                              ? 'Pinjaman atau cicilannya berada pada periode Tutup Buku'
                              : 'Hapus Pinjaman'
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredLoans.length === 0 && (
                <tr className={TABLE_EMPTY_ROW_CLASS}>
                  <td colSpan={8} className="py-12 text-center font-medium text-sm">
                    Belum ada catatan pinjaman dana antar-lembaga yang sesuai filter. Klik{' '}
                    <strong>Catat Pinjaman Baru</strong> untuk memulai.
                  </td>
                </tr>
              )}
            </tbody>
            {filteredLoans.length > 0 && (
              <tfoot>
                <tr className={TABLE_TFOOT_ROW_CLASS}>
                  <td colSpan={3} className="py-3.5 px-4 text-xs uppercase tracking-wider">
                    Total ({filteredLoans.length} Pinjaman Antar-Lembaga)
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatRupiah(kpi.totalPrincipal)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-300">
                    {formatRupiah(kpi.totalRepaid)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-amber-300">
                    {formatRupiah(kpi.totalRemaining)}
                  </td>
                  <td colSpan={2} className="py-3.5 px-4 text-right text-xs text-slate-300">
                    {kpi.repaymentPct.toFixed(1)}% kembali
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* REPAYMENT MODAL */}
      {activeRepayLoan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs">
          <form
            onSubmit={handleSaveRepaymentSubmit}
            className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[92vh] flex flex-col"
          >
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-emerald-950 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold font-serif text-lg flex items-center space-x-2">
                  <Banknote className="w-5 h-5 text-amber-400" />
                  <span>Catat Pengembalian / Pelunasan</span>
                </h3>
                <p className="text-xs text-emerald-200 mt-0.5">
                  {activeRepayLoan.loanNumber} — {getUnitShort(activeRepayLoan.borrowerUnit)}{' '}
                  mengembalikan ke {getUnitShort(activeRepayLoan.lenderUnit)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRepayLoanId(null)}
                className="p-1.5 rounded-lg text-emerald-200 hover:bg-emerald-900 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {/* Summary banner */}
              {(() => {
                const remaining = Math.max(
                  0,
                  activeRepayLoan.principalAmount - activeRepayLoan.repaidAmount
                );
                return (
                  <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs space-y-0.5">
                      <p className="text-slate-600 dark:text-slate-400">
                        Pokok: <strong className="font-mono">{formatRupiah(activeRepayLoan.principalAmount)}</strong>{' '}
                        | Sudah Kembali:{' '}
                        <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                          {formatRupiah(activeRepayLoan.repaidAmount)}
                        </strong>
                      </p>
                      <p className="text-sm font-bold text-amber-900 dark:text-amber-300">
                        Sisa Pinjaman: <span className="font-mono">{formatRupiah(remaining)}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRepAmount(String(remaining))}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-emerald-950 text-xs font-bold shadow-xs cursor-pointer whitespace-nowrap"
                    >
                      Lunasi Penuh (100%)
                    </button>
                  </div>
                );
              })()}

              {repError && (
                <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold px-4 py-3 rounded-xl">
                  {repError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                    Tanggal Bayar
                  </label>
                  <input
                    type="date"
                    required
                    value={repDate}
                    onChange={(e) => setRepDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                    Nominal Pengembalian (IDR)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={repAmount}
                    onChange={(e) => setRepAmount(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-mono font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                    Metode Bayar
                  </label>
                  <select
                    value={repMethod}
                    onChange={(e) =>
                      handleRepayMethodChange(e.target.value as InterUnitLoan['paymentMethod'])
                    }
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Rekening Sumber — {getUnitShort(activeRepayLoan.borrowerUnit)} (Peminjam)
                  </label>
                  <select
                    value={repBorrowerCashCoa}
                    onChange={(e) => setRepBorrowerCashCoa(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white cursor-pointer"
                  >
                    {getCashAccountsForUnit(activeRepayLoan.borrowerUnit).map((acc) => (
                      <option key={acc.code} value={acc.code}>
                        {acc.code} — {acc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Rekening Tujuan — {getUnitShort(activeRepayLoan.lenderUnit)} (Pemberi)
                  </label>
                  <select
                    value={repLenderCashCoa}
                    onChange={(e) => setRepLenderCashCoa(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white cursor-pointer"
                  >
                    {getCashAccountsForUnit(activeRepayLoan.lenderUnit).map((acc) => (
                      <option key={acc.code} value={acc.code}>
                        {acc.code} — {acc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    No. Bukti / Ref Transfer (Opsional)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    placeholder="Mis: TRF-LUNAS-01"
                    value={repReference}
                    onChange={(e) => setRepReference(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Catatan Pengembalian (Opsional)
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    placeholder="Mis: Cicilan tahap 1 / Pelunasan penuh"
                    value={repNotes}
                    onChange={(e) => setRepNotes(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-3 bg-slate-50 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setRepayLoanId(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Simpan Pengembalian</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DETAIL, REPAYMENT HISTORY & AUTOMATIC JOURNAL MODAL */}
      {detailLoan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs">
          <div className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[92vh] flex flex-col">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-emerald-950 text-white flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-amber-400 text-emerald-950">
                    {detailLoan.loanNumber}
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-900 text-emerald-200">
                    {detailLoan.status}
                  </span>
                </div>
                <h3 className="font-bold font-serif text-lg mt-1.5">
                  {getUnitName(detailLoan.lenderUnit)} → {getUnitName(detailLoan.borrowerUnit)}
                </h3>
                <p className="text-xs text-emerald-200 mt-0.5">{detailLoan.purpose}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailLoanId(null)}
                className="p-1.5 rounded-lg text-emerald-200 hover:bg-emerald-900 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto">
              {/* Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <p className="text-[11px] font-bold uppercase text-slate-400">Pokok Pinjaman</p>
                  <p className="text-base font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                    {formatRupiah(detailLoan.principalAmount)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Tanggal: {detailLoan.date}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                  <p className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                    Sudah Dikembalikan
                  </p>
                  <p className="text-base font-mono font-bold text-emerald-800 dark:text-emerald-300 mt-0.5">
                    {formatRupiah(detailLoan.repaidAmount)}
                  </p>
                  <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
                    {(detailLoan.repayments || []).length}x transaksi pengembalian
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                  <p className="text-[11px] font-bold uppercase text-amber-700 dark:text-amber-400">
                    Sisa Piutang / Utang
                  </p>
                  <p className="text-base font-mono font-bold text-amber-800 dark:text-amber-300 mt-0.5">
                    {formatRupiah(Math.max(0, detailLoan.principalAmount - detailLoan.repaidAmount))}
                  </p>
                  <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 mt-0.5">
                    Jatuh Tempo: {detailLoan.dueDate || 'Fleksibel'}
                  </p>
                </div>
              </div>

              {detailLoan.notes && (
                <div className="text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-slate-700 dark:text-slate-300">
                  <strong>Catatan:</strong> {detailLoan.notes}
                </div>
              )}

              {/* Sub-tab switcher */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setDetailTab('history')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                      detailTab === 'history'
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Riwayat Pengembalian ({(detailLoan.repayments || []).length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailTab('journal')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                      detailTab === 'journal'
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Jurnal Otomatis ({detailJournalLegs.length} baris)</span>
                  </button>
                </div>

                {detailLoan.status !== 'Lunas' && (
                  <button
                    type="button"
                    onClick={() => openRepayModal(detailLoan)}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-emerald-950 text-xs font-bold shadow-xs flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Catat Cicilan / Pelunasan</span>
                  </button>
                )}
              </div>

              {/* Tab 1: Repayment History */}
              {detailTab === 'history' && (
                <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-700">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className={TABLE_THEAD_ROW_CLASS}>
                        <th className="py-2.5 px-3">Tanggal</th>
                        <th className="py-2.5 px-3">Alur Rekening</th>
                        <th className="py-2.5 px-3">Referensi & Catatan</th>
                        <th className="py-2.5 px-3 text-right">Nominal</th>
                        <th className="py-2.5 px-3 text-center">Hapus</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_TBODY_CLASS}>
                      {(detailLoan.repayments || []).map((rep, idx) => (
                        <tr key={rep.id} className={getAlternatingRowClass(idx)}>
                          <td className="py-2.5 px-3 font-bold tabular-nums whitespace-nowrap">
                            {rep.date}
                          </td>
                          <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                            {rep.borrowerCashCoaCode} → {rep.lenderCashCoaCode} ({rep.paymentMethod})
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-mono font-semibold">{rep.reference || '-'}</span>
                            {rep.notes && (
                              <span className="block text-[11px] text-black/80 dark:text-slate-400">
                                {rep.notes}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                            {formatRupiah(rep.amount)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {isDateLocked(rep.date) ? (
                              <span
                                className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300"
                                title={`Periode ${rep.date.slice(0, 7)} sudah Tutup Buku`}
                              >
                                <Lock className="w-3 h-3" />
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleDeleteRepayment(detailLoan, rep.id)}
                                className="p-1 rounded-lg text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/60 cursor-pointer"
                                title="Batalkan / Hapus Pengembalian Ini"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                      {(detailLoan.repayments || []).length === 0 && (
                        <tr className={TABLE_EMPTY_ROW_CLASS}>
                          <td colSpan={5} className="py-8 text-center font-medium">
                            Belum ada pengembalian yang tercatat untuk pinjaman ini.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Tab 2: Automatic 2-Side Journal Entries */}
              {detailTab === 'journal' && (
                <div className="space-y-3">
                  <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-700">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className={TABLE_THEAD_ROW_CLASS}>
                          <th className="py-2.5 px-3">Tanggal & Ref</th>
                          <th className="py-2.5 px-3">Unit</th>
                          <th className="py-2.5 px-3">Akun COA</th>
                          <th className="py-2.5 px-3 text-right">Debit</th>
                          <th className="py-2.5 px-3 text-right">Kredit</th>
                        </tr>
                      </thead>
                      <tbody className={TABLE_TBODY_CLASS}>
                        {detailJournalLegs.map((leg, idx) => (
                          <tr key={leg.id} className={getAlternatingRowClass(idx)}>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <div className="font-bold tabular-nums">{leg.date}</div>
                              <div className="font-mono text-[10px] text-black/75 dark:text-slate-400">
                                {leg.ref}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-semibold whitespace-nowrap">
                              {getUnitShort(leg.unit)}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className={`font-bold ${leg.credit > 0 ? 'pl-4' : ''}`}>
                                <span className="font-mono mr-1.5">{leg.accountCode}</span>
                                {leg.accountName}
                              </div>
                              <div className="text-[11px] text-black/80 dark:text-slate-400">
                                {leg.description}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                              {leg.debit > 0 ? formatRupiah(leg.debit) : '-'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                              {leg.credit > 0 ? formatRupiah(leg.credit) : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {onNavigateToLedger && (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDetailLoanId(null);
                          onNavigateToLedger(getInterUnitReceivableCode(detailLoan.lenderUnit));
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold flex items-center space-x-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>
                          Buka Buku Besar Piutang {getUnitShort(detailLoan.lenderUnit)}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDetailLoanId(null);
                          onNavigateToLedger(getInterUnitPayableCode(detailLoan.borrowerUnit));
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold flex items-center space-x-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>
                          Buka Buku Besar Utang {getUnitShort(detailLoan.borrowerUnit)}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end bg-slate-50 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setDetailLoanId(null)}
                className="px-5 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white text-sm font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
