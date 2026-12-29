import { UnitInfo, Transaction, Budget, Donor, DonationEvent, AppNotification, ZiswafRecord, FoundationOfficial, FoundationDivision, SystemUser, FoundationSettings, BankAccount, Branch, FixedAsset } from '../types';

export const UNITS_DATA: UnitInfo[] = [
  {
    id: 'masjid',
    name: 'Masjid Al Bilad',
    shortName: 'Masjid',
    description: 'Pusat dakwah, kegiatan ibadah jamaah, kotak amal Jumat, dan santunan sosial.',
    leader: 'Ust. H. Ahmad Fauzi, Lc.',
    iconName: 'Building2',
    color: 'emerald',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200'
  },
  {
    id: 'tk',
    name: 'TK Islam Al Bilad',
    shortName: 'TK Islam',
    description: 'Pendidikan anak usia dini berbasis Al-Quran, karakter Islami, dan bermain edukatif.',
    leader: 'Ibu Siti Aminah, S.Pd.',
    iconName: 'GraduationCap',
    color: 'amber',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200'
  },
  {
    id: 'pesantren',
    name: 'Pesantren Islam Al Bilad',
    shortName: 'Pesantren',
    description: 'Pesantren tahfidz dan kitabi santri mukim, pembinaan kader ulama muda.',
    leader: 'K.H. M. Zulfikar Al-Hafizh',
    iconName: 'BookOpen',
    color: 'indigo',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200'
  },
  {
    id: 'yayasan',
    name: 'Yayasan Pusat Al Bilad',
    shortName: 'Yayasan Pusat',
    description: 'Pengelolaan manajerial umum, wakaf strategis, dan dana lintas unit yayasan.',
    leader: 'Dr. Ir. H. M. Ridwan, M.M.',
    iconName: 'ShieldCheck',
    color: 'teal',
    badgeColor: 'bg-teal-100 text-teal-800 border-teal-200'
  }
];

export const INITIAL_FOUNDATION_SETTINGS: FoundationSettings = {
  name: 'Yayasan Masjid Al Bilad',
  tagline: 'Pusat Peradaban, Pendidikan Islam, dan Pemberdayaan Ummat yang Amanah & Transparan',
  address: 'Jl. Raya Al Bilad No. 45, Komplek Islamic Center, Jakarta Selatan',
  phone: '021-78901234',
  email: 'sekretariat@albilad.or.id',
  website: 'www.albilad.or.id',
  establishedYear: '2010',
  vision: 'Terwujudnya lembaga Islam terpadu yang mandiri, unggul dalam pembentukan generasi Qurani, serta transparan dalam tata kelola keuangan umat.'
};

export const INITIAL_OFFICIALS: FoundationOfficial[] = [
  { id: 'OFF-01', position: 'Ketua Pembina Yayasan', name: 'Dr. H. M. Ihsan Al-Makky, M.A.', phone: '081122334455', unit: 'yayasan' },
  { id: 'OFF-02', position: 'Ketua Yayasan Pusat', name: 'Dr. Ir. H. M. Ridwan, M.M.', phone: '081234567890', unit: 'yayasan' },
  { id: 'OFF-03', position: 'Bendahara Umum Yayasan', name: 'Hj. Fatimah Zahra, S.E.', phone: '087811223344', unit: 'yayasan' },
  { id: 'OFF-04', position: 'Ketua / Pengurus Masjid', name: 'Ust. H. Ahmad Fauzi, Lc.', phone: '081399887766', unit: 'masjid' },
  { id: 'OFF-05', position: 'Kepala Sekolah TK Islam', name: 'Ibu Siti Aminah, S.Pd.', phone: '085644332211', unit: 'tk' },
  { id: 'OFF-06', position: 'Pimpinan Pesantren Islam', name: 'K.H. M. Zulfikar Al-Hafizh', phone: '081988776655', unit: 'pesantren' }
];

export const INITIAL_DIVISIONS: FoundationDivision[] = [
  { id: 'DIV-01', unit: 'masjid', code: 'MSJ-DKW', name: 'Divisi Dakwah & Peribadatan', head: 'Ust. H. Abdullah Syahid, Lc.', description: 'Mengelola jadwal imam rawatib, khatib Jumat, kajian rutin, dan phbi.' },
  { id: 'DIV-02', unit: 'masjid', code: 'MSJ-SOS', name: 'Divisi Sosial, ZISWAF & Santunan', head: 'H. Lukman Hakim', description: 'Pengumpulan kotak amal, penyaluran zakat, infaq, shadaqah, dan santunan yatim.' },
  { id: 'DIV-03', unit: 'masjid', code: 'MSJ-SAR', name: 'Divisi Sarana, Kebersihan & Pemeliharaan', head: 'Bapak Suryanto', description: 'Perawatan gedung masjid, sound system, kebersihan karpet, dan kelistrikan.' },
  { id: 'DIV-04', unit: 'tk', code: 'TK-KUR', name: 'Divisi Kurikulum & Tahfidz TK', head: 'Ibu Nur Aisyah, S.Pd.I.', description: 'Pengembangan kurikulum PAUD Islami, metode tilawati, dan kegiatan manasik.' },
  { id: 'DIV-05', unit: 'pesantren', code: 'PST-TAH', name: 'Divisi Tahfidz & Kitab Kuning', head: 'Ust. Muhammad Zaid, S.Th.I.', description: 'Pembinaan hafalan Al-Quran santri mukim dan pengajaran kitab-kitab turats.' },
  { id: 'DIV-06', unit: 'pesantren', code: 'PST-LOG', name: 'Divisi Logistik & Dapur Santri', head: 'Ibu Hj. Mariam', description: 'Pengelolaan dapur umum, logistik beras, dan kesehatan santri mukim.' }
];

export const INITIAL_USERS: SystemUser[] = [
  { id: 'USR-01', name: 'Dr. Ir. H. M. Ridwan, M.M.', email: 'ridwan@albilad.or.id', role: 'Super Admin', unit: 'yayasan', status: 'Aktif' },
  { id: 'USR-02', name: 'Hj. Fatimah Zahra, S.E.', email: 'fatimah@albilad.or.id', role: 'Super Admin', unit: 'yayasan', status: 'Aktif' },
  { id: 'USR-03', name: 'Ust. H. Ahmad Fauzi, Lc.', email: 'ahmad.fauzi@albilad.or.id', role: 'Bendahara Masjid', unit: 'masjid', status: 'Aktif' },
  { id: 'USR-04', name: 'Siti Nuraini, S.Pd.', email: 'tk@albilad.or.id', role: 'Bendahara TK', unit: 'tk', status: 'Aktif' },
  { id: 'USR-05', name: 'Muhammad Ihsan, S.Ak.', email: 'pesantren@albilad.or.id', role: 'Bendahara Pesantren', unit: 'pesantren', status: 'Aktif' }
];

export const INITIAL_DONATION_EVENTS: DonationEvent[] = [];
export const INITIAL_TRANSACTIONS: Transaction[] = [];
export const INITIAL_BUDGETS: Budget[] = [];
export const INITIAL_DONORS: Donor[] = [];
export const INITIAL_NOTIFICATIONS: AppNotification[] = [];
export const INITIAL_ZISWAF: ZiswafRecord[] = [];
export const INITIAL_ASSETS: FixedAsset[] = [];

export const INITIAL_BANK_ACCOUNTS: BankAccount[] = [
  { id: 'BA-01', unit: 'masjid', bankName: 'Bank Syariah Indonesia (BSI)', accountNumber: '7123456789', accountHolder: 'Masjid Al Bilad' },
  { id: 'BA-02', unit: 'tk', bankName: 'Bank Muamalat', accountNumber: '3123456789', accountHolder: 'TK Islam Al Bilad' },
  { id: 'BA-03', unit: 'pesantren', bankName: 'Bank Syariah Indonesia (BSI)', accountNumber: '7987654321', accountHolder: 'Pesantren Islam Al Bilad' },
  { id: 'BA-04', unit: 'yayasan', bankName: 'Bank Mandiri Syariah', accountNumber: '7001234567', accountHolder: 'Yayasan Pusat Al Bilad' }
];

export const INITIAL_BRANCHES: Branch[] = [
  { id: 'BR-01', name: 'Yayasan Al Bilad Pusat', city: 'Jakarta Selatan', address: 'Jl. Raya Al Bilad No. 45', manager: 'Dr. Ir. H. M. Ridwan, M.M.', status: 'Pusat' },
  { id: 'BR-02', name: 'Cabang Al Bilad Depok', city: 'Depok', address: 'Jl. Margonda Raya No. 12', manager: 'Ust. H. Ibrahim, Lc.', status: 'Cabang Utama' },
  { id: 'BR-03', name: 'Cabang Al Bilad Bogor', city: 'Bogor', address: 'Jl. Pajajaran No. 88', manager: 'Bapak H. Yusuf Kalla', status: 'Cabang Pembantu' }
];

export const INCOME_CATEGORIES = {
  masjid: ['Kotak Amal Jumat', 'Infaq Shadaqah Harian', 'Donatur Tetap Masjid', 'Wakaf Tunai', 'Zakat Maal / Fitrah', 'Persewaan Aula / Fasilitas', 'Lain-lain Masjid'],
  tk: ['SPP Bulanan Siswa TK', 'Uang Pendaftaran / Masuk', 'Seragam & Buku Pelajaran', 'Donasi Orang Tua / Komite', 'Bantuan Operasional Sekolah (BOS)', 'Lain-lain TK'],
  pesantren: ['SPP / Syahriyah Santri Mukim', 'Uang Masuk / Gedung Pesantren', 'Infaq Makan Santri', 'Donatur Pesantren & Dermawan', 'Hasil Usaha Pondok (Pertanian/Kantin)', 'Lain-lain Pesantren'],
  yayasan: ['Hibah / Donasi Yayasan Pusat', 'Hasil Pengembangan Aset Wakaf', 'Subsidi Silang Unit', 'Lain-lain Yayasan']
};

export const EXPENSE_CATEGORIES = {
  masjid: ['Honor Imam & Muadzin', 'Operasional Listrik & Air', 'Kebersihan & Perawatan Gedung', 'Kegiatan Dakwah & PHBI', 'Santunan Anak Yatim & Dhuafa', 'Konsumsi Tamu & Kajian', 'Lain-lain Masjid'],
  tk: ['Honorarium Guru & Staf TK', 'Alat Peraga & Buku Edukasi', 'Listrik, Air & Internet TK', 'Perawatan Gedung & Kelas', 'Kegiatan Ekstrakurikuler / Manasik', 'Lain-lain TK'],
  pesantren: ['Honorarium Ustadz & Pengasuh', 'Konsumsi & Beras Santri', 'Listrik, Air & Gas Pesantren', 'Kesehatan & Obat-obatan Santri', 'Perbaikan Asrama & Kitab', 'Lain-lain Pesantren'],
  yayasan: ['Administrasi & Kesekretariatan', 'Audit & Legalitas Yayasan', 'Pengembangan Sarana Terpadu', 'Lain-lain Yayasan']
};
