import React, { useState, useMemo } from 'react';
import { Transaction, UnitType, TransactionType, CoaAccount } from '../types';
import { UNITS_DATA } from '../data/seedData';
import { getDefaultCashCoa, suggestCoaForTransaction } from '../data/coaData';
import {
  Upload,
  FileSpreadsheet,
  Download,
  Check,
  X,
  AlertCircle,
  Layers,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  TABLE_THEAD_ROW_CLASS,
  TABLE_TBODY_CLASS,
  getAlternatingRowClass,
} from '../utils/tableTheme';

interface ImportBankStatementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportTransactions: (newTransactions: Transaction[]) => void;
  coaAccounts: CoaAccount[];
}

interface ParsedStatementRow {
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  senderOrRecipient: string;
  unit: UnitType;
  category: string;
  coaCode: string;
  cashCoaCode: string;
  manualCoa?: boolean;
}

export const ImportBankStatementModal: React.FC<ImportBankStatementModalProps> = ({
  isOpen,
  onClose,
  onImportTransactions,
  coaAccounts,
}) => {
  const activeCoaAccounts = useMemo(
    () => coaAccounts.filter((a) => a.status === 'Aktif').sort((a, b) => a.code.localeCompare(b.code)),
    [coaAccounts]
  );

  const [targetUnitFilter, setTargetUnitFilter] = useState<UnitType | 'auto'>('auto');
  const [selectedCashCoaCode, setSelectedCashCoaCode] = useState<string>(() =>
    getDefaultCashCoa(coaAccounts, 'masjid', 'Transfer Bank').code
  );
  const [parsedRows, setParsedRows] = useState<ParsedStatementRow[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [bulkInCoa, setBulkInCoa] = useState<string>('');
  const [bulkOutCoa, setBulkOutCoa] = useState<string>('');

  const cashCoaOptions = useMemo(
    () => activeCoaAccounts.filter((a) => a.consolidationCode === '1-100'),
    [activeCoaAccounts]
  );

  const nonCashCoaOptions = useMemo(
    () => activeCoaAccounts.filter((a) => a.consolidationCode !== '1-100'),
    [activeCoaAccounts]
  );

  if (!isOpen) return null;

  const handleTargetUnitChange = (nextVal: UnitType | 'auto') => {
    setTargetUnitFilter(nextVal);
    if (nextVal !== 'auto') {
      const nextCash = getDefaultCashCoa(activeCoaAccounts, nextVal, 'Transfer Bank').code;
      setSelectedCashCoaCode(nextCash);
      setParsedRows((prev) =>
        prev.map((row) => {
          const suggested = suggestCoaForTransaction(
            activeCoaAccounts,
            nextVal,
            row.type,
            row.category,
            row.description
          );
          return {
            ...row,
            unit: nextVal,
            cashCoaCode: nextCash,
            coaCode: row.manualCoa ? row.coaCode : suggested.code,
            category: row.manualCoa ? row.category : suggested.mappedCategory || suggested.name,
          };
        })
      );
    }
  };

  const handleGlobalCashCoaChange = (nextCashCode: string) => {
    setSelectedCashCoaCode(nextCashCode);
    setParsedRows((prev) => prev.map((row) => ({ ...row, cashCoaCode: nextCashCode })));
  };

  const handleRowUnitChange = (idx: number, nextUnit: UnitType) => {
    const unitCash = getDefaultCashCoa(activeCoaAccounts, nextUnit, 'Transfer Bank').code;
    setParsedRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const suggested = suggestCoaForTransaction(
          activeCoaAccounts,
          nextUnit,
          row.type,
          row.category,
          row.description
        );
        return {
          ...row,
          unit: nextUnit,
          coaCode: suggested.code,
          category: suggested.mappedCategory || suggested.name,
          cashCoaCode: unitCash,
          manualCoa: false,
        };
      })
    );
  };

  const handleRowCoaChange = (idx: number, nextCoaCode: string) => {
    const matched = activeCoaAccounts.find((a) => a.code === nextCoaCode);
    setParsedRows((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              coaCode: nextCoaCode,
              category: matched?.mappedCategory || matched?.name || row.category,
              manualCoa: true,
            }
          : row
      )
    );
  };

  const applyBulkCoa = (txType: TransactionType, code: string) => {
    if (!code) return;
    const matched = activeCoaAccounts.find((a) => a.code === code);
    setParsedRows((prev) =>
      prev.map((row) =>
        row.type === txType
          ? {
              ...row,
              coaCode: code,
              category: matched?.mappedCategory || matched?.name || row.category,
              manualCoa: true,
            }
          : row
      )
    );
  };

  const downloadTemplate = () => {
    const templateData = [
      ['Transaction Date', 'Description', 'Debit', 'Credit', 'Sender / Recipient', 'Category', 'Kode COA'],
      ['2026-12-20', 'TRANSFER DARI H. ABDULLAH', '', '2500000', 'H. Abdullah', 'Infaq Shadaqah Harian', '4-102'],
      ['2026-12-20', 'PEMBAYARAN LISTRIK MASJID', '750000', '', 'PLN', 'Operasional Listrik & Air', '5-102'],
      ['2026-12-21', 'SETORAN SYAHRIYAH', '', '3500000', 'Wali Santri', 'SPP / Syahriyah Santri Mukim', '4-301'],
      ['2026-12-21', 'PEMBELIAN ALAT KEBERSIHAN', '250000', '', 'Toko Kebersihan', 'Kebersihan & Perawatan Gedung', '5-103'],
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

        let dateIdx = -1;
        let descIdx = -1;
        let debitIdx = -1;
        let creditIdx = -1;
        let senderIdx = -1;
        let catIdx = -1;
        let coaIdx = -1;

        const rawHeaders = (data[0] || []).map((h: any) => String(h || '').trim());
        const headers = rawHeaders.map((h: string) => h.toLowerCase());
        dateIdx = headers.findIndex(
          (h: string) => h.includes('date') || h.includes('tanggal') || h.includes('tgl') || h.includes('waktu')
        );
        descIdx = headers.findIndex(
          (h: string) =>
            h.includes('desc') ||
            h.includes('uraian') ||
            h.includes('keterangan') ||
            h.includes('ket') ||
            h.includes('memo') ||
            h.includes('remark') ||
            h.includes('berita')
        );
        debitIdx = headers.findIndex(
          (h: string) =>
            h === 'debit' || h.includes('debit') || h.includes('keluar') || h.includes('withdrawal') || h.includes('db')
        );
        creditIdx = headers.findIndex(
          (h: string) =>
            h === 'credit' ||
            h.includes('credit') ||
            h.includes('kredit') ||
            h.includes('masuk') ||
            h.includes('deposit') ||
            h.includes('cr')
        );
        senderIdx = headers.findIndex(
          (h: string) =>
            h.includes('sender') ||
            h.includes('recipient') ||
            h.includes('pengirim') ||
            h.includes('penerima') ||
            h.includes('nama') ||
            h.includes('donatur') ||
            h.includes('pihak') ||
            h.includes('dari') ||
            h.includes('kepada')
        );
        catIdx = headers.findIndex(
          (h: string) => h.includes('category') || h.includes('kategori') || h === 'pos'
        );
        coaIdx = headers.findIndex(
          (h: string) =>
            h.includes('coa') || h.includes('kode akun') || h.includes('kode_akun') || h.includes('account code')
        );

        const sampleRows = data.slice(1, Math.min(10, data.length));
        const numCols = Math.max(...data.map((r: any) => (Array.isArray(r) ? r.length : 0)));

        for (let col = 0; col < numCols; col++) {
          let dateCount = 0;
          let textCount = 0;

          for (const row of sampleRows) {
            const val = row[col];
            if (val === undefined || val === null || val === '') continue;

            if (typeof val === 'number') {
              if (val > 25000 && val < 60000) dateCount++;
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

        const numericCols: number[] = [];
        for (let col = 0; col < numCols; col++) {
          if (col === dateIdx || col === descIdx || col === senderIdx || col === catIdx || col === coaIdx) continue;
          let validNum = 0;
          for (const row of sampleRows) {
            const n = Number(String(row[col] ?? '').replace(/[^0-9.-]+/g, ''));
            if (!isNaN(n) && n !== 0) validNum++;
          }
          if (validNum >= 1) numericCols.push(col);
        }

        if (debitIdx === -1 && numericCols.length > 0) debitIdx = numericCols[0];
        if (creditIdx === -1 && numericCols.length > 1) creditIdx = numericCols[1];
        else if (creditIdx === -1 && numericCols.length === 1 && debitIdx !== numericCols[0])
          creditIdx = numericCols[0];

        if (dateIdx === -1) dateIdx = 0;
        if (descIdx === -1) descIdx = 1;
        if (debitIdx === -1) debitIdx = 2;
        if (creditIdx === -1) creditIdx = 3;

        const parseSmartDetails = (rawDesc: string, rawSender: string, rawCat: string, isCredit: boolean) => {
          const desc = String(rawDesc || 'Mutasi Rekening Koran').trim();
          let sender = String(rawSender || '').trim();
          let category = String(rawCat || '').trim();

          const upperDesc = desc.toUpperCase();

          if (!sender || sender === 'Bank / Mutasi' || sender === '-' || sender.toLowerCase() === 'umum') {
            const fromMatch = desc.match(
              /(?:DARI|DR[:\s]+|FROM|O\/B|ATAS NAMA|A\/N\.?|BY)\s+([A-Z0-9\s,\.]+?)(?:\s+(?:UNTUK|URAIAN|FOR|VIA|KET|\-|\/|MEMO|TO)|$)/i
            );
            if (fromMatch && fromMatch[1] && fromMatch[1].trim().length > 2) {
              sender = fromMatch[1].trim();
            } else {
              const nameMatch = desc.match(/(?:BPK\.?|IBU\.?|BAPAK\.?|H\.?|HJ\.?|DR\.?|IR\.?)\s+[A-Z\s]+/i);
              if (nameMatch) {
                sender = nameMatch[0].trim();
              } else {
                const trfMatch = desc.match(
                  /TRF\s+(?:M-BANKING|ATM|MBCA|MBS|BCA|BRI|BNI|MANDIRI|BSI|OVO|GOPAY|DANA)?\s*(?:BY|VIA)?\s*([A-Z0-9\s,\.]+?)(?:\s+(?:TO|UNTUK|URAIAN|-|\/)|$)/i
                );
                if (trfMatch && trfMatch[1] && trfMatch[1].trim().length > 2) {
                  sender = trfMatch[1].trim();
                } else {
                  sender = isCredit ? 'Hamba Allah / Donatur' : 'Penerima / Vendor';
                }
              }
            }
          }

          if (!category || category === 'Infaq Shadaqah Harian' || category === 'Operasional Umum' || category === 'Umum') {
            if (
              upperDesc.includes('PEMBANGUNAN') ||
              upperDesc.includes('RENOVASI') ||
              upperDesc.includes('GEDUNG') ||
              upperDesc.includes('MASJID')
            ) {
              category = isCredit ? 'Infaq Shadaqah Harian' : 'Kebersihan & Perawatan Gedung';
            } else if (upperDesc.includes('ZAKAT') || upperDesc.includes('MAL') || upperDesc.includes('FITRAH')) {
              category = 'Zakat Maal / Fitrah';
            } else if (upperDesc.includes('WAKAF') || upperDesc.includes('TANAH')) {
              category = 'Wakaf Tunai';
            } else if (upperDesc.includes('YATIM') || upperDesc.includes('DHUAFA') || upperDesc.includes('SANTUNAN')) {
              category = 'Santunan Anak Yatim & Dhuafa';
            } else if (
              upperDesc.includes('SPP') ||
              upperDesc.includes('SYAHRIYAH') ||
              upperDesc.includes('PENDIDIKAN') ||
              upperDesc.includes('SEKOLAH')
            ) {
              category = 'SPP / Syahriyah Santri Mukim';
            } else if (
              upperDesc.includes('LISTRIK') ||
              upperDesc.includes('PLN') ||
              upperDesc.includes('AIR') ||
              upperDesc.includes('PDAM')
            ) {
              category = 'Operasional Listrik & Air';
            } else if (upperDesc.includes('KEBERSIHAN') || upperDesc.includes('SAMPAH')) {
              category = 'Kebersihan & Perawatan Gedung';
            } else if (
              upperDesc.includes('GAJI') ||
              upperDesc.includes('HONOR') ||
              upperDesc.includes('INSENTIF')
            ) {
              category = 'Honor Imam & Muadzin';
            } else if (upperDesc.includes('KONSUMSI') || upperDesc.includes('MAKAN') || upperDesc.includes('SNACK')) {
              category = 'Konsumsi Tamu & Kajian';
            } else {
              category = isCredit ? 'Infaq Shadaqah Harian' : 'Lain-lain Masjid';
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

        const activeUnit: UnitType = targetUnitFilter === 'auto' ? 'masjid' : targetUnitFilter;
        const activeCashCode =
          selectedCashCoaCode || getDefaultCashCoa(activeCoaAccounts, activeUnit, 'Transfer Bank').code;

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
          const debit = Number(String(row[debitIdx] ?? '').replace(/[^0-9.-]+/g, '')) || 0;
          const credit = Number(String(row[creditIdx] ?? '').replace(/[^0-9.-]+/g, '')) || 0;
          const rawSender = senderIdx !== -1 ? String(row[senderIdx] || '').trim() : '';
          const rawCat = catIdx !== -1 ? String(row[catIdx] || '').trim() : '';
          const rawCoa = coaIdx !== -1 ? String(row[coaIdx] || '').trim() : '';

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
              body: JSON.stringify({ description: rawDesc, isCredit }),
            });
            if (aiRes.ok) {
              const aiData = await aiRes.json();
              if (aiData.senderOrRecipient) senderOrRecipient = aiData.senderOrRecipient;
              if (aiData.category && !rawCat) category = aiData.category;
              if (aiData.refinedDescription) description = aiData.refinedDescription;
            }
          } catch {
            // fallback already handled by smart
          }

          if (!senderOrRecipient || senderOrRecipient === 'Bank / Mutasi') {
            senderOrRecipient = isCredit ? 'Hamba Allah / Donatur' : 'Penerima / Vendor';
          }

          const amount = isCredit ? credit : debit;
          const type: TransactionType = isCredit ? 'in' : 'out';

          // Resolve explicit COA code from Excel column if valid, else smart-suggest
          const explicitCoaAcc = rawCoa
            ? activeCoaAccounts.find((a) => a.code.toLowerCase() === rawCoa.toLowerCase())
            : undefined;
          const matchedCoa =
            explicitCoaAcc || suggestCoaForTransaction(activeCoaAccounts, activeUnit, type, category, rawDesc);

          const finalCategory = explicitCoaAcc
            ? explicitCoaAcc.mappedCategory || explicitCoaAcc.name
            : category || matchedCoa.mappedCategory || matchedCoa.name;

          return {
            date,
            description,
            amount,
            type,
            senderOrRecipient,
            unit: explicitCoaAcc ? explicitCoaAcc.unit : activeUnit,
            category: finalCategory,
            coaCode: matchedCoa.code,
            cashCoaCode: activeCashCode,
            manualCoa: Boolean(explicitCoaAcc),
          } as ParsedStatementRow;
        });

        const resolvedRows = await Promise.all(rowPromises);
        const rows = resolvedRows.filter((r): r is ParsedStatementRow => r !== null);

        if (rows.length === 0) {
          setErrorMsg(
            'Tidak ditemukan transaksi valid. Pastikan kolom "Transaction Date", "Description", "Debit", dan "Credit" terisi dengan benar.'
          );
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

    const newTransactions: Transaction[] = parsedRows.map((r, idx) => ({
      id: `TRX-RK-${Date.now()}-${idx}`,
      unit: r.unit,
      type: r.type,
      date: r.date.length === 10 ? r.date : new Date().toISOString().split('T')[0],
      amount: r.amount,
      category: r.category,
      description: r.description,
      donorOrRecipient: r.senderOrRecipient,
      paymentMethod: 'Transfer Bank',
      receiptNumber: `REC-RK-${Math.floor(1000 + Math.random() * 9000)}`,
      coaCode: r.coaCode,
      cashCoaCode: r.cashCoaCode || selectedCashCoaCode,
    }));

    onImportTransactions(newTransactions);
    setParsedRows([]);
    setFileName('');
    setBulkInCoa('');
    setBulkOutCoa('');
    onClose();
  };

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);

  const inCount = parsedRows.filter((r) => r.type === 'in').length;
  const outCount = parsedRows.filter((r) => r.type === 'out').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-6xl w-full overflow-hidden border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="bg-emerald-900 text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-emerald-950 flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold font-serif text-lg">Import Rekening Koran & Pemetaan COA</h3>
              <p className="text-xs text-emerald-200">
                Format: Transaction Date, Description, Debit (Keluar), Credit (Masuk), & Kode COA (opsional)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-emerald-200 hover:text-white p-1 rounded-lg hover:bg-emerald-800 transition cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Unit & Bank COA Selector */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-emerald-50 dark:bg-emerald-950/40 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                1. Lembaga / Unit Tujuan Impor *
              </label>
              <select
                value={targetUnitFilter}
                onChange={(e) => handleTargetUnitChange(e.target.value as UnitType | 'auto')}
                className="w-full bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="auto">-- Pilih Lembaga Tujuan --</option>
                <option value="masjid">🕌 Masjid Al Bilad</option>
                <option value="tk">🎨 TK Islam Al Bilad</option>
                <option value="pesantren">📖 Pesantren Islam Al Bilad</option>
                <option value="yayasan">🏛️ Yayasan Pusat Al Bilad</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                2. Akun COA Kas / Bank Rekening Koran *
              </label>
              <select
                value={selectedCashCoaCode}
                onChange={(e) => handleGlobalCashCoaChange(e.target.value)}
                className="w-full bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                {cashCoaOptions.map((acc) => (
                  <option key={acc.code} value={acc.code}>
                    {acc.code} — {acc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Template Download & Upload Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-3">
              <div>
                <h4 className="font-bold text-slate-800 dark:text-white text-sm">Unduh Template Excel (+ Kolom COA)</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Bisa langsung upload rekening koran mentah dari bank atau isi kolom <strong>Kode COA</strong> di Excel.
                </p>
              </div>
              <button
                onClick={downloadTemplate}
                className="bg-emerald-700 hover:bg-emerald-600 text-white font-semibold px-4 py-2 rounded-xl text-xs shadow transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Template (.xlsx)</span>
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-3">
              <div>
                <h4 className="font-bold text-slate-800 dark:text-white text-sm">Unggah Berkas Rekening Koran</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Format .xlsx / .xls / .csv — COA otomatis dipetakan dan dapat disesuaikan per baris di bawah.
                </p>
              </div>
              <label className="bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl text-xs shadow transition flex items-center justify-center space-x-2 cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{fileName ? fileName : 'Pilih File Excel / CSV...'}</span>
                <input type="file" accept=".xlsx, .xls, .csv" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          </div>

          {targetUnitFilter === 'auto' && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-medium">
              Pilih <strong>Lembaga / Unit Tujuan</strong> terlebih dahulu agar akun Kas/Bank dan kode COA otomatis menyesuaikan lembaganya.
            </div>
          )}

          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Preview & Per-Row COA Mapping Table */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center space-x-2">
                  <Layers className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <h4 className="font-bold text-slate-800 dark:text-white text-sm">
                    Pemetaan COA Transaksi Impor ({parsedRows.length} Baris: {inCount} Masuk, {outCount} Keluar)
                  </h4>
                </div>

                {/* Bulk COA Assignment Controls */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {inCount > 0 && (
                    <div className="flex items-center space-x-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl px-2.5 py-1.5">
                      <span className="font-bold text-emerald-800 dark:text-emerald-300 whitespace-nowrap">
                        Set COA Masuk:
                      </span>
                      <select
                        value={bulkInCoa}
                        onChange={(e) => {
                          setBulkInCoa(e.target.value);
                          applyBulkCoa('in', e.target.value);
                        }}
                        className="bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg px-2 py-1 text-xs text-slate-800 dark:text-slate-100 max-w-[200px] cursor-pointer"
                      >
                        <option value="">-- Terapkan Massal --</option>
                        {nonCashCoaOptions
                          .filter((a) => a.group === 'pendapatan' || a.group === 'liabilitas' || a.group === 'aset_neto')
                          .map((a) => (
                            <option key={a.code} value={a.code}>
                              {a.code} — {a.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}

                  {outCount > 0 && (
                    <div className="flex items-center space-x-1.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl px-2.5 py-1.5">
                      <span className="font-bold text-rose-800 dark:text-rose-300 whitespace-nowrap">
                        Set COA Keluar:
                      </span>
                      <select
                        value={bulkOutCoa}
                        onChange={(e) => {
                          setBulkOutCoa(e.target.value);
                          applyBulkCoa('out', e.target.value);
                        }}
                        className="bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700 rounded-lg px-2 py-1 text-xs text-slate-800 dark:text-slate-100 max-w-[200px] cursor-pointer"
                      >
                        <option value="">-- Terapkan Massal --</option>
                        {nonCashCoaOptions
                          .filter((a) => a.group === 'beban' || a.group === 'aset' || a.group === 'liabilitas')
                          .map((a) => (
                            <option key={a.code} value={a.code}>
                              {a.code} — {a.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-300 dark:border-slate-800 rounded-2xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className={TABLE_THEAD_ROW_CLASS}>
                      <th className="py-3.5 px-3 whitespace-nowrap">Tanggal</th>
                      <th className="py-3.5 px-3 whitespace-nowrap">Uraian & Pihak Terkait</th>
                      <th className="py-3.5 px-3 text-right whitespace-nowrap">Nominal</th>
                      <th className="py-3.5 px-3 whitespace-nowrap">Unit</th>
                      <th className="py-3.5 px-3 min-w-[260px] whitespace-nowrap">Akun COA Pos Transaksi</th>
                    </tr>
                  </thead>
                  <tbody className={TABLE_TBODY_CLASS}>
                    {parsedRows.map((r, idx) => {
                      const primaryGroup = r.type === 'in' ? 'pendapatan' : 'beban';
                      const unitPrimary = nonCashCoaOptions.filter(
                        (a) => a.unit === r.unit && a.group === primaryGroup
                      );
                      const unitOther = nonCashCoaOptions.filter(
                        (a) => a.unit === r.unit && a.group !== primaryGroup
                      );
                      const otherUnits = nonCashCoaOptions.filter((a) => a.unit !== r.unit);
                      const unitShort = UNITS_DATA.find((u) => u.id === r.unit)?.shortName || r.unit;

                      return (
                        <tr key={idx} className={getAlternatingRowClass(idx, 'align-top')}>
                          <td className="py-2.5 px-3 font-mono font-bold tabular-nums text-black dark:text-slate-300 whitespace-nowrap">
                            {r.date}
                          </td>
                          <td className="py-2.5 px-3 max-w-xs">
                            <div className="font-bold text-black dark:text-white leading-snug">
                              {r.description}
                            </div>
                            <div className="text-[11px] font-medium text-black/80 dark:text-slate-400 mt-0.5">
                              {r.type === 'in' ? 'Dari:' : 'Kepada:'} {r.senderOrRecipient}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <span
                              className={`font-mono font-bold tabular-nums text-black ${
                                r.type === 'in'
                                  ? 'dark:text-emerald-400'
                                  : 'dark:text-rose-400'
                              }`}
                            >
                              {r.type === 'in' ? '+' : '-'}
                              {formatRupiah(r.amount)}
                            </span>
                            <div className="text-[10px] font-bold text-black/75 dark:text-slate-400 uppercase mt-0.5">
                              {r.type === 'in' ? 'Kas Masuk' : 'Kas Keluar'}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              value={r.unit}
                              onChange={(e) => handleRowUnitChange(idx, e.target.value as UnitType)}
                              className="bg-white dark:bg-slate-800 border border-slate-400 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs font-bold text-black dark:text-slate-100 cursor-pointer"
                            >
                              {UNITS_DATA.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.shortName}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              value={r.coaCode}
                              onChange={(e) => handleRowCoaChange(idx, e.target.value)}
                              className="w-full bg-white dark:bg-slate-900 border border-emerald-500 dark:border-emerald-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-black dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
                            >
                              <optgroup label={`${r.type === 'in' ? '4 - Pendapatan' : '5 - Beban'} (${unitShort})`}>
                                {unitPrimary.map((acc) => (
                                  <option key={acc.code} value={acc.code}>
                                    {acc.code} — {acc.name}
                                  </option>
                                ))}
                              </optgroup>
                              {unitOther.length > 0 && (
                                <optgroup label={`Aset/Liabilitas/Aset Neto (${unitShort})`}>
                                  {unitOther.map((acc) => (
                                    <option key={acc.code} value={acc.code}>
                                      {acc.code} — {acc.name}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                              {otherUnits.length > 0 && (
                                <optgroup label="Akun Unit Lain / Yayasan Pusat">
                                  {otherUnits.map((acc) => (
                                    <option key={acc.code} value={acc.code}>
                                      {acc.code} — {acc.name} ({acc.unit.toUpperCase()})
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                            </select>
                            <div className="text-[10px] font-mono font-medium text-black/80 dark:text-slate-400 mt-1">
                              Kas/Bank: {r.cashCoaCode || selectedCashCoaCode}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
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
