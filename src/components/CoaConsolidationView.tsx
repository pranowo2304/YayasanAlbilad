import React, { useState, useMemo, useEffect } from 'react';
import {
  CoaAccount,
  CoaCategoryGroup,
  CoaNormalBalance,
  JournalAdjustment,
  InterUnitLoan,
  Transaction,
  UnitType,
  FoundationSettings,
} from '../types';
import { UNITS_DATA } from '../data/seedData';
import { CONSOLIDATION_GROUPS, resolveChartOfAccounts } from '../data/coaData';
import { generateInterUnitLoanPostings } from '../utils/interUnitLoanPostings';
import {
  Layers,
  GitMerge,
  Plus,
  Edit3,
  Trash2,
  Search,
  FileSpreadsheet,
  Printer,
  Check,
  X,
  Building2,
  ChevronDown,
  ChevronRight,
  BookMarked,
  Calendar,
  ArrowRightLeft,
  CloudUpload,
  Loader2,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  TABLE_WRAPPER_CLASS,
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  TABLE_SUBTOTAL_ROW_CLASS,
  TABLE_TFOOT_ROW_CLASS,
  TABLE_EMPTY_ROW_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';

interface CoaConsolidationViewProps {
  coaAccounts: CoaAccount[];
  transactions: Transaction[];
  adjustments?: JournalAdjustment[];
  interUnitLoans?: InterUnitLoan[];
  selectedUnitFilter: UnitType | 'all';
  settings: FoundationSettings;
  onSaveCoaAccount: (account: CoaAccount) => void;
  onDeleteCoaAccount: (id: string) => void;
  onSyncAllCoaToFirestore?: () => Promise<{ ok: boolean; count: number; error?: string }>;
  onNavigateToLedger?: (accountCode: string) => void;
}

const GROUP_META: Record<
  CoaCategoryGroup,
  { number: string; label: string; badge: string; defaultNormal: CoaNormalBalance }
> = {
  aset: {
    number: '1',
    label: 'Aset',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
    defaultNormal: 'debit',
  },
  liabilitas: {
    number: '2',
    label: 'Liabilitas',
    badge: 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300',
    defaultNormal: 'kredit',
  },
  aset_neto: {
    number: '3',
    label: 'Aset Neto',
    badge: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300',
    defaultNormal: 'kredit',
  },
  pendapatan: {
    number: '4',
    label: 'Pendapatan',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300',
    defaultNormal: 'kredit',
  },
  beban: {
    number: '5',
    label: 'Beban',
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300',
    defaultNormal: 'debit',
  },
};

const GROUP_ORDER: CoaCategoryGroup[] = ['aset', 'liabilitas', 'aset_neto', 'pendapatan', 'beban'];

export const CoaConsolidationView: React.FC<CoaConsolidationViewProps> = ({
  coaAccounts,
  transactions,
  adjustments = [],
  interUnitLoans = [],
  selectedUnitFilter,
  settings,
  onSaveCoaAccount,
  onDeleteCoaAccount,
  onSyncAllCoaToFirestore,
  onNavigateToLedger,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'consolidation' | 'coa' | 'guide'>('consolidation');
  const [unitFilter, setUnitFilter] = useState<UnitType | 'all'>(selectedUnitFilter);
  const [groupFilter, setGroupFilter] = useState<'all' | CoaCategoryGroup>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [applyElimination, setApplyElimination] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [isSyncingCoa, setIsSyncingCoa] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form Modal State (Add / Edit COA Account)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<CoaAccount | null>(null);
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formGroup, setFormGroup] = useState<CoaCategoryGroup>('pendapatan');
  const [formUnit, setFormUnit] = useState<UnitType>('masjid');
  const [formConsolCode, setFormConsolCode] = useState('4-100');
  const [formOpeningBalance, setFormOpeningBalance] = useState('0');
  const [formMappedCategory, setFormMappedCategory] = useState('');
  const [formIsElimination, setFormIsElimination] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setUnitFilter(selectedUnitFilter);
  }, [selectedUnitFilter]);

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  // Resolve full COA and calculate each account's live balance from openingBalance + transactions
  const { accounts, balancesByCode } = useMemo(() => {
    const resolved = resolveChartOfAccounts(coaAccounts, transactions);
    const balMap = new Map<
      string,
      { opening: number; debit: number; credit: number; ending: number; txCount: number }
    >();

    resolved.accounts.forEach((acc) => {
      balMap.set(acc.code, {
        opening: acc.openingBalance || 0,
        debit: 0,
        credit: 0,
        ending: acc.openingBalance || 0,
        txCount: 0,
      });
    });

    const accByCode = new Map<string, CoaAccount>();
    resolved.accounts.forEach((acc) => accByCode.set(acc.code, acc));

    const applyPosting = (
      acc: CoaAccount,
      debit: number,
      credit: number,
      isBeforeStart: boolean
    ) => {
      const entry = balMap.get(acc.code);
      if (!entry) return;
      const delta = acc.normalBalance === 'debit' ? debit - credit : credit - debit;
      if (isBeforeStart) {
        entry.opening += delta;
      } else {
        entry.debit += debit;
        entry.credit += credit;
        entry.txCount += 1;
      }
      entry.ending += delta;
    };

    transactions.forEach((trx) => {
      if (endDate && trx.date > endDate) return;

      const cashAcc = resolved.getCashAccount(trx.unit, trx.paymentMethod, trx.cashCoaCode);
      const catAcc = resolved.getCategoryAccount(trx.unit, trx.type, trx.category, trx.coaCode);
      const isBeforeStart = Boolean(startDate && trx.date < startDate);

      if (trx.type === 'in') {
        applyPosting(cashAcc, trx.amount, 0, isBeforeStart);
        applyPosting(catAcc, 0, trx.amount, isBeforeStart);
      } else {
        applyPosting(catAcc, trx.amount, 0, isBeforeStart);
        applyPosting(cashAcc, 0, trx.amount, isBeforeStart);
      }
    });

    adjustments
      .filter((adj) => adj.status === 'Posted')
      .forEach((adj) => {
        if (endDate && adj.date > endDate) return;
        const isBeforeStart = Boolean(startDate && adj.date < startDate);
        adj.lines.forEach((line) => {
          const acc = accByCode.get(line.accountCode);
          if (!acc) return;
          applyPosting(acc, Number(line.debit) || 0, Number(line.credit) || 0, isBeforeStart);
        });
      });

    const loanLegs = generateInterUnitLoanPostings(interUnitLoans, accByCode);
    loanLegs.forEach((leg) => {
      if (endDate && leg.date > endDate) return;
      const acc = accByCode.get(leg.accountCode);
      if (!acc) return;
      const isBeforeStart = Boolean(startDate && leg.date < startDate);
      applyPosting(acc, leg.debit, leg.credit, isBeforeStart);
    });

    return { accounts: resolved.accounts, balancesByCode: balMap };
  }, [coaAccounts, transactions, adjustments, interUnitLoans, startDate, endDate]);

  // Filtered COA list for Tab 2
  const filteredAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      if (unitFilter !== 'all' && acc.unit !== unitFilter) return false;
      if (groupFilter !== 'all' && acc.group !== groupFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          acc.code.toLowerCase().includes(q) ||
          acc.name.toLowerCase().includes(q) ||
          acc.consolidationCode.toLowerCase().includes(q) ||
          acc.consolidationName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [accounts, unitFilter, groupFilter, searchQuery]);

  // Build Consolidation Worksheet grouped by ISAK 35 section -> Consolidation Line
  const consolidationData = useMemo(() => {
    const lineMap = new Map<
      string,
      {
        code: string;
        name: string;
        group: CoaCategoryGroup;
        masjid: number;
        tk: number;
        pesantren: number;
        yayasan: number;
        elimination: number;
        consolidated: number;
        childAccounts: Array<{ account: CoaAccount; balance: number }>;
      }
    >();

    // Seed all standard consolidation lines so the structure is always complete & readable
    CONSOLIDATION_GROUPS.forEach((cg) => {
      lineMap.set(cg.code, {
        code: cg.code,
        name: cg.name,
        group: cg.group,
        masjid: 0,
        tk: 0,
        pesantren: 0,
        yayasan: 0,
        elimination: 0,
        consolidated: 0,
        childAccounts: [],
      });
    });

    accounts.forEach((acc) => {
      const rawBal = balancesByCode.get(acc.code)?.ending || 0;
      const groupNormal = GROUP_META[acc.group].defaultNormal;
      const bal = acc.normalBalance === groupNormal ? rawBal : -rawBal;
      if (!lineMap.has(acc.consolidationCode)) {
        lineMap.set(acc.consolidationCode, {
          code: acc.consolidationCode,
          name: acc.consolidationName,
          group: acc.group,
          masjid: 0,
          tk: 0,
          pesantren: 0,
          yayasan: 0,
          elimination: 0,
          consolidated: 0,
          childAccounts: [],
        });
      }
      const line = lineMap.get(acc.consolidationCode)!;
      line[acc.unit] += bal;
      if (acc.isInterUnitElimination) {
        line.elimination += bal;
      }
      line.childAccounts.push({ account: acc, balance: bal });
    });

    lineMap.forEach((line) => {
      const gross = line.masjid + line.tk + line.pesantren + line.yayasan;
      line.consolidated = applyElimination ? gross - line.elimination : gross;
    });

    const sections = GROUP_ORDER.map((grp) => {
      const lines = Array.from(lineMap.values())
        .filter((l) => l.group === grp)
        .sort((a, b) => a.code.localeCompare(b.code));
      const subtotal = lines.reduce(
        (acc, l) => ({
          masjid: acc.masjid + l.masjid,
          tk: acc.tk + l.tk,
          pesantren: acc.pesantren + l.pesantren,
          yayasan: acc.yayasan + l.yayasan,
          elimination: acc.elimination + l.elimination,
          consolidated: acc.consolidated + l.consolidated,
        }),
        { masjid: 0, tk: 0, pesantren: 0, yayasan: 0, elimination: 0, consolidated: 0 }
      );
      return { group: grp, lines, subtotal };
    });

    const incomeSection = sections.find((s) => s.group === 'pendapatan')!.subtotal;
    const expenseSection = sections.find((s) => s.group === 'beban')!.subtotal;
    const netSurplus = {
      masjid: incomeSection.masjid - expenseSection.masjid,
      tk: incomeSection.tk - expenseSection.tk,
      pesantren: incomeSection.pesantren - expenseSection.pesantren,
      yayasan: incomeSection.yayasan - expenseSection.yayasan,
      elimination: incomeSection.elimination - expenseSection.elimination,
      consolidated: incomeSection.consolidated - expenseSection.consolidated,
    };

    const assetSection = sections.find((s) => s.group === 'aset')!.subtotal;

    return { sections, netSurplus, assetSection, incomeSection, expenseSection };
  }, [accounts, balancesByCode, applyElimination]);

  const unitCounts = useMemo(() => {
    const counts: Record<UnitType, number> = { masjid: 0, tk: 0, pesantren: 0, yayasan: 0 };
    accounts.forEach((a) => {
      counts[a.unit] = (counts[a.unit] || 0) + 1;
    });
    return counts;
  }, [accounts]);

  const openAddForm = () => {
    setEditingAccount(null);
    const defaultUnit: UnitType = unitFilter === 'all' ? 'masjid' : unitFilter;
    const unitDigit = defaultUnit === 'yayasan' ? '0' : defaultUnit === 'masjid' ? '1' : defaultUnit === 'tk' ? '2' : '3';
    setFormGroup('pendapatan');
    setFormUnit(defaultUnit);
    setFormCode(`4-${unitDigit}10`);
    setFormName('');
    setFormConsolCode('4-100');
    setFormOpeningBalance('0');
    setFormMappedCategory('');
    setFormIsElimination(false);
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (acc: CoaAccount) => {
    setEditingAccount(acc);
    setFormCode(acc.code);
    setFormName(acc.name);
    setFormGroup(acc.group);
    setFormUnit(acc.unit);
    setFormConsolCode(acc.consolidationCode);
    setFormOpeningBalance(String(acc.openingBalance || 0));
    setFormMappedCategory(acc.mappedCategory || '');
    setFormIsElimination(Boolean(acc.isInterUnitElimination));
    setFormError('');
    setIsFormOpen(true);
  };

  const handleGroupChange = (newGroup: CoaCategoryGroup) => {
    setFormGroup(newGroup);
    const firstConsol = CONSOLIDATION_GROUPS.find((c) => c.group === newGroup);
    if (firstConsol) setFormConsolCode(firstConsol.code);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = formCode.trim();
    const trimmedName = formName.trim();
    if (!trimmedCode || !trimmedName) {
      setFormError('Kode akun dan nama akun wajib diisi.');
      return;
    }

    const duplicate = coaAccounts.find(
      (a) => a.code.toLowerCase() === trimmedCode.toLowerCase() && a.id !== editingAccount?.id
    );
    if (duplicate) {
      setFormError(`Kode akun ${trimmedCode} sudah digunakan oleh "${duplicate.name}".`);
      return;
    }

    const consolObj = CONSOLIDATION_GROUPS.find((c) => c.code === formConsolCode);
    const cleanId =
      editingAccount?.id || `COA-${trimmedCode.replace(/[^a-zA-Z0-9]/g, '')}-${Date.now().toString().slice(-3)}`;

    const newAccount: CoaAccount = {
      id: cleanId,
      code: trimmedCode,
      name: trimmedName,
      group: formGroup,
      normalBalance: GROUP_META[formGroup].defaultNormal,
      unit: formUnit,
      consolidationCode: consolObj?.code || formConsolCode,
      consolidationName: consolObj?.name || 'Pos Konsolidasi Yayasan',
      mappedCategory: formMappedCategory.trim() || undefined,
      mappedPaymentMethod: editingAccount?.mappedPaymentMethod,
      isInterUnitElimination: formIsElimination,
      openingBalance: Number(formOpeningBalance) || 0,
      status: 'Aktif',
    };

    onSaveCoaAccount(newAccount);
    setIsFormOpen(false);
    setEditingAccount(null);
  };

  const toggleExpand = (code: string) => {
    setExpandedGroups((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  // Multi-sheet Excel Export (Consolidation + All COA + 4 Separate Unit Sheets)
  const exportExcel = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Kertas Kerja Konsolidasi Yayasan Pusat
    const consolRows: Record<string, string | number>[] = [];
    consolidationData.sections.forEach((sec) => {
      sec.lines.forEach((l) => {
        consolRows.push({
          Klasifikasi: `${GROUP_META[sec.group].number} - ${GROUP_META[sec.group].label}`,
          'Kode Pos': l.code,
          'Pos Konsolidasi': l.name,
          'Masjid Al Bilad': l.masjid,
          'TK Islam Al Bilad': l.tk,
          'Pesantren Al Bilad': l.pesantren,
          'Yayasan Pusat': l.yayasan,
          'Eliminasi Antar-Unit': l.elimination,
          'Total Konsolidasi': l.consolidated,
        });
      });
      consolRows.push({
        Klasifikasi: `SUBTOTAL ${GROUP_META[sec.group].label.toUpperCase()}`,
        'Kode Pos': '',
        'Pos Konsolidasi': '',
        'Masjid Al Bilad': sec.subtotal.masjid,
        'TK Islam Al Bilad': sec.subtotal.tk,
        'Pesantren Al Bilad': sec.subtotal.pesantren,
        'Yayasan Pusat': sec.subtotal.yayasan,
        'Eliminasi Antar-Unit': sec.subtotal.elimination,
        'Total Konsolidasi': sec.subtotal.consolidated,
      });
    });
    consolRows.push({
      Klasifikasi: 'SURPLUS / (DEFISIT) BERSIH',
      'Kode Pos': '',
      'Pos Konsolidasi': 'Pendapatan - Beban',
      'Masjid Al Bilad': consolidationData.netSurplus.masjid,
      'TK Islam Al Bilad': consolidationData.netSurplus.tk,
      'Pesantren Al Bilad': consolidationData.netSurplus.pesantren,
      'Yayasan Pusat': consolidationData.netSurplus.yayasan,
      'Eliminasi Antar-Unit': consolidationData.netSurplus.elimination,
      'Total Konsolidasi': consolidationData.netSurplus.consolidated,
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(consolRows), 'Konsolidasi Yayasan');

    const mapCoaSheet = (list: CoaAccount[]) =>
      list.map((a) => {
        const b = balancesByCode.get(a.code);
        return {
          'Kode Akun': a.code,
          'Nama Akun': a.name,
          Klasifikasi: GROUP_META[a.group].label,
          'Saldo Normal': a.normalBalance.toUpperCase(),
          'Unit Lembaga': UNITS_DATA.find((u) => u.id === a.unit)?.name || a.unit,
          'Kode Konsolidasi': a.consolidationCode,
          'Pos Konsolidasi Yayasan': a.consolidationName,
          'Eliminasi Antar-Unit': a.isInterUnitElimination ? 'Ya' : 'Tidak',
          'Saldo Awal': b?.opening || 0,
          'Saldo Berjalan': b?.ending || 0,
        };
      });

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mapCoaSheet(accounts)), 'Master COA Gabungan');
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(mapCoaSheet(accounts.filter((a) => a.unit === 'masjid'))),
      'COA Masjid'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(mapCoaSheet(accounts.filter((a) => a.unit === 'tk'))),
      'COA TK Islam'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(mapCoaSheet(accounts.filter((a) => a.unit === 'pesantren'))),
      'COA Pesantren'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(mapCoaSheet(accounts.filter((a) => a.unit === 'yayasan'))),
      'COA Yayasan Pusat'
    );

    XLSX.writeFile(wb, `COA_dan_Konsolidasi_Al_Bilad_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // Landscape Official PDF Export
  const exportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    const periodLabel =
      startDate || endDate
        ? `Periode: ${startDate || 'Awal'} s/d ${endDate || 'Sekarang'}`
        : 'Periode: Seluruh Data Aktif';

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text((settings.name || 'YAYASAN MASJID AL BILAD').toUpperCase(), 14, 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(
      activeSubTab === 'coa'
        ? 'DAFTAR AKUN (CHART OF ACCOUNTS) — 3 LEMBAGA & YAYASAN PUSAT (ISAK 35)'
        : 'KERTAS KERJA KONSOLIDASI KEUANGAN — MASJID, TK ISLAM, PESANTREN & YAYASAN PUSAT',
      14,
      22
    );
    doc.setFontSize(8.5);
    doc.text(`${periodLabel} | Dicetak: ${new Date().toLocaleDateString('id-ID')}`, 14, 27);

    if (activeSubTab === 'coa') {
      autoTable(doc, {
        startY: 32,
        head: [['Kode', 'Nama Akun', 'Klasifikasi', 'Unit Lembaga', 'Pos Konsolidasi Yayasan', 'Normal', 'Saldo']],
        body: filteredAccounts.map((a) => [
          a.code,
          a.name,
          GROUP_META[a.group].label,
          UNITS_DATA.find((u) => u.id === a.unit)?.shortName || a.unit,
          `${a.consolidationCode} ${a.consolidationName}`,
          a.normalBalance.toUpperCase(),
          formatRupiah(balancesByCode.get(a.code)?.ending || 0),
        ]),
        theme: 'striped',
        headStyles: { fillColor: [5, 150, 105] },
        styles: { fontSize: 7.5 },
      });
    } else {
      const rows: string[][] = [];
      consolidationData.sections.forEach((sec) => {
        sec.lines.forEach((l) => {
          rows.push([
            `${l.code} ${l.name}`,
            formatRupiah(l.masjid),
            formatRupiah(l.tk),
            formatRupiah(l.pesantren),
            formatRupiah(l.yayasan),
            l.elimination !== 0 ? `(${formatRupiah(l.elimination)})` : '-',
            formatRupiah(l.consolidated),
          ]);
        });
        rows.push([
          `SUBTOTAL ${GROUP_META[sec.group].label.toUpperCase()}`,
          formatRupiah(sec.subtotal.masjid),
          formatRupiah(sec.subtotal.tk),
          formatRupiah(sec.subtotal.pesantren),
          formatRupiah(sec.subtotal.yayasan),
          sec.subtotal.elimination !== 0 ? `(${formatRupiah(sec.subtotal.elimination)})` : '-',
          formatRupiah(sec.subtotal.consolidated),
        ]);
      });
      rows.push([
        'SURPLUS / (DEFISIT) BERSIH (PENDAPATAN - BEBAN)',
        formatRupiah(consolidationData.netSurplus.masjid),
        formatRupiah(consolidationData.netSurplus.tk),
        formatRupiah(consolidationData.netSurplus.pesantren),
        formatRupiah(consolidationData.netSurplus.yayasan),
        consolidationData.netSurplus.elimination !== 0
          ? `(${formatRupiah(consolidationData.netSurplus.elimination)})`
          : '-',
        formatRupiah(consolidationData.netSurplus.consolidated),
      ]);

      autoTable(doc, {
        startY: 32,
        head: [
          [
            'Pos Konsolidasi (ISAK 35)',
            'Masjid Al Bilad',
            'TK Islam',
            'Pesantren',
            'Yayasan Pusat',
            'Eliminasi',
            'Konsolidasi Yayasan',
          ],
        ],
        body: rows,
        theme: 'grid',
        headStyles: { fillColor: [5, 150, 105] },
        styles: { fontSize: 7.5 },
      });
    }

    doc.save(`COA_Konsolidasi_Al_Bilad_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white font-serif flex items-center space-x-2.5">
            <Layers className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            <span>COA 3 Lembaga & Konsolidasi Yayasan Pusat</span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Bagan Akun Standar ISAK 35 untuk Masjid, TK Islam, dan Pesantren dengan kertas kerja konsolidasi & eliminasi antar-unit
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {onSyncAllCoaToFirestore && (
            <button
              onClick={async () => {
                setIsSyncingCoa(true);
                setSyncMessage(null);
                const result = await onSyncAllCoaToFirestore();
                setIsSyncingCoa(false);
                if (result.ok) {
                  setSyncMessage({
                    type: 'success',
                    text: `${result.count} akun COA berhasil disimpan ke database Firestore tanpa mengubah data transaksi.`,
                  });
                } else {
                  setSyncMessage({
                    type: 'error',
                    text: result.error || 'Gagal menyimpan daftar COA ke Firestore.',
                  });
                }
              }}
              disabled={isSyncingCoa}
              className="flex-1 sm:flex-none bg-emerald-900 hover:bg-emerald-800 disabled:opacity-60 text-amber-300 font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
            >
              {isSyncingCoa ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CloudUpload className="w-4 h-4" />
              )}
              <span>{isSyncingCoa ? 'Menyimpan...' : 'Simpan Semua COA ke Firestore'}</span>
            </button>
          )}
          <button
            onClick={openAddForm}
            className="flex-1 sm:flex-none bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Akun COA</span>
          </button>
          <button
            onClick={exportExcel}
            className="flex-1 sm:flex-none bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-semibold px-4 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Excel</span>
          </button>
          <button
            onClick={exportPDF}
            className="flex-1 sm:flex-none bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-4 py-2.5 rounded-xl shadow transition flex items-center justify-center space-x-2 text-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {syncMessage && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-sm ${
            syncMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center space-x-2.5 font-medium">
            {syncMessage.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <X className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <span>{syncMessage.text}</span>
          </div>
          <button
            onClick={() => setSyncMessage(null)}
            className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Tutup pesan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Institutional COA Overview Cards (3 Lembaga + Yayasan Pusat) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            unit: 'masjid' as UnitType,
            title: 'Masjid Al Bilad',
            prefix: 'Kode x-1xx',
            surplus: consolidationData.netSurplus.masjid,
            accent: 'border-l-emerald-600',
          },
          {
            unit: 'tk' as UnitType,
            title: 'TK Islam Al Bilad',
            prefix: 'Kode x-2xx',
            surplus: consolidationData.netSurplus.tk,
            accent: 'border-l-amber-500',
          },
          {
            unit: 'pesantren' as UnitType,
            title: 'Pesantren Al Bilad',
            prefix: 'Kode x-3xx',
            surplus: consolidationData.netSurplus.pesantren,
            accent: 'border-l-indigo-600',
          },
          {
            unit: 'yayasan' as UnitType,
            title: 'Yayasan Pusat (Konsolidasi)',
            prefix: 'Kode x-0xx & Induk',
            surplus: consolidationData.netSurplus.consolidated,
            accent: 'border-l-teal-600',
            isConsolidated: true,
          },
        ].map((card) => (
          <button
            key={card.unit}
            onClick={() => {
              setUnitFilter(card.isConsolidated ? 'all' : card.unit);
              setActiveSubTab(card.isConsolidated ? 'consolidation' : 'coa');
            }}
            className={`text-left bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 border-l-4 ${card.accent} hover:shadow-md transition cursor-pointer`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-slate-400">{card.prefix}</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {card.isConsolidated ? `${accounts.length} total akun` : `${unitCounts[card.unit]} akun`}
              </span>
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white font-serif text-base mt-1.5">
              {card.title}
            </h3>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 mt-2">
              {card.isConsolidated ? 'Surplus/Defisit Konsolidasi' : 'Surplus/Defisit Unit'}
            </p>
            <p
              className={`text-lg font-mono font-bold mt-0.5 ${
                card.surplus >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatRupiah(card.surplus)}
            </p>
          </button>
        ))}
      </div>

      {/* Add / Edit COA Account Form */}
      {isFormOpen && (
        <form
          onSubmit={handleFormSubmit}
          className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-md border-2 border-emerald-200 dark:border-emerald-800 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white font-serif text-lg">
                {editingAccount ? `Edit Akun COA (${editingAccount.code})` : 'Tambah Akun COA Baru'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Akun otomatis terhubung ke Buku Besar dan digabungkan ke Pos Konsolidasi Yayasan Pusat
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {formError && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold px-4 py-3 rounded-xl">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Klasifikasi ISAK 35
              </label>
              <select
                value={formGroup}
                onChange={(e) => handleGroupChange(e.target.value as CoaCategoryGroup)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100"
              >
                {GROUP_ORDER.map((g) => (
                  <option key={g} value={g}>
                    {GROUP_META[g].number} - {GROUP_META[g].label} (Normal: {GROUP_META[g].defaultNormal.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Unit Lembaga
              </label>
              <select
                value={formUnit}
                onChange={(e) => setFormUnit(e.target.value as UnitType)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100"
              >
                <option value="masjid">Masjid Al Bilad (x-1xx)</option>
                <option value="tk">TK Islam Al Bilad (x-2xx)</option>
                <option value="pesantren">Pesantren Islam Al Bilad (x-3xx)</option>
                <option value="yayasan">Yayasan Pusat (x-0xx)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Kode Akun
              </label>
              <input
                type="text"
                required
                placeholder="Mis: 4-110"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Saldo Awal (IDR)
              </label>
              <input
                type="number"
                value={formOpeningBalance}
                onChange={(e) => setFormOpeningBalance(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Nama Akun
              </label>
              <input
                type="text"
                required
                placeholder="Mis: Infaq Pembangunan Menara Masjid"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Pos Konsolidasi Yayasan Pusat
              </label>
              <select
                value={formConsolCode}
                onChange={(e) => setFormConsolCode(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100"
              >
                {CONSOLIDATION_GROUPS.filter((c) => c.group === formGroup).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Pemetaan Kategori Transaksi (Opsional)
              </label>
              <input
                type="text"
                placeholder="Samakan persis dengan nama kategori transaksi jika ingin auto-jurnal"
                value={formMappedCategory}
                onChange={(e) => setFormMappedCategory(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2 flex items-center pt-5">
              <label className="inline-flex items-center space-x-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formIsElimination}
                  onChange={(e) => setFormIsElimination(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span>Tandai sebagai Akun Eliminasi Antar-Unit (Subsidi Silang / Piutang-Utang Internal)</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{editingAccount ? 'Simpan Perubahan' : 'Simpan Akun COA'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Navigation Tabs & Filters Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveSubTab('consolidation')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                activeSubTab === 'consolidation'
                  ? 'bg-emerald-700 text-white shadow'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <GitMerge className="w-4 h-4" />
              <span>Kertas Kerja Konsolidasi Yayasan</span>
            </button>
            <button
              onClick={() => setActiveSubTab('coa')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                activeSubTab === 'coa'
                  ? 'bg-emerald-700 text-white shadow'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Master COA 3 Lembaga ({accounts.length})</span>
            </button>
            <button
              onClick={() => setActiveSubTab('guide')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                activeSubTab === 'guide'
                  ? 'bg-emerald-700 text-white shadow'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <BookMarked className="w-4 h-4" />
              <span>Struktur Kodefikasi</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100"
              />
              <span className="text-xs text-slate-400">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100"
              />
            </div>

            {activeSubTab === 'consolidation' && (
              <label className="inline-flex items-center space-x-2 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyElimination}
                  onChange={(e) => setApplyElimination(e.target.checked)}
                  className="rounded border-emerald-400 text-emerald-700 focus:ring-emerald-600"
                />
                <span>Eliminasi Antar-Unit</span>
              </label>
            )}
          </div>
        </div>

        {/* Extra Filters for Master COA tab */}
        {activeSubTab === 'coa' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari kode akun, nama akun, pos konsolidasi..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100"
              />
            </div>

            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value as UnitType | 'all')}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <option value="all">Semua Lembaga & Yayasan Pusat</option>
              <option value="masjid">Masjid Al Bilad (Kode x-1xx)</option>
              <option value="tk">TK Islam Al Bilad (Kode x-2xx)</option>
              <option value="pesantren">Pesantren Islam Al Bilad (Kode x-3xx)</option>
              <option value="yayasan">Yayasan Pusat (Kode x-0xx)</option>
            </select>

            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as 'all' | CoaCategoryGroup)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <option value="all">Semua Klasifikasi Akun (1-5)</option>
              {GROUP_ORDER.map((g) => (
                <option key={g} value={g}>
                  {GROUP_META[g].number} - {GROUP_META[g].label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: KERTAS KERJA KONSOLIDASI YAYASAN PUSAT */}
      {activeSubTab === 'consolidation' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white font-serif text-lg">
                Matriks Konsolidasi 3 Lembaga & Yayasan Pusat
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Klik baris pos konsolidasi untuk melihat rincian akun COA Masjid, TK Islam, Pesantren, dan Yayasan Pusat yang tergabung di dalamnya
              </p>
            </div>
            <span className="inline-flex items-center space-x-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>{applyElimination ? 'Eliminasi Antar-Unit Aktif' : 'Mode Bruto (Tanpa Eliminasi)'}</span>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={TABLE_THEAD_ROW_CLASS}>
                  <th className="py-3.5 px-4 min-w-[260px]">Pos Konsolidasi (ISAK 35)</th>
                  <th className="py-3.5 px-3 text-right whitespace-nowrap">Masjid</th>
                  <th className="py-3.5 px-3 text-right whitespace-nowrap">TK Islam</th>
                  <th className="py-3.5 px-3 text-right whitespace-nowrap">Pesantren</th>
                  <th className="py-3.5 px-3 text-right whitespace-nowrap">Yayasan Pusat</th>
                  <th className="py-3.5 px-3 text-right text-amber-300 whitespace-nowrap">Eliminasi</th>
                  <th className="py-3.5 px-4 text-right bg-blue-950 dark:bg-slate-900 text-amber-300 whitespace-nowrap">Konsolidasi Yayasan</th>
                </tr>
              </thead>
              <tbody className={TABLE_TBODY_CLASS}>
                {consolidationData.sections.map((sec) => (
                  <React.Fragment key={sec.group}>
                    {/* Section Header */}
                    <tr className="bg-slate-300 dark:bg-slate-800/90 border-y border-slate-400 dark:border-slate-700">
                      <td colSpan={7} className="py-2.5 px-4 font-extrabold text-black dark:text-white uppercase tracking-wider text-[11px]">
                        {GROUP_META[sec.group].number}. {GROUP_META[sec.group].label}
                      </td>
                    </tr>

                    {sec.lines.map((line, lineIdx) => {
                      const isExpanded = Boolean(expandedGroups[line.code]);
                      return (
                        <React.Fragment key={line.code}>
                          <tr
                            onClick={() => toggleExpand(line.code)}
                            className={getAlternatingRowClass(lineIdx, 'cursor-pointer')}
                          >
                            <td className="py-3 px-4 font-bold text-black dark:text-slate-100">
                              <div className="flex items-center space-x-2">
                                {isExpanded ? (
                                  <ChevronDown className="w-3.5 h-3.5 text-blue-900 dark:text-emerald-400 shrink-0" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5 text-black/70 dark:text-slate-400 shrink-0" />
                                )}
                                <span className="font-mono font-bold text-black dark:text-emerald-400">
                                  {line.code}
                                </span>
                                <span>{line.name}</span>
                                <span className="text-[10px] text-black/75 dark:text-slate-400 font-semibold">
                                  ({line.childAccounts.length})
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-black dark:text-slate-300 whitespace-nowrap">
                              {line.masjid !== 0 ? formatRupiah(line.masjid) : '-'}
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-black dark:text-slate-300 whitespace-nowrap">
                              {line.tk !== 0 ? formatRupiah(line.tk) : '-'}
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-black dark:text-slate-300 whitespace-nowrap">
                              {line.pesantren !== 0 ? formatRupiah(line.pesantren) : '-'}
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-black dark:text-slate-300 whitespace-nowrap">
                              {line.yayasan !== 0 ? formatRupiah(line.yayasan) : '-'}
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-black dark:text-rose-400 whitespace-nowrap">
                              {applyElimination && line.elimination !== 0
                                ? `(${formatRupiah(line.elimination)})`
                                : '-'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-black dark:text-white bg-blue-300/40 dark:bg-emerald-950/20 whitespace-nowrap">
                              {formatRupiah(line.consolidated)}
                            </td>
                          </tr>

                          {/* Expanded Unit COA Breakdown */}
                          {isExpanded &&
                            line.childAccounts.map(({ account, balance }) => (
                              <tr
                                key={account.id}
                                className="bg-white/95 dark:bg-slate-900/60 text-[11px] text-black dark:text-slate-300 divide-x divide-slate-300/70 dark:divide-slate-800/80"
                              >
                                <td className="py-2 pl-10 pr-4">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center space-x-2">
                                      <span className="font-mono font-bold text-black/80 dark:text-slate-400">
                                        {account.code}
                                      </span>
                                      <span className="font-medium">{account.name}</span>
                                      {account.isInterUnitElimination && (
                                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300 font-bold uppercase">
                                          Eliminasi
                                        </span>
                                      )}
                                    </div>
                                    {onNavigateToLedger && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onNavigateToLedger(account.code);
                                        }}
                                        className="text-[10px] font-bold text-blue-900 dark:text-emerald-400 hover:underline cursor-pointer"
                                      >
                                        Buku Besar →
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                  {account.unit === 'masjid' ? formatRupiah(balance) : ''}
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                  {account.unit === 'tk' ? formatRupiah(balance) : ''}
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                  {account.unit === 'pesantren' ? formatRupiah(balance) : ''}
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                  {account.unit === 'yayasan' ? formatRupiah(balance) : ''}
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400 whitespace-nowrap">
                                  {applyElimination && account.isInterUnitElimination && balance !== 0
                                    ? `(${formatRupiah(balance)})`
                                    : ''}
                                </td>
                                <td className="py-2 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                                  {formatRupiah(
                                    applyElimination && account.isInterUnitElimination ? 0 : balance
                                  )}
                                </td>
                              </tr>
                            ))}
                        </React.Fragment>
                      );
                    })}

                    {/* Section Subtotal */}
                    <tr className={TABLE_SUBTOTAL_ROW_CLASS}>
                      <td className="py-2.5 px-4 uppercase text-[11px]">
                        Total {GROUP_META[sec.group].label}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatRupiah(sec.subtotal.masjid)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatRupiah(sec.subtotal.tk)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatRupiah(sec.subtotal.pesantren)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatRupiah(sec.subtotal.yayasan)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {applyElimination && sec.subtotal.elimination !== 0
                          ? `(${formatRupiah(sec.subtotal.elimination)})`
                          : '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatRupiah(sec.subtotal.consolidated)}
                      </td>
                    </tr>
                  </React.Fragment>
                ))}
              </tbody>
              <tfoot>
                <tr className={TABLE_TFOOT_ROW_CLASS}>
                  <td className="py-4 px-4 uppercase tracking-wider text-xs">
                    Surplus / (Defisit) Bersih (Pendapatan − Beban)
                  </td>
                  <td className="py-4 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatRupiah(consolidationData.netSurplus.masjid)}
                  </td>
                  <td className="py-4 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatRupiah(consolidationData.netSurplus.tk)}
                  </td>
                  <td className="py-4 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatRupiah(consolidationData.netSurplus.pesantren)}
                  </td>
                  <td className="py-4 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatRupiah(consolidationData.netSurplus.yayasan)}
                  </td>
                  <td className="py-4 px-3 text-right font-mono tabular-nums text-amber-300 whitespace-nowrap">
                    {applyElimination && consolidationData.netSurplus.elimination !== 0
                      ? `(${formatRupiah(consolidationData.netSurplus.elimination)})`
                      : '-'}
                  </td>
                  <td className="py-4 px-4 text-right font-mono tabular-nums text-amber-300 bg-blue-900 dark:bg-slate-900 text-sm whitespace-nowrap">
                    {formatRupiah(consolidationData.netSurplus.consolidated)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: MASTER COA 3 LEMBAGA & YAYASAN PUSAT */}
      {activeSubTab === 'coa' && (
        <div className={TABLE_WRAPPER_CLASS}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className={TABLE_THEAD_ROW_CLASS}>
                  <th className="py-4 px-4 whitespace-nowrap">Kode</th>
                  <th className="py-4 px-4 whitespace-nowrap">Nama Akun</th>
                  <th className="py-4 px-4 whitespace-nowrap">Unit Lembaga</th>
                  <th className="py-4 px-4 whitespace-nowrap">Pos Konsolidasi Yayasan</th>
                  <th className="py-4 px-4 whitespace-nowrap">Klasifikasi</th>
                  <th className="py-4 px-4 text-right whitespace-nowrap">Saldo Awal</th>
                  <th className="py-4 px-4 text-right whitespace-nowrap">Saldo Berjalan</th>
                  <th className="py-4 px-4 text-center whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className={TABLE_TBODY_CLASS}>
                {filteredAccounts.map((acc, index) => {
                  const unitInfo = UNITS_DATA.find((u) => u.id === acc.unit);
                  const bal = balancesByCode.get(acc.code);
                  const isDynamic = acc.id.startsWith('COA-DYN-');
                  return (
                    <tr key={acc.id} className={getAlternatingRowClass(index)}>
                      <td className="py-3 px-4 font-mono text-xs font-bold text-black dark:text-emerald-400 whitespace-nowrap">
                        {acc.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-black dark:text-white flex items-center gap-1.5 flex-wrap">
                          <span>{acc.name}</span>
                          {acc.isInterUnitElimination && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/85 dark:bg-rose-900/40 text-black dark:text-rose-300 border border-black/25 dark:border-rose-800 font-bold">
                              Eliminasi
                            </span>
                          )}
                        </div>
                        {acc.mappedCategory && (
                          <div className="text-[11px] font-medium text-black/80 dark:text-slate-400">
                            Auto-jurnal: {acc.mappedCategory}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-white/80 text-black border border-black/20 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700">
                          {unitInfo?.shortName || acc.unit}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-xs font-mono font-bold text-black dark:text-slate-300">
                          {acc.consolidationCode}
                        </div>
                        <div className="text-[11px] font-medium text-black/80 dark:text-slate-400 max-w-xs truncate">
                          {acc.consolidationName}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white/80 text-black border border-black/20 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700">
                          {GROUP_META[acc.group].number} - {GROUP_META[acc.group].label}
                        </span>
                        <div className="text-[10px] font-semibold uppercase text-black/75 dark:text-slate-400 mt-0.5">
                          Normal: {acc.normalBalance}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-medium text-black dark:text-slate-400 whitespace-nowrap">
                        {formatRupiah(acc.openingBalance || 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-black dark:text-white whitespace-nowrap">
                        {formatRupiah(bal?.ending || 0)}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center space-x-1">
                          {onNavigateToLedger && (
                            <button
                              onClick={() => onNavigateToLedger(acc.code)}
                              className="p-1.5 rounded-lg text-black dark:text-slate-300 hover:text-emerald-900 hover:bg-white/75 dark:hover:text-emerald-400 dark:hover:bg-emerald-950/40 transition cursor-pointer"
                              title="Buka di Buku Besar"
                            >
                              <Building2 className="w-4 h-4" />
                            </button>
                          )}
                          {!isDynamic && (
                            <>
                              <button
                                onClick={() => openEditForm(acc)}
                                className="p-1.5 rounded-lg text-black dark:text-slate-300 hover:text-amber-800 hover:bg-white/75 dark:hover:text-amber-400 dark:hover:bg-amber-950/40 transition cursor-pointer"
                                title="Edit Akun & Saldo Awal"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm(`Hapus akun COA ${acc.code} - ${acc.name}?`)) {
                                    onDeleteCoaAccount(acc.id);
                                  }
                                }}
                                className="p-1.5 rounded-lg text-black dark:text-slate-300 hover:text-rose-700 hover:bg-white/75 dark:hover:text-rose-400 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                title="Hapus Akun"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredAccounts.length === 0 && (
                  <tr className={TABLE_EMPTY_ROW_CLASS}>
                    <td colSpan={8} className="py-12 text-center font-medium text-sm">
                      Tidak ada akun COA yang sesuai dengan filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PANDUAN KODEFIKASI COA */}
      {activeSubTab === 'guide' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white font-serif text-lg">
              Standar Penomoran Akun (ISAK 35)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Setiap akun menggunakan format 4 digit <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">[G]-[U][NN]</span> (atau <span className="font-mono font-bold">1-1[U][N]</span> untuk Kas & Bank) agar laporan per lembaga dapat digabungkan ke Yayasan Pusat secara otomatis.
            </p>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex justify-between">
                <span className="font-bold text-slate-800 dark:text-slate-100">Digit 1 — Klasifikasi Akun</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400">1 Aset · 2 Liabilitas · 3 Aset Neto · 4 Pendapatan · 5 Beban</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex justify-between">
                <span className="font-bold text-slate-800 dark:text-slate-100">Digit Lembaga (Unit)</span>
                <span className="font-mono text-amber-700 dark:text-amber-400">0 Yayasan Pusat · 1 Masjid · 2 TK Islam · 3 Pesantren</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex justify-between">
                <span className="font-bold text-slate-800 dark:text-slate-100">Contoh Kas Bank per Lembaga</span>
                <span className="font-mono text-slate-600 dark:text-slate-300">1-102 Pusat · 1-112 Masjid · 1-122 TK · 1-132 Pesantren</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex justify-between">
                <span className="font-bold text-slate-800 dark:text-slate-100">Contoh Pendapatan per Lembaga</span>
                <span className="font-mono text-slate-600 dark:text-slate-300">4-0xx Pusat · 4-1xx Masjid · 4-2xx TK · 4-3xx Pesantren</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex justify-between">
                <span className="font-bold text-slate-800 dark:text-slate-100">Contoh Beban per Lembaga</span>
                <span className="font-mono text-slate-600 dark:text-slate-300">5-0xx Pusat · 5-1xx Masjid · 5-2xx TK · 5-3xx Pesantren</span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white font-serif text-lg">
              Mekanisme Konsolidasi & Eliminasi Yayasan Pusat
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Setiap akun lembaga dipetakan ke <strong>Pos Konsolidasi Yayasan</strong> (seperti <span className="font-mono">1-100</span> Kas Konsolidasi, <span className="font-mono">4-100</span> Donasi & Wakaf, <span className="font-mono">4-200</span> Pendidikan SPP/BOS, <span className="font-mono">5-100</span> Beban SDM).
            </p>
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                <p className="font-bold text-emerald-900 dark:text-emerald-300 mb-1">1. Penggabungan Lintas Lembaga (Roll-Up)</p>
                <p>Saldo akhir Masjid, TK Islam, Pesantren, dan Yayasan Pusat pada pos konsolidasi yang sama dijumlahkan otomatis ke kolom Konsolidasi Yayasan.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900">
                <p className="font-bold text-rose-900 dark:text-rose-300 mb-1">2. Eliminasi Transaksi Antar-Unit</p>
                <p>Akun internal seperti <strong>4-003 Subsidi Silang Unit</strong>, <strong>5-004 Subsidi Silang ke Unit</strong>, <strong>1-201 Piutang Antar-Unit</strong>, dan <strong>2-102 Utang Antar-Unit</strong> otomatis dieliminasi saat konsolidasi agar pendapatan dan beban yayasan tidak tercatat ganda.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
