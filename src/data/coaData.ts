import { CoaAccount, Transaction, UnitType } from '../types';
import { UNITS_DATA } from './seedData';

export const INITIAL_COA_ACCOUNTS: CoaAccount[] = [
  // =========================================================================
  // 1. ASET — KAS & BANK (1-1xx) & ASET NON-KAS (1-2xx)
  // =========================================================================
  // Yayasan Pusat (0)
  {
    id: 'COA-1101',
    code: '1-101',
    name: 'Kas Tunai Yayasan Pusat',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'yayasan',
    consolidationCode: '1-100',
    consolidationName: 'Kas & Setara Kas Konsolidasi',
    mappedPaymentMethod: 'Tunai',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1102',
    code: '1-102',
    name: 'Kas di Bank Yayasan Pusat',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'yayasan',
    consolidationCode: '1-100',
    consolidationName: 'Kas & Setara Kas Konsolidasi',
    mappedPaymentMethod: 'Transfer Bank',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1103',
    code: '1-103',
    name: 'Kas QRIS Yayasan Pusat',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'yayasan',
    consolidationCode: '1-100',
    consolidationName: 'Kas & Setara Kas Konsolidasi',
    mappedPaymentMethod: 'QRIS',
    openingBalance: 0,
    status: 'Aktif',
  },
  // Masjid Al Bilad (1)
  {
    id: 'COA-1111',
    code: '1-111',
    name: 'Kas Tunai Masjid Al Bilad',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '1-100',
    consolidationName: 'Kas & Setara Kas Konsolidasi',
    mappedPaymentMethod: 'Tunai',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1112',
    code: '1-112',
    name: 'Kas di Bank (BSI) Masjid Al Bilad',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '1-100',
    consolidationName: 'Kas & Setara Kas Konsolidasi',
    mappedPaymentMethod: 'Transfer Bank',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1113',
    code: '1-113',
    name: 'Kas QRIS Masjid Al Bilad',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '1-100',
    consolidationName: 'Kas & Setara Kas Konsolidasi',
    mappedPaymentMethod: 'QRIS',
    openingBalance: 0,
    status: 'Aktif',
  },
  // TK Islam Al Bilad (2)
  {
    id: 'COA-1121',
    code: '1-121',
    name: 'Kas Tunai TK Islam Al Bilad',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '1-100',
    consolidationName: 'Kas & Setara Kas Konsolidasi',
    mappedPaymentMethod: 'Tunai',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1122',
    code: '1-122',
    name: 'Kas di Bank (Muamalat) TK Islam Al Bilad',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '1-100',
    consolidationName: 'Kas & Setara Kas Konsolidasi',
    mappedPaymentMethod: 'Transfer Bank',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1123',
    code: '1-123',
    name: 'Kas QRIS TK Islam Al Bilad',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '1-100',
    consolidationName: 'Kas & Setara Kas Konsolidasi',
    mappedPaymentMethod: 'QRIS',
    openingBalance: 0,
    status: 'Aktif',
  },
  // Pesantren Islam Al Bilad (3)
  {
    id: 'COA-1131',
    code: '1-131',
    name: 'Kas Tunai Pesantren Islam Al Bilad',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '1-100',
    consolidationName: 'Kas & Setara Kas Konsolidasi',
    mappedPaymentMethod: 'Tunai',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1132',
    code: '1-132',
    name: 'Kas di Bank (BSI) Pesantren Islam Al Bilad',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '1-100',
    consolidationName: 'Kas & Setara Kas Konsolidasi',
    mappedPaymentMethod: 'Transfer Bank',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1133',
    code: '1-133',
    name: 'Kas QRIS Pesantren Islam Al Bilad',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '1-100',
    consolidationName: 'Kas & Setara Kas Konsolidasi',
    mappedPaymentMethod: 'QRIS',
    openingBalance: 0,
    status: 'Aktif',
  },

  // Aset Tetap, Piutang & Antar-Unit (1-2xx)
  {
    id: 'COA-1201',
    code: '1-201',
    name: 'Piutang Antar-Unit / Subsidi Silang',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'yayasan',
    consolidationCode: '1-200',
    consolidationName: 'Piutang & Aset Lancar Lainnya',
    isInterUnitElimination: true,
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1202',
    code: '1-202',
    name: 'Aset Wakaf Produktif Yayasan Pusat',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'yayasan',
    consolidationCode: '1-300',
    consolidationName: 'Aset Tetap & Wakaf Konsolidasi',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1211',
    code: '1-211',
    name: 'Tanah, Bangunan & Inventaris Masjid',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '1-300',
    consolidationName: 'Aset Tetap & Wakaf Konsolidasi',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1221',
    code: '1-221',
    name: 'Piutang SPP Siswa TK Islam',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '1-200',
    consolidationName: 'Piutang & Aset Lancar Lainnya',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1222',
    code: '1-222',
    name: 'Gedung, Kelas & Alat Peraga TK Islam',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '1-300',
    consolidationName: 'Aset Tetap & Wakaf Konsolidasi',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1231',
    code: '1-231',
    name: 'Piutang Syahriyah Santri Pesantren',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '1-200',
    consolidationName: 'Piutang & Aset Lancar Lainnya',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1232',
    code: '1-232',
    name: 'Asrama, Perpustakaan & Sarana Pesantren',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '1-300',
    consolidationName: 'Aset Tetap & Wakaf Konsolidasi',
    openingBalance: 0,
    status: 'Aktif',
  },
  // Piutang Antar-Unit per Lembaga (Eliminasi Konsolidasi)
  {
    id: 'COA-1215',
    code: '1-215',
    name: 'Piutang Antar-Unit Masjid Al Bilad',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '1-200',
    consolidationName: 'Piutang & Aset Lancar Lainnya',
    isInterUnitElimination: true,
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1225',
    code: '1-225',
    name: 'Piutang Antar-Unit TK Islam Al Bilad',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '1-200',
    consolidationName: 'Piutang & Aset Lancar Lainnya',
    isInterUnitElimination: true,
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1235',
    code: '1-235',
    name: 'Piutang Antar-Unit Pesantren Islam Al Bilad',
    group: 'aset',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '1-200',
    consolidationName: 'Piutang & Aset Lancar Lainnya',
    isInterUnitElimination: true,
    openingBalance: 0,
    status: 'Aktif',
  },

  // =========================================================================
  // 2. LIABILITAS / KEWAJIBAN (2-1xx)
  // =========================================================================
  {
    id: 'COA-2101',
    code: '2-101',
    name: 'Utang Operasional & Vendor Yayasan',
    group: 'liabilitas',
    normalBalance: 'kredit',
    unit: 'yayasan',
    consolidationCode: '2-100',
    consolidationName: 'Liabilitas Jangka Pendek Konsolidasi',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-2102',
    code: '2-102',
    name: 'Utang Antar-Unit / Subsidi Silang',
    group: 'liabilitas',
    normalBalance: 'kredit',
    unit: 'yayasan',
    consolidationCode: '2-100',
    consolidationName: 'Liabilitas Jangka Pendek Konsolidasi',
    isInterUnitElimination: true,
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-2111',
    code: '2-111',
    name: 'Dana Titipan Zakat & Santunan Belum Disalurkan',
    group: 'liabilitas',
    normalBalance: 'kredit',
    unit: 'masjid',
    consolidationCode: '2-200',
    consolidationName: 'Dana Titipan & Pendapatan Diterima di Muka',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-2121',
    code: '2-121',
    name: 'SPP Diterima di Muka TK Islam',
    group: 'liabilitas',
    normalBalance: 'kredit',
    unit: 'tk',
    consolidationCode: '2-200',
    consolidationName: 'Dana Titipan & Pendapatan Diterima di Muka',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-2131',
    code: '2-131',
    name: 'Titipan Uang Saku & Syahriyah Santri',
    group: 'liabilitas',
    normalBalance: 'kredit',
    unit: 'pesantren',
    consolidationCode: '2-200',
    consolidationName: 'Dana Titipan & Pendapatan Diterima di Muka',
    openingBalance: 0,
    status: 'Aktif',
  },
  // Utang Antar-Unit per Lembaga (Eliminasi Konsolidasi)
  {
    id: 'COA-2115',
    code: '2-115',
    name: 'Utang Antar-Unit Masjid Al Bilad',
    group: 'liabilitas',
    normalBalance: 'kredit',
    unit: 'masjid',
    consolidationCode: '2-100',
    consolidationName: 'Liabilitas Jangka Pendek Konsolidasi',
    isInterUnitElimination: true,
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-2125',
    code: '2-125',
    name: 'Utang Antar-Unit TK Islam Al Bilad',
    group: 'liabilitas',
    normalBalance: 'kredit',
    unit: 'tk',
    consolidationCode: '2-100',
    consolidationName: 'Liabilitas Jangka Pendek Konsolidasi',
    isInterUnitElimination: true,
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-2135',
    code: '2-135',
    name: 'Utang Antar-Unit Pesantren Islam Al Bilad',
    group: 'liabilitas',
    normalBalance: 'kredit',
    unit: 'pesantren',
    consolidationCode: '2-100',
    consolidationName: 'Liabilitas Jangka Pendek Konsolidasi',
    isInterUnitElimination: true,
    openingBalance: 0,
    status: 'Aktif',
  },

  // =========================================================================
  // 3. ASET NETO / EKUITAS DANA ISAK 35 (3-1xx)
  // =========================================================================
  {
    id: 'COA-3101',
    code: '3-101',
    name: 'Aset Neto Tanpa Pembatasan — Yayasan Pusat',
    group: 'aset_neto',
    normalBalance: 'kredit',
    unit: 'yayasan',
    consolidationCode: '3-100',
    consolidationName: 'Aset Neto Tanpa Pembatasan (ISAK 35)',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-3102',
    code: '3-102',
    name: 'Aset Neto Dengan Pembatasan (Wakaf & Pembangunan)',
    group: 'aset_neto',
    normalBalance: 'kredit',
    unit: 'yayasan',
    consolidationCode: '3-200',
    consolidationName: 'Aset Neto Dengan Pembatasan (ISAK 35)',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-3111',
    code: '3-111',
    name: 'Aset Neto — Masjid Al Bilad',
    group: 'aset_neto',
    normalBalance: 'kredit',
    unit: 'masjid',
    consolidationCode: '3-100',
    consolidationName: 'Aset Neto Tanpa Pembatasan (ISAK 35)',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-3121',
    code: '3-121',
    name: 'Aset Neto — TK Islam Al Bilad',
    group: 'aset_neto',
    normalBalance: 'kredit',
    unit: 'tk',
    consolidationCode: '3-100',
    consolidationName: 'Aset Neto Tanpa Pembatasan (ISAK 35)',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-3131',
    code: '3-131',
    name: 'Aset Neto — Pesantren Islam Al Bilad',
    group: 'aset_neto',
    normalBalance: 'kredit',
    unit: 'pesantren',
    consolidationCode: '3-100',
    consolidationName: 'Aset Neto Tanpa Pembatasan (ISAK 35)',
    openingBalance: 0,
    status: 'Aktif',
  },

  // =========================================================================
  // 4. PENDAPATAN & PENERIMAAN (4-0xx Pusat, 4-1xx Masjid, 4-2xx TK, 4-3xx Pesantren)
  // =========================================================================
  // Yayasan Pusat (4-0xx)
  {
    id: 'COA-4001',
    code: '4-001',
    name: 'Hibah / Donasi Yayasan Pusat',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'yayasan',
    consolidationCode: '4-100',
    consolidationName: 'Penerimaan Donasi, Infaq, Wakaf & Hibah',
    mappedCategory: 'Hibah / Donasi Yayasan Pusat',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4002',
    code: '4-002',
    name: 'Hasil Pengembangan Aset Wakaf',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'yayasan',
    consolidationCode: '4-300',
    consolidationName: 'Pendapatan Usaha, Wakaf Produktif & Fasilitas',
    mappedCategory: 'Hasil Pengembangan Aset Wakaf',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4003',
    code: '4-003',
    name: 'Subsidi Silang Unit (Antar-Lembaga)',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'yayasan',
    consolidationCode: '4-900',
    consolidationName: 'Transfer / Subsidi Silang Antar-Unit (Eliminasi)',
    mappedCategory: 'Subsidi Silang Unit',
    isInterUnitElimination: true,
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4009',
    code: '4-009',
    name: 'Pendapatan Lain-lain Yayasan',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'yayasan',
    consolidationCode: '4-400',
    consolidationName: 'Penerimaan Lain-lain Konsolidasi',
    mappedCategory: 'Lain-lain Yayasan',
    openingBalance: 0,
    status: 'Aktif',
  },

  // Masjid Al Bilad (4-1xx)
  {
    id: 'COA-4101',
    code: '4-101',
    name: 'Kotak Amal Jumat',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'masjid',
    consolidationCode: '4-100',
    consolidationName: 'Penerimaan Donasi, Infaq, Wakaf & Hibah',
    mappedCategory: 'Kotak Amal Jumat',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4102',
    code: '4-102',
    name: 'Infaq Shadaqah Harian',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'masjid',
    consolidationCode: '4-100',
    consolidationName: 'Penerimaan Donasi, Infaq, Wakaf & Hibah',
    mappedCategory: 'Infaq Shadaqah Harian',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4103',
    code: '4-103',
    name: 'Donatur Tetap Masjid',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'masjid',
    consolidationCode: '4-100',
    consolidationName: 'Penerimaan Donasi, Infaq, Wakaf & Hibah',
    mappedCategory: 'Donatur Tetap Masjid',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4104',
    code: '4-104',
    name: 'Wakaf Tunai Masjid',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'masjid',
    consolidationCode: '4-100',
    consolidationName: 'Penerimaan Donasi, Infaq, Wakaf & Hibah',
    mappedCategory: 'Wakaf Tunai',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4105',
    code: '4-105',
    name: 'Zakat Maal / Fitrah Masjid',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'masjid',
    consolidationCode: '4-100',
    consolidationName: 'Penerimaan Donasi, Infaq, Wakaf & Hibah',
    mappedCategory: 'Zakat Maal / Fitrah',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4106',
    code: '4-106',
    name: 'Persewaan Aula / Fasilitas Masjid',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'masjid',
    consolidationCode: '4-300',
    consolidationName: 'Pendapatan Usaha, Wakaf Produktif & Fasilitas',
    mappedCategory: 'Persewaan Aula / Fasilitas',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4109',
    code: '4-109',
    name: 'Penerimaan Lain-lain Masjid',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'masjid',
    consolidationCode: '4-400',
    consolidationName: 'Penerimaan Lain-lain Konsolidasi',
    mappedCategory: 'Lain-lain Masjid',
    openingBalance: 0,
    status: 'Aktif',
  },

  // TK Islam Al Bilad (4-2xx)
  {
    id: 'COA-4201',
    code: '4-201',
    name: 'SPP Bulanan Siswa TK',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'tk',
    consolidationCode: '4-200',
    consolidationName: 'Pendapatan Pendidikan (SPP, Syahriyah & BOS)',
    mappedCategory: 'SPP Bulanan Siswa TK',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4202',
    code: '4-202',
    name: 'Uang Pendaftaran / Masuk TK',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'tk',
    consolidationCode: '4-200',
    consolidationName: 'Pendapatan Pendidikan (SPP, Syahriyah & BOS)',
    mappedCategory: 'Uang Pendaftaran / Masuk',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4203',
    code: '4-203',
    name: 'Seragam & Buku Pelajaran TK',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'tk',
    consolidationCode: '4-200',
    consolidationName: 'Pendapatan Pendidikan (SPP, Syahriyah & BOS)',
    mappedCategory: 'Seragam & Buku Pelajaran',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4204',
    code: '4-204',
    name: 'Donasi Orang Tua / Komite TK',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'tk',
    consolidationCode: '4-100',
    consolidationName: 'Penerimaan Donasi, Infaq, Wakaf & Hibah',
    mappedCategory: 'Donasi Orang Tua / Komite',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4205',
    code: '4-205',
    name: 'Bantuan Operasional Sekolah (BOS) TK',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'tk',
    consolidationCode: '4-200',
    consolidationName: 'Pendapatan Pendidikan (SPP, Syahriyah & BOS)',
    mappedCategory: 'Bantuan Operasional Sekolah (BOS)',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4209',
    code: '4-209',
    name: 'Penerimaan Lain-lain TK Islam',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'tk',
    consolidationCode: '4-400',
    consolidationName: 'Penerimaan Lain-lain Konsolidasi',
    mappedCategory: 'Lain-lain TK',
    openingBalance: 0,
    status: 'Aktif',
  },

  // Pesantren Islam Al Bilad (4-3xx)
  {
    id: 'COA-4301',
    code: '4-301',
    name: 'SPP / Syahriyah Santri Mukim',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'pesantren',
    consolidationCode: '4-200',
    consolidationName: 'Pendapatan Pendidikan (SPP, Syahriyah & BOS)',
    mappedCategory: 'SPP / Syahriyah Santri Mukim',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4302',
    code: '4-302',
    name: 'Uang Masuk / Gedung Pesantren',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'pesantren',
    consolidationCode: '4-200',
    consolidationName: 'Pendapatan Pendidikan (SPP, Syahriyah & BOS)',
    mappedCategory: 'Uang Masuk / Gedung Pesantren',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4303',
    code: '4-303',
    name: 'Infaq Makan Santri',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'pesantren',
    consolidationCode: '4-100',
    consolidationName: 'Penerimaan Donasi, Infaq, Wakaf & Hibah',
    mappedCategory: 'Infaq Makan Santri',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4304',
    code: '4-304',
    name: 'Donatur Pesantren & Dermawan',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'pesantren',
    consolidationCode: '4-100',
    consolidationName: 'Penerimaan Donasi, Infaq, Wakaf & Hibah',
    mappedCategory: 'Donatur Pesantren & Dermawan',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4305',
    code: '4-305',
    name: 'Hasil Usaha Pondok (Pertanian/Kantin)',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'pesantren',
    consolidationCode: '4-300',
    consolidationName: 'Pendapatan Usaha, Wakaf Produktif & Fasilitas',
    mappedCategory: 'Hasil Usaha Pondok (Pertanian/Kantin)',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-4309',
    code: '4-309',
    name: 'Penerimaan Lain-lain Pesantren',
    group: 'pendapatan',
    normalBalance: 'kredit',
    unit: 'pesantren',
    consolidationCode: '4-400',
    consolidationName: 'Penerimaan Lain-lain Konsolidasi',
    mappedCategory: 'Lain-lain Pesantren',
    openingBalance: 0,
    status: 'Aktif',
  },

  // =========================================================================
  // 5. BEBAN & PENGELUARAN (5-0xx Pusat, 5-1xx Masjid, 5-2xx TK, 5-3xx Pesantren)
  // =========================================================================
  // Yayasan Pusat (5-0xx)
  {
    id: 'COA-5001',
    code: '5-001',
    name: 'Administrasi & Kesekretariatan Yayasan',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'yayasan',
    consolidationCode: '5-400',
    consolidationName: 'Beban Administrasi, Legalitas & Umum',
    mappedCategory: 'Administrasi & Kesekretariatan',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5002',
    code: '5-002',
    name: 'Audit & Legalitas Yayasan',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'yayasan',
    consolidationCode: '5-400',
    consolidationName: 'Beban Administrasi, Legalitas & Umum',
    mappedCategory: 'Audit & Legalitas Yayasan',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5003',
    code: '5-003',
    name: 'Pengembangan Sarana Terpadu Yayasan',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'yayasan',
    consolidationCode: '5-200',
    consolidationName: 'Beban Operasional, Utilitas & Perawatan Gedung',
    mappedCategory: 'Pengembangan Sarana Terpadu',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5004',
    code: '5-004',
    name: 'Subsidi Silang ke Unit Lembaga',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'yayasan',
    consolidationCode: '5-900',
    consolidationName: 'Transfer / Subsidi Silang Antar-Unit (Eliminasi)',
    isInterUnitElimination: true,
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5009',
    code: '5-009',
    name: 'Beban Lain-lain Yayasan',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'yayasan',
    consolidationCode: '5-400',
    consolidationName: 'Beban Administrasi, Legalitas & Umum',
    mappedCategory: 'Lain-lain Yayasan',
    openingBalance: 0,
    status: 'Aktif',
  },

  // Masjid Al Bilad (5-1xx)
  {
    id: 'COA-5101',
    code: '5-101',
    name: 'Honor Imam & Muadzin',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '5-100',
    consolidationName: 'Beban SDM, Honorarium Imam, Guru & Ustadz',
    mappedCategory: 'Honor Imam & Muadzin',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5102',
    code: '5-102',
    name: 'Operasional Listrik & Air Masjid',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '5-200',
    consolidationName: 'Beban Operasional, Utilitas & Perawatan Gedung',
    mappedCategory: 'Operasional Listrik & Air',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5103',
    code: '5-103',
    name: 'Kebersihan & Perawatan Gedung Masjid',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '5-200',
    consolidationName: 'Beban Operasional, Utilitas & Perawatan Gedung',
    mappedCategory: 'Kebersihan & Perawatan Gedung',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5104',
    code: '5-104',
    name: 'Kegiatan Dakwah & PHBI',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '5-300',
    consolidationName: 'Beban Program Dakwah, Pendidikan, Santri & Sosial',
    mappedCategory: 'Kegiatan Dakwah & PHBI',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5105',
    code: '5-105',
    name: 'Santunan Anak Yatim & Dhuafa',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '5-300',
    consolidationName: 'Beban Program Dakwah, Pendidikan, Santri & Sosial',
    mappedCategory: 'Santunan Anak Yatim & Dhuafa',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5106',
    code: '5-106',
    name: 'Konsumsi Tamu & Kajian Masjid',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '5-300',
    consolidationName: 'Beban Program Dakwah, Pendidikan, Santri & Sosial',
    mappedCategory: 'Konsumsi Tamu & Kajian',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5109',
    code: '5-109',
    name: 'Beban Lain-lain Masjid',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '5-400',
    consolidationName: 'Beban Administrasi, Legalitas & Umum',
    mappedCategory: 'Lain-lain Masjid',
    openingBalance: 0,
    status: 'Aktif',
  },

  // TK Islam Al Bilad (5-2xx)
  {
    id: 'COA-5201',
    code: '5-201',
    name: 'Honorarium Guru & Staf TK',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '5-100',
    consolidationName: 'Beban SDM, Honorarium Imam, Guru & Ustadz',
    mappedCategory: 'Honorarium Guru & Staf TK',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5202',
    code: '5-202',
    name: 'Alat Peraga & Buku Edukasi TK',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '5-300',
    consolidationName: 'Beban Program Dakwah, Pendidikan, Santri & Sosial',
    mappedCategory: 'Alat Peraga & Buku Edukasi',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5203',
    code: '5-203',
    name: 'Listrik, Air & Internet TK',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '5-200',
    consolidationName: 'Beban Operasional, Utilitas & Perawatan Gedung',
    mappedCategory: 'Listrik, Air & Internet TK',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5204',
    code: '5-204',
    name: 'Perawatan Gedung & Kelas TK',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '5-200',
    consolidationName: 'Beban Operasional, Utilitas & Perawatan Gedung',
    mappedCategory: 'Perawatan Gedung & Kelas',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5205',
    code: '5-205',
    name: 'Kegiatan Ekstrakurikuler / Manasik TK',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '5-300',
    consolidationName: 'Beban Program Dakwah, Pendidikan, Santri & Sosial',
    mappedCategory: 'Kegiatan Ekstrakurikuler / Manasik',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5209',
    code: '5-209',
    name: 'Beban Lain-lain TK Islam',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '5-400',
    consolidationName: 'Beban Administrasi, Legalitas & Umum',
    mappedCategory: 'Lain-lain TK',
    openingBalance: 0,
    status: 'Aktif',
  },

  // Pesantren Islam Al Bilad (5-3xx)
  {
    id: 'COA-5301',
    code: '5-301',
    name: 'Honorarium Ustadz & Pengasuh',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '5-100',
    consolidationName: 'Beban SDM, Honorarium Imam, Guru & Ustadz',
    mappedCategory: 'Honorarium Ustadz & Pengasuh',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5302',
    code: '5-302',
    name: 'Konsumsi & Beras Santri',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '5-300',
    consolidationName: 'Beban Program Dakwah, Pendidikan, Santri & Sosial',
    mappedCategory: 'Konsumsi & Beras Santri',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5303',
    code: '5-303',
    name: 'Listrik, Air & Gas Pesantren',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '5-200',
    consolidationName: 'Beban Operasional, Utilitas & Perawatan Gedung',
    mappedCategory: 'Listrik, Air & Gas Pesantren',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5304',
    code: '5-304',
    name: 'Kesehatan & Obat-obatan Santri',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '5-300',
    consolidationName: 'Beban Program Dakwah, Pendidikan, Santri & Sosial',
    mappedCategory: 'Kesehatan & Obat-obatan Santri',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5305',
    code: '5-305',
    name: 'Perbaikan Asrama & Kitab Pesantren',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '5-200',
    consolidationName: 'Beban Operasional, Utilitas & Perawatan Gedung',
    mappedCategory: 'Perbaikan Asrama & Kitab',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5309',
    code: '5-309',
    name: 'Beban Lain-lain Pesantren',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '5-400',
    consolidationName: 'Beban Administrasi, Legalitas & Umum',
    mappedCategory: 'Lain-lain Pesantren',
    openingBalance: 0,
    status: 'Aktif',
  },
  // Akumulasi Penyusutan Aset Tetap (Contra-Asset — Normal Kredit)
  {
    id: 'COA-1290',
    code: '1-290',
    name: 'Akumulasi Penyusutan Aset Tetap Yayasan',
    group: 'aset',
    normalBalance: 'kredit',
    unit: 'yayasan',
    consolidationCode: '1-300',
    consolidationName: 'Aset Tetap & Wakaf Konsolidasi',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1291',
    code: '1-291',
    name: 'Akumulasi Penyusutan Aset Tetap Masjid',
    group: 'aset',
    normalBalance: 'kredit',
    unit: 'masjid',
    consolidationCode: '1-300',
    consolidationName: 'Aset Tetap & Wakaf Konsolidasi',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1292',
    code: '1-292',
    name: 'Akumulasi Penyusutan Aset Tetap TK Islam',
    group: 'aset',
    normalBalance: 'kredit',
    unit: 'tk',
    consolidationCode: '1-300',
    consolidationName: 'Aset Tetap & Wakaf Konsolidasi',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-1293',
    code: '1-293',
    name: 'Akumulasi Penyusutan Aset Tetap Pesantren',
    group: 'aset',
    normalBalance: 'kredit',
    unit: 'pesantren',
    consolidationCode: '1-300',
    consolidationName: 'Aset Tetap & Wakaf Konsolidasi',
    openingBalance: 0,
    status: 'Aktif',
  },
  // Beban Penyusutan Aset Tetap (Normal Debit)
  {
    id: 'COA-5008',
    code: '5-008',
    name: 'Beban Penyusutan Aset Tetap Yayasan',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'yayasan',
    consolidationCode: '5-200',
    consolidationName: 'Beban Operasional, Utilitas & Perawatan Gedung',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5108',
    code: '5-108',
    name: 'Beban Penyusutan Aset Tetap Masjid',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'masjid',
    consolidationCode: '5-200',
    consolidationName: 'Beban Operasional, Utilitas & Perawatan Gedung',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5208',
    code: '5-208',
    name: 'Beban Penyusutan Aset Tetap TK Islam',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'tk',
    consolidationCode: '5-200',
    consolidationName: 'Beban Operasional, Utilitas & Perawatan Gedung',
    openingBalance: 0,
    status: 'Aktif',
  },
  {
    id: 'COA-5308',
    code: '5-308',
    name: 'Beban Penyusutan Aset Tetap Pesantren',
    group: 'beban',
    normalBalance: 'debit',
    unit: 'pesantren',
    consolidationCode: '5-200',
    consolidationName: 'Beban Operasional, Utilitas & Perawatan Gedung',
    openingBalance: 0,
    status: 'Aktif',
  },
];

export const CONSOLIDATION_GROUPS = [
  { code: '1-100', name: 'Kas & Setara Kas Konsolidasi', group: 'aset' as const },
  { code: '1-200', name: 'Piutang & Aset Lancar Lainnya', group: 'aset' as const },
  { code: '1-300', name: 'Aset Tetap & Wakaf Konsolidasi', group: 'aset' as const },
  { code: '2-100', name: 'Liabilitas Jangka Pendek Konsolidasi', group: 'liabilitas' as const },
  { code: '2-200', name: 'Dana Titipan & Pendapatan Diterima di Muka', group: 'liabilitas' as const },
  { code: '3-100', name: 'Aset Neto Tanpa Pembatasan (ISAK 35)', group: 'aset_neto' as const },
  { code: '3-200', name: 'Aset Neto Dengan Pembatasan (ISAK 35)', group: 'aset_neto' as const },
  { code: '4-100', name: 'Penerimaan Donasi, Infaq, Wakaf & Hibah', group: 'pendapatan' as const },
  { code: '4-200', name: 'Pendapatan Pendidikan (SPP, Syahriyah & BOS)', group: 'pendapatan' as const },
  { code: '4-300', name: 'Pendapatan Usaha, Wakaf Produktif & Fasilitas', group: 'pendapatan' as const },
  { code: '4-400', name: 'Penerimaan Lain-lain Konsolidasi', group: 'pendapatan' as const },
  { code: '4-900', name: 'Transfer / Subsidi Silang Antar-Unit (Eliminasi)', group: 'pendapatan' as const },
  { code: '5-100', name: 'Beban SDM, Honorarium Imam, Guru & Ustadz', group: 'beban' as const },
  { code: '5-200', name: 'Beban Operasional, Utilitas & Perawatan Gedung', group: 'beban' as const },
  { code: '5-300', name: 'Beban Program Dakwah, Pendidikan, Santri & Sosial', group: 'beban' as const },
  { code: '5-400', name: 'Beban Administrasi, Legalitas & Umum', group: 'beban' as const },
  { code: '5-900', name: 'Transfer / Subsidi Silang Antar-Unit (Eliminasi)', group: 'beban' as const },
];

const UNIT_DIGIT: Record<UnitType, string> = {
  yayasan: '0',
  masjid: '1',
  tk: '2',
  pesantren: '3',
};

/**
 * Resolves the complete active COA (user/cloud COA merged with any dynamically discovered
 * transaction categories) and exposes deterministic cash & category account mappers.
 */
export function resolveChartOfAccounts(
  baseAccounts: CoaAccount[],
  transactions: Transaction[]
): {
  accounts: CoaAccount[];
  getCashAccount: (
    unit: UnitType,
    method: Transaction['paymentMethod'],
    explicitCashCoaCode?: string
  ) => CoaAccount;
  getCategoryAccount: (
    unit: UnitType,
    type: 'in' | 'out',
    category: string,
    explicitCoaCode?: string
  ) => CoaAccount;
} {
  const accountMap = new Map<string, CoaAccount>();
  baseAccounts.forEach((acc) => {
    accountMap.set(acc.code, acc);
  });

  // Ensure every base cash, standard depreciation, and inter-unit elimination account exists as fallback
  INITIAL_COA_ACCOUNTS.filter(
    (a) =>
      a.consolidationCode === '1-100' ||
      a.code.startsWith('1-29') ||
      a.code.endsWith('08') ||
      a.isInterUnitElimination === true
  ).forEach((a) => {
    if (!accountMap.has(a.code)) accountMap.set(a.code, a);
  });

  const categoryLookup = new Map<string, CoaAccount>();
  accountMap.forEach((acc) => {
    if (acc.mappedCategory && (acc.group === 'pendapatan' || acc.group === 'beban')) {
      const txType = acc.group === 'pendapatan' ? 'in' : 'out';
      categoryLookup.set(`${txType}|${acc.unit}|${acc.mappedCategory.toLowerCase()}`, acc);
    }
    if (acc.group === 'pendapatan' || acc.group === 'beban') {
      const txType = acc.group === 'pendapatan' ? 'in' : 'out';
      const nameKey = `${txType}|${acc.unit}|${acc.name.toLowerCase()}`;
      if (!categoryLookup.has(nameKey)) categoryLookup.set(nameKey, acc);
    }
  });

  // Dynamically register any custom/imported transaction categories not yet in COA (unless explicit coaCode already exists)
  const dynamicSeq: Record<string, number> = {};
  transactions.forEach((t) => {
    if (t.coaCode && accountMap.has(t.coaCode)) return;
    const key = `${t.type}|${t.unit}|${t.category.toLowerCase()}`;
    if (!categoryLookup.has(key)) {
      const prefix = t.type === 'in' ? '4' : '5';
      const uDigit = UNIT_DIGIT[t.unit] || '9';
      const seqKey = `${prefix}-${uDigit}`;
      const next = (dynamicSeq[seqKey] ?? 50) + 1;
      dynamicSeq[seqKey] = next;
      const code = `${prefix}-${uDigit}${String(next).padStart(2, '0')}`;
      const unitShort = UNITS_DATA.find((u) => u.id === t.unit)?.shortName || t.unit;
      const isSubsidi = t.category.toLowerCase().includes('subsidi silang');
      const dynamicAcc: CoaAccount = {
        id: `COA-DYN-${code.replace(/[^a-zA-Z0-9]/g, '')}`,
        code,
        name: `${t.category} (${unitShort})`,
        group: t.type === 'in' ? 'pendapatan' : 'beban',
        normalBalance: t.type === 'in' ? 'kredit' : 'debit',
        unit: t.unit,
        consolidationCode: isSubsidi ? (t.type === 'in' ? '4-900' : '5-900') : t.type === 'in' ? '4-400' : '5-400',
        consolidationName: isSubsidi
          ? 'Transfer / Subsidi Silang Antar-Unit (Eliminasi)'
          : t.type === 'in'
          ? 'Penerimaan Lain-lain Konsolidasi'
          : 'Beban Administrasi, Legalitas & Umum',
        mappedCategory: t.category,
        isInterUnitElimination: isSubsidi,
        openingBalance: 0,
        status: 'Aktif',
      };
      accountMap.set(code, dynamicAcc);
      categoryLookup.set(key, dynamicAcc);
    }
  });

  const getCashAccount = (
    unit: UnitType,
    method: Transaction['paymentMethod'],
    explicitCashCoaCode?: string
  ): CoaAccount => {
    if (explicitCashCoaCode && accountMap.has(explicitCashCoaCode)) {
      return accountMap.get(explicitCashCoaCode)!;
    }
    const normalizedMethod = method === 'Kas' ? 'Tunai' : method;
    const found = Array.from(accountMap.values()).find(
      (a) => a.group === 'aset' && a.unit === unit && a.mappedPaymentMethod === normalizedMethod
    );
    if (found) return found;
    const uDigit = UNIT_DIGIT[unit] || '0';
    const sub = normalizedMethod === 'Transfer Bank' ? '2' : normalizedMethod === 'QRIS' ? '3' : '1';
    const fallbackCode = `1-1${uDigit}${sub}`;
    return accountMap.get(fallbackCode) || accountMap.get('1-101')!;
  };

  const getCategoryAccount = (
    unit: UnitType,
    type: 'in' | 'out',
    category: string,
    explicitCoaCode?: string
  ): CoaAccount => {
    if (explicitCoaCode && accountMap.has(explicitCoaCode)) {
      return accountMap.get(explicitCoaCode)!;
    }
    const key = `${type}|${unit}|${category.toLowerCase()}`;
    const exact = categoryLookup.get(key);
    if (exact) return exact;
    const uDigit = UNIT_DIGIT[unit] || '0';
    const fallbackCode = type === 'in' ? `4-${uDigit}09` : `5-${uDigit}09`;
    return accountMap.get(fallbackCode) || INITIAL_COA_ACCOUNTS.find((a) => a.code === fallbackCode)!;
  };

  const accounts = Array.from(accountMap.values()).sort((a, b) => a.code.localeCompare(b.code));
  return { accounts, getCashAccount, getCategoryAccount };
}

/**
 * Returns the default Cash/Bank/QRIS COA account for a given unit & payment method.
 */
export function getDefaultCashCoa(
  accounts: CoaAccount[],
  unit: UnitType,
  method: Transaction['paymentMethod']
): CoaAccount {
  const pool = accounts.length > 0 ? accounts : INITIAL_COA_ACCOUNTS;
  const normalizedMethod = method === 'Kas' ? 'Tunai' : method;
  const found = pool.find(
    (a) => a.status === 'Aktif' && a.consolidationCode === '1-100' && a.unit === unit && a.mappedPaymentMethod === normalizedMethod
  );
  if (found) return found;
  const uDigit = UNIT_DIGIT[unit] || '0';
  const sub = normalizedMethod === 'Transfer Bank' ? '2' : normalizedMethod === 'QRIS' ? '3' : '1';
  const code = `1-1${uDigit}${sub}`;
  return pool.find((a) => a.code === code) || INITIAL_COA_ACCOUNTS.find((a) => a.code === code) || INITIAL_COA_ACCOUNTS[0];
}

/**
 * Suggests the best active COA account for a transaction given its unit, type, category, and optional description.
 */
export function suggestCoaForTransaction(
  accounts: CoaAccount[],
  unit: UnitType,
  type: 'in' | 'out',
  category: string,
  description = ''
): CoaAccount {
  const pool = (accounts.length > 0 ? accounts : INITIAL_COA_ACCOUNTS).filter((a) => a.status === 'Aktif');
  const targetGroup = type === 'in' ? 'pendapatan' : 'beban';
  const unitGroupAccounts = pool.filter((a) => a.unit === unit && a.group === targetGroup);

  const catLower = category.trim().toLowerCase();
  const descLower = `${category} ${description}`.toLowerCase();

  // 1. Exact mappedCategory or name match within unit & group
  const exact = unitGroupAccounts.find(
    (a) =>
      (a.mappedCategory && a.mappedCategory.toLowerCase() === catLower) ||
      a.name.toLowerCase() === catLower
  );
  if (exact) return exact;

  // 2. Partial keyword match against mappedCategory / name within unit & group
  const keywordRules: Array<{ keywords: string[]; matchTerms: string[] }> = [
    { keywords: ['jumat', 'kotak amal'], matchTerms: ['jumat', 'kotak amal'] },
    { keywords: ['zakat', 'fitrah', 'maal', 'mal'], matchTerms: ['zakat'] },
    { keywords: ['wakaf', 'tanah'], matchTerms: ['wakaf'] },
    { keywords: ['donatur'], matchTerms: ['donatur'] },
    { keywords: ['infaq', 'infak', 'shadaqah', 'sedekah'], matchTerms: ['infaq', 'shadaqah'] },
    { keywords: ['aula', 'sewa', 'fasilitas'], matchTerms: ['aula', 'fasilitas'] },
    { keywords: ['spp', 'syahriyah'], matchTerms: ['spp', 'syahriyah'] },
    { keywords: ['daftar', 'masuk', 'gedung'], matchTerms: ['pendaftaran', 'masuk', 'gedung'] },
    { keywords: ['seragam', 'buku'], matchTerms: ['seragam', 'buku'] },
    { keywords: ['bos', 'bantuan operasional'], matchTerms: ['bos'] },
    { keywords: ['subsidi silang'], matchTerms: ['subsidi silang'] },
    { keywords: ['hibah', 'donasi yayasan'], matchTerms: ['hibah', 'donasi'] },
    { keywords: ['honor', 'gaji', 'imam', 'muadzin', 'guru', 'ustadz', 'insentif'], matchTerms: ['honor', 'imam', 'guru', 'ustadz'] },
    { keywords: ['listrik', 'pln', 'air', 'pdam', 'internet', 'gas'], matchTerms: ['listrik', 'air'] },
    { keywords: ['kebersihan', 'perawatan', 'renovasi', 'perbaikan', 'asrama'], matchTerms: ['kebersihan', 'perawatan', 'perbaikan'] },
    { keywords: ['dakwah', 'phbi', 'kajian'], matchTerms: ['dakwah', 'phbi', 'kajian'] },
    { keywords: ['yatim', 'dhuafa', 'santunan'], matchTerms: ['yatim', 'santunan'] },
    { keywords: ['konsumsi', 'beras', 'makan', 'snack'], matchTerms: ['konsumsi', 'beras', 'makan'] },
    { keywords: ['kesehatan', 'obat'], matchTerms: ['kesehatan', 'obat'] },
    { keywords: ['audit', 'legalitas'], matchTerms: ['audit', 'legalitas'] },
    { keywords: ['administrasi', 'kesekretariatan', 'atk'], matchTerms: ['administrasi', 'kesekretariatan'] },
  ];

  for (const rule of keywordRules) {
    if (rule.keywords.some((kw) => descLower.includes(kw))) {
      const matched = unitGroupAccounts.find((a) => {
        const hay = `${a.name} ${a.mappedCategory || ''}`.toLowerCase();
        return rule.matchTerms.some((term) => hay.includes(term));
      });
      if (matched) return matched;
    }
  }

  // 3. Fallback to unit's "Lain-lain" (x-x09) or first account in group
  const uDigit = UNIT_DIGIT[unit] || '0';
  const otherCode = `${type === 'in' ? '4' : '5'}-${uDigit}09`;
  return (
    unitGroupAccounts.find((a) => a.code === otherCode) ||
    unitGroupAccounts[0] ||
    pool.find((a) => a.group === targetGroup) ||
    INITIAL_COA_ACCOUNTS.find((a) => a.code === otherCode) ||
    INITIAL_COA_ACCOUNTS[0]
  );
}

export function getInterUnitReceivableCode(unit: UnitType): string {
  switch (unit) {
    case 'masjid':
      return '1-215';
    case 'tk':
      return '1-225';
    case 'pesantren':
      return '1-235';
    case 'yayasan':
    default:
      return '1-201';
  }
}

export function getInterUnitPayableCode(unit: UnitType): string {
  switch (unit) {
    case 'masjid':
      return '2-115';
    case 'tk':
      return '2-125';
    case 'pesantren':
      return '2-135';
    case 'yayasan':
    default:
      return '2-102';
  }
}

