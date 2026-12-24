import React, { useState } from 'react';
import { Transaction, UnitType, TransactionType } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { Upload, FileSpreadsheet, Download, Check, X, AlertCircle, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import * as XLSX from 'xlsx';

interface ImportBankStatementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportTransactions: (newTransactions: Transaction[]) => void;
}

interface ParsedStatementRow {
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  senderOrRecipient: string;
  unit: UnitType;
  category: string;
  rawCells: any[];
}

export const ImportBankStatementModal: React.FC<ImportBankStatementModalProps> = ({
  isOpen,
  onClose,
  onImportTransactions
}) => {
  const [targetUnitFilter, setTargetUnitFilter] = useState<UnitType | 'auto'>('auto');
  const [parsedRows, setParsedRows] = useState<ParsedStatementRow[]>([]);
  const [fileHeaders, setFileHeaders] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  if (!isOpen) return null;

  const downloadTemplate = () => {
    const templateData = [
      ['Transaction Date', 'Description', 'Debit', 'Credit', 'Sender / Recipient', 'Category'],
      ['2026-12-20', 'TRANSFER DARI H. ABDULLAH', '', '2500000', 'H. Abdullah', 'Infaq Shadaqah Harian'],
      ['2026-12-20', 'PEMBAYARAN LISTRIK MASJID', '750000', '', 'PLN', 'Operasional Listrik & Air'],
      ['2026-12-21', 'SETORAN SYAHRIYAH', '', '3500000', 'Wali Santri', 'SPP / Syahriyah Santri Mukim'],
      ['2026-12-21', 'PEMBELIAN ALAT KEBERSIHAN', '250000', '', 'Toko Kebersihan', 'Kebersihan & Perawatan Gedung']
    ];
    const ws = XLSX.utils.aoa_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Bank Statement');
    XLSX.writeFile(wb, 'Template_Rekening_Koran_AlBilad.xlsx');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setErrorMsg('');

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const buffer = evt.target?.result;
        const wb = XLSX.read(new Uint8Array(buffer as ArrayBuffer), { type: 'array' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json<any>(ws, { header: 1 });

        if (data.length < 2) {
          setErrorMsg('File Excel kosong atau tidak memiliki baris data.');
          return;
        }

        // Universal Column Auto-Detection based on cell data types and contents across all rows
        let dateIdx = -1;
        let descIdx = -1;
        let debitIdx = -1;
        let creditIdx = -1;
        let senderIdx = -1;

        // First inspect header row if present
        const rawHeaders = (data[0] || []).map((h: any) => String(h || '').trim());
        setFileHeaders(rawHeaders.filter((h: string) => h.length > 0));
        const headers = rawHeaders.map((h: string) => h.toLowerCase());
        dateIdx = headers.findIndex((h: string) => h.includes('date') || h.includes('tanggal') || h.includes('tgl') || h.includes('waktu'));
        descIdx = headers.findIndex((h: string) => h.includes('desc') || h.includes('uraian') || h.includes('keterangan') || h.includes('ket') || h.includes('memo') || h.includes('remark') || h.includes('berita'));
        debitIdx = headers.findIndex((h: string) => h === 'debit' || h.includes('debit') || h.includes('keluar') || h.includes('withdrawal') || h.includes('db'));
        creditIdx = headers.findIndex((h: string) => h === 'credit' || h.includes('credit') || h.includes('kredit') || h.includes('masuk') || h.includes('deposit') || h.includes('cr'));
        senderIdx = headers.findIndex((h: string) => h.includes('sender') || h.includes('recipient') || h.includes('pengirim') || h.includes('penerima') || h.includes('nama') || h.includes('donatur') || h.includes('pihak') || h.includes('dari') || h.includes('kepada'));

        // If any column is not found from headers, inspect sample data rows
        const sampleRows = data.slice(1, Math.min(10, data.length));
        const numCols = Math.max(...data.map((r: any) => Array.isArray(r) ? r.length : 0));

        for (let col = 0; col < numCols; col++) {
          let dateCount = 0;
          let textCount = 0;

          for (const row of sampleRows) {
            const val = row[col];
            if (val === undefined || val === null || val === '') continue;

            if (typeof val === 'number') {
              if (val > 25000 && val < 60000) dateCount++; // Excel serial date
            } else {
              const str = String(val).trim();
              if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(str) || /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(str)) {
                dateCount++;
              } else if (str.length > 3 && isNaN(Number(str))) {
                textCount++;
              }
            }
          }

          if (dateIdx === -1 && dateCount >= 1) dateIdx = col;
          if (descIdx === -1 && textCount >= 1 && col !== dateIdx) descIdx = col;
        }

        // For debit and credit, if not found, pick the first two numeric columns after description/date
        const numericCols: number[] = [];
        for (let col = 0; col < numCols; col++) {
          if (col === dateIdx || col === descIdx || col === senderIdx) continue;
          let validNum = 0;
          for (const row of sampleRows) {
            const n = Number(String(row[col] ?? '').replace(/[^0-9.-]+/g, ''));
            if (!isNaN(n) && n !== 0) validNum++;
          }
          if (validNum >= 1) numericCols.push(col);
        }

        if (debitIdx === -1 && numericCols.length > 0) debitIdx = numericCols[0];
        if (creditIdx === -1 && numericCols.length > 1) creditIdx = numericCols[1];
        else if (creditIdx === -1 && numericCols.length === 1 && debitIdx !== numericCols[0]) creditIdx = numericCols[0];

        // Absolute fail-safes
        if (dateIdx === -1) dateIdx = 0;
        if (descIdx === -1) descIdx = 1;
        if (debitIdx === -1) debitIdx = 2;
        if (creditIdx === -1) creditIdx = 3;
        const catIdx = -1;

        // Smart parser helper function as local fallback
        const parseSmartDetails = (rawDesc: string, rawSender: string, rawCat: string, isCredit: boolean) => {
          let desc = String(rawDesc || 'Mutasi Rekening Koran').trim();
          let sender = String(rawSender || '').trim();
          let category = String(rawCat || '').trim();

          const upperDesc = desc.toUpperCase();

          if (!sender || sender === 'Bank / Mutasi' || sender === '-' || sender.toLowerCase() === 'umum') {
            const fromMatch = desc.match(/(?:DARI|DR[:\s]+|FROM|O\/B|ATAS NAMA|A\/N\.?|BY)\s+([A-Z0-9\s,\.]+?)(?:\s+(?:UNTUK|URAIAN|FOR|VIA|KET|\-|\/|MEMO|TO)|$)/i);
            if (fromMatch && fromMatch[1] && fromMatch[1].trim().length > 2) {
              sender = fromMatch[1].trim();
            } else {
              const nameMatch = desc.match(/(?:BPK\.?|IBU\.?|BAPAK\.?|H\.?|HJ\.?|DR\.?|IR\.?)\s+[A-Z\s]+/i);
              if (nameMatch) {
                sender = nameMatch[0].trim();
              } else {
                const trfMatch = desc.match(/TRF\s+(?:M-BANKING|ATM|MBCA|MBS|BCA|BRI|BNI|MANDIRI|BSI|OVO|GOPAY|DANA)?\s*(?:BY|VIA)?\s*([A-Z0-9\s,\.]+?)(?:\s+(?:TO|UNTUK|URAIAN|-|\/)|$)/i);
                if (trfMatch && trfMatch[1] && trfMatch[1].trim().length > 2) {
                  sender = trfMatch[1].trim();
                } else {
                  sender = isCredit ? 'Hamba Allah / Donatur' : 'Penerima / Vendor';
                }
              }
            }
          }

          if (!category || category === 'Infaq Shadaqah Harian' || category === 'Operasional Umum' || category === 'Umum') {
            if (upperDesc.includes('PEMBANGUNAN') || upperDesc.includes('RENOVASI') || upperDesc.includes('GEDUNG') || upperDesc.includes('MASJID')) {
              category = isCredit ? 'Infaq Khusus Pembangunan' : 'Pembangunan & Renovasi Gedung';
            } else if (upperDesc.includes('ZAKAT') || upperDesc.includes('MAL') || upperDesc.includes('FITRAH')) {
              category = 'Zakat Mal / Penghasilan';
            } else if (upperDesc.includes('WAKAF') || upperDesc.includes('TANAH')) {
              category = 'Wakaf Produktif & Pembangunan';
            } else if (upperDesc.includes('YATIM') || upperDesc.includes('DHUAFA') || upperDesc.includes('SANTUNAN')) {
              category = 'Santunan Anak Yatim & Dhuafa';
            } else if (upperDesc.includes('SPP') || upperDesc.includes('SYAHRIYAH') || upperDesc.includes('PENDIDIKAN') || upperDesc.includes('SEKOLAH')) {
              category = 'SPP / Syahriyah Santri Mukim';
            } else if (upperDesc.includes('LISTRIK') || upperDesc.includes('PLN') || upperDesc.includes('AIR') || upperDesc.includes('PDAM')) {
              category = 'Operasional Listrik & Air';
            } else if (upperDesc.includes('KEBERSIHAN') || upperDesc.includes('SAMPAH')) {
              category = 'Kebersihan & Perawatan Gedung';
            } else if (upperDesc.includes('GAJI') || upperDesc.includes('HONOR') || upperDesc.includes('INSENTIF')) {
              category = 'Gaji & Honorarium Guru/Pengurus';
            } else if (upperDesc.includes('KONSUMSI') || upperDesc.includes('MAKAN') || upperDesc.includes('SNACK')) {
              category = 'Konsumsi & Jamuan Tamu';
            } else {
              category = isCredit ? 'Infaq Shadaqah Harian' : 'Operasional Umum';
            }
          }

          let purposeStr = category;
          const purposeMatch = desc.match(/(?:UNTUK|URAIAN|KET|MEMO|TO)\s+([A-Z0-9\s,\.-]+)/i);
          if (purposeMatch && purposeMatch[1] && purposeMatch[1].trim().length > 2) {
            purposeStr = purposeMatch[1].trim();
          }

          let refinedDesc = `${category} dari ${sender}`;
          if (purposeStr !== category) {
            refinedDesc = `${purposeStr} dari ${sender}`;
          }

          return { description: refinedDesc, senderOrRecipient: sender, category };
        };

        const rowPromises = data.slice(1).map(async (row: any) => {
          if (!row) return null;

          const rawDate = row[dateIdx];
          let date = new Date().toISOString().split('T')[0];
          if (rawDate) {
            if (typeof rawDate === 'number') {
              const excelDate = new Date((rawDate - (25567 + 2)) * 86400 * 1000);
              if (!isNaN(excelDate.getTime())) {
                date = excelDate.toISOString().split('T')[0];
              }
            } else {
              const strDate = String(rawDate).trim();
              if (strDate.length >= 8) date = strDate.slice(0, 10);
            }
          }

          const rawDesc = String(row[descIdx] || 'Mutasi Rekening Koran').trim();
          const debit = Number(row[debitIdx]) || 0;
          const credit = Number(row[creditIdx]) || 0;
          const rawSender = senderIdx !== -1 ? String(row[senderIdx] || '').trim() : '';
          const rawCat = catIdx !== -1 ? String(row[catIdx] || '').trim() : '';

          const isCredit = credit > 0 && debit === 0;
          const isDebit = debit > 0 && credit === 0;

          if (!isCredit && !isDebit) return null;

          const smart = parseSmartDetails(rawDesc, rawSender, rawCat, isCredit);
          let senderOrRecipient = rawSender || smart.senderOrRecipient;
          let category = rawCat || smart.category;
          let description = smart.description;

          try {
            const aiRes = await fetch('/api/parse-transaction', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ description: rawDesc, isCredit })
            });
            if (aiRes.ok) {
              const aiData = await aiRes.json();
              if (aiData.senderOrRecipient) senderOrRecipient = aiData.senderOrRecipient;
              if (aiData.category) category = aiData.category;
              if (aiData.refinedDescription) description = aiData.refinedDescription;
            }
          } catch (aiErr) {
            // fallback already handled by smart
          }

          if (!senderOrRecipient || senderOrRecipient === 'Bank / Mutasi') {
            senderOrRecipient = isCredit ? 'Hamba Allah / Donatur' : 'Penerima / Vendor';
          }
          if (!category) {
            category = isCredit ? 'Infaq Shadaqah Harian' : 'Operasional Umum';
          }

          const unit: UnitType = targetUnitFilter === 'auto' ? 'masjid' : targetUnitFilter;
          const amount = isCredit ? credit : debit;
          const type: TransactionType = isCredit ? 'in' : 'out';

          return { date, description, amount, type, senderOrRecipient, unit, category, rawCells: Array.isArray(row) ? row : [] };
        });

        const resolvedRows = await Promise.all(rowPromises);
        const rows: ParsedStatementRow[] = resolvedRows.filter((r): r is ParsedStatementRow => r !== null);

        if (rows.length === 0) {
          setErrorMsg('Tidak ditemukan transaksi valid. Pastikan kolom "Transaction Date", "Description", "Debit", dan "Credit" terisi dengan benar.');
        } else {
          setParsedRows(rows);
        }
      } catch (err) {
        console.error(err);
        setErrorMsg('Gagal membaca file Excel. Pastikan format sesuai template.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleConfirmImport = () => {
    if (parsedRows.length === 0) return;

    const finalRows = targetUnitFilter === 'auto' ? parsedRows : parsedRows.map(r => ({ ...r, unit: targetUnitFilter as UnitType }));

    const newTransactions: Transaction[] = finalRows.map((r, idx) => ({
      id: `TRX-RK-${Date.now()}-${idx}`,
      unit: r.unit,
      type: r.type,
      date: r.date.length === 10 ? r.date : new Date().toISOString().split('T')[0],
      amount: r.amount,
      category: r.category,
      description: r.description,
      donorOrRecipient: r.senderOrRecipient,
      paymentMethod: 'Transfer Bank',
      receiptNumber: `REC-RK-${Math.floor(1000 + Math.random() * 9000)}`
    }));

    onImportTransactions(newTransactions);
    setParsedRows([]);
    setFileName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-4xl w-full overflow-hidden border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in duration-200">
        <div className="bg-emerald-900 text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-emerald-950 flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold font-serif text-lg">Import Rekening Koran (Transaction Date & Description)</h3>
              <p className="text-xs text-emerald-200">Format: Transaction Date, Description, Debit (Keluar), Credit (Masuk)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-emerald-200 hover:text-white p-1 rounded-lg hover:bg-emerald-800 transition cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Unit Selector Option */}
          <div className="bg-emerald-50 dark:bg-emerald-950/40 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800 space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
              Pilihan Lembaga / Unit Tujuan Impor (Wajib Dipilih)
            </label>
            <select
              value={targetUnitFilter}
              onChange={(e) => setTargetUnitFilter(e.target.value as any)}
              className="w-full bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="auto">-- Pilih Lembaga Tujuan --</option>
              <option value="masjid">🕌 Masjid Al Bilad</option>
              <option value="tk">🎨 TK Islam Al Bilad</option>
              <option value="pesantren">📖 Pesantren Islam Al Bilad</option>
              <option value="yayasan">🏛️ Yayasan Pusat Al Bilad</option>
            </select>
          </div>

          {/* Template Download & Upload Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-3">
              <div>
                <h4 className="font-bold text-slate-800 dark:text-white text-sm">1. Unduh Template Excel</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Kolom <strong>Transaction Date</strong>, <strong>Description</strong>, <strong>Debit</strong>, & <strong>Credit</strong>.</p>
              </div>
              <button
                onClick={downloadTemplate}
                className="bg-emerald-700 hover:bg-emerald-600 text-white font-semibold px-4 py-2 rounded-xl text-xs shadow transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Template (.xlsx)</span>
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-3">
              <div>
                <h4 className="font-bold text-slate-800 dark:text-white text-sm">2. Unggah Berkas Rekening Koran</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Pilih file Excel (.xlsx / .xls) yang sudah diisi data mutasi.</p>
              </div>
              <label className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl text-xs shadow transition flex items-center justify-center space-x-2 cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{fileName ? fileName : 'Pilih File Excel...'}</span>
                <input type="file" accept=".xlsx, .xls, .csv" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          </div>

          {targetUnitFilter === 'auto' && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 text-amber-800 dark:text-amber-300 text-xs">
              ⚠️ Mohon pilih Lembaga / Unit Tujuan terlebih dahulu sebelum mengunggah file.
            </div>
          )}

          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Preview Table */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 dark:text-white text-sm">Pratinjau Data Impor ({parsedRows.length} Transaksi)</h4>
                <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full">Siap Diimpor</span>
              </div>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase font-semibold">
                      {fileHeaders.length > 0 ? (
                        fileHeaders.map((h, i) => (
                          <th key={i} className="py-3 px-3">{h}</th>
                        ))
                      ) : (
                        <>
                          <th className="py-3 px-3">Tanggal</th>
                          <th className="py-3 px-3">Uraian / Keterangan</th>
                          <th className="py-3 px-3">Debit</th>
                          <th className="py-3 px-3">Kredit</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {parsedRows.map((r, idx) => {
                      return (
                        <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          {fileHeaders.length > 0 ? (
                            fileHeaders.map((_, hIdx) => {
                              const cellVal = r.rawCells?.[hIdx];
                              const displayVal = cellVal !== undefined && cellVal !== null ? String(cellVal) : '-';
                              return (
                                <td key={hIdx} className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                                  {displayVal}
                                </td>
                              );
                            })
                          ) : (
                            <>
                              <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-300">{r.date}</td>
                              <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{r.description}</td>
                              <td className="py-2.5 px-3 text-right font-mono">{r.type === 'out' ? new Intl.NumberFormat('id-ID').format(r.amount) : '-'}</td>
                              <td className="py-2.5 px-3 text-right font-mono">{r.type === 'in' ? new Intl.NumberFormat('id-ID').format(r.amount) : '-'}</td>
                            </>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            Batal
          </button>
          <button
            onClick={handleConfirmImport}
            disabled={parsedRows.length === 0 || targetUnitFilter === 'auto'}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm shadow flex items-center space-x-2 transition ${
              parsedRows.length > 0 && targetUnitFilter !== 'auto'
                ? 'bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>Konfirmasi & Simpan {parsedRows.length} Transaksi</span>
          </button>
        </div>
      </div>
    </div>
  );
};
