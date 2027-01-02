export type UnitType = 'masjid' | 'tk' | 'pesantren' | 'yayasan';

export type TransactionType = 'in' | 'out';

export type UserRole = 'Super Admin' | 'Bendahara Masjid' | 'Bendahara TK' | 'Bendahara Pesantren';

export interface Transaction {
  id: string;
  unit: UnitType;
  type: TransactionType;
  date: string; // YYYY-MM-DD
  amount: number;
  category: string;
  description: string;
  donorOrRecipient: string;
  paymentMethod: 'Tunai' | 'Transfer Bank' | 'QRIS' | 'Kas';
  receiptNumber?: string;
  eventId?: string;
  coaCode?: string;
  cashCoaCode?: string;
}

export interface Budget {
  id: string;
  unit: UnitType;
  category: string;
  allocated: number;
  period: string; // YYYY-MM
}

export interface Donor {
  id: string;
  name: string;
  phone: string;
  unit: UnitType;
  totalDonated: number;
  lastDonationDate: string;
}

export interface DonationEvent {
  id: string;
  title: string;
  unit: UnitType;
  targetAmount: number;
  collectedAmount: number;
  startDate: string;
  endDate: string;
  status: 'Aktif' | 'Selesai' | 'Akan Datang';
  description: string;
  flyerUrl?: string;
}

export interface UnitInfo {
  id: UnitType;
  name: string;
  shortName: string;
  description: string;
  leader: string;
  iconName: string;
  color: string;
  badgeColor: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
  type: 'budget' | 'transaction' | 'system';
}

export interface ZiswafRecord {
  id: string;
  type: 'Zakat' | 'Infaq' | 'Shadaqah' | 'Wakaf';
  unit: UnitType;
  donorName: string;
  amount: number;
  date: string;
  beneficiaryOrPurpose: string;
  status: 'Diterima' | 'Disalurkan';
}

export interface FoundationOfficial {
  id: string;
  position: string;
  name: string;
  phone: string;
  unit: string;
}

export interface FoundationDivision {
  id: string;
  unit: UnitType;
  code: string;
  name: string;
  head: string;
  description: string;
}

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  unit: UnitType | 'all';
  status: 'Aktif' | 'Nonaktif';
  authUid?: string;
}

export interface UserAccess {
  id: string; // normalized email key
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  unit: UnitType | 'all';
  status: 'Aktif' | 'Nonaktif';
  authUid?: string;
}

export interface FoundationSettings {
  id?: string;
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  establishedYear: string;
  vision: string;
  logoUrl?: string;
}

export interface BankAccount {
  id: string;
  unit: UnitType;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  qrCodeUrl?: string;
}

export interface Branch {
  id: string;
  name: string;
  city: string;
  address: string;
  manager: string;
  status: 'Pusat' | 'Cabang Utama' | 'Cabang Pembantu';
}

export type CoaCategoryGroup = 'aset' | 'liabilitas' | 'aset_neto' | 'pendapatan' | 'beban';

export type CoaNormalBalance = 'debit' | 'kredit';

export interface CoaAccount {
  id: string;
  code: string;
  name: string;
  group: CoaCategoryGroup;
  normalBalance: CoaNormalBalance;
  unit: UnitType;
  consolidationCode: string;
  consolidationName: string;
  mappedCategory?: string;
  mappedPaymentMethod?: 'Tunai' | 'Transfer Bank' | 'QRIS' | 'Kas';
  isInterUnitElimination?: boolean;
  openingBalance: number;
  status: 'Aktif' | 'Nonaktif';
}

export type AssetCategory =
  | 'Tanah & Wakaf'
  | 'Bangunan & Gedung'
  | 'Kendaraan'
  | 'Peralatan & Mesin'
  | 'Elektronik & IT'
  | 'Furnitur & Inventaris';

export type DepreciationMethod = 'straight_line' | 'declining_balance' | 'none';

export type AssetCondition = 'Baik' | 'Perlu Perbaikan' | 'Rusak Berat' | 'Dihapusbukukan';

export interface FixedAsset {
  id: string;
  assetCode: string;
  name: string;
  category: AssetCategory;
  unit: UnitType;
  acquisitionDate: string; // YYYY-MM-DD
  acquisitionCost: number;
  salvageValue: number;
  usefulLifeYears: number;
  depreciationMethod: DepreciationMethod;
  condition: AssetCondition;
  location: string;
  custodian: string;
  coaCode?: string;
  notes?: string;
}

export type AdjustmentCategory =
  | 'Koreksi Kas'
  | 'Selisih Opname'
  | 'Depresiasi Aset'
  | 'Akrual / Beban'
  | 'Reklasifikasi Akun'
  | 'Penyesuaian Lainnya';

export interface AdjustmentLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  memo?: string;
}

export interface JournalAdjustment {
  id: string;
  journalNumber: string;
  date: string; // YYYY-MM-DD
  period: string; // YYYY-MM
  unit: UnitType;
  category: AdjustmentCategory;
  description: string;
  reference?: string;
  status: 'Posted' | 'Draft';
  lines: AdjustmentLine[];
  totalAmount: number;
  createdBy?: string;
}

export type InterUnitLoanStatus = 'Aktif' | 'Cicilan' | 'Lunas';

export interface InterUnitLoanRepayment {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  paymentMethod: 'Tunai' | 'Transfer Bank' | 'QRIS' | 'Kas';
  lenderCashCoaCode: string;
  borrowerCashCoaCode: string;
  reference?: string;
  notes?: string;
  recordedBy?: string;
}

export interface InterUnitLoan {
  id: string;
  loanNumber: string;
  date: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD
  lenderUnit: UnitType;
  borrowerUnit: UnitType;
  lenderCashCoaCode: string;
  borrowerCashCoaCode: string;
  paymentMethod: 'Tunai' | 'Transfer Bank' | 'QRIS' | 'Kas';
  principalAmount: number;
  repaidAmount: number;
  status: InterUnitLoanStatus;
  purpose: string;
  reference?: string;
  notes?: string;
  repayments: InterUnitLoanRepayment[];
  createdBy?: string;
}

export interface ClosedPeriod {
  id: string; // e.g., PERIOD-2026-12
  period: string; // YYYY-MM
  closedAt: string; // YYYY-MM-DD
  closedBy: string;
  notes?: string;
}

