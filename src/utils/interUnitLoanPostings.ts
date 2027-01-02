import { CoaAccount, InterUnitLoan, UnitInfo, UnitType } from '../types';
import { getInterUnitPayableCode, getInterUnitReceivableCode } from '../data/coaData';
import { UNITS_DATA } from '../data/seedData';

export interface InterUnitLoanPostingLeg {
  id: string;
  loanId: string;
  isRepayment: boolean;
  unit: UnitType;
  date: string;
  ref: string;
  accountCode: string;
  accountName: string;
  contraAccountCode: string;
  contraAccountName: string;
  description: string;
  debit: number;
  credit: number;
}

/**
 * Converts inter-unit loans (disbursements + repayments) into balanced double-entry journal legs
 * across both the lender unit (Piutang Antar-Unit <-> Kas/Bank) and borrower unit (Kas/Bank <-> Utang Antar-Unit).
 * Both Piutang Antar-Unit (1-2x5 / 1-201) and Utang Antar-Unit (2-1x5 / 2-102) carry `isInterUnitElimination: true`
 * so Yayasan Consolidation automatically eliminates them to Rp 0.
 */
export function generateInterUnitLoanPostings(
  loans: InterUnitLoan[],
  coaByCode: Map<string, CoaAccount>,
  units: UnitInfo[] = UNITS_DATA
): InterUnitLoanPostingLeg[] {
  const legs: InterUnitLoanPostingLeg[] = [];
  const getUnitShort = (u: UnitType) => units.find((item) => item.id === u)?.shortName || u;
  const getAccName = (code: string, fallback: string) => coaByCode.get(code)?.name || fallback;

  loans.forEach((loan) => {
    const lenderName = getUnitShort(loan.lenderUnit);
    const borrowerName = getUnitShort(loan.borrowerUnit);

    const receivableCode = getInterUnitReceivableCode(loan.lenderUnit);
    const receivableName = getAccName(receivableCode, `Piutang Antar-Unit ${lenderName}`);

    const payableCode = getInterUnitPayableCode(loan.borrowerUnit);
    const payableName = getAccName(payableCode, `Utang Antar-Unit ${borrowerName}`);

    const lenderCashName = getAccName(loan.lenderCashCoaCode, `Kas/Bank ${lenderName}`);
    const borrowerCashName = getAccName(loan.borrowerCashCoaCode, `Kas/Bank ${borrowerName}`);

    const principal = Number(loan.principalAmount) || 0;
    if (principal > 0) {
      // 1. Lender Unit Disbursement: Debit Piutang Antar-Unit / Kredit Kas/Bank Pemberi
      const lenderDesc = `[PINJAMAN] Pinjaman ke ${borrowerName}: ${loan.purpose}`;
      legs.push({
        id: `${loan.id}-DISB-LD`,
        loanId: loan.id,
        isRepayment: false,
        unit: loan.lenderUnit,
        date: loan.date,
        ref: loan.loanNumber,
        accountCode: receivableCode,
        accountName: receivableName,
        contraAccountCode: loan.lenderCashCoaCode,
        contraAccountName: lenderCashName,
        description: lenderDesc,
        debit: principal,
        credit: 0,
      });
      legs.push({
        id: `${loan.id}-DISB-LK`,
        loanId: loan.id,
        isRepayment: false,
        unit: loan.lenderUnit,
        date: loan.date,
        ref: loan.loanNumber,
        accountCode: loan.lenderCashCoaCode,
        accountName: lenderCashName,
        contraAccountCode: receivableCode,
        contraAccountName: receivableName,
        description: lenderDesc,
        debit: 0,
        credit: principal,
      });

      // 2. Borrower Unit Receipt: Debit Kas/Bank Peminjam / Kredit Utang Antar-Unit
      const borrowerDesc = `[PINJAMAN] Pinjaman dari ${lenderName}: ${loan.purpose}`;
      legs.push({
        id: `${loan.id}-DISB-BD`,
        loanId: loan.id,
        isRepayment: false,
        unit: loan.borrowerUnit,
        date: loan.date,
        ref: loan.loanNumber,
        accountCode: loan.borrowerCashCoaCode,
        accountName: borrowerCashName,
        contraAccountCode: payableCode,
        contraAccountName: payableName,
        description: borrowerDesc,
        debit: principal,
        credit: 0,
      });
      legs.push({
        id: `${loan.id}-DISB-BK`,
        loanId: loan.id,
        isRepayment: false,
        unit: loan.borrowerUnit,
        date: loan.date,
        ref: loan.loanNumber,
        accountCode: payableCode,
        accountName: payableName,
        contraAccountCode: loan.borrowerCashCoaCode,
        contraAccountName: borrowerCashName,
        description: borrowerDesc,
        debit: 0,
        credit: principal,
      });
    }

    // 3. Repayments (Partial / Full)
    (loan.repayments || []).forEach((rep, idx) => {
      const amount = Number(rep.amount) || 0;
      if (amount <= 0) return;

      const repRef = rep.reference?.trim() || `${loan.loanNumber}-P${idx + 1}`;
      const repLenderCashCode = rep.lenderCashCoaCode || loan.lenderCashCoaCode;
      const repBorrowerCashCode = rep.borrowerCashCoaCode || loan.borrowerCashCoaCode;
      const repLenderCashName = getAccName(repLenderCashCode, lenderCashName);
      const repBorrowerCashName = getAccName(repBorrowerCashCode, borrowerCashName);
      const noteSuffix = rep.notes ? ` (${rep.notes})` : '';

      // Borrower side: Debit Utang Antar-Unit / Kredit Kas/Bank Peminjam
      const borrowerRepDesc = `[PELUNASAN] Pengembalian pinjaman ke ${lenderName} (${loan.loanNumber})${noteSuffix}`;
      legs.push({
        id: `${loan.id}-REP-${rep.id}-BD`,
        loanId: loan.id,
        isRepayment: true,
        unit: loan.borrowerUnit,
        date: rep.date,
        ref: repRef,
        accountCode: payableCode,
        accountName: payableName,
        contraAccountCode: repBorrowerCashCode,
        contraAccountName: repBorrowerCashName,
        description: borrowerRepDesc,
        debit: amount,
        credit: 0,
      });
      legs.push({
        id: `${loan.id}-REP-${rep.id}-BK`,
        loanId: loan.id,
        isRepayment: true,
        unit: loan.borrowerUnit,
        date: rep.date,
        ref: repRef,
        accountCode: repBorrowerCashCode,
        accountName: repBorrowerCashName,
        contraAccountCode: payableCode,
        contraAccountName: payableName,
        description: borrowerRepDesc,
        debit: 0,
        credit: amount,
      });

      // Lender side: Debit Kas/Bank Pemberi / Kredit Piutang Antar-Unit
      const lenderRepDesc = `[PELUNASAN] Penerimaan kembali pinjaman dari ${borrowerName} (${loan.loanNumber})${noteSuffix}`;
      legs.push({
        id: `${loan.id}-REP-${rep.id}-LD`,
        loanId: loan.id,
        isRepayment: true,
        unit: loan.lenderUnit,
        date: rep.date,
        ref: repRef,
        accountCode: repLenderCashCode,
        accountName: repLenderCashName,
        contraAccountCode: receivableCode,
        contraAccountName: receivableName,
        description: lenderRepDesc,
        debit: amount,
        credit: 0,
      });
      legs.push({
        id: `${loan.id}-REP-${rep.id}-LK`,
        loanId: loan.id,
        isRepayment: true,
        unit: loan.lenderUnit,
        date: rep.date,
        ref: repRef,
        accountCode: receivableCode,
        accountName: receivableName,
        contraAccountCode: repLenderCashCode,
        contraAccountName: repLenderCashName,
        description: lenderRepDesc,
        debit: 0,
        credit: amount,
      });
    });
  });

  return legs;
}
