import Decimal from 'decimal.js';
import { roundHalfUpPence } from '@/lib/formatting/money';
import type { TaxYearConfig } from '@/lib/tax/types';

export type NiPayPeriod = 'annual' | 'monthly' | 'weekly';

export type EmployerNiCategory = 'A' | 'M' | 'H' | 'V';

export interface Class1EmployeeNiResult {
  period: NiPayPeriod;
  periodEarningsPence: number;
  periodNiPence: number;
  annualEquivalentNiPence: number;
  mainBandPence: number;
  upperBandPence: number;
}

export interface Class1EmployerNiResult {
  period: NiPayPeriod;
  category: EmployerNiCategory;
  periodEmployerNiBeforeAllowancePence: number;
  annualEmployerNiBeforeAllowancePence: number;
  employmentAllowanceUsedPence: number;
  annualEmployerNiDuePence: number;
}

export interface SelfEmployedNiResult {
  annualProfitPence: number;
  class4MainBandPence: number;
  class4UpperBandPence: number;
  class4NiPence: number;
  class2CreditProtected: boolean;
  class2VoluntaryAnnualPence: number;
  totalSelfEmployedNiPence: number;
}

function getPeriodMultiplier(period: NiPayPeriod): number {
  if (period === 'monthly') return 12;
  if (period === 'weekly') return 52;
  return 1;
}

export function calculateClass1EmployeeNi(
  periodEarningsPence: number,
  period: NiPayPeriod,
  config: TaxYearConfig,
): Class1EmployeeNiResult {
  const safeEarnings = Math.max(0, Math.round(periodEarningsPence));
  const ni = config.employeeNi;

  const pt =
    period === 'monthly'
      ? ni.primaryThresholdMonthlyPence
      : period === 'weekly'
        ? ni.primaryThresholdWeeklyPence
        : ni.primaryThresholdAnnualPence;

  const uel =
    period === 'monthly'
      ? ni.upperEarningsLimitMonthlyPence
      : period === 'weekly'
        ? ni.upperEarningsLimitWeeklyPence
        : ni.upperEarningsLimitAnnualPence;

  const mainBandPence = Math.max(0, Math.min(safeEarnings, uel) - pt);
  const upperBandPence = Math.max(0, safeEarnings - uel);

  const mainNi = roundHalfUpPence(new Decimal(mainBandPence).mul(ni.mainRate));
  const upperNi = roundHalfUpPence(new Decimal(upperBandPence).mul(ni.upperRate));
  const periodNiPence = mainNi + upperNi;

  return {
    period,
    periodEarningsPence: safeEarnings,
    periodNiPence,
    annualEquivalentNiPence: periodNiPence * getPeriodMultiplier(period),
    mainBandPence,
    upperBandPence,
  };
}

export function calculateClass1EmployerNi(
  periodEarningsPence: number,
  period: NiPayPeriod,
  category: EmployerNiCategory,
  applyEmploymentAllowance: boolean,
  config: TaxYearConfig,
): Class1EmployerNiResult {
  const safeEarnings = Math.max(0, Math.round(periodEarningsPence));
  const empNi = config.employerNi;
  const multiplier = getPeriodMultiplier(period);

  const st =
    period === 'monthly'
      ? empNi.secondaryThresholdMonthlyPence
      : period === 'weekly'
        ? empNi.secondaryThresholdWeeklyPence
        : empNi.secondaryThresholdAnnualPence;

  const ust =
    period === 'monthly'
      ? config.employeeNi.upperEarningsLimitMonthlyPence
      : period === 'weekly'
        ? config.employeeNi.upperEarningsLimitWeeklyPence
        : empNi.under21UpperSecondaryThresholdAnnualPence;

  const effectiveThreshold = category === 'A' ? st : ust;
  const chargeableSlice = Math.max(0, safeEarnings - effectiveThreshold);
  const periodNi = roundHalfUpPence(new Decimal(chargeableSlice).mul(empNi.rate));
  const annualBeforeAllowance = periodNi * multiplier;

  const allowanceUsed = applyEmploymentAllowance
    ? Math.min(annualBeforeAllowance, empNi.employmentAllowanceAnnualPence)
    : 0;

  return {
    period,
    category,
    periodEmployerNiBeforeAllowancePence: periodNi,
    annualEmployerNiBeforeAllowancePence: annualBeforeAllowance,
    employmentAllowanceUsedPence: allowanceUsed,
    annualEmployerNiDuePence: Math.max(0, annualBeforeAllowance - allowanceUsed),
  };
}

export function calculateSelfEmployedNi(
  annualProfitPence: number,
  includeVoluntaryClass2IfBelowThreshold: boolean,
  config: TaxYearConfig,
): SelfEmployedNiResult {
  const safeProfit = Math.max(0, Math.round(annualProfitPence));
  const se = config.selfEmployedNi;

  const class4MainBandPence = Math.max(
    0,
    Math.min(safeProfit, se.class4UpperProfitsLimitPence) - se.class4LowerProfitsLimitPence,
  );
  const class4UpperBandPence = Math.max(0, safeProfit - se.class4UpperProfitsLimitPence);

  const class4Main = roundHalfUpPence(new Decimal(class4MainBandPence).mul(se.class4MainRate));
  const class4Upper = roundHalfUpPence(
    new Decimal(class4UpperBandPence).mul(se.class4UpperRate),
  );
  const class4NiPence = class4Main + class4Upper;

  const class2CreditProtected = safeProfit >= se.class2SmallProfitsThresholdPence;
  const class2VoluntaryAnnualPence =
    !class2CreditProtected && includeVoluntaryClass2IfBelowThreshold
      ? se.class2WeeklyRatePence * 52
      : 0;

  return {
    annualProfitPence: safeProfit,
    class4MainBandPence,
    class4UpperBandPence,
    class4NiPence,
    class2CreditProtected,
    class2VoluntaryAnnualPence,
    totalSelfEmployedNiPence: class4NiPence + class2VoluntaryAnnualPence,
  };
}
