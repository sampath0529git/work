import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import { roundHalfUpPence } from '@/lib/formatting/money';
import { calculateEmployeePayroll } from './payrollEngine';

export interface HourlyWageInput {
  hourlyRatePence: number;
  hoursPerDay: number;
  daysPerWeek: number;
  weeksPerYear: number;
  taxYearId?: TaxYearId;
}

export interface HourlyWageResult {
  hourlyRatePence: number;
  hoursPerWeek: number;
  dailyGrossPence: number;
  weeklyGrossPence: number;
  monthlyGrossPence: number;
  annualGrossPence: number;
  belowNationalLivingWage: boolean;
  nationalLivingWagePence: number;
}

export function calculateHourlyWage(input: HourlyWageInput): HourlyWageResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const rate = Math.max(0, Math.round(input.hourlyRatePence));
  const hoursPerDay = Math.max(0, input.hoursPerDay);
  const daysPerWeek = Math.max(0, input.daysPerWeek);
  const weeksPerYear = Math.max(0, input.weeksPerYear);

  const hoursPerWeek = new Decimal(hoursPerDay).mul(daysPerWeek).toNumber();
  const dailyGrossPence = roundHalfUpPence(new Decimal(rate).mul(hoursPerDay));
  const weeklyGrossPence = roundHalfUpPence(new Decimal(rate).mul(hoursPerWeek));
  const annualGrossPence = roundHalfUpPence(new Decimal(weeklyGrossPence).mul(weeksPerYear));
  const monthlyGrossPence = roundHalfUpPence(new Decimal(annualGrossPence).div(12));

  return {
    hourlyRatePence: rate,
    hoursPerWeek,
    dailyGrossPence,
    weeklyGrossPence,
    monthlyGrossPence,
    annualGrossPence,
    belowNationalLivingWage:
      rate > 0 && rate < config.minimumWage.nationalLivingWage21PlusPence,
    nationalLivingWagePence: config.minimumWage.nationalLivingWage21PlusPence,
  };
}

export interface SalaryToHourlyInput {
  annualSalaryPence: number;
  hoursPerWeek: number;
  paidWeeksPerYear: number;
  unpaidHolidayWeeks: number;
  taxYearId?: TaxYearId;
}

export interface SalaryToHourlyResult {
  annualSalaryPence: number;
  effectiveWorkedWeeks: number;
  totalAnnualPaidHours: number;
  hourlyRatePence: number;
  dailyRateAssumingFiveDaysPence: number;
  weeklyGrossPence: number;
  monthlyGrossPence: number;
  belowNationalLivingWage: boolean;
}

export function calculateSalaryToHourly(input: SalaryToHourlyInput): SalaryToHourlyResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const salary = Math.max(0, Math.round(input.annualSalaryPence));
  const hoursPerWeek = Math.max(0.1, input.hoursPerWeek);
  const paidWeeks = Math.max(1, input.paidWeeksPerYear);
  const effectiveWorkedWeeks = Math.max(1, paidWeeks - Math.max(0, input.unpaidHolidayWeeks));

  const totalAnnualPaidHours = new Decimal(hoursPerWeek).mul(effectiveWorkedWeeks).toNumber();
  const hourlyRatePence =
    totalAnnualPaidHours > 0
      ? roundHalfUpPence(new Decimal(salary).div(totalAnnualPaidHours))
      : 0;
  const weeklyGrossPence = roundHalfUpPence(new Decimal(salary).div(effectiveWorkedWeeks));
  const monthlyGrossPence = roundHalfUpPence(new Decimal(salary).div(12));
  const dailyRateAssumingFiveDaysPence = roundHalfUpPence(new Decimal(weeklyGrossPence).div(5));

  return {
    annualSalaryPence: salary,
    effectiveWorkedWeeks,
    totalAnnualPaidHours,
    hourlyRatePence,
    dailyRateAssumingFiveDaysPence,
    weeklyGrossPence,
    monthlyGrossPence,
    belowNationalLivingWage:
      hourlyRatePence > 0 && hourlyRatePence < config.minimumWage.nationalLivingWage21PlusPence,
  };
}

export interface PartTimeSalaryInput {
  fullTimeAnnualSalaryPence: number;
  fullTimeHoursPerWeek: number;
  partTimeHoursPerWeek: number;
  region: UkTaxRegion;
  taxYearId?: TaxYearId;
}

export interface PartTimeSalaryResult {
  fteRatio: number;
  proRataAnnualGrossPence: number;
  proRataMonthlyGrossPence: number;
  proRataWeeklyGrossPence: number;
  estimatedAnnualNetPence: number;
  estimatedMonthlyNetPence: number;
  estimatedIncomeTaxPence: number;
  estimatedEmployeeNiPence: number;
}

export function calculatePartTimeSalary(input: PartTimeSalaryInput): PartTimeSalaryResult {
  const fteSalary = Math.max(0, Math.round(input.fullTimeAnnualSalaryPence));
  const ftHours = Math.max(0.1, input.fullTimeHoursPerWeek);
  const ptHours = Math.max(0, input.partTimeHoursPerWeek);

  const fteRatio = new Decimal(ptHours).div(ftHours).toNumber();
  const proRataAnnualGrossPence = roundHalfUpPence(new Decimal(fteSalary).mul(fteRatio));
  const proRataMonthlyGrossPence = roundHalfUpPence(new Decimal(proRataAnnualGrossPence).div(12));
  const proRataWeeklyGrossPence = roundHalfUpPence(new Decimal(proRataAnnualGrossPence).div(52));

  const payroll = calculateEmployeePayroll({
    taxYearId: input.taxYearId,
    annualGrossSalaryPence: proRataAnnualGrossPence,
    region: input.region,
  });

  return {
    fteRatio,
    proRataAnnualGrossPence,
    proRataMonthlyGrossPence,
    proRataWeeklyGrossPence,
    estimatedAnnualNetPence: payroll.netTakeHomeAnnualPence,
    estimatedMonthlyNetPence: payroll.monthly.netTakeHomePence,
    estimatedIncomeTaxPence: payroll.incomeTaxAnnualPence,
    estimatedEmployeeNiPence: payroll.employeeNiAnnualPence,
  };
}

export interface OvertimeInput {
  baseHourlyRatePence: number;
  regularAnnualSalaryPence?: number;
  overtimeHours: number;
  multiplier: number; // e.g. 1.5
  includeEstimatedTaxImpact: boolean;
  region: UkTaxRegion;
  taxYearId?: TaxYearId;
}

export interface OvertimeResult {
  overtimeHourlyRatePence: number;
  grossOvertimePayPence: number;
  estimatedExtraTaxPence: number;
  estimatedExtraNiPence: number;
  estimatedNetOvertimePayPence: number;
}

export function calculateOvertimePay(input: OvertimeInput): OvertimeResult {
  const baseRate = Math.max(0, Math.round(input.baseHourlyRatePence));
  const overtimeHours = Math.max(0, input.overtimeHours);
  const multiplier = Math.max(0, input.multiplier);

  const overtimeHourlyRatePence = roundHalfUpPence(new Decimal(baseRate).mul(multiplier));
  const grossOvertimePayPence = roundHalfUpPence(
    new Decimal(overtimeHourlyRatePence).mul(overtimeHours),
  );

  if (!input.includeEstimatedTaxImpact || grossOvertimePayPence === 0) {
    return {
      overtimeHourlyRatePence,
      grossOvertimePayPence,
      estimatedExtraTaxPence: 0,
      estimatedExtraNiPence: 0,
      estimatedNetOvertimePayPence: grossOvertimePayPence,
    };
  }

  const baseSalary = Math.max(0, Math.round(input.regularAnnualSalaryPence ?? 0));
  const before = calculateEmployeePayroll({
    taxYearId: input.taxYearId,
    annualGrossSalaryPence: baseSalary,
    region: input.region,
  });
  const after = calculateEmployeePayroll({
    taxYearId: input.taxYearId,
    annualGrossSalaryPence: baseSalary,
    annualBonusOrOvertimePence: grossOvertimePayPence,
    region: input.region,
  });

  const estimatedExtraTaxPence = Math.max(
    0,
    after.incomeTaxAnnualPence - before.incomeTaxAnnualPence,
  );
  const estimatedExtraNiPence = Math.max(
    0,
    after.employeeNiAnnualPence - before.employeeNiAnnualPence,
  );

  return {
    overtimeHourlyRatePence,
    grossOvertimePayPence,
    estimatedExtraTaxPence,
    estimatedExtraNiPence,
    estimatedNetOvertimePayPence: Math.max(
      0,
      grossOvertimePayPence - estimatedExtraTaxPence - estimatedExtraNiPence,
    ),
  };
}
