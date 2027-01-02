import React, { useMemo, useState, useEffect } from 'react';
import {
  FixedAsset,
  AssetCategory,
  DepreciationMethod,
  AssetCondition,
  UnitInfo,
  UnitType,
  CoaAccount,
  FoundationSettings,
} from '../types';
import { calculateAssetValuation } from '../utils/assetDepreciation';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Calendar,
  FileSpreadsheet,
  Printer,
  Check,
  X,
  Table2,
  RotateCcw,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  TABLE_TFOOT_ROW_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';

interface AssetsViewProps {
  assets: FixedAsset[];
  units: UnitInfo[];
  coaAccounts: CoaAccount[];
  settings: FoundationSettings;
  selectedUnitFilter: UnitType | 'all';
  onSaveAsset: (asset: FixedAsset) => void;
  onDeleteAsset: (id: string) => void;
}

const ASSET_CATEGORIES: AssetCategory[] = [
  'Tanah & Wakaf',
  'Bangunan & Gedung',
  'Kendaraan',
  'Peralatan & Mesin',
  'Elektronik & IT',
  'Furnitur & Inventaris',
];

const DEFAULT_USEFUL_LIFE: Record<AssetCategory, number> = {
  'Tanah & Wakaf': 0,
  'Bangunan & Gedung': 20,
  Kendaraan: 8,
  'Peralatan & Mesin': 5,
  'Elektronik & IT': 4,
  'Furnitur & Inventaris': 5,
};

const ASSET_CONDITIONS: AssetCondition[] = [
  'Baik',
  'Perlu Perbaikan',
  'Rusak Berat',
  'Dihapusbukukan',
];

const METHOD_LABELS: Record<DepreciationMethod, string> = {
  straight_line: 'Garis Lurus (Straight Line)',
  declining_balance: 'Saldo Menurun Ganda',
  none: 'Tidak Disusutkan (Tanah/Wakaf)',
};

function formatRupiah(val: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.round(val));
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const AssetsView: React.FC<AssetsViewProps> = ({
  assets,
  units,
  coaAccounts,
  settings,
  selectedUnitFilter,
  onSaveAsset,
  onDeleteAsset,
}) => {
  const [unitFilter, setUnitFilter] = useState<UnitType | 'all'>(selectedUnitFilter);
  const [categoryFilter, setCategoryFilter] = useState<AssetCategory | 'all'>('all');
  const [conditionFilter, setConditionFilter] = useState<AssetCondition | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [asOfDate, setAsOfDate] = useState<string>(getTodayIso);

  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [assetCode, setAssetCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AssetCategory>('Peralatan & Mesin');
  const [unit, setUnit] = useState<UnitType>('masjid');
  const [acquisitionDate, setAcquisitionDate] = useState<string>(getTodayIso);
  const [acquisitionCost, setAcquisitionCost] = useState('');
  const [salvageValue, setSalvageValue] = useState('0');
  const [usefulLifeYears, setUsefulLifeYears] = useState('5');
  const [depreciationMethod, setDepreciationMethod] = useState<DepreciationMethod>('straight_line');
  const [condition, setCondition] = useState<AssetCondition>('Baik');
  const [location, setLocation] = useState('');
  const [custodian, setCustodian] = useState('');
  const [coaCode, setCoaCode] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Schedule drawer/panel
  const [selectedScheduleAssetId, setSelectedScheduleAssetId] = useState<string | null>(null);

  useEffect(() => {
    setUnitFilter(selectedUnitFilter);
  }, [selectedUnitFilter]);

  // Asset COA options (non-cash asset accounts first, fallback to all active asset accounts)
  const assetCoaOptions = useMemo(() => {
    const activeAssets = coaAccounts
      .filter((a) => a.status === 'Aktif' && a.group === 'aset')
      .sort((a, b) => a.code.localeCompare(b.code));
    const nonCash = activeAssets.filter((a) => a.consolidationCode !== '1-100');
    return nonCash.length > 0 ? nonCash : activeAssets;
  }, [coaAccounts]);

  // Enrich all assets with valuation as of `asOfDate`
  const evaluatedAssets = useMemo(() => {
    return assets.map((asset) => ({
      asset,
      valuation: calculateAssetValuation(asset, asOfDate),
      unitInfo: units.find((u) => u.id === asset.unit),
    }));
  }, [assets, asOfDate, units]);

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedAssets
      .filter(({ asset }) => {
        if (unitFilter !== 'all' && asset.unit !== unitFilter) return false;
        if (categoryFilter !== 'all' && asset.category !== categoryFilter) return false;
        if (conditionFilter !== 'all' && asset.condition !== conditionFilter) return false;
        if (!q) return true;
        return (
          asset.name.toLowerCase().includes(q) ||
          asset.assetCode.toLowerCase().includes(q) ||
          asset.location.toLowerCase().includes(q) ||
          asset.custodian.toLowerCase().includes(q) ||
          asset.category.toLowerCase().includes(q) ||
          (asset.coaCode && asset.coaCode.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.valuation.currentBookValue - a.valuation.currentBookValue);
  }, [evaluatedAssets, unitFilter, categoryFilter, conditionFilter, searchQuery]);

  // Aggregate KPIs
  const totals = useMemo(() => {
    const totalCost = filteredAssets.reduce((s, x) => s + x.valuation.acquisitionCost, 0);
    const totalAccDep = filteredAssets.reduce((s, x) => s + x.valuation.accumulatedDepreciation, 0);
    const totalBookValue = filteredAssets.reduce((s, x) => s + x.valuation.currentBookValue, 0);
    const totalMonthlyDep = filteredAssets.reduce((s, x) => s + x.valuation.monthlyDepreciation, 0);
    const totalAnnualDep = filteredAssets.reduce((s, x) => s + x.valuation.annualDepreciation, 0);
    const overallDepPct = totalCost > 0 ? (totalAccDep / totalCost) * 100 : 0;
    const needsAttentionCount = filteredAssets.filter(
      (x) => x.asset.condition === 'Perlu Perbaikan' || x.asset.condition === 'Rusak Berat'
    ).length;

    return {
      totalCost,
      totalAccDep,
      totalBookValue,
      totalMonthlyDep,
      totalAnnualDep,
      overallDepPct,
      needsAttentionCount,
    };
  }, [filteredAssets]);

  // Summary by Unit & by Category
  const unitBreakdown = useMemo(() => {
    return units.map((u) => {
      const items = filteredAssets.filter((x) => x.asset.unit === u.id);
      return {
        unit: u,
        count: items.length,
        cost: items.reduce((s, x) => s + x.valuation.acquisitionCost, 0),
        accDep: items.reduce((s, x) => s + x.valuation.accumulatedDepreciation, 0),
        bookValue: items.reduce((s, x) => s + x.valuation.currentBookValue, 0),
      };
    });
  }, [filteredAssets, units]);

  const categoryBreakdown = useMemo(() => {
    return ASSET_CATEGORIES.map((cat) => {
      const items = filteredAssets.filter((x) => x.asset.category === cat);
      return {
        category: cat,
        count: items.length,
        cost: items.reduce((s, x) => s + x.valuation.acquisitionCost, 0),
        accDep: items.reduce((s, x) => s + x.valuation.accumulatedDepreciation, 0),
        bookValue: items.reduce((s, x) => s + x.valuation.currentBookValue, 0),
      };
    }).filter((row) => row.count > 0);
  }, [filteredAssets]);

  // Live preview calculation while filling the form
  const formPreview = useMemo(() => {
    const cost = Math.max(0, Number(acquisitionCost) || 0);
    const salvage = Math.min(cost, Math.max(0, Number(salvageValue) || 0));
    const life = Math.max(0, Number(usefulLifeYears) || 0);
    const draft: FixedAsset = {
      id: 'preview',
      assetCode: assetCode || 'AST',
      name: name || 'Preview',
      category,
      unit,
      acquisitionDate: acquisitionDate || asOfDate,
      acquisitionCost: cost,
      salvageValue: salvage,
      usefulLifeYears: life,
      depreciationMethod,
      condition,
      location: location || '-',
      custodian: custodian || '-',
    };
    return calculateAssetValuation(draft, asOfDate);
  }, [
    acquisitionCost,
    salvageValue,
    usefulLifeYears,
    depreciationMethod,
    acquisitionDate,
    asOfDate,
    category,
    unit,
    condition,
    assetCode,
    name,
    location,
    custodian,
  ]);

  const generateNextAssetCode = (targetUnit: UnitType) => {
    const prefixMap: Record<UnitType, string> = {
      masjid: 'MSJ',
      tk: 'TKI',
      pesantren: 'PST',
      yayasan: 'YYS',
    };
    const count = assets.filter((a) => a.unit === targetUnit).length + 1;
    return `AST-${prefixMap[targetUnit]}-${String(count).padStart(3, '0')}`;
  };

  const openAddForm = () => {
    const defaultUnit: UnitType = unitFilter === 'all' ? 'masjid' : unitFilter;
    setEditingId(null);
    setUnit(defaultUnit);
    setAssetCode(generateNextAssetCode(defaultUnit));
    setName('');
    setCategory('Peralatan & Mesin');
    setAcquisitionDate(getTodayIso());
    setAcquisitionCost('');
    setSalvageValue('0');
    setUsefulLifeYears('5');
    setDepreciationMethod('straight_line');
    setCondition('Baik');
    setLocation('');
    setCustodian('');
    setCoaCode('');
    setNotes('');
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (asset: FixedAsset) => {
    setEditingId(asset.id);
    setAssetCode(asset.assetCode);
    setName(asset.name);
    setCategory(asset.category);
    setUnit(asset.unit);
    setAcquisitionDate(asset.acquisitionDate);
    setAcquisitionCost(String(asset.acquisitionCost));
    setSalvageValue(String(asset.salvageValue));
    setUsefulLifeYears(String(asset.usefulLifeYears));
    setDepreciationMethod(asset.depreciationMethod);
    setCondition(asset.condition);
    setLocation(asset.location === '-' ? '' : asset.location);
    setCustodian(asset.custodian === '-' ? '' : asset.custodian);
    setCoaCode(asset.coaCode || '');
    setNotes(asset.notes || '');
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormError(null);
  };

  const handleCategoryChange = (nextCat: AssetCategory) => {
    setCategory(nextCat);
    if (!editingId) {
      const defaultLife = DEFAULT_USEFUL_LIFE[nextCat];
      setUsefulLifeYears(String(defaultLife));
      if (nextCat === 'Tanah & Wakaf') {
        setDepreciationMethod('none');
        setSalvageValue('0');
      } else if (depreciationMethod === 'none') {
        setDepreciationMethod('straight_line');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedCode = assetCode.trim().toUpperCase().slice(0, 40);
    const trimmedName = name.trim().slice(0, 200);
    const costNum = Number(acquisitionCost);
    const salvageNum = Number(salvageValue) || 0;
    const lifeNum = depreciationMethod === 'none' ? 0 : Number(usefulLifeYears) || 0;

    if (!trimmedCode || !trimmedName) {
      setFormError('Kode aset dan nama aset wajib diisi.');
      return;
    }
    if (!Number.isFinite(costNum) || costNum < 0) {
      setFormError('Nilai perolehan harus berupa angka 0 atau lebih besar.');
      return;
    }
    if (salvageNum < 0 || salvageNum > costNum) {
      setFormError('Nilai residu tidak boleh negatif atau melebihi nilai perolehan.');
      return;
    }
    if (depreciationMethod !== 'none' && (lifeNum <= 0 || lifeNum > 100)) {
      setFormError('Masa manfaat harus antara 1 sampai 100 tahun untuk aset yang disusutkan.');
      return;
    }

    const payload: FixedAsset = {
      id: editingId || `AST-${Date.now()}`,
      assetCode: trimmedCode,
      name: trimmedName,
      category,
      unit,
      acquisitionDate: acquisitionDate || getTodayIso(),
      acquisitionCost: Math.round(costNum),
      salvageValue: Math.round(salvageNum),
      usefulLifeYears: lifeNum,
      depreciationMethod,
      condition,
      location: location.trim().slice(0, 200) || '-',
      custodian: custodian.trim().slice(0, 150) || '-',
      coaCode: coaCode.trim().slice(0, 32) || undefined,
      notes: notes.trim().slice(0, 500) || undefined,
    };

    onSaveAsset(payload);
    closeForm();
    setSavedNotice(
      editingId
        ? `Data aset "${payload.name}" berhasil diperbarui.`
        : `Aset baru "${payload.name}" berhasil dicatat.`
    );
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const selectedScheduleEntry = useMemo(
    () => evaluatedAssets.find((e) => e.asset.id === selectedScheduleAssetId) || null,
    [evaluatedAssets, selectedScheduleAssetId]
  );

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();
    const registerRows = filteredAssets.map(({ asset, valuation, unitInfo }) => ({
      'Kode Aset': asset.assetCode,
      'Nama Aset': asset.name,
      Kategori: asset.category,
      'Unit Lembaga': unitInfo?.name || asset.unit,
      'Kode COA': asset.coaCode || '-',
      'Tgl Perolehan': asset.acquisitionDate,
      'Metode Penyusutan': METHOD_LABELS[asset.depreciationMethod],
      'Masa Manfaat (Thn)': asset.usefulLifeYears,
      'Nilai Perolehan': valuation.acquisitionCost,
      'Nilai Residu': valuation.salvageValue,
      'Penyusutan / Bulan': Math.round(valuation.monthlyDepreciation),
      'Penyusutan / Tahun': Math.round(valuation.annualDepreciation),
      [`Akumulasi Depresiasi (s.d. ${asOfDate})`]: Math.round(valuation.accumulatedDepreciation),
      [`Nilai Sekarang / Buku (${asOfDate})`]: Math.round(valuation.currentBookValue),
      'Status Penyusutan': valuation.statusLabel,
      Kondisi: asset.condition,
      Lokasi: asset.location,
      'Penanggung Jawab': asset.custodian,
    }));

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(registerRows), 'Daftar Aset & Nilai Buku');

    const unitSummaryRows = unitBreakdown.map((u) => ({
      'Unit Lembaga': u.unit.name,
      'Jumlah Aset': u.count,
      'Total Nilai Perolehan': Math.round(u.cost),
      'Total Akumulasi Depresiasi': Math.round(u.accDep),
      'Total Nilai Sekarang': Math.round(u.bookValue),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(unitSummaryRows), 'Rekap Per Unit');

    XLSX.writeFile(wb, `Daftar_Aset_Depresiasi_${asOfDate}.xlsx`);
  };

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14);
    doc.setTextColor(6, 78, 59);
    doc.text(settings.name || 'Yayasan Masjid Al Bilad', 14, 15);

    doc.setFontSize(10.5);
    doc.setTextColor(30, 41, 59);
    doc.text(`Daftar Inventaris Aset Tetap & Nilai Buku Per ${asOfDate}`, 14, 22);

    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Total Nilai Perolehan: ${formatRupiah(totals.totalCost)} | Akumulasi Depresiasi: ${formatRupiah(totals.totalAccDep)} | Nilai Buku Sekarang: ${formatRupiah(totals.totalBookValue)}`,
      14,
      28
    );

    autoTable(doc, {
      startY: 33,
      head: [
        [
          'Kode',
          'Nama Aset',
          'Unit',
          'Kategori',
          'Tgl Perolehan',
          'Umur',
          'Nilai Perolehan',
          'Akum. Depresiasi',
          'Nilai Sekarang',
          'Kondisi',
        ],
      ],
      body: filteredAssets.map(({ asset, valuation, unitInfo }) => [
        asset.assetCode,
        asset.name,
        unitInfo?.shortName || asset.unit,
        asset.category,
        asset.acquisitionDate,
        asset.depreciationMethod === 'none' ? '-' : `${asset.usefulLifeYears} thn`,
        formatRupiah(valuation.acquisitionCost),
        formatRupiah(valuation.accumulatedDepreciation),
        formatRupiah(valuation.currentBookValue),
        asset.condition,
      ]),
      foot: [
        [
          'TOTAL',
          `${filteredAssets.length} Aset`,
          '',
          '',
          '',
          '',
          formatRupiah(totals.totalCost),
          formatRupiah(totals.totalAccDep),
          formatRupiah(totals.totalBookValue),
          '',
        ],
      ],
      theme: 'grid',
      headStyles: { fillColor: [6, 78, 59], textColor: 255, fontSize: 8 },
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 8 },
      styles: { fontSize: 7.5 },
    });

    doc.save(`Laporan_Aset_Tetap_${asOfDate}.pdf`);
  };

  const resetFilters = () => {
    setUnitFilter('all');
    setCategoryFilter('all');
    setConditionFilter('all');
    setSearchQuery('');
    setAsOfDate(getTodayIso());
  };

  const getConditionTextColor = (cond: AssetCondition) => {
    switch (cond) {
      case 'Baik':
        return 'text-emerald-700 dark:text-emerald-400';
      case 'Perlu Perbaikan':
        return 'text-amber-600 dark:text-amber-400';
      case 'Rusak Berat':
        return 'text-rose-600 dark:text-rose-400';
      case 'Dihapusbukukan':
        return 'text-slate-400 dark:text-slate-500';
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Actions */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-serif">
            Pengelolaan Aset Tetap & Depresiasi
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {filteredAssets.length} aset tercatat · Penilaian per tanggal{' '}
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">{asOfDate}</span>
            {savedNotice && (
              <>
                {' · '}
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">{savedNotice}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={filteredAssets.length === 0}
            className="bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 disabled:opacity-50 text-emerald-800 dark:text-emerald-300 font-semibold px-4 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 transition flex items-center space-x-2 text-sm cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Ekspor Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={filteredAssets.length === 0}
            className="bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-200 font-semibold px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 transition flex items-center space-x-2 text-sm cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Unduh PDF</span>
          </button>
          <button
            type="button"
            onClick={openAddForm}
            className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-5 py-2 rounded-xl shadow-sm transition flex items-center space-x-2 text-sm cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Aset</span>
          </button>
        </div>
      </div>

      {/* 4-Column Asset Valuation KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Total Nilai Perolehan</span>
            <span className="font-mono tabular-nums">{filteredAssets.length} item</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatRupiah(totals.totalCost)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
            Harga beli / nilai wakaf awal aset
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Akumulasi Depresiasi</span>
            <span className="font-mono tabular-nums text-rose-600 dark:text-rose-400">
              {totals.overallDepPct.toFixed(1)}%
            </span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
            -{formatRupiah(totals.totalAccDep)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
            Total penyusutan s.d. {asOfDate}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Nilai Sekarang (Nilai Buku)</span>
            <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {(100 - totals.overallDepPct).toFixed(1)}%
            </span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatRupiah(totals.totalBookValue)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
            Nilai bersih aset di neraca saat ini
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Beban Penyusutan / Bulan</span>
            <span className="font-mono tabular-nums">{totals.needsAttentionCount} perlu rawat</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatRupiah(totals.totalMonthlyDep)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 font-mono tabular-nums">
            Estimasi/tahun: {formatRupiah(totals.totalAnnualDep)}
          </p>
        </div>
      </div>

      {/* Add / Edit Asset Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 p-6 rounded-2xl border-2 border-emerald-200 dark:border-emerald-800 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingId ? 'Edit Data Aset Tetap' : 'Tambah Aset Tetap Baru'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Masukkan nilai perolehan, masa manfaat, dan metode penyusutan untuk menghitung nilai buku otomatis.
              </p>
            </div>
            <button
              type="button"
              onClick={closeForm}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Kode Aset
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={assetCode}
                onChange={(e) => setAssetCode(e.target.value)}
                placeholder="AST-MSJ-001"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm font-mono uppercase text-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Nama Aset
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mis: Sound System Utama Masjid / Mobil Operasional Yayasan"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Unit Lembaga
              </label>
              <select
                value={unit}
                onChange={(e) => {
                  const nextUnit = e.target.value as UnitType;
                  setUnit(nextUnit);
                  if (!editingId) setAssetCode(generateNextAssetCode(nextUnit));
                }}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Kategori Aset
              </label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as AssetCategory)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                {ASSET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Tanggal Perolehan
              </label>
              <input
                type="date"
                required
                value={acquisitionDate}
                onChange={(e) => setAcquisitionDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Nilai Perolehan (IDR)
              </label>
              <input
                type="number"
                required
                min={0}
                step={1000}
                value={acquisitionCost}
                onChange={(e) => setAcquisitionCost(e.target.value)}
                placeholder="25000000"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm font-mono text-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Nilai Residu / Sisa (IDR)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={salvageValue}
                onChange={(e) => setSalvageValue(e.target.value)}
                placeholder="0"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm font-mono text-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Metode Depresiasi
              </label>
              <select
                value={depreciationMethod}
                onChange={(e) => {
                  const nextMethod = e.target.value as DepreciationMethod;
                  setDepreciationMethod(nextMethod);
                  if (nextMethod === 'none') {
                    setUsefulLifeYears('0');
                  } else if (Number(usefulLifeYears) <= 0) {
                    setUsefulLifeYears(String(DEFAULT_USEFUL_LIFE[category] || 5));
                  }
                }}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <option value="straight_line">Garis Lurus (Straight Line)</option>
                <option value="declining_balance">Saldo Menurun Ganda</option>
                <option value="none">Tidak Disusutkan (Tanah/Wakaf)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Masa Manfaat (Tahun)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={depreciationMethod === 'none'}
                value={depreciationMethod === 'none' ? '0' : usefulLifeYears}
                onChange={(e) => setUsefulLifeYears(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 disabled:opacity-50 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm font-mono text-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Kondisi Aset
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as AssetCondition)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                {ASSET_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Akun COA Aset (Opsional)
              </label>
              <select
                value={coaCode}
                onChange={(e) => setCoaCode(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <option value="">— Tanpa Tautan COA —</option>
                {assetCoaOptions.map((acc) => (
                  <option key={acc.id} value={acc.code}>
                    {acc.code} — {acc.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Lokasi Penyimpanan / Ruangan
              </label>
              <input
                type="text"
                maxLength={200}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Mis: Ruang Utama Masjid Lt. 1"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Penanggung Jawab (PIC)
              </label>
              <input
                type="text"
                maxLength={150}
                value={custodian}
                onChange={(e) => setCustodian(e.target.value)}
                placeholder="Mis: Bapak Suryanto (Div. Sarana)"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Catatan / No. Sertifikat / Serial (Opsional)
              </label>
              <input
                type="text"
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="No. seri, spesifikasi, sumber dana wakaf/pembelian..."
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Live Depreciation Preview Strip */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Penyusutan / Bulan</span>
              <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white text-sm">
                {formatRupiah(formPreview.monthlyDepreciation)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Penyusutan / Tahun</span>
              <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white text-sm">
                {formatRupiah(formPreview.annualDepreciation)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Akumulasi Depresiasi (per {asOfDate})
              </span>
              <span className="font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400 text-sm">
                -{formatRupiah(formPreview.accumulatedDepreciation)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Estimasi Nilai Sekarang
              </span>
              <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                {formatRupiah(formPreview.currentBookValue)}
              </span>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={closeForm}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow-sm flex items-center space-x-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{editingId ? 'Simpan Perubahan Aset' : 'Simpan Aset'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Filter & Cutoff Date Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama aset, kode, lokasi, PIC, atau COA..."
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-800 dark:text-slate-100"
            />
          </div>

          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value as UnitType | 'all')}
            aria-label="Filter Unit Aset"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <option value="all">Semua Unit Lembaga</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as AssetCategory | 'all')}
            aria-label="Filter Kategori Aset"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <option value="all">Semua Kategori Aset</option>
            {ASSET_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value as AssetCondition | 'all')}
            aria-label="Filter Kondisi Aset"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <option value="all">Semua Kondisi</option>
            {ASSET_CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
            <Calendar className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span className="font-semibold">Tanggal Penilaian (Cutoff Depresiasi):</span>
            <input
              type="date"
              value={asOfDate}
              onChange={(e) => setAsOfDate(e.target.value || getTodayIso())}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-800 dark:text-slate-100"
            />
          </div>

          {(unitFilter !== 'all' ||
            categoryFilter !== 'all' ||
            conditionFilter !== 'all' ||
            searchQuery ||
            asOfDate !== getTodayIso()) && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Asset Register Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filteredAssets.length === 0 ? (
          <div className="p-12 text-center space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white font-serif">
              {assets.length === 0
                ? 'Belum Ada Aset Tetap Tercatat'
                : 'Tidak Ada Aset Sesuai Filter'}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {assets.length === 0
                ? 'Mulai catat inventaris aset tetap yayasan (tanah wakaf, bangunan, kendaraan, peralatan, elektronik) untuk memantau nilai perolehan, beban depresiasi otomatis, dan nilai buku sekarang.'
                : 'Coba ubah kata kunci pencarian atau reset filter unit/kategori.'}
            </p>
            <div className="flex items-center justify-center gap-3 pt-1">
              {assets.length > 0 && (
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
                onClick={openAddForm}
                className="bg-emerald-700 hover:bg-emerald-600 text-white font-semibold px-5 py-2.5 rounded-xl text-sm flex items-center space-x-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Aset Pertama</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className={TABLE_THEAD_ROW_CLASS}>
                  <th className="py-3.5 px-4 whitespace-nowrap">Kode & Nama Aset</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Unit & Kategori</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Perolehan & Umur</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Nilai Perolehan</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Akum. Depresiasi</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Nilai Sekarang</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Kondisi</th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className={TABLE_TBODY_CLASS}>
                {filteredAssets.map(({ asset, valuation, unitInfo }, index) => {
                  const isSelected = selectedScheduleAssetId === asset.id;
                  const remainingValuePct =
                    valuation.acquisitionCost > 0
                      ? (valuation.currentBookValue / valuation.acquisitionCost) * 100
                      : 0;
                  return (
                    <tr
                      key={asset.id}
                      className={
                        isSelected
                          ? 'bg-amber-200/80 dark:bg-emerald-950/30 text-black dark:text-slate-100 divide-x divide-slate-300/80 dark:divide-slate-800/80 transition align-top'
                          : getAlternatingRowClass(index, 'align-top')
                      }
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-black dark:text-white">
                          {asset.name}
                        </div>
                        <div className="text-xs font-medium text-black/80 dark:text-slate-400 mt-0.5">
                          <span className="font-mono">{asset.assetCode}</span>
                          {asset.coaCode && (
                            <>
                              {' · '}
                              <span className="font-mono">COA {asset.coaCode}</span>
                            </>
                          )}
                          {asset.location !== '-' && ` · ${asset.location}`}
                        </div>
                        {asset.custodian !== '-' && (
                          <div className="text-xs font-medium text-black/75 dark:text-slate-400">PIC: {asset.custodian}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-black dark:text-slate-100 text-xs">
                          {unitInfo?.shortName || asset.unit}
                        </div>
                        <div className="text-xs font-medium text-black/80 dark:text-slate-400">
                          {asset.category}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                        <div className="font-mono font-bold tabular-nums text-black dark:text-slate-100">
                          {asset.acquisitionDate}
                        </div>
                        <div className="font-medium text-black/85 dark:text-slate-400">
                          {asset.depreciationMethod === 'none'
                            ? 'Tidak disusutkan'
                            : `${asset.usefulLifeYears} thn · ${
                                asset.depreciationMethod === 'straight_line'
                                  ? 'Garis Lurus'
                                  : 'Saldo Menurun'
                              }`}
                        </div>
                        <div className="text-black/75 dark:text-slate-400 font-mono tabular-nums">
                          Terpakai {valuation.elapsedMonths} bln
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-bold text-black dark:text-white">
                          {formatRupiah(valuation.acquisitionCost)}
                        </div>
                        {valuation.salvageValue > 0 && (
                          <div className="text-[11px] font-medium text-black/75 dark:text-slate-400">
                            Residu: {formatRupiah(valuation.salvageValue)}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-bold text-black dark:text-rose-400">
                          {valuation.accumulatedDepreciation > 0 ? '-' : ''}
                          {formatRupiah(valuation.accumulatedDepreciation)}
                        </div>
                        <div className="text-[11px] font-medium text-black/75 dark:text-slate-400">
                          {formatRupiah(valuation.monthlyDepreciation)}/bln
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-bold text-black dark:text-emerald-400">
                          {formatRupiah(valuation.currentBookValue)}
                        </div>
                        <div className="text-[11px] font-medium text-black/80 dark:text-slate-400">
                          {remainingValuePct.toFixed(1)}% · {valuation.statusLabel}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-bold">
                        <span className="inline-flex px-2 py-0.5 rounded bg-white/80 dark:bg-slate-800 border border-black/20 dark:border-slate-700 text-black dark:text-slate-100">
                          {asset.condition}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center space-x-1">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedScheduleAssetId(isSelected ? null : asset.id)
                            }
                            className={`p-1.5 rounded-lg transition cursor-pointer ${
                              isSelected
                                ? 'bg-blue-900 text-white'
                                : 'text-black dark:text-slate-300 hover:text-emerald-900 hover:bg-white/75 dark:hover:text-emerald-400 dark:hover:bg-emerald-950/50'
                            }`}
                            title="Lihat Jadwal Penyusutan Tahunan"
                          >
                            <Table2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(asset)}
                            className="p-1.5 rounded-lg text-black dark:text-slate-300 hover:text-amber-800 hover:bg-white/75 dark:hover:text-amber-400 dark:hover:bg-amber-950/50 transition cursor-pointer"
                            title="Edit Aset"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Hapus aset "${asset.name}" (${asset.assetCode})?`)) {
                                if (selectedScheduleAssetId === asset.id) {
                                  setSelectedScheduleAssetId(null);
                                }
                                onDeleteAsset(asset.id);
                              }
                            }}
                            className="p-1.5 rounded-lg text-black dark:text-slate-300 hover:text-rose-700 hover:bg-white/75 dark:hover:text-rose-400 dark:hover:bg-rose-950/50 transition cursor-pointer"
                            title="Hapus Aset"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className={`${TABLE_TFOOT_ROW_CLASS} text-sm`}>
                  <td colSpan={3} className="py-3.5 px-4">
                    Total ({filteredAssets.length} Aset)
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatRupiah(totals.totalCost)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-amber-200 dark:text-rose-400 whitespace-nowrap">
                    -{formatRupiah(totals.totalAccDep)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-amber-300 dark:text-emerald-400 whitespace-nowrap">
                    {formatRupiah(totals.totalBookValue)}
                  </td>
                  <td colSpan={2} className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-blue-100 dark:text-slate-300">
                    {formatRupiah(totals.totalMonthlyDep)}/bln
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Selected Asset Yearly Depreciation Schedule */}
      {selectedScheduleEntry && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-emerald-200 dark:border-emerald-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white font-serif">
                Jadwal Penyusutan Tahunan — {selectedScheduleEntry.asset.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedScheduleEntry.asset.assetCode} ·{' '}
                {METHOD_LABELS[selectedScheduleEntry.asset.depreciationMethod]} · Perolehan{' '}
                {selectedScheduleEntry.asset.acquisitionDate} · Masa manfaat{' '}
                {selectedScheduleEntry.asset.usefulLifeYears} tahun
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedScheduleAssetId(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center space-x-1 cursor-pointer self-start sm:self-auto"
            >
              <X className="w-3.5 h-3.5" />
              <span>Tutup Jadwal</span>
            </button>
          </div>

          {selectedScheduleEntry.valuation.schedule.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Aset ini berstatus <strong>{selectedScheduleEntry.valuation.statusLabel}</strong> sehingga tidak memiliki jadwal beban penyusutan tahunan.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className={TABLE_THEAD_ROW_CLASS}>
                    <th className="py-3 px-3 whitespace-nowrap">Tahun Ke</th>
                    <th className="py-3 px-3 whitespace-nowrap">Kalender</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Nilai Buku Awal</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Beban Penyusutan</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Akumulasi Penyusutan</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Nilai Buku Akhir</th>
                  </tr>
                </thead>
                <tbody className={`${TABLE_TBODY_CLASS} font-mono tabular-nums text-xs sm:text-sm`}>
                  {selectedScheduleEntry.valuation.schedule.map((row, index) => (
                    <tr key={row.yearIndex} className={getAlternatingRowClass(index)}>
                      <td className="py-2.5 px-3 font-bold text-black dark:text-slate-300">
                        Tahun {row.yearIndex}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-black dark:text-slate-400">
                        {row.calendarYear}
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-black dark:text-slate-300">
                        {formatRupiah(row.openingBookValue)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-black dark:text-rose-400">
                        -{formatRupiah(row.depreciationExpense)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-black dark:text-slate-300">
                        {formatRupiah(row.accumulatedDepreciation)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-black dark:text-emerald-400">
                        {formatRupiah(row.endingBookValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Rekapitulasi Nilai Aset Per Unit & Per Kategori */}
      {filteredAssets.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white font-serif">
                Rekapitulasi Aset Per Unit Lembaga
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Perbandingan nilai perolehan dan nilai buku sekarang tiap lembaga
              </p>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className={TABLE_THEAD_ROW_CLASS}>
                    <th className="py-3 px-3 whitespace-nowrap">Unit</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Perolehan</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Depresiasi</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Nilai Sekarang</th>
                  </tr>
                </thead>
                <tbody className={TABLE_TBODY_CLASS}>
                  {unitBreakdown.map((u, index) => (
                    <tr key={u.unit.id} className={getAlternatingRowClass(index)}>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-black dark:text-white">
                          {u.unit.shortName}
                        </div>
                        <div className="text-[11px] font-medium text-black/80 dark:text-slate-400 font-mono">{u.count} aset</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-black dark:text-slate-300 whitespace-nowrap">
                        {formatRupiah(u.cost)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-black dark:text-rose-400 whitespace-nowrap">
                        -{formatRupiah(u.accDep)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-black dark:text-emerald-400 whitespace-nowrap">
                        {formatRupiah(u.bookValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white font-serif">
                Rekapitulasi Aset Per Kategori
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sebaran nilai buku berdasarkan klasifikasi aset tetap
              </p>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className={TABLE_THEAD_ROW_CLASS}>
                    <th className="py-3 px-3 whitespace-nowrap">Kategori</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Perolehan</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Depresiasi</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Nilai Sekarang</th>
                  </tr>
                </thead>
                <tbody className={TABLE_TBODY_CLASS}>
                  {categoryBreakdown.map((c, index) => (
                    <tr key={c.category} className={getAlternatingRowClass(index)}>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-black dark:text-white">
                          {c.category}
                        </div>
                        <div className="text-[11px] font-medium text-black/80 dark:text-slate-400 font-mono">{c.count} aset</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-black dark:text-slate-300 whitespace-nowrap">
                        {formatRupiah(c.cost)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-black dark:text-rose-400 whitespace-nowrap">
                        -{formatRupiah(c.accDep)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-black dark:text-emerald-400 whitespace-nowrap">
                        {formatRupiah(c.bookValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
