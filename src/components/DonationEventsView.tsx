import React, { useState } from 'react';
import { DonationEvent, UnitType, Transaction } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { Calendar, Plus, Trash2, Check, Users, X, FileText, Edit3 } from 'lucide-react';
import {
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  TABLE_EMPTY_ROW_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';

interface DonationEventsViewProps {
  events: DonationEvent[];
  onAddEvent: (event: DonationEvent) => void;
  onDeleteEvent: (id: string) => void;
  transactions: Transaction[];
}

export const DonationEventsView: React.FC<DonationEventsViewProps> = ({ events, onAddEvent, onDeleteEvent, transactions }) => {
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [unit, setUnit] = useState<UnitType>('masjid');
  const [targetAmount, setTargetAmount] = useState('');
  const [collectedAmount, setCollectedAmount] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<'Aktif' | 'Selesai' | 'Akan Datang'>('Aktif');
  const [description, setDescription] = useState('');
  const [flyerUrl, setFlyerUrl] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Selected event for donor detail modal
  const [selectedEventForDonors, setSelectedEventForDonors] = useState<DonationEvent | null>(null);

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  const handleEditEvent = (evt: DonationEvent) => {
    setEditingEventId(evt.id);
    setTitle(evt.title);
    setUnit(evt.unit);
    setTargetAmount(evt.targetAmount.toString());
    setCollectedAmount(evt.collectedAmount.toString());
    setStartDate(evt.startDate);
    setEndDate(evt.endDate);
    setStatus(evt.status);
    setDescription(evt.description);
    setFlyerUrl(evt.flyerUrl || '');
    setIsFormOpen(true);
  };

  const handleOpenNewForm = () => {
    setEditingEventId(null);
    setTitle('');
    setUnit('masjid');
    setTargetAmount('');
    setCollectedAmount('');
    setStartDate(new Date().toISOString().split('T')[0]);
    setEndDate('');
    setStatus('Aktif');
    setDescription('');
    setFlyerUrl('');
    setIsFormOpen(!isFormOpen);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !targetAmount) return;

    const newEvent: DonationEvent = {
      id: editingEventId || `EVT-${Date.now().toString().slice(-4)}`,
      title,
      unit,
      targetAmount: Number(targetAmount),
      collectedAmount: Number(collectedAmount) || 0,
      startDate,
      endDate: endDate || startDate,
      status,
      description: description || '-',
      flyerUrl: flyerUrl || undefined
    };

    onAddEvent(newEvent);
    setEditingEventId(null);
    setTitle('');
    setTargetAmount('');
    setCollectedAmount('');
    setDescription('');
    setFlyerUrl('');
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white font-serif">Master Event & Kampanye Donasi</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Pengelolaan program wakaf, infaq khusus, santunan, dan galang dana unit lembaga Al Bilad</p>
        </div>
        <button
          onClick={handleOpenNewForm}
          className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-5 py-2.5 rounded-xl shadow-md transition flex items-center space-x-2 cursor-pointer text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{isFormOpen ? 'Tutup Form' : 'Buat Event Donasi'}</span>
        </button>
      </div>

      {/* Form Add Event */}
      {isFormOpen && (
        <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-emerald-100 dark:border-emerald-900 space-y-4 animate-in fade-in duration-200">
          <h3 className="font-bold text-slate-900 dark:text-white font-serif text-lg">
            {editingEventId ? 'Edit Event / Kampanye Donasi' : 'Form Tambah Event / Kampanye Donasi'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Judul Event / Kampanye</label>
              <input
                type="text"
                required
                placeholder="Mis: Wakaf Pembangunan Menara Masjid"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Unit Lembaga</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as UnitType)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100"
              >
                {UNITS_DATA.map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Status Event</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100"
              >
                <option value="Aktif">Aktif Berjalan</option>
                <option value="Selesai">Selesai / Target Tercapai</option>
                <option value="Akan Datang">Akan Datang</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Target Dana (Rp)</label>
              <input
                type="number"
                required
                min="10000"
                placeholder="100000000"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Terkumpul Awal (Rp)</label>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={collectedAmount}
                onChange={(e) => setCollectedAmount(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Mulai</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Selesai</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Upload Flyer / Poster Event</label>
              <div className="flex items-center space-x-3">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setFlyerUrl(reader.result as string);
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-100 file:mr-4 file:py-1.5 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 cursor-pointer"
                />
              </div>
              {flyerUrl && (
                <div className="mt-2 relative w-24 h-24 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow">
                  <img src={flyerUrl} alt="Preview Flyer" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setFlyerUrl('')}
                    className="absolute top-1 right-1 bg-rose-600 text-white rounded-full p-1 text-[10px]"
                    title="Hapus"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">Deskripsi Kampanye</label>
              <textarea
                rows={2}
                placeholder="Penjelasan program galang dana..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 resize-none"
              ></textarea>
            </div>
          </div>
          <div className="flex justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm shadow flex items-center space-x-2"
            >
              <Check className="w-4 h-4" />
              <span>Simpan Event Donasi</span>
            </button>
          </div>
        </form>
      )}

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {events.map((evt) => {
          const unitInfo = UNITS_DATA.find(u => u.id === evt.unit);
          const percent = Math.min(Math.round((evt.collectedAmount / evt.targetAmount) * 100), 100);
          const isCompleted = evt.status === 'Selesai' || percent >= 100;
          const eventDonors = transactions.filter(t => t.eventId === evt.id);

          return (
            <div key={evt.id} className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col justify-between relative overflow-hidden group">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-600"></div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-xs px-3 py-1 rounded-full font-semibold ${unitInfo?.badgeColor}`}>
                    {unitInfo?.shortName}
                  </span>
                  <div className="flex items-center space-x-2">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                      isCompleted ? 'bg-emerald-100 text-emerald-800' : evt.status === 'Aktif' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {isCompleted ? 'Selesai' : evt.status}
                    </span>
                    <button
                      onClick={() => handleEditEvent(evt)}
                      className="text-slate-400 hover:text-emerald-600 p-1"
                      title="Edit Event"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteEvent(evt.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                      title="Hapus Event"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {evt.flyerUrl && (
                  <div className="mb-4 rounded-2xl overflow-hidden h-44 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-inner">
                    <img src={evt.flyerUrl} alt={evt.title} className="w-full h-full object-cover hover:scale-105 transition duration-300" />
                  </div>
                )}

                <h3 className="font-bold text-slate-900 dark:text-white text-lg mb-2 font-serif">{evt.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">{evt.description}</p>

                <div className="grid grid-cols-2 gap-4 mb-4 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Terkumpul</p>
                    <p className="font-mono font-bold text-emerald-700 dark:text-emerald-400 text-base">{formatRupiah(evt.collectedAmount)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Target Dana</p>
                    <p className="font-mono font-bold text-slate-800 dark:text-slate-100 text-base">{formatRupiah(evt.targetAmount)}</p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5 mb-4">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-600 dark:text-slate-300">Pencapaian Donasi</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">{percent}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-1 text-slate-400">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{evt.startDate} s/d {evt.endDate}</span>
                </div>
                <button
                  onClick={() => setSelectedEventForDonors(evt)}
                  className="bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 font-semibold px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Donatur ({eventDonors.length})</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Donors Detail Modal */}
      {selectedEventForDonors && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in duration-200">
            <div className="bg-emerald-900 text-white px-6 py-5 flex items-center justify-between">
              <div>
                <h3 className="font-bold font-serif text-lg">Daftar Donatur & Kontributor</h3>
                <p className="text-xs text-emerald-200">{selectedEventForDonors.title}</p>
              </div>
              <button
                onClick={() => setSelectedEventForDonors(null)}
                className="text-emerald-200 hover:text-white p-1 rounded-lg hover:bg-emerald-800 transition cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="bg-emerald-50 dark:bg-emerald-950/30 p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold uppercase">Total Terkumpul dari Transaksi</p>
                  <p className="font-mono font-bold text-emerald-700 dark:text-emerald-400 text-lg">
                    {formatRupiah(transactions.filter(t => t.eventId === selectedEventForDonors.id).reduce((s, t) => s + t.amount, 0))}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500 font-medium">Jumlah Donatur</p>
                  <p className="font-mono font-bold text-slate-800 dark:text-slate-100 text-lg">
                    {transactions.filter(t => t.eventId === selectedEventForDonors.id).length} Orang
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className={TABLE_THEAD_ROW_CLASS}>
                      <th className="py-3.5 px-3 whitespace-nowrap">Tanggal</th>
                      <th className="py-3.5 px-3 whitespace-nowrap">Nama Donatur</th>
                      <th className="py-3.5 px-3 whitespace-nowrap">Kategori</th>
                      <th className="py-3.5 px-3 text-right whitespace-nowrap">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className={TABLE_TBODY_CLASS}>
                    {transactions.filter(t => t.eventId === selectedEventForDonors.id).map((t, index) => (
                      <tr key={t.id} className={getAlternatingRowClass(index)}>
                        <td className="py-3 px-3 font-bold text-black dark:text-slate-200 tabular-nums whitespace-nowrap">{t.date}</td>
                        <td className="py-3 px-3 font-bold text-black dark:text-white">{t.donorOrRecipient}</td>
                        <td className="py-3 px-3 font-medium text-black/85 dark:text-slate-300">{t.category}</td>
                        <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-black dark:text-emerald-400 whitespace-nowrap">
                          {formatRupiah(t.amount)}
                        </td>
                      </tr>
                    ))}
                    {transactions.filter(t => t.eventId === selectedEventForDonors.id).length === 0 && (
                      <tr className={TABLE_EMPTY_ROW_CLASS}>
                        <td colSpan={4} className="py-8 text-center font-medium">
                          Belum ada transaksi donatur yang dikaitkan ke event ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedEventForDonors(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm hover:bg-slate-300 dark:hover:bg-slate-600 transition cursor-pointer"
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
