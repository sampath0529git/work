import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import { formatPenceAsGbp, roundHalfUpPence } from '@/lib/formatting/money';
import { HOLIDAY_ACCRUAL, MINIMUM_WAGE } from '@/lib/wage/config';
import {
  calculateEmployeePayroll,
  type PensionContributionMethod,
} from './payrollEngine';
import { calculateSelfEmployedTax } from './selfEmployedEngine';
import type { UndergraduatePlan } from './studentLoan';

export type HourlyAgeBand = '21plus' | '18to20' | 'under18' | 'apprentice';
export type HourlyEmploymentStatus = 'employed' | 'self-employed';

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
  annualBonusPence?: number;
  hoursPerWeek: number;
  daysPerWeek?: number;
  paidWeeksPerYear: number;
  unpaidHolidayWeeks: number;
  taxYearId?: TaxYearId;
  employmentStatus?: HourlyEmploymentStatus;
  region?: UkTaxRegion;
  taxCode?: string;
  pensionMethod?: PensionContributionMethod;
  employeePensionPercent?: number;
  undergradPlan?: UndergraduatePlan;
  hasPostgradLoan?: boolean;
  ageBand?: HourlyAgeBand;
}

export interface SalaryToHourlyResult {
  annualSalaryPence: number;
  annualBonusPence: number;
  totalAnnualGrossPence: number;
  effectiveWorkedWeeks: number;
  totalAnnualPaidHours: number;
  hourlyRatePence: number;
  paidBasisHourlyRatePence: number;
  workedBasisHourlyRatePence: number;
  dailyRateAssumingFiveDaysPence: number;
  daily253GrossPence: number;
  weeklyGrossPence: number;
  monthlyGrossPence: number;
  hourlyNetPence: number;
  dailyNetPence: number;
  daily253NetPence: number;
  weeklyNetPence: number;
  monthlyNetPence: number;
  annualNetPence: number;
  incomeTaxAnnualPence: number;
  niAnnualPence: number;
  niLabel: string;
  studentLoanAnnualPence: number;
  pensionEmployeeCashAnnualPence: number;
  pensionSacrificeAnnualPence: number;
  pensionGrossIntoPotAnnualPence: number;
  pensionTaxAndNiSavedAnnualPence: number;
  effectiveDeductionRate: number;
  marginalRate: number;
  employmentStatus: HourlyEmploymentStatus;
  region: UkTaxRegion;
  taxCodeUsed: string;
  ageBand: HourlyAgeBand;
  statutoryMinimumRatePence: number;
  nmwDifferencePence: number;
  belowNationalLivingWage: boolean;
  belowStatutoryMinimumForAge: boolean;
  warnings: string[];
}

function getStatutoryMinPenceForAge(
  ageBand: HourlyAgeBand,
  config: ReturnType<typeof getTaxYearConfig>,
): number {
  switch (ageBand) {
    case '21plus':
      return config.minimumWage.nationalLivingWage21PlusPence;
    case '18to20':
      return config.minimumWage.youth18To20Pence;
    case 'under18':
      return Math.round(MINIMUM_WAGE.current.under18 * 100);
    case 'apprentice':
      return Math.round(MINIMUM_WAGE.current.apprentice * 100);
  }
}

export function calculateSalaryToHourly(input: SalaryToHourlyInput): SalaryToHourlyResult {
  const taxYearId = input.taxYearId ?? '2026-27';
  const config = getTaxYearConfig(taxYearId);
  const salary = Math.max(0, Math.round(input.annualSalaryPence));
  const bonus = Math.max(0, Math.round(input.annualBonusPence ?? 0));
  const totalAnnualGrossPence = salary + bonus;

  const hoursPerWeek =
    Number.isFinite(input.hoursPerWeek) && input.hoursPerWeek > 0 ? input.hoursPerWeek : 0;
  const daysPerWeek =
    input.daysPerWeek !== undefined && Number.isFinite(input.daysPerWeek) && input.daysPerWeek > 0
      ? Math.min(7, input.daysPerWeek)
      : 5;
  const paidWeeks = Number.isFinite(input.paidWeeksPerYear) ? Math.max(1, input.paidWeeksPerYear) : 52;
  const effectiveWorkedWeeks = Math.max(
    1,
    paidWeeks - (Number.isFinite(input.unpaidHolidayWeeks) ? Math.max(0, input.unpaidHolidayWeeks) : 0),
  );

  const totalAnnualPaidHours = new Decimal(hoursPerWeek).mul(effectiveWorkedWeeks).toNumber();
  const hourlyRatePence =
    totalAnnualPaidHours > 0
      ? roundHalfUpPence(new Decimal(totalAnnualGrossPence).div(totalAnnualPaidHours))
      : 0;

  const paidHours52 = new Decimal(hoursPerWeek).mul(52);
  const workedHours464 = new Decimal(hoursPerWeek).mul(46.4);
  const paidBasisHourlyRatePence = paidHours52.gt(0)
    ? roundHalfUpPence(new Decimal(totalAnnualGrossPence).div(paidHours52))
    : 0;
  const workedBasisHourlyRatePence = workedHours464.gt(0)
    ? roundHalfUpPence(new Decimal(totalAnnualGrossPence).div(workedHours464))
    : 0;

  const weeklyGrossPence = roundHalfUpPence(
    new Decimal(totalAnnualGrossPence).div(effectiveWorkedWeeks),
  );
  const monthlyGrossPence = roundHalfUpPence(new Decimal(totalAnnualGrossPence).div(12));
  const dailyRateAssumingFiveDaysPence = roundHalfUpPence(
    new Decimal(weeklyGrossPence).div(daysPerWeek),
  );
  const daily253GrossPence = roundHalfUpPence(new Decimal(totalAnnualGrossPence).div(253));

  const employmentStatus: HourlyEmploymentStatus = input.employmentStatus ?? 'employed';
  const region: UkTaxRegion = input.region ?? 'rUK';
  const pensionMethod: PensionContributionMethod = input.pensionMethod ?? 'none';
  const employeePensionPercent = Math.max(0, Math.min(100, input.employeePensionPercent ?? 0));
  const undergradPlan: UndergraduatePlan = input.undergradPlan ?? 'none';
  const hasPostgradLoan = Boolean(input.hasPostgradLoan);
  const ageBand: HourlyAgeBand = input.ageBand ?? '21plus';

  let incomeTaxAnnualPence = 0;
  let niAnnualPence = 0;
  let niLabel = 'Class 1 Employee NI (8% / 2%)';
  let studentLoanAnnualPence = 0;
  let pensionEmployeeCashAnnualPence = 0;
  let pensionSacrificeAnnualPence = 0;
  let pensionGrossIntoPotAnnualPence = 0;
  let pensionTaxAndNiSavedAnnualPence = 0;
  let annualNetPence = 0;
  let effectiveDeductionRate = 0;
  let marginalRate = 0;
  let taxCodeUsed = input.taxCode?.trim() || config.personalAllowance.defaultTaxCode;
  let warnings: string[] = [];

  if (employmentStatus === 'self-employed') {
    const pensionGrossPence =
      pensionMethod !== 'none' && employeePensionPercent > 0
        ? roundHalfUpPence(
            new Decimal(totalAnnualGrossPence).mul(employeePensionPercent).div(100),
          )
        : 0;

    const se = calculateSelfEmployedTax({
      taxYearId,
      inputMode: 'profit',
      directProfitPence: totalAnnualGrossPence,
      annualTurnoverPence: totalAnnualGrossPence,
      allowableExpensesPence: 0,
      expenseMode: 'actual',
      region,
      undergradPlan,
      hasPostgradLoan,
      pensionReliefAtSourceGrossPence: pensionGrossPence,
    });

    incomeTaxAnnualPence = se.totalIncomeTaxPence;
    niAnnualPence = se.class4NiPence + se.class2VoluntaryPence;
    niLabel = 'Class 4 Self-Employed NI (6% / 2%)';
    studentLoanAnnualPence = se.studentLoanAnnualPence;
    pensionEmployeeCashAnnualPence = se.pensionNetPence;
    pensionGrossIntoPotAnnualPence = se.pensionGrossPence;
    annualNetPence = Math.max(0, se.netSelfEmployedProfitAfterTaxPence - se.pensionNetPence);

    if (pensionGrossPence > 0) {
      const seNoPension = calculateSelfEmployedTax({
        taxYearId,
        inputMode: 'profit',
        directProfitPence: totalAnnualGrossPence,
        annualTurnoverPence: totalAnnualGrossPence,
        allowableExpensesPence: 0,
        expenseMode: 'actual',
        region,
        undergradPlan,
        hasPostgradLoan,
        pensionReliefAtSourceGrossPence: 0,
      });
      pensionTaxAndNiSavedAnnualPence = Math.max(
        0,
        seNoPension.totalIncomeTaxPence -
          se.totalIncomeTaxPence +
          (seNoPension.studentLoanAnnualPence - se.studentLoanAnnualPence) +
          se.pensionGrossPence -
          se.pensionNetPence,
      );
    }

    effectiveDeductionRate =
      totalAnnualGrossPence > 0
        ? (totalAnnualGrossPence - annualNetPence) / totalAnnualGrossPence
        : 0;
    marginalRate = se.marginalRateOnNextPound;
    taxCodeUsed = 'SA (2026/27)';
  } else {
    const payroll = calculateEmployeePayroll({
      taxYearId,
      annualGrossSalaryPence: salary,
      annualBonusOrOvertimePence: bonus,
      region,
      taxCode: input.taxCode,
      pensionMethod,
      employeePensionPercent,
      undergradPlan,
      hasPostgradLoan,
    });

    incomeTaxAnnualPence = payroll.incomeTaxAnnualPence;
    niAnnualPence = payroll.employeeNiAnnualPence;
    studentLoanAnnualPence = payroll.studentLoanAnnualPence;
    pensionEmployeeCashAnnualPence = payroll.employeePensionNetOutOfPocketPence;
    pensionSacrificeAnnualPence = payroll.salarySacrificeTotalPence;
    pensionGrossIntoPotAnnualPence = payroll.employeePensionGrossIntoPotPence;
    annualNetPence = payroll.netTakeHomeAnnualPence;
    effectiveDeductionRate =
      totalAnnualGrossPence > 0
        ? (totalAnnualGrossPence - annualNetPence) / totalAnnualGrossPence
        : 0;
    marginalRate = payroll.marginalRate;
    taxCodeUsed = payroll.taxCodeUsed;
    warnings = payroll.warnings;

    if (pensionMethod !== 'none' && employeePensionPercent > 0) {
      const noPension = calculateEmployeePayroll({
        taxYearId,
        annualGrossSalaryPence: salary,
        annualBonusOrOvertimePence: bonus,
        region,
        taxCode: input.taxCode,
        pensionMethod: 'none',
        employeePensionPercent: 0,
        undergradPlan,
        hasPostgradLoan,
      });
      const taxAndNiWithPension =
        payroll.incomeTaxAnnualPence +
        payroll.employeeNiAnnualPence +
        payroll.studentLoanAnnualPence;
      const taxAndNiWithout =
        noPension.incomeTaxAnnualPence +
        noPension.employeeNiAnnualPence +
        noPension.studentLoanAnnualPence;
      pensionTaxAndNiSavedAnnualPence = Math.max(
        0,
        taxAndNiWithout - taxAndNiWithPension + payroll.employeePensionTaxReliefAtSourcePence,
      );
    }
  }

  const monthlyNetPence = roundHalfUpPence(new Decimal(annualNetPence).div(12));
  const weeklyNetPence = roundHalfUpPence(new Decimal(annualNetPence).div(effectiveWorkedWeeks));
  const dailyNetPence = roundHalfUpPence(new Decimal(weeklyNetPence).div(daysPerWeek));
  const daily253NetPence = roundHalfUpPence(new Decimal(annualNetPence).div(253));
  const hourlyNetPence =
    totalAnnualPaidHours > 0
      ? roundHalfUpPence(new Decimal(annualNetPence).div(totalAnnualPaidHours))
      : 0;

  const statutoryMinimumRatePence = getStatutoryMinPenceForAge(ageBand, config);
  const filteredWarnings = warnings.filter(
    (w) => !w.includes('National Living Wage limits for full-time hours'),
  );
  if (pensionSacrificeAnnualPence > 0 && totalAnnualPaidHours > 0) {
    const postSacrificeAnnualPence = Math.max(0, totalAnnualGrossPence - pensionSacrificeAnnualPence);
    const postSacrificeHourlyPence = roundHalfUpPence(
      new Decimal(postSacrificeAnnualPence).div(totalAnnualPaidHours),
    );
    if (
      hourlyRatePence >= statutoryMinimumRatePence &&
      postSacrificeHourlyPence < statutoryMinimumRatePence
    ) {
      filteredWarnings.push(
        `Salary sacrifice reduces effective post-sacrifice pay to ${formatPenceAsGbp(postSacrificeHourlyPence)}/hr, below the 2026/27 statutory minimum of ${formatPenceAsGbp(statutoryMinimumRatePence)}/hr for your selected age band.`,
      );
    }
  }
  const nmwDifferencePence = hourlyRatePence - statutoryMinimumRatePence;
  const belowStatutoryMinimumForAge =
    hourlyRatePence > 0 && hourlyRatePence < statutoryMinimumRatePence;

  return {
    annualSalaryPence: salary,
    annualBonusPence: bonus,
    totalAnnualGrossPence,
    effectiveWorkedWeeks,
    totalAnnualPaidHours,
    hourlyRatePence,
    paidBasisHourlyRatePence,
    workedBasisHourlyRatePence,
    dailyRateAssumingFiveDaysPence,
    daily253GrossPence,
    weeklyGrossPence,
    monthlyGrossPence,
    hourlyNetPence,
    dailyNetPence,
    daily253NetPence,
    weeklyNetPence,
    monthlyNetPence,
    annualNetPence,
    incomeTaxAnnualPence,
    niAnnualPence,
    niLabel,
    studentLoanAnnualPence,
    pensionEmployeeCashAnnualPence,
    pensionSacrificeAnnualPence,
    pensionGrossIntoPotAnnualPence,
    pensionTaxAndNiSavedAnnualPence,
    effectiveDeductionRate,
    marginalRate,
    employmentStatus,
    region,
    taxCodeUsed,
    ageBand,
    statutoryMinimumRatePence,
    nmwDifferencePence,
    belowNationalLivingWage:
      hourlyRatePence > 0 && hourlyRatePence < config.minimumWage.nationalLivingWage21PlusPence,
    belowStatutoryMinimumForAge,
    warnings: filteredWarnings,
  };
}

export interface RatePerHourToSalaryInput
  extends Omit<SalaryToHourlyInput, 'annualSalaryPence'> {
  hourlyRatePence: number;
}

export function calculateRatePerHourToSalary(
  input: RatePerHourToSalaryInput,
): SalaryToHourlyResult {
  const ratePence = Math.max(0, Math.round(input.hourlyRatePence));
  const hoursPerWeek = Math.max(0.1, input.hoursPerWeek);
  const paidWeeks = Math.max(1, input.paidWeeksPerYear);
  const effectiveWorkedWeeks = Math.max(1, paidWeeks - Math.max(0, input.unpaidHolidayWeeks));
  const annualSalaryPence = roundHalfUpPence(
    new Decimal(ratePence).mul(hoursPerWeek).mul(effectiveWorkedWeeks),
  );

  return calculateSalaryToHourly({
    ...input,
    annualSalaryPence,
  });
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

export type OvertimePeriod = 'one-off' | 'weekly' | 'monthly';
export type OvertimeBasePayMode = 'hourly' | 'salary';

export interface OvertimeEntryInput {
  label?: string;
  hours: number;
  multiplier: number;
}

export interface OvertimeEntryResult {
  label: string;
  hours: number;
  multiplier: number;
  overtimeHourlyRatePence: number;
  grossPayPence: number;
}

export interface OvertimeInput {
  baseHourlyRatePence: number;
  basePayMode?: OvertimeBasePayMode;
  regularAnnualSalaryPence?: number;
  normalHoursPerWeek?: number;
  daysPerWeek?: number;
  overtimeHours: number;
  multiplier: number; // e.g. 1.5
  entries?: OvertimeEntryInput[];
  period?: OvertimePeriod;
  includeEstimatedTaxImpact: boolean;
  region: UkTaxRegion;
  taxCode?: string;
  pensionMethod?: PensionContributionMethod;
  employeePensionPercent?: number;
  undergradPlan?: UndergraduatePlan;
  hasPostgradLoan?: boolean;
  ageBand?: HourlyAgeBand;
  taxYearId?: TaxYearId;
}

export interface OvertimeResult {
  overtimeHourlyRatePence: number;
  grossOvertimePayPence: number;
  estimatedExtraTaxPence: number;
  estimatedExtraNiPence: number;
  estimatedExtraStudentLoanPence: number;
  estimatedExtraPensionOutOfPocketPence: number;
  estimatedNetOvertimePayPence: number;
  basePayMode: OvertimeBasePayMode;
  effectiveBaseHourlyRatePence: number;
  period: OvertimePeriod;
  normalHoursInPeriod: number;
  totalOvertimeHours: number;
  totalHoursInPeriod: number;
  normalGrossPayInPeriodPence: number;
  totalGrossPayInPeriodPence: number;
  normalNetPayInPeriodPence: number;
  totalNetPayInPeriodPence: number;
  averageHourlyRatePence: number;
  statutoryMinimumRatePence: number;
  nmwDifferencePence: number;
  belowBaseMinimumWage: boolean;
  belowAverageMinimumWage: boolean;
  holidayAccrualEstimatePence: number;
  annualised: {
    grossOvertimePence: number;
    totalGrossBeforePence: number;
    totalGrossAfterPence: number;
    extraTaxPence: number;
    extraNiPence: number;
    extraStudentLoanPence: number;
    extraPensionOutOfPocketPence: number;
    netOvertimePence: number;
    totalNetAfterPence: number;
  };
  monthlyEquivalent: {
    totalGrossPence: number;
    totalNetPence: number;
    grossOvertimePence: number;
    netOvertimePence: number;
  };
  weeklyEquivalent: {
    totalGrossPence: number;
    totalNetPence: number;
    grossOvertimePence: number;
    netOvertimePence: number;
  };
  dailyEquivalent: {
    totalGrossPence: number;
    totalNetPence: number;
  };
  entriesBreakdown: OvertimeEntryResult[];
  marginalRateOnOvertime: number;
  taxCodeUsed: string;
  effectiveRegion: UkTaxRegion;
  ageBand: HourlyAgeBand;
  warnings: string[];
}

export function calculateOvertimePay(input: OvertimeInput): OvertimeResult {
  const taxYearId = input.taxYearId ?? '2026-27';
  const config = getTaxYearConfig(taxYearId);
  const basePayMode: OvertimeBasePayMode = input.basePayMode ?? 'hourly';
  const period: OvertimePeriod = input.period ?? 'one-off';
  const normalHoursPerWeek = Math.max(0, Math.min(168, input.normalHoursPerWeek ?? 37.5));
  const daysPerWeek =
    input.daysPerWeek !== undefined && Number.isFinite(input.daysPerWeek) && input.daysPerWeek > 0
      ? Math.min(7, input.daysPerWeek)
      : 5;
  const ageBand: HourlyAgeBand = input.ageBand ?? '21plus';
  const regularAnnualInputPence = Math.max(0, Math.round(input.regularAnnualSalaryPence ?? 0));

  const effectiveBaseHourlyRatePence =
    basePayMode === 'salary'
      ? normalHoursPerWeek > 0
        ? roundHalfUpPence(
            new Decimal(regularAnnualInputPence).div(new Decimal(normalHoursPerWeek).mul(52)),
          )
        : 0
      : Math.max(0, Math.round(input.baseHourlyRatePence));

  const rawEntries: OvertimeEntryInput[] =
    input.entries && input.entries.length > 0
      ? input.entries
      : [
          {
            label: `Overtime (${input.multiplier}x)`,
            hours: input.overtimeHours,
            multiplier: input.multiplier,
          },
        ];

  const entriesBreakdown: OvertimeEntryResult[] = rawEntries.map((entry, idx) => {
    const cleanHours = Number.isFinite(entry.hours) ? Math.max(0, entry.hours) : 0;
    const cleanMultiplier = Number.isFinite(entry.multiplier) ? Math.max(0, entry.multiplier) : 0;
    const rowHourlyRatePence = roundHalfUpPence(
      new Decimal(effectiveBaseHourlyRatePence).mul(cleanMultiplier),
    );
    const rowGrossPayPence = roundHalfUpPence(new Decimal(rowHourlyRatePence).mul(cleanHours));
    return {
      label: entry.label?.trim() || `Overtime row ${idx + 1} (${cleanMultiplier}x)`,
      hours: cleanHours,
      multiplier: cleanMultiplier,
      overtimeHourlyRatePence: rowHourlyRatePence,
      grossPayPence: rowGrossPayPence,
    };
  });

  const totalOvertimeHours = entriesBreakdown.reduce((sum, item) => sum + item.hours, 0);
  const grossOvertimePayPence = entriesBreakdown.reduce((sum, item) => sum + item.grossPayPence, 0);

  const overtimeHourlyRatePence =
    entriesBreakdown.length === 1
      ? entriesBreakdown[0].overtimeHourlyRatePence
      : totalOvertimeHours > 0
        ? roundHalfUpPence(new Decimal(grossOvertimePayPence).div(totalOvertimeHours))
        : roundHalfUpPence(new Decimal(effectiveBaseHourlyRatePence).mul(Math.max(0, input.multiplier)));

  const periodFactor = period === 'weekly' ? 52 : period === 'monthly' ? 12 : 1;
  const annualisedOvertimeGrossPence = roundHalfUpPence(
    new Decimal(grossOvertimePayPence).mul(periodFactor),
  );

  // Regular annual pay baseline for marginal tax / NI / student loan bands
  const baseAnnualSalaryPence =
    input.regularAnnualSalaryPence !== undefined
      ? regularAnnualInputPence
      : roundHalfUpPence(
          new Decimal(effectiveBaseHourlyRatePence).mul(normalHoursPerWeek).mul(52),
        );

  const normalHoursInPeriod =
    period === 'weekly'
      ? normalHoursPerWeek
      : period === 'monthly'
        ? new Decimal(normalHoursPerWeek).mul(52).div(12).toNumber()
        : normalHoursPerWeek;

  const normalGrossPayInPeriodPence =
    period === 'weekly'
      ? basePayMode === 'salary'
        ? roundHalfUpPence(new Decimal(baseAnnualSalaryPence).div(52))
        : roundHalfUpPence(new Decimal(effectiveBaseHourlyRatePence).mul(normalHoursPerWeek))
      : period === 'monthly'
        ? basePayMode === 'salary'
          ? roundHalfUpPence(new Decimal(baseAnnualSalaryPence).div(12))
          : roundHalfUpPence(
              new Decimal(effectiveBaseHourlyRatePence).mul(normalHoursPerWeek).mul(52).div(12),
            )
        : basePayMode === 'salary'
          ? roundHalfUpPence(new Decimal(baseAnnualSalaryPence).div(52))
          : roundHalfUpPence(new Decimal(effectiveBaseHourlyRatePence).mul(normalHoursPerWeek));

  const totalHoursInPeriod = normalHoursInPeriod + totalOvertimeHours;
  const totalGrossPayInPeriodPence = normalGrossPayInPeriodPence + grossOvertimePayPence;

  const pensionMethod: PensionContributionMethod = input.pensionMethod ?? 'none';
  const employeePensionPercent = Math.max(0, Math.min(100, input.employeePensionPercent ?? 0));
  const undergradPlan: UndergraduatePlan = input.undergradPlan ?? 'none';
  const hasPostgradLoan = Boolean(input.hasPostgradLoan);

  const holidayAccrualEstimatePence = roundHalfUpPence(
    new Decimal(grossOvertimePayPence).mul(HOLIDAY_ACCRUAL),
  );

  const statutoryMinimumRatePence = getStatutoryMinPenceForAge(ageBand, config);
  const averageHourlyRatePence =
    totalHoursInPeriod > 0
      ? roundHalfUpPence(new Decimal(totalGrossPayInPeriodPence).div(totalHoursInPeriod))
      : 0;
  const nmwReferencePence =
    averageHourlyRatePence > 0 ? averageHourlyRatePence : effectiveBaseHourlyRatePence;
  const nmwDifferencePence = nmwReferencePence - statutoryMinimumRatePence;
  const belowBaseMinimumWage =
    effectiveBaseHourlyRatePence > 0 && effectiveBaseHourlyRatePence < statutoryMinimumRatePence;
  const belowAverageMinimumWage =
    averageHourlyRatePence > 0 && averageHourlyRatePence < statutoryMinimumRatePence;

  if (!input.includeEstimatedTaxImpact || grossOvertimePayPence === 0) {
    const annualisedGrossTotal = baseAnnualSalaryPence + annualisedOvertimeGrossPence;
    const weeklyGrossEquiv =
      period === 'weekly'
        ? totalGrossPayInPeriodPence
        : roundHalfUpPence(new Decimal(annualisedGrossTotal).div(52));
    const monthlyGrossEquiv =
      period === 'monthly'
        ? totalGrossPayInPeriodPence
        : roundHalfUpPence(new Decimal(annualisedGrossTotal).div(12));

    return {
      overtimeHourlyRatePence,
      grossOvertimePayPence,
      estimatedExtraTaxPence: 0,
      estimatedExtraNiPence: 0,
      estimatedExtraStudentLoanPence: 0,
      estimatedExtraPensionOutOfPocketPence: 0,
      estimatedNetOvertimePayPence: grossOvertimePayPence,
      basePayMode,
      effectiveBaseHourlyRatePence,
      period,
      normalHoursInPeriod,
      totalOvertimeHours,
      totalHoursInPeriod,
      normalGrossPayInPeriodPence,
      totalGrossPayInPeriodPence,
      normalNetPayInPeriodPence: normalGrossPayInPeriodPence,
      totalNetPayInPeriodPence: totalGrossPayInPeriodPence,
      averageHourlyRatePence,
      statutoryMinimumRatePence,
      nmwDifferencePence,
      belowBaseMinimumWage,
      belowAverageMinimumWage,
      holidayAccrualEstimatePence,
      annualised: {
        grossOvertimePence: annualisedOvertimeGrossPence,
        totalGrossBeforePence: baseAnnualSalaryPence,
        totalGrossAfterPence: annualisedGrossTotal,
        extraTaxPence: 0,
        extraNiPence: 0,
        extraStudentLoanPence: 0,
        extraPensionOutOfPocketPence: 0,
        netOvertimePence: annualisedOvertimeGrossPence,
        totalNetAfterPence: annualisedGrossTotal,
      },
      monthlyEquivalent: {
        totalGrossPence: monthlyGrossEquiv,
        totalNetPence: monthlyGrossEquiv,
        grossOvertimePence:
          period === 'monthly'
            ? grossOvertimePayPence
            : roundHalfUpPence(new Decimal(annualisedOvertimeGrossPence).div(12)),
        netOvertimePence:
          period === 'monthly'
            ? grossOvertimePayPence
            : roundHalfUpPence(new Decimal(annualisedOvertimeGrossPence).div(12)),
      },
      weeklyEquivalent: {
        totalGrossPence: weeklyGrossEquiv,
        totalNetPence: weeklyGrossEquiv,
        grossOvertimePence:
          period === 'weekly'
            ? grossOvertimePayPence
            : roundHalfUpPence(new Decimal(annualisedOvertimeGrossPence).div(52)),
        netOvertimePence:
          period === 'weekly'
            ? grossOvertimePayPence
            : roundHalfUpPence(new Decimal(annualisedOvertimeGrossPence).div(52)),
      },
      dailyEquivalent: {
        totalGrossPence: roundHalfUpPence(new Decimal(weeklyGrossEquiv).div(daysPerWeek)),
        totalNetPence: roundHalfUpPence(new Decimal(weeklyGrossEquiv).div(daysPerWeek)),
      },
      entriesBreakdown,
      marginalRateOnOvertime: 0,
      taxCodeUsed: input.taxCode?.trim() || config.personalAllowance.defaultTaxCode,
      effectiveRegion: input.region,
      ageBand,
      warnings: [],
    };
  }

  const before = calculateEmployeePayroll({
    taxYearId,
    annualGrossSalaryPence: baseAnnualSalaryPence,
    region: input.region,
    taxCode: input.taxCode,
    pensionMethod,
    employeePensionPercent,
    undergradPlan,
    hasPostgradLoan,
  });

  const after = calculateEmployeePayroll({
    taxYearId,
    annualGrossSalaryPence: baseAnnualSalaryPence,
    annualBonusOrOvertimePence: annualisedOvertimeGrossPence,
    region: input.region,
    taxCode: input.taxCode,
    pensionMethod,
    employeePensionPercent,
    undergradPlan,
    hasPostgradLoan,
  });

  const annualExtraTaxPence = Math.max(0, after.incomeTaxAnnualPence - before.incomeTaxAnnualPence);
  const annualExtraNiPence = Math.max(0, after.employeeNiAnnualPence - before.employeeNiAnnualPence);
  const annualExtraStudentLoanPence = Math.max(
    0,
    after.studentLoanAnnualPence - before.studentLoanAnnualPence,
  );
  const annualExtraPensionOutOfPocketPence = Math.max(
    0,
    after.employeePensionNetOutOfPocketPence - before.employeePensionNetOutOfPocketPence,
  );
  const annualNetOvertimePence = Math.max(
    0,
    annualisedOvertimeGrossPence -
      annualExtraTaxPence -
      annualExtraNiPence -
      annualExtraStudentLoanPence -
      annualExtraPensionOutOfPocketPence,
  );

  const estimatedExtraTaxPence =
    periodFactor === 1
      ? annualExtraTaxPence
      : roundHalfUpPence(new Decimal(annualExtraTaxPence).div(periodFactor));
  const estimatedExtraNiPence =
    periodFactor === 1
      ? annualExtraNiPence
      : roundHalfUpPence(new Decimal(annualExtraNiPence).div(periodFactor));
  const estimatedExtraStudentLoanPence =
    periodFactor === 1
      ? annualExtraStudentLoanPence
      : roundHalfUpPence(new Decimal(annualExtraStudentLoanPence).div(periodFactor));
  const estimatedExtraPensionOutOfPocketPence =
    periodFactor === 1
      ? annualExtraPensionOutOfPocketPence
      : roundHalfUpPence(new Decimal(annualExtraPensionOutOfPocketPence).div(periodFactor));

  const estimatedNetOvertimePayPence = Math.max(
    0,
    grossOvertimePayPence -
      estimatedExtraTaxPence -
      estimatedExtraNiPence -
      estimatedExtraStudentLoanPence -
      estimatedExtraPensionOutOfPocketPence,
  );

  const normalNetPayInPeriodPence =
    period === 'weekly'
      ? before.weekly.netTakeHomePence
      : period === 'monthly'
        ? before.monthly.netTakeHomePence
        : before.weekly.netTakeHomePence;

  const totalNetPayInPeriodPence = normalNetPayInPeriodPence + estimatedNetOvertimePayPence;
  const marginalRateOnOvertime =
    grossOvertimePayPence > 0
      ? (grossOvertimePayPence - estimatedNetOvertimePayPence) / grossOvertimePayPence
      : 0;

  const totalWeeklyGross =
    period === 'weekly'
      ? totalGrossPayInPeriodPence
      : roundHalfUpPence(new Decimal(after.grossTotalBeforeSacrificePence).div(52));
  const totalWeeklyNet =
    period === 'weekly'
      ? totalNetPayInPeriodPence
      : after.weekly.netTakeHomePence;

  return {
    overtimeHourlyRatePence,
    grossOvertimePayPence,
    estimatedExtraTaxPence,
    estimatedExtraNiPence,
    estimatedExtraStudentLoanPence,
    estimatedExtraPensionOutOfPocketPence,
    estimatedNetOvertimePayPence,
    basePayMode,
    effectiveBaseHourlyRatePence,
    period,
    normalHoursInPeriod,
    totalOvertimeHours,
    totalHoursInPeriod,
    normalGrossPayInPeriodPence,
    totalGrossPayInPeriodPence,
    normalNetPayInPeriodPence,
    totalNetPayInPeriodPence,
    averageHourlyRatePence,
    statutoryMinimumRatePence,
    nmwDifferencePence,
    belowBaseMinimumWage,
    belowAverageMinimumWage,
    holidayAccrualEstimatePence,
    annualised: {
      grossOvertimePence: annualisedOvertimeGrossPence,
      totalGrossBeforePence: before.grossTotalBeforeSacrificePence,
      totalGrossAfterPence: after.grossTotalBeforeSacrificePence,
      extraTaxPence: annualExtraTaxPence,
      extraNiPence: annualExtraNiPence,
      extraStudentLoanPence: annualExtraStudentLoanPence,
      extraPensionOutOfPocketPence: annualExtraPensionOutOfPocketPence,
      netOvertimePence: annualNetOvertimePence,
      totalNetAfterPence: after.netTakeHomeAnnualPence,
    },
    monthlyEquivalent: {
      totalGrossPence: after.monthly.grossPence,
      totalNetPence: after.monthly.netTakeHomePence,
      grossOvertimePence: roundHalfUpPence(new Decimal(annualisedOvertimeGrossPence).div(12)),
      netOvertimePence: roundHalfUpPence(new Decimal(annualNetOvertimePence).div(12)),
    },
    weeklyEquivalent: {
      totalGrossPence: totalWeeklyGross,
      totalNetPence: totalWeeklyNet,
      grossOvertimePence: roundHalfUpPence(new Decimal(annualisedOvertimeGrossPence).div(52)),
      netOvertimePence: roundHalfUpPence(new Decimal(annualNetOvertimePence).div(52)),
    },
    dailyEquivalent: {
      totalGrossPence: roundHalfUpPence(new Decimal(totalWeeklyGross).div(daysPerWeek)),
      totalNetPence: roundHalfUpPence(new Decimal(totalWeeklyNet).div(daysPerWeek)),
    },
    entriesBreakdown,
    marginalRateOnOvertime,
    taxCodeUsed: after.taxCodeUsed,
    effectiveRegion: after.region,
    ageBand,
    warnings: after.warnings,
  };
}
