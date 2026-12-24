import React from 'react';
import { Transaction } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { X, Printer, CheckCircle2 } from 'lucide-react';

interface ReceiptModalProps {
  transaction: Transaction | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ transaction, onClose }) => {
  if (!transaction) return null;

  const unitInfo = UNITS_DATA.find(u => u.id === transaction.unit);
  const isIn = transaction.type === 'in';

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="bg-emerald-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 text-amber-400" />
            <span className="font-bold font-serif text-base">Kwitansi Bukti Kas Resmi</span>
          </div>
          <button
            onClick={onClose}
            className="text-emerald-200 hover:text-white p-1 rounded-lg hover:bg-emerald-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Receipt Content */}
        <div className="p-6 space-y-6">
          <div className="text-center border-b border-dashed border-slate-200 pb-4">
            <h3 className="font-serif font-bold text-slate-900 text-lg">YAYASAN MASJID AL BILAD</h3>
            <p className="text-xs text-slate-500">Unit: {unitInfo?.name || transaction.unit}</p>
            <p className="text-xs font-mono text-slate-400 mt-1">No. Bukti: {transaction.receiptNumber || transaction.id}</p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Tanggal:</span>
              <span className="font-medium text-slate-800">{transaction.date}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Jenis Transaksi:</span>
              <span className={`font-bold ${isIn ? 'text-emerald-700' : 'text-rose-600'}`}>
                {isIn ? 'Pemasukan Kas' : 'Pengeluaran Kas'}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Kategori:</span>
              <span className="font-bold text-slate-800">{transaction.category}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">{isIn ? 'Sumber / Donatur:' : 'Penerima / Vendor:'}</span>
              <span className="font-semibold text-slate-800">{transaction.donorOrRecipient}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Metode Bayar:</span>
              <span className="font-medium text-slate-800">{transaction.paymentMethod}</span>
            </div>
            <div className="py-1">
              <span className="text-slate-500 block mb-1">Keterangan / Uraian:</span>
              <p className="text-xs bg-slate-50 p-2.5 rounded-xl text-slate-700 font-medium leading-relaxed">
                {transaction.description}
              </p>
            </div>
          </div>

          {/* Amount Box */}
          <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl text-center">
            <p className="text-xs text-emerald-800 font-semibold uppercase tracking-wider">Total Nominal</p>
            <p className="text-2xl font-mono font-bold text-emerald-700 mt-1">{formatRupiah(transaction.amount)}</p>
          </div>

          {/* Actions */}
          <div className="flex space-x-3 pt-2">
            <button
              onClick={onClose}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
            >
              Tutup
            </button>
            <button
              onClick={handlePrint}
              className="flex-1 bg-emerald-700 hover:bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-sm shadow transition flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Kwitansi</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
