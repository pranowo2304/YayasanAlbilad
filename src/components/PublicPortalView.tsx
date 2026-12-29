import React, { useState } from 'react';
import { DonationEvent, Transaction, Donor, UnitInfo, UnitType, BankAccount, FoundationSettings } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { Heart, CheckCircle2, ShieldCheck, CreditCard, LogIn } from 'lucide-react';

interface PublicPortalViewProps {
  donationEvents: DonationEvent[];
  onPublicDonationSubmit: (trx: Transaction, donor: Donor) => void;
  onOpenLogin: () => void;
  onSwitchToAdmin: () => void;
  isAdminSessionActive?: boolean;
  bankAccounts: BankAccount[];
  settings?: FoundationSettings;
  units?: UnitInfo[];
}

export const PublicPortalView: React.FC<PublicPortalViewProps> = ({
  donationEvents,
  onPublicDonationSubmit,
  onOpenLogin,
  onSwitchToAdmin,
  isAdminSessionActive = false,
  bankAccounts,
  settings,
  units = UNITS_DATA
}) => {
  const [selectedEventId, setSelectedEventId] = useState<string>('general');
  const [donationType, setDonationType] = useState<'Infaq' | 'Shadaqah' | 'Wakaf' | 'Zakat'>('Infaq');
  const [unit, setUnit] = useState<UnitType>('masjid');
  const [donorName, setDonorName] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Transfer Bank' | 'QRIS' | 'Tunai'>('QRIS');
  const [prayer, setPrayer] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successSubmitted, setSuccessSubmitted] = useState(false);

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  const activeEvents = donationEvents.filter(ev => ev.status === 'Aktif');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    if (!amount || Number(amount) <= 0 || !donorName.trim()) {
      setValidationError('Mohon isi nama lengkap dan nominal donasi yang valid.');
      return;
    }

    const selectedEv = donationEvents.find(ev => ev.id === selectedEventId);
    const targetUnit = selectedEv ? selectedEv.unit : unit;

    const newTrx: Transaction = {
      id: `TRX-PUB-${Date.now().toString().slice(-6)}`,
      unit: targetUnit,
      type: 'in',
      date: new Date().toISOString().split('T')[0],
      amount: Number(amount),
      category: selectedEv ? `Donasi Event: ${selectedEv.title}` : `${donationType} Publik`,
      description: prayer ? `Doa/Pesan: ${prayer}` : `${donationType} melalui Portal Publik Al Bilad`,
      donorOrRecipient: donorName,
      paymentMethod,
      receiptNumber: `REC-PUB-${Math.floor(1000 + Math.random() * 9000)}`,
      eventId: selectedEv ? selectedEv.id : undefined
    };

    const newDonor: Donor = {
      id: `DNR-${Date.now().toString().slice(-4)}`,
      name: donorName,
      phone: phone || '-',
      unit: targetUnit,
      totalDonated: Number(amount),
      lastDonationDate: new Date().toISOString().split('T')[0]
    };

    onPublicDonationSubmit(newTrx, newDonor);
    setSuccessSubmitted(true);
  };

  const resetForm = () => {
    setDonorName('');
    setPhone('');
    setAmount('');
    setPrayer('');
    setSuccessSubmitted(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16">
      {/* Public Top Header */}
      <header className="bg-emerald-900 text-white shadow-lg sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="h-11 w-11 rounded-xl bg-amber-500 text-emerald-950 flex items-center justify-center font-bold text-xl shadow shrink-0 overflow-hidden">
              {settings?.logoUrl ? (
                <img src={settings.logoUrl} alt={settings.name} className="h-9 w-9 object-contain" />
              ) : (
                <span>🕌</span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-serif font-bold truncate">
                {settings?.name || 'Yayasan Masjid Al Bilad'}
              </h1>
              <p className="text-xs text-emerald-200 truncate">
                Portal Publik · Donasi, Infaq & Wakaf Online
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {isAdminSessionActive ? (
              <button
                type="button"
                onClick={onSwitchToAdmin}
                className="bg-amber-500 hover:bg-amber-400 text-emerald-950 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center space-x-2 cursor-pointer shadow whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Kembali ke Dashboard</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="bg-amber-500 hover:bg-amber-400 text-emerald-950 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center space-x-2 cursor-pointer shadow whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white py-12 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="max-w-3xl mx-auto space-y-3 relative z-10">
          <p className="text-xs sm:text-sm font-semibold text-amber-300">
            Portal Resmi · {settings?.name || 'Yayasan Masjid Al Bilad'}
          </p>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight">
            Mari Berinfaq dan Berwakaf untuk Kemaslahatan Ummat
          </h2>
          <p className="text-emerald-100 text-sm sm:text-base leading-relaxed">
            Setiap rupiah yang Anda donasikan dicatat secara transparan untuk pembangunan Masjid, pendidikan TK Islam, dan pembinaan santri Pesantren Al Bilad.
          </p>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        {successSubmitted ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-12 shadow-xl border border-slate-100 dark:border-slate-800 text-center space-y-6 animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold font-serif text-slate-900 dark:text-white">Alhamdulillah, Jazakallahu Khairan!</h3>
              <p className="text-slate-600 dark:text-slate-300 max-w-md mx-auto text-sm leading-relaxed">
                Donasi Anda telah berhasil tercatat di sistem keuangan transparan Yayasan Masjid Al Bilad. Semoga menjadi amal jariyah yang mengalir terus.
              </p>
            </div>
            <div className="pt-4 flex justify-center space-x-4">
              <button
                type="button"
                onClick={resetForm}
                className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-6 py-3 rounded-2xl shadow transition cursor-pointer text-sm"
              >
                Berdonasi Lagi
              </button>
              <button
                type="button"
                onClick={isAdminSessionActive ? onSwitchToAdmin : onOpenLogin}
                className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold px-6 py-3 rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer text-sm"
              >
                {isAdminSessionActive ? 'Kembali ke Dashboard' : 'Login Pengurus & Admin'}
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-10 shadow-xl border border-slate-100 dark:border-slate-800">
            <form onSubmit={handleSubmit} className="space-y-8">
              {validationError && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
                  {validationError}
                </div>
              )}
              {/* Step 1: Choose Donation Target (General vs Active Event) */}
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  1. Pilih Program / Event Donasi Tujuan
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div
                    onClick={() => setSelectedEventId('general')}
                    className={`p-4 rounded-2xl border-2 transition cursor-pointer flex items-center space-x-3 ${
                      selectedEventId === 'general'
                        ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold">
                      🌟
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">Infaq / Shadaqah Umum Yayasan</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Untuk operasional umum & kemaslahatan masjid</p>
                    </div>
                  </div>

                  {activeEvents.map(ev => {
                    const isSelected = selectedEventId === ev.id;
                    const percent = Math.min(Math.round((ev.collectedAmount / ev.targetAmount) * 100), 100);
                    return (
                      <div
                        key={ev.id}
                        onClick={() => setSelectedEventId(ev.id)}
                        className={`p-4 rounded-2xl border-2 transition cursor-pointer space-y-3 ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 shadow-md'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {ev.flyerUrl && (
                          <div className="h-32 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                            <img src={ev.flyerUrl} alt={ev.title} className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 uppercase">
                            {ev.unit}
                          </span>
                          <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">{percent}% Tercapai</span>
                        </div>
                        <h4 className="font-bold text-sm line-clamp-2">{ev.title}</h4>
                        <div className="space-y-1">
                          <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${percent}%` }}></div>
                          </div>
                          <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                            <span>Terkumpul: {formatRupiah(ev.collectedAmount)}</span>
                            <span>Target: {formatRupiah(ev.targetAmount)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* If general selected, choose type & unit */}
              {selectedEventId === 'general' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Jenis Donasi</label>
                    <select
                      value={donationType}
                      onChange={(e) => setDonationType(e.target.value as any)}
                      className="w-full bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 cursor-pointer"
                    >
                      <option value="Infaq">Infaq Harian</option>
                      <option value="Shadaqah">Shadaqah Umum</option>
                      <option value="Wakaf">Wakaf Tunai</option>
                      <option value="Zakat">Zakat Maal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Unit Lembaga Tujuan</label>
                    <select
                      value={unit}
                      onChange={(e) => setUnit(e.target.value as UnitType)}
                      className="w-full bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 cursor-pointer"
                    >
                      {units.map(u => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Step 2: Donor Identity */}
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  2. Identitas Donatur / Dermawan
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">Nama Lengkap / Hamba Allah</label>
                    <input
                      type="text"
                      required
                      placeholder="Mis: H. Abdullah & Keluarga"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">No. WhatsApp / Telepon</label>
                    <input
                      type="text"
                      placeholder="08123456789"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 shadow-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Step 3: Amount & Payment */}
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  3. Nominal Donasi & Metode Pembayaran
                </label>
                
                {/* Quick Nominal Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[50000, 100000, 250000, 500000].map((nom) => (
                    <button
                      key={nom}
                      type="button"
                      onClick={() => setAmount(nom.toString())}
                      className={`py-2.5 px-4 rounded-xl font-mono font-bold text-sm border-2 transition cursor-pointer ${
                        amount === nom.toString()
                          ? 'bg-emerald-700 text-white border-emerald-700 shadow'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {formatRupiah(nom)}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">Atau Masukkan Nominal Lain (Rp)</label>
                  <div className="relative">
                    <span className="absolute left-4 top-3.5 text-slate-500 font-bold">Rp</span>
                    <input
                      type="number"
                      required
                      min="1000"
                      step="1000"
                      placeholder="Contoh: 1000000"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 rounded-2xl pl-12 pr-4 py-3 text-sm font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 shadow-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">Metode Pembayaran</label>
                  <div className="grid grid-cols-3 gap-3">
                    {['QRIS', 'Transfer Bank', 'Tunai'].map((meth) => (
                      <button
                        key={meth}
                        type="button"
                        onClick={() => setPaymentMethod(meth as any)}
                        className={`py-3 px-4 rounded-xl font-semibold text-xs sm:text-sm border-2 transition cursor-pointer flex items-center justify-center space-x-2 ${
                          paymentMethod === meth
                            ? 'bg-emerald-700 text-white border-emerald-700 shadow'
                            : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span>{meth}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {paymentMethod === 'Transfer Bank' && (
                  <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 space-y-2 animate-in fade-in duration-200">
                    <div className="flex items-center space-x-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
                      <CreditCard className="w-4 h-4" />
                      <span>Informasi Nomor Rekening Transfer Tujuan:</span>
                    </div>
                    {(() => {
                      const selectedEv = donationEvents.find(ev => ev.id === selectedEventId);
                      const targetUnit = selectedEv ? selectedEv.unit : unit;
                      const acc = bankAccounts.find(ba => ba.unit === targetUnit) || bankAccounts[0];
                      if (!acc) return <p className="text-xs text-slate-500">Belum ada rekening terdaftar.</p>;
                      return (
                        <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900 flex items-center justify-between">
                          <div>
                            <p className="text-xs font-semibold text-slate-500">{acc.bankName}</p>
                            <p className="text-lg font-mono font-bold text-slate-900 dark:text-white tracking-wide">{acc.accountNumber}</p>
                            <p className="text-xs text-slate-600 dark:text-slate-300">a.n. {acc.accountHolder}</p>
                          </div>
                          <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-emerald-100 text-emerald-800 uppercase">
                            {acc.unit}
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

              {/* Step 4: Prayer / Doa */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  4. Doa / Pesan Kebaikan (Opsional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Tuliskan doa atau harapan baik Anda..."
                  value={prayer}
                  onChange={(e) => setPrayer(e.target.value)}
                  className="w-full bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 resize-none shadow-xs"
                ></textarea>
              </div>

              {/* Submit Button */}
              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full bg-emerald-700 hover:bg-emerald-600 text-white font-bold py-4 rounded-2xl shadow-xl text-base transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Heart className="w-5 h-5 text-amber-300 fill-amber-300" />
                  <span>Konfirmasi & Kirim Donasi Sekarang</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
