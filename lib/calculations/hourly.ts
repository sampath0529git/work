import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import { roundHalfUpPence } from '@/lib/formatting/money';
import { MINIMUM_WAGE } from '@/lib/wage/config';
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

  const hoursPerWeek = Math.max(0.1, input.hoursPerWeek);
  const daysPerWeek =
    input.daysPerWeek !== undefined && Number.isFinite(input.daysPerWeek) && input.daysPerWeek > 0
      ? Math.min(7, input.daysPerWeek)
      : 5;
  const paidWeeks = Math.max(1, input.paidWeeksPerYear);
  const effectiveWorkedWeeks = Math.max(1, paidWeeks - Math.max(0, input.unpaidHolidayWeeks));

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
    warnings,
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
