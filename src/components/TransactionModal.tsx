import React, { useState, useEffect } from 'react';
import { Transaction, UnitType, TransactionType } from '../types';
import { UNITS_DATA, INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../data/seedData';
import { X, Check, Calculator, Receipt } from 'lucide-react';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (trx: Transaction) => void;
  initialData?: Transaction | null;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData
}) => {
  const [unit, setUnit] = useState<UnitType>('masjid');
  const [type, setType] = useState<TransactionType>('in');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [donorOrRecipient, setDonorOrRecipient] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'Tunai' | 'Transfer Bank' | 'QRIS' | 'Kas'>('Transfer Bank');
  const [receiptNumber, setReceiptNumber] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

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
    } else {
      setUnit('masjid');
      setType('in');
      setDate(new Date().toISOString().split('T')[0]);
      setAmount('');
      const defaultCats = INCOME_CATEGORIES['masjid'];
      setCategory(defaultCats[0] || '');
      setDescription('');
      setDonorOrRecipient('');
      setPaymentMethod('Transfer Bank');
      setReceiptNumber(`REC-${Math.floor(1000 + Math.random() * 9000)}`);
    }
  }, [initialData, isOpen]);

  // Update category options when unit or type changes
  useEffect(() => {
    if (!initialData) {
      const cats = type === 'in' ? INCOME_CATEGORIES[unit] : EXPENSE_CATEGORIES[unit];
      if (cats && cats.length > 0) {
        setCategory(cats[0]);
      }
    }
  }, [unit, type, initialData]);

  if (!isOpen) return null;

  const currentCategories = type === 'in' ? INCOME_CATEGORIES[unit] : EXPENSE_CATEGORIES[unit];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const parsedAmount = Number(amount);
    if (amount.trim() === '' || !Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setFormError('Mohon masukkan nominal transaksi berupa angka yang valid.');
      return;
    }
    if (!category) {
      setFormError('Pilih kategori transaksi.');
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
      receiptNumber: receiptNumber || `REC-${Math.floor(1000 + Math.random() * 9000)}`
    };

    onSave(newTrx);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in duration-200 my-8">
        {/* Header */}
        <div className="bg-emerald-900 text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-amber-500 text-emerald-950 rounded-xl font-bold">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold font-serif">
                {initialData ? 'Edit Transaksi Keuangan' : 'Catat Transaksi Baru'}
              </h3>
              <p className="text-xs text-emerald-200">Yayasan Masjid Al Bilad & Unit Terpadu</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-emerald-200 hover:text-white p-1 rounded-lg hover:bg-emerald-800 transition cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5 max-h-[80vh] overflow-y-auto">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
              {formError}
            </div>
          )}
          {/* Type Selector (In / Out) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">Jenis Transaksi</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setType('in')}
                className={`py-3 px-4 rounded-xl font-semibold text-sm flex items-center justify-center space-x-2 border transition cursor-pointer ${
                  type === 'in'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <span>➕ Pemasukan (Kas Masuk)</span>
              </button>
              <button
                type="button"
                onClick={() => setType('out')}
                className={`py-3 px-4 rounded-xl font-semibold text-sm flex items-center justify-center space-x-2 border transition cursor-pointer ${
                  type === 'out'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-md'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <span>➖ Pengeluaran (Kas Keluar)</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Unit Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Unit Lembaga Al Bilad</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as UnitType)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Tanggal Transaksi</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            {/* Amount */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Nominal (Rp)</label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-slate-400 font-bold">Rp</span>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  inputMode="decimal"
                  placeholder="Contoh: 1500000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-11 pr-4 py-3 text-sm font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Kategori Transaksi</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                {type === 'in' ? 'Nama Donatur / Sumber Dana' : 'Nama Penerima / Vendor'}
              </label>
              <input
                type="text"
                placeholder={type === 'in' ? 'Mis: H. Abdullah / Jamaah Jumat' : 'Mis: Toko Berkah / Ustadz Ahmad'}
                value={donorOrRecipient}
                onChange={(e) => setDonorOrRecipient(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Metode Pembayaran</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
              >
                <option value="Transfer Bank">Transfer Bank</option>
                <option value="Tunai">Tunai / Cash</option>
                <option value="QRIS">QRIS Al Bilad</option>
                <option value="Kas">Kas / Buku Kas</option>
              </select>
            </div>
          </div>

          {/* Receipt Number */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">No. Kwitansi / Bukti</label>
            <input
              type="text"
              placeholder="REC-001"
              value={receiptNumber}
              onChange={(e) => setReceiptNumber(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {/* Description / Keterangan */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Keterangan / Uraian Detail</label>
            <textarea
              rows={3}
              placeholder="Catatan tambahan mengenai transaksi ini..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 resize-none"
            ></textarea>
          </div>

          {/* Buttons */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-sm transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-8 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow-lg transition flex items-center space-x-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Simpan Transaksi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
