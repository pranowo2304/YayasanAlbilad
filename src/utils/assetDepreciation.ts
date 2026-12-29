import { FixedAsset } from '../types';

export interface YearlyDepreciationRow {
  yearIndex: number;
  calendarYear: number;
  openingBookValue: number;
  depreciationExpense: number;
  accumulatedDepreciation: number;
  endingBookValue: number;
}

export interface AssetValuation {
  acquisitionCost: number;
  salvageValue: number;
  depreciableBase: number;
  elapsedMonths: number;
  totalUsefulMonths: number;
  remainingMonths: number;
  monthlyDepreciation: number;
  annualDepreciation: number;
  accumulatedDepreciation: number;
  currentBookValue: number;
  depreciatedPct: number;
  statusLabel: 'Tidak Disusutkan' | 'Tersusut Penuh' | 'Aktif Menyusut' | 'Dihapusbukukan';
  schedule: YearlyDepreciationRow[];
}

function parseIsoDate(dateStr: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date();
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/**
 * Counts complete + fractional months elapsed between acquisitionDate and asOfDate.
 * Standard Indonesian accounting convention: counts full months elapsed (and partial month if day >= acqDay).
 */
export function calculateElapsedMonths(acquisitionDate: string, asOfDate: string): number {
  const start = parseIsoDate(acquisitionDate);
  const end = parseIsoDate(asOfDate);
  if (end.getTime() <= start.getTime()) return 0;

  let months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  if (end.getDate() < start.getDate()) {
    months -= 1;
  }
  return Math.max(0, months);
}

export function calculateAssetValuation(asset: FixedAsset, asOfDate: string): AssetValuation {
  const acquisitionCost = Math.max(0, Number(asset.acquisitionCost) || 0);
  const salvageValue = Math.min(acquisitionCost, Math.max(0, Number(asset.salvageValue) || 0));
  const usefulLifeYears = Math.max(0, Number(asset.usefulLifeYears) || 0);
  const depreciableBase = Math.max(0, acquisitionCost - salvageValue);
  const totalUsefulMonths = Math.round(usefulLifeYears * 12);
  const elapsedMonths = calculateElapsedMonths(asset.acquisitionDate, asOfDate);
  const remainingMonths = Math.max(0, totalUsefulMonths - elapsedMonths);
  const acqYear = parseIsoDate(asset.acquisitionDate).getFullYear();

  if (asset.condition === 'Dihapusbukukan') {
    return {
      acquisitionCost,
      salvageValue,
      depreciableBase,
      elapsedMonths,
      totalUsefulMonths,
      remainingMonths: 0,
      monthlyDepreciation: 0,
      annualDepreciation: 0,
      accumulatedDepreciation: acquisitionCost,
      currentBookValue: 0,
      depreciatedPct: 100,
      statusLabel: 'Dihapusbukukan',
      schedule: [],
    };
  }

  if (asset.depreciationMethod === 'none' || usefulLifeYears <= 0 || depreciableBase <= 0) {
    return {
      acquisitionCost,
      salvageValue,
      depreciableBase,
      elapsedMonths,
      totalUsefulMonths: 0,
      remainingMonths: 0,
      monthlyDepreciation: 0,
      annualDepreciation: 0,
      accumulatedDepreciation: 0,
      currentBookValue: acquisitionCost,
      depreciatedPct: 0,
      statusLabel: 'Tidak Disusutkan',
      schedule: [],
    };
  }

  const schedule: YearlyDepreciationRow[] = [];

  if (asset.depreciationMethod === 'straight_line') {
    const annualDepreciation = depreciableBase / usefulLifeYears;
    const monthlyDepreciation = annualDepreciation / 12;
    const effectiveMonths = Math.min(elapsedMonths, totalUsefulMonths);
    const accumulatedDepreciation = Math.min(depreciableBase, monthlyDepreciation * effectiveMonths);
    const currentBookValue = Math.max(salvageValue, acquisitionCost - accumulatedDepreciation);

    let runningAcc = 0;
    const fullYears = Math.ceil(usefulLifeYears);
    for (let y = 1; y <= fullYears; y++) {
      const opening = Math.max(salvageValue, acquisitionCost - runningAcc);
      const expense = Math.min(annualDepreciation, Math.max(0, opening - salvageValue));
      runningAcc += expense;
      const ending = Math.max(salvageValue, acquisitionCost - runningAcc);
      schedule.push({
        yearIndex: y,
        calendarYear: acqYear + y - 1,
        openingBookValue: opening,
        depreciationExpense: expense,
        accumulatedDepreciation: runningAcc,
        endingBookValue: ending,
      });
    }

    const depreciatedPct = depreciableBase > 0 ? (accumulatedDepreciation / depreciableBase) * 100 : 0;
    const isFullyDepreciated = remainingMonths === 0 || currentBookValue <= salvageValue + 1;

    return {
      acquisitionCost,
      salvageValue,
      depreciableBase,
      elapsedMonths,
      totalUsefulMonths,
      remainingMonths,
      monthlyDepreciation: isFullyDepreciated ? 0 : monthlyDepreciation,
      annualDepreciation: isFullyDepreciated ? 0 : annualDepreciation,
      accumulatedDepreciation,
      currentBookValue,
      depreciatedPct,
      statusLabel: isFullyDepreciated ? 'Tersusut Penuh' : 'Aktif Menyusut',
      schedule,
    };
  }

  // Double Declining Balance (Saldo Menurun Ganda)
  const rate = Math.min(1, 2 / usefulLifeYears);
  const fullYears = Math.ceil(usefulLifeYears);
  let opening = acquisitionCost;
  let runningAcc = 0;

  for (let y = 1; y <= fullYears; y++) {
    let expense: number;
    if (y === fullYears) {
      // Final year depreciates remaining balance down to salvageValue
      expense = Math.max(0, opening - salvageValue);
    } else {
      const rawExpense = opening * rate;
      expense = Math.min(rawExpense, Math.max(0, opening - salvageValue));
    }
    runningAcc += expense;
    const ending = Math.max(salvageValue, opening - expense);
    schedule.push({
      yearIndex: y,
      calendarYear: acqYear + y - 1,
      openingBookValue: opening,
      depreciationExpense: expense,
      accumulatedDepreciation: runningAcc,
      endingBookValue: ending,
    });
    opening = ending;
  }

  // Interpolate exact accumulated depreciation at elapsedMonths
  const effectiveMonths = Math.min(elapsedMonths, totalUsefulMonths);
  const completedFullYears = Math.floor(effectiveMonths / 12);
  const partialYearMonths = effectiveMonths % 12;

  let accumulatedAtDate = 0;
  for (let i = 0; i < Math.min(completedFullYears, schedule.length); i++) {
    accumulatedAtDate += schedule[i].depreciationExpense;
  }
  if (partialYearMonths > 0 && completedFullYears < schedule.length) {
    accumulatedAtDate += (schedule[completedFullYears].depreciationExpense / 12) * partialYearMonths;
  }

  accumulatedAtDate = Math.min(depreciableBase, accumulatedAtDate);
  const currentBookValue = Math.max(salvageValue, acquisitionCost - accumulatedAtDate);
  const currentYearRow = schedule[Math.min(completedFullYears, schedule.length - 1)];
  const isFullyDepreciated = remainingMonths === 0 || currentBookValue <= salvageValue + 1;
  const currentAnnualDep = isFullyDepreciated ? 0 : currentYearRow?.depreciationExpense || 0;
  const currentMonthlyDep = currentAnnualDep / 12;
  const depreciatedPct = depreciableBase > 0 ? (accumulatedAtDate / depreciableBase) * 100 : 0;

  return {
    acquisitionCost,
    salvageValue,
    depreciableBase,
    elapsedMonths,
    totalUsefulMonths,
    remainingMonths,
    monthlyDepreciation: currentMonthlyDep,
    annualDepreciation: currentAnnualDep,
    accumulatedDepreciation: accumulatedAtDate,
    currentBookValue,
    depreciatedPct,
    statusLabel: isFullyDepreciated ? 'Tersusut Penuh' : 'Aktif Menyusut',
    schedule,
  };
}
