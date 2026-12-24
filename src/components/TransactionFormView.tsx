import React, { useState, useEffect } from 'react';
import { Transaction, UnitType, TransactionType, DonationEvent } from '../types';
import { UNITS_DATA, INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../data/seedData';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';

interface TransactionFormViewProps {
  onSave: (trx: Transaction) => void;
  onCancel: () => void;
  initialData?: Transaction | null;
  donationEvents: DonationEvent[];
}

export const TransactionFormView: React.FC<TransactionFormViewProps> = ({
  onSave,
  onCancel,
  initialData,
  donationEvents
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
  const [eventId, setEventId] = useState<string>('');

  useEffect(() => {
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
      setEventId('');
    }
  }, [initialData]);

  // Update category options when unit or type changes
  useEffect(() => {
    if (!initialData) {
      const cats = type === 'in' ? INCOME_CATEGORIES[unit] : EXPENSE_CATEGORIES[unit];
      if (cats && cats.length > 0) {
        setCategory(cats[0]);
      }
    }
  }, [unit, type, initialData]);

  const currentCategories = type === 'in' ? INCOME_CATEGORIES[unit] : EXPENSE_CATEGORIES[unit];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      alert('Mohon masukkan nominal yang valid.');
      return;
    }
    if (!category) {
      alert('Pilih kategori transaksi.');
      return;
    }

    const newTrx: Transaction = {
      id: initialData ? initialData.id : `TRX-${Date.now().toString().slice(-6)}`,
      unit,
      type,
      date,
      amount: Number(amount),
      category,
      description,
      donorOrRecipient: donorOrRecipient || (type === 'in' ? 'Hamba Allah' : 'Pihak Ketiga'),
      paymentMethod,
      receiptNumber: receiptNumber || `REC-${Math.floor(1000 + Math.random() * 9000)}`,
      eventId: eventId || undefined
    };

    onSave(newTrx);
    onCancel();
  };

  const inputFieldClass = "w-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 rounded-2xl px-4 py-3.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 focus:ring-4 focus:ring-emerald-600/10 shadow-xs transition";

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
              Yayasan Masjid Al Bilad & Unit Terpadu — Input Data Arus Kas Amanah
            </p>
          </div>
        </div>
      </div>

      {/* Full Page Form Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 p-6 sm:p-10">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Type Selector (In / Out) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">Jenis Transaksi</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setType('in')}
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
                onClick={() => setType('out')}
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Unit Lembaga Al Bilad</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as UnitType)}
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Tanggal Transaksi</label>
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Nominal (Rp)</label>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-slate-500 dark:text-slate-400 font-bold">Rp</span>
                <input
                  type="number"
                  required
                  min="100"
                  step="500"
                  placeholder="Contoh: 1500000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className={`w-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 rounded-2xl pl-12 pr-4 py-3.5 text-sm font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 focus:ring-4 focus:ring-emerald-600/10 shadow-xs transition`}
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Kategori Transaksi</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Metode Pembayaran</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className={`${inputFieldClass} cursor-pointer`}
              >
                <option value="Transfer Bank">Transfer Bank</option>
                <option value="Tunai">Tunai / Cash</option>
                <option value="QRIS">QRIS Al Bilad</option>
                <option value="Kas">Kas / Buku Kas</option>
              </select>
            </div>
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
              {donationEvents.filter(ev => ev.status === 'Aktif').map(ev => (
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
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">No. Kwitansi / Bukti</label>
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
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Keterangan / Uraian Detail</label>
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
              className="px-8 py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow-xl transition flex items-center space-x-2 cursor-pointer"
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
