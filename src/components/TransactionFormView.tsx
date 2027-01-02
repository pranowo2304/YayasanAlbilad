import React, { useState, useEffect, useMemo } from 'react';
import { ClosedPeriod, Transaction, UnitType, TransactionType, DonationEvent, CoaAccount } from '../types';
import { UNITS_DATA, INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../data/seedData';
import { getDefaultCashCoa, suggestCoaForTransaction } from '../data/coaData';
import { ArrowLeft, Check, Sparkles, Layers, AlertCircle, Lock } from 'lucide-react';

interface TransactionFormViewProps {
  onSave: (trx: Transaction) => void;
  onCancel: () => void;
  initialData?: Transaction | null;
  donationEvents: DonationEvent[];
  coaAccounts: CoaAccount[];
  closedPeriods?: ClosedPeriod[];
}

export const TransactionFormView: React.FC<TransactionFormViewProps> = ({
  onSave,
  onCancel,
  initialData,
  donationEvents,
  coaAccounts,
  closedPeriods = [],
}) => {
  const [unit, setUnit] = useState<UnitType>('masjid');
  const [type, setType] = useState<TransactionType>('in');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [coaCode, setCoaCode] = useState<string>('');
  const [cashCoaCode, setCashCoaCode] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [donorOrRecipient, setDonorOrRecipient] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'Tunai' | 'Transfer Bank' | 'QRIS' | 'Kas'>('Transfer Bank');
  const [receiptNumber, setReceiptNumber] = useState<string>('');
  const [eventId, setEventId] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  const activeCoaAccounts = useMemo(
    () => coaAccounts.filter((a) => a.status === 'Aktif').sort((a, b) => a.code.localeCompare(b.code)),
    [coaAccounts]
  );

  useEffect(() => {
    setFormError('');
    if (initialData) {
      setUnit(initialData.unit);
      setType(initialData.type);
      setDate(initialData.date);
      setAmount(initialData.amount.toString());
      setCategory(initialData.category);
      setDescription(initialData.description);
      setDonorOrRecipient(initialData.donorOrRecipient);
      setPaymentMethod(initialData.paymentMethod);
      setReceiptNumber(initialData.receiptNumber || '');
      setEventId(initialData.eventId || '');

      const resolvedCoa =
        initialData.coaCode ||
        suggestCoaForTransaction(
          activeCoaAccounts,
          initialData.unit,
          initialData.type,
          initialData.category,
          initialData.description
        ).code;
      const resolvedCash =
        initialData.cashCoaCode ||
        getDefaultCashCoa(activeCoaAccounts, initialData.unit, initialData.paymentMethod).code;
      setCoaCode(resolvedCoa);
      setCashCoaCode(resolvedCash);
    } else {
      const defaultUnit: UnitType = 'masjid';
      const defaultType: TransactionType = 'in';
      const defaultMethod: 'Transfer Bank' = 'Transfer Bank';
      const defaultCat = INCOME_CATEGORIES[defaultUnit][0] || '';
      setUnit(defaultUnit);
      setType(defaultType);
      setDate(new Date().toISOString().split('T')[0]);
      setAmount('');
      setCategory(defaultCat);
      setDescription('');
      setDonorOrRecipient('');
      setPaymentMethod(defaultMethod);
      setReceiptNumber(`REC-${Math.floor(1000 + Math.random() * 9000)}`);
      setEventId('');
      setCoaCode(suggestCoaForTransaction(activeCoaAccounts, defaultUnit, defaultType, defaultCat).code);
      setCashCoaCode(getDefaultCashCoa(activeCoaAccounts, defaultUnit, defaultMethod).code);
    }
  }, [initialData, activeCoaAccounts]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const cats = nextType === 'in' ? INCOME_CATEGORIES[unit] : EXPENSE_CATEGORIES[unit];
    const nextCat = cats?.[0] || '';
    setCategory(nextCat);
    setCoaCode(suggestCoaForTransaction(activeCoaAccounts, unit, nextType, nextCat, description).code);
  };

  const handleUnitChange = (nextUnit: UnitType) => {
    setUnit(nextUnit);
    const cats = type === 'in' ? INCOME_CATEGORIES[nextUnit] : EXPENSE_CATEGORIES[nextUnit];
    const nextCat = cats?.[0] || '';
    setCategory(nextCat);
    setCoaCode(suggestCoaForTransaction(activeCoaAccounts, nextUnit, type, nextCat, description).code);
    setCashCoaCode(getDefaultCashCoa(activeCoaAccounts, nextUnit, paymentMethod).code);
  };

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    setCoaCode(suggestCoaForTransaction(activeCoaAccounts, unit, type, nextCategory, description).code);
  };

  const handleCoaCodeChange = (nextCoaCode: string) => {
    setCoaCode(nextCoaCode);
    const matchedAcc = activeCoaAccounts.find((a) => a.code === nextCoaCode);
    if (matchedAcc) {
      if (matchedAcc.mappedCategory) {
        setCategory(matchedAcc.mappedCategory);
      } else if (matchedAcc.group !== 'aset' || matchedAcc.consolidationCode !== '1-100') {
        setCategory(matchedAcc.name);
      }
    }
  };

  const handlePaymentMethodChange = (nextMethod: 'Tunai' | 'Transfer Bank' | 'QRIS' | 'Kas') => {
    setPaymentMethod(nextMethod);
    setCashCoaCode(getDefaultCashCoa(activeCoaAccounts, unit, nextMethod).code);
  };

  const currentCategories = useMemo(() => {
    const base = type === 'in' ? INCOME_CATEGORIES[unit] || [] : EXPENSE_CATEGORIES[unit] || [];
    if (category && !base.includes(category)) {
      return [category, ...base];
    }
    return base;
  }, [type, unit, category]);

  // Grouped COA options for Pos / Contra account selector
  const { primaryUnitCoas, balanceSheetUnitCoas, otherUnitCoas } = useMemo(() => {
    const primaryGroup = type === 'in' ? 'pendapatan' : 'beban';
    const nonCashAccounts = activeCoaAccounts.filter((a) => a.consolidationCode !== '1-100');

    const primary = nonCashAccounts.filter((a) => a.unit === unit && a.group === primaryGroup);
    const bsUnit = nonCashAccounts.filter((a) => a.unit === unit && a.group !== primaryGroup);
    const others = nonCashAccounts.filter((a) => a.unit !== unit);

    return { primaryUnitCoas: primary, balanceSheetUnitCoas: bsUnit, otherUnitCoas: others };
  }, [activeCoaAccounts, unit, type]);

  // Grouped COA options for Cash/Bank asset account selector
  const { unitCashCoas, otherCashCoas } = useMemo(() => {
    const allCash = activeCoaAccounts.filter((a) => a.consolidationCode === '1-100');
    return {
      unitCashCoas: allCash.filter((a) => a.unit === unit),
      otherCashCoas: allCash.filter((a) => a.unit !== unit),
    };
  }, [activeCoaAccounts, unit]);

  const selectedCoaAcc = activeCoaAccounts.find((a) => a.code === coaCode);
  const selectedCashAcc = activeCoaAccounts.find((a) => a.code === cashCoaCode);
  const currentUnitName = UNITS_DATA.find((u) => u.id === unit)?.shortName || unit;

  const closedPeriodSet = useMemo(
    () => new Set(closedPeriods.map((cp) => cp.period)),
    [closedPeriods]
  );

  const selectedPeriodYm = date && date.length >= 7 ? date.slice(0, 7) : '';
  const initialPeriodYm =
    initialData?.date && initialData.date.length >= 7 ? initialData.date.slice(0, 7) : '';
  const isPeriodLocked =
    (selectedPeriodYm !== '' && closedPeriodSet.has(selectedPeriodYm)) ||
    (initialPeriodYm !== '' && closedPeriodSet.has(initialPeriodYm));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (isPeriodLocked) {
      setFormError(
        `Periode ${selectedPeriodYm || initialPeriodYm} sudah Tutup Buku (Terkunci). Hubungi Super Admin di menu Adjustment jika perlu membuka kunci periode.`
      );
      return;
    }
    const parsedAmount = Number(amount);
    if (amount.trim() === '' || !Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setFormError('Mohon masukkan nominal transaksi berupa angka yang valid.');
      return;
    }
    if (!category) {
      setFormError('Pilih kategori atau akun COA transaksi terlebih dahulu.');
      return;
    }
    if (!coaCode || !cashCoaCode) {
      setFormError('Mohon pilih Kode COA Pos Transaksi dan Kode COA Kas/Bank.');
      return;
    }

    const newTrx: Transaction = {
      id: initialData ? initialData.id : `TRX-${Date.now().toString().slice(-6)}`,
      unit,
      type,
      date,
      amount: parsedAmount,
      category,
      description,
      donorOrRecipient: donorOrRecipient || (type === 'in' ? 'Hamba Allah' : 'Pihak Ketiga'),
      paymentMethod,
      receiptNumber: receiptNumber || `REC-${Math.floor(1000 + Math.random() * 9000)}`,
      eventId: eventId || undefined,
      coaCode,
      cashCoaCode,
    };

    onSave(newTrx);
    onCancel();
  };

  const inputFieldClass =
    'w-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 rounded-2xl px-4 py-3.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 focus:ring-4 focus:ring-emerald-600/10 shadow-xs transition';

  const debitPreview = type === 'in' ? selectedCashAcc : selectedCoaAcc;
  const creditPreview = type === 'in' ? selectedCoaAcc : selectedCashAcc;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Top Header with Back Button */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800">
        <div className="flex items-center space-x-4">
          <button
            onClick={onCancel}
            className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
            title="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-serif">
              {initialData ? 'Edit Transaksi Keuangan' : 'Form Pencatatan Transaksi Kas'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Yayasan Masjid Al Bilad & Unit Terpadu — Input Kas Masuk / Keluar Terintegrasi COA ISAK 35
            </p>
          </div>
        </div>
      </div>

      {/* Full Page Form Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 p-6 sm:p-10">
        <form onSubmit={handleSubmit} className="space-y-6">
          {isPeriodLocked && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center space-x-2">
              <Lock className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <span>
                Periode <strong>{selectedPeriodYm || initialPeriodYm}</strong> sedang berstatus Tutup Buku (Terkunci). Pilih tanggal di periode terbuka atau minta Super Admin membuka kunci di menu Adjustment.
              </span>
            </div>
          )}

          {formError && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Type Selector (In / Out) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
              Jenis Transaksi
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleTypeChange('in')}
                className={`py-3.5 px-6 rounded-2xl font-semibold text-sm flex items-center justify-center space-x-2 border transition cursor-pointer ${
                  type === 'in'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-2 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span>➕ Pemasukan (Kas Masuk)</span>
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('out')}
                className={`py-3.5 px-6 rounded-2xl font-semibold text-sm flex items-center justify-center space-x-2 border transition cursor-pointer ${
                  type === 'out'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-md'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-2 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span>➖ Pengeluaran (Kas Keluar)</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Unit Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Unit Lembaga Al Bilad
              </label>
              <select
                value={unit}
                onChange={(e) => handleUnitChange(e.target.value as UnitType)}
                className={`${inputFieldClass} cursor-pointer`}
              >
                {UNITS_DATA.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Tanggal Transaksi
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputFieldClass}
              />
            </div>

            {/* Amount */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Nominal (Rp)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-slate-500 dark:text-slate-400 font-bold">Rp</span>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  inputMode="decimal"
                  placeholder="Contoh: 1500000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 rounded-2xl pl-12 pr-4 py-3.5 text-sm font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 focus:ring-4 focus:ring-emerald-600/10 shadow-xs transition"
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Kategori Transaksi
              </label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className={`${inputFieldClass} cursor-pointer`}
              >
                {currentCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Donor or Recipient */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                {type === 'in' ? 'Nama Donatur / Sumber Dana' : 'Nama Penerima / Vendor'}
              </label>
              <input
                type="text"
                placeholder={type === 'in' ? 'Mis: H. Abdullah / Jamaah Jumat' : 'Mis: Toko Berkah / Ustadz Ahmad'}
                value={donorOrRecipient}
                onChange={(e) => setDonorOrRecipient(e.target.value)}
                className={inputFieldClass}
              />
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Metode Pembayaran
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => handlePaymentMethodChange(e.target.value as Transaction['paymentMethod'])}
                className={`${inputFieldClass} cursor-pointer`}
              >
                <option value="Transfer Bank">Transfer Bank</option>
                <option value="Tunai">Tunai / Cash</option>
                <option value="QRIS">QRIS Al Bilad</option>
                <option value="Kas">Kas / Buku Kas</option>
              </select>
            </div>
          </div>

          {/* COA Accounting Mapping Section */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-5 rounded-2xl border-2 border-emerald-200 dark:border-emerald-800/80 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <Layers className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                  Pemetaan Akun COA (Buku Besar & Konsolidasi Yayasan)
                </span>
              </div>
              {selectedCoaAcc && (
                <span className="text-[11px] font-mono bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 rounded-full font-semibold">
                  Konsolidasi: {selectedCoaAcc.consolidationCode}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Pos / Lawan COA */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Akun COA {type === 'in' ? 'Pendapatan / Pos Kredit' : 'Beban / Pos Debit'} *
                </label>
                <select
                  value={coaCode}
                  onChange={(e) => handleCoaCodeChange(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 rounded-xl px-3.5 py-3 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 cursor-pointer"
                >
                  <optgroup label={`${type === 'in' ? '4 - Pendapatan' : '5 - Beban'} (${currentUnitName})`}>
                    {primaryUnitCoas.map((acc) => (
                      <option key={acc.code} value={acc.code}>
                        {acc.code} — {acc.name}
                      </option>
                    ))}
                  </optgroup>
                  {balanceSheetUnitCoas.length > 0 && (
                    <optgroup label={`Aset, Liabilitas & Aset Neto (${currentUnitName})`}>
                      {balanceSheetUnitCoas.map((acc) => (
                        <option key={acc.code} value={acc.code}>
                          {acc.code} — {acc.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {otherUnitCoas.length > 0 && (
                    <optgroup label="Akun Lembaga Lain / Yayasan Pusat">
                      {otherUnitCoas.map((acc) => (
                        <option key={acc.code} value={acc.code}>
                          {acc.code} — {acc.name} ({acc.unit.toUpperCase()})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              {/* Cash / Bank COA */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Akun COA Kas / Bank ({type === 'in' ? 'Debit' : 'Kredit'}) *
                </label>
                <select
                  value={cashCoaCode}
                  onChange={(e) => setCashCoaCode(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 rounded-xl px-3.5 py-3 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 cursor-pointer"
                >
                  <optgroup label={`Kas & Bank — ${currentUnitName}`}>
                    {unitCashCoas.map((acc) => (
                      <option key={acc.code} value={acc.code}>
                        {acc.code} — {acc.name}
                      </option>
                    ))}
                  </optgroup>
                  {otherCashCoas.length > 0 && (
                    <optgroup label="Kas & Bank — Lembaga Lain / Pusat">
                      {otherCashCoas.map((acc) => (
                        <option key={acc.code} value={acc.code}>
                          {acc.code} — {acc.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
            </div>

            {/* Compact Double-Entry Journal Preview */}
            {debitPreview && creditPreview && (
              <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 font-bold uppercase text-[10px]">
                    Debit
                  </span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    {debitPreview.code}
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 truncate">{debitPreview.name}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-300 font-bold uppercase text-[10px]">
                    Kredit
                  </span>
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                    {creditPreview.code}
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 truncate">{creditPreview.name}</span>
                </div>
              </div>
            )}
          </div>

          {/* Link to Donation Event */}
          <div className="bg-emerald-50/70 dark:bg-emerald-950/30 p-5 rounded-2xl border-2 border-emerald-200 dark:border-emerald-800">
            <div className="flex items-center space-x-2 mb-2">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                Kaitkan dengan Event / Kampanye Donasi (Opsional)
              </label>
            </div>
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border-2 border-emerald-300 dark:border-emerald-700 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 cursor-pointer shadow-xs transition"
            >
              <option value="">-- Tidak dikaitkan dengan event khusus --</option>
              {donationEvents
                .filter((ev) => ev.status === 'Aktif')
                .map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({ev.unit.toUpperCase()})
                  </option>
                ))}
            </select>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1.5 font-medium">
              Jika dipilih, transaksi pemasukan ini akan otomatis menambah akumulasi dana terkumpul pada event donasi terkait.
            </p>
          </div>

          {/* Receipt Number */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              No. Kwitansi / Bukti
            </label>
            <input
              type="text"
              placeholder="REC-001"
              value={receiptNumber}
              onChange={(e) => setReceiptNumber(e.target.value)}
              className={`${inputFieldClass} font-mono`}
            />
          </div>

          {/* Description / Keterangan */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Keterangan / Uraian Detail
            </label>
            <textarea
              rows={4}
              placeholder="Catatan tambahan mengenai transaksi ini..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${inputFieldClass} resize-none`}
            ></textarea>
          </div>

          {/* Buttons */}
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end space-x-4">
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-3.5 rounded-2xl border-2 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-sm transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPeriodLocked}
              className="px-8 py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm shadow-xl transition flex items-center space-x-2 cursor-pointer"
            >
              <Check className="w-5 h-5" />
              <span>Simpan Transaksi Kas</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
