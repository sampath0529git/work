import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import { roundHalfUpPence } from '@/lib/formatting/money';
import { calculateIncomeTax, type TaxBandBreakdown } from './incomeTax';
import {
  calculateClass1EmployeeNi,
  calculateClass1EmployerNi,
  type EmployerNiCategory,
} from './nationalInsurance';
import { calculateStudentLoanRepayments, type UndergraduatePlan } from './studentLoan';

export type PensionContributionMethod =
  | 'none'
  | 'salary-sacrifice'
  | 'net-pay'
  | 'relief-at-source';

export type PensionBaseBasis = 'total-salary' | 'qualifying-earnings';

export interface PayrollInput {
  taxYearId?: TaxYearId;
  annualGrossSalaryPence: number;
  annualBonusOrOvertimePence?: number;
  region: UkTaxRegion;
  taxCode?: string;
  pensionMethod?: PensionContributionMethod;
  pensionBasis?: PensionBaseBasis;
  employeePensionPercent?: number; // e.g. 5 for 5%
  employeePensionFixedAnnualPence?: number;
  employerPensionPercent?: number; // e.g. 3 for 3%
  evSalarySacrificeAnnualPence?: number;
  evListPricePence?: number;
  undergradPlan?: UndergraduatePlan;
  hasPostgradLoan?: boolean;
  employerNiCategory?: EmployerNiCategory;
  applyEmploymentAllowance?: boolean;
}

export interface PeriodSummary {
  grossPence: number;
  taxableIncomePence: number;
  incomeTaxPence: number;
  employeeNiPence: number;
  employeePensionOutOfPocketPence: number;
  studentLoanPence: number;
  netTakeHomePence: number;
}

export interface PayrollResult {
  taxYearId: TaxYearId;
  region: UkTaxRegion;
  taxCodeUsed: string;
  grossTotalBeforeSacrificePence: number;
  salarySacrificeTotalPence: number;
  contractualGrossAfterSacrificePence: number;
  personalAllowancePence: number;
  taxableIncomePence: number;
  incomeTaxAnnualPence: number;
  incomeTaxBands: TaxBandBreakdown[];
  employeeNiAnnualPence: number;
  studentLoanAnnualPence: number;
  undergradLoanAnnualPence: number;
  postgradLoanAnnualPence: number;
  employeePensionNetOutOfPocketPence: number;
  employeePensionTaxReliefAtSourcePence: number;
  employeePensionGrossIntoPotPence: number;
  employerPensionContributionPence: number;
  totalPensionPotContributionPence: number;
  evBikTaxableBenefitPence: number;
  netTakeHomeAnnualPence: number;
  employerNiAnnualPence: number;
  totalEmployerCostAnnualPence: number;
  effectiveTaxAndNiRate: number;
  marginalRate: number;
  annual: PeriodSummary;
  monthly: PeriodSummary;
  fourWeekly: PeriodSummary;
  fortnightly: PeriodSummary;
  weekly: PeriodSummary;
  warnings: string[];
}

function getQualifyingEarningsPence(grossPence: number, lowerPence: number, upperPence: number): number {
  if (grossPence <= lowerPence) return 0;
  return Math.min(grossPence, upperPence) - lowerPence;
}

function scalePeriod(annual: PeriodSummary, divisor: number): PeriodSummary {
  const grossPence = roundHalfUpPence(new Decimal(annual.grossPence).div(divisor));
  const taxableIncomePence = roundHalfUpPence(new Decimal(annual.taxableIncomePence).div(divisor));
  const incomeTaxPence = roundHalfUpPence(new Decimal(annual.incomeTaxPence).div(divisor));
  const employeeNiPence = roundHalfUpPence(new Decimal(annual.employeeNiPence).div(divisor));
  const employeePensionOutOfPocketPence = roundHalfUpPence(
    new Decimal(annual.employeePensionOutOfPocketPence).div(divisor),
  );
  const studentLoanPence = roundHalfUpPence(new Decimal(annual.studentLoanPence).div(divisor));

  return {
    grossPence,
    taxableIncomePence,
    incomeTaxPence,
    employeeNiPence,
    employeePensionOutOfPocketPence,
    studentLoanPence,
    netTakeHomePence:
      grossPence -
      incomeTaxPence -
      employeeNiPence -
      employeePensionOutOfPocketPence -
      studentLoanPence,
  };
}

export function calculateEmployeePayroll(input: PayrollInput): PayrollResult {
  const taxYearId = input.taxYearId ?? '2026-27';
  const config = getTaxYearConfig(taxYearId);
  const warnings: string[] = [];

  const baseGross = Math.max(0, Math.round(input.annualGrossSalaryPence));
  const bonusOrOvertime = Math.max(0, Math.round(input.annualBonusOrOvertimePence ?? 0));
  const totalInitialGross = baseGross + bonusOrOvertime;

  const pensionMethod = input.pensionMethod ?? 'none';
  const pensionBasis = input.pensionBasis ?? 'total-salary';
  const empPct = Math.max(0, input.employeePensionPercent ?? 0) / 100;
  const erPct = Math.max(0, input.employerPensionPercent ?? 0) / 100;

  const pensionableBase =
    pensionBasis === 'qualifying-earnings'
      ? getQualifyingEarningsPence(
          totalInitialGross,
          config.pension.lowerQualifyingEarningsAnnualPence,
          config.pension.upperQualifyingEarningsAnnualPence,
        )
      : totalInitialGross;

  const rawEmployeePension =
    input.employeePensionFixedAnnualPence !== undefined
      ? Math.max(0, Math.round(input.employeePensionFixedAnnualPence))
      : roundHalfUpPence(new Decimal(pensionableBase).mul(empPct));

  const employerPensionContributionPence = roundHalfUpPence(
    new Decimal(pensionableBase).mul(erPct),
  );

  const evSacrificePence = Math.max(0, Math.round(input.evSalarySacrificeAnnualPence ?? 0));
  const evListPricePence = Math.max(0, Math.round(input.evListPricePence ?? 0));
  const evBikTaxableBenefitPence =
    evSacrificePence > 0 && evListPricePence > 0
      ? roundHalfUpPence(new Decimal(evListPricePence).mul(config.evBik.zeroEmissionRate))
      : 0;

  let pensionSacrificePence = 0;
  let employeePensionNetOutOfPocketPence = 0;
  let employeePensionTaxReliefAtSourcePence = 0;
  let employeePensionGrossIntoPotPence = 0;

  if (pensionMethod === 'salary-sacrifice') {
    pensionSacrificePence = Math.min(rawEmployeePension, totalInitialGross);
    employeePensionGrossIntoPotPence = pensionSacrificePence;
  } else if (pensionMethod === 'net-pay') {
    employeePensionNetOutOfPocketPence = Math.min(rawEmployeePension, totalInitialGross);
    employeePensionGrossIntoPotPence = employeePensionNetOutOfPocketPence;
  } else if (pensionMethod === 'relief-at-source') {
    // Under Relief at Source, input percentage represents gross pension contribution; employee pays 80% net, HMRC adds 20%
    employeePensionGrossIntoPotPence = Math.min(rawEmployeePension, totalInitialGross);
    employeePensionNetOutOfPocketPence = roundHalfUpPence(
      new Decimal(employeePensionGrossIntoPotPence).mul(0.8),
    );
    employeePensionTaxReliefAtSourcePence =
      employeePensionGrossIntoPotPence - employeePensionNetOutOfPocketPence;
  }

  const salarySacrificeTotalPence = Math.min(
    totalInitialGross,
    pensionSacrificePence + evSacrificePence,
  );

  // National Minimum Wage / Living Wage guard note for salary sacrifice
  if (salarySacrificeTotalPence > 0) {
    const remainingGross = totalInitialGross - salarySacrificeTotalPence;
    const minLivingWageAnnual = roundHalfUpPence(
      new Decimal(config.minimumWage.nationalLivingWage21PlusPence).mul(37.5).mul(52),
    );
    if (remainingGross < minLivingWageAnnual && totalInitialGross >= minLivingWageAnnual) {
      warnings.push(
        'Sacrifice amount may bring post-sacrifice pay close to or below National Living Wage limits for full-time hours.',
      );
    }
  }

  const contractualGrossAfterSacrificePence = Math.max(
    0,
    totalInitialGross - salarySacrificeTotalPence,
  );

  // Net Pay pension reduces taxable income directly; EV BIK adds taxable benefit
  const netPayReduction =
    pensionMethod === 'net-pay' ? employeePensionNetOutOfPocketPence : 0;

  const grossTaxableSourcePence = Math.max(
    0,
    contractualGrossAfterSacrificePence - netPayReduction + evBikTaxableBenefitPence,
  );

  const adjustedNetIncomePence = Math.max(
    0,
    grossTaxableSourcePence -
      (pensionMethod === 'relief-at-source' ? employeePensionGrossIntoPotPence : 0),
  );

  const taxResult = calculateIncomeTax({
    grossTaxableSourcePence,
    adjustedNetIncomePence,
    region: input.region,
    taxCode: input.taxCode,
    reliefAtSourceGrossPence:
      pensionMethod === 'relief-at-source' ? employeePensionGrossIntoPotPence : 0,
    config,
  });

  warnings.push(...taxResult.warnings);

  const employeeNiResult = calculateClass1EmployeeNi(
    contractualGrossAfterSacrificePence,
    'annual',
    config,
  );

  const employerNiResult = calculateClass1EmployerNi(
    contractualGrossAfterSacrificePence,
    'annual',
    input.employerNiCategory ?? 'A',
    input.applyEmploymentAllowance ?? false,
    config,
  );

  const studentLoanResult = calculateStudentLoanRepayments(
    contractualGrossAfterSacrificePence,
    input.undergradPlan ?? 'none',
    input.hasPostgradLoan ?? false,
    config,
  );

  // Note: EV BIK tax is included in incomeTaxAnnualPence; employee does not receive BIK as cash
  const netTakeHomeAnnualPence =
    contractualGrossAfterSacrificePence -
    taxResult.totalIncomeTaxPence -
    employeeNiResult.periodNiPence -
    employeePensionNetOutOfPocketPence -
    studentLoanResult.totalAnnualPence;

  const totalPensionPotContributionPence =
    employeePensionGrossIntoPotPence + employerPensionContributionPence;

  if (totalPensionPotContributionPence > config.pension.annualAllowancePence) {
    warnings.push(
      `Total annual pension contributions exceed the standard £60,000 Annual Allowance (check carry-forward or tapered allowance).`,
    );
  }

  const totalEmployerCostAnnualPence =
    contractualGrossAfterSacrificePence +
    employerNiResult.annualEmployerNiDuePence +
    employerPensionContributionPence +
    pensionSacrificePence; // Note: employer pays sacrificed pension into pot; contractualGrossAfterSacrifice + pensionSacrifice = pre-pension-sacrifice pay

  // Wait: if EV sacrifice reduced contractual salary, employer paid for the EV lease rather than cash salary;
  // for pure cost-to-employ without EV lease double-counting, employer pays contractualGross + sacrificed pension + Employer NI + Employer Pension.
  const annualSummary: PeriodSummary = {
    grossPence: contractualGrossAfterSacrificePence,
    taxableIncomePence: taxResult.taxableIncomePence,
    incomeTaxPence: taxResult.totalIncomeTaxPence,
    employeeNiPence: employeeNiResult.periodNiPence,
    employeePensionOutOfPocketPence: employeePensionNetOutOfPocketPence,
    studentLoanPence: studentLoanResult.totalAnnualPence,
    netTakeHomePence: netTakeHomeAnnualPence,
  };

  const effectiveTaxAndNiRate =
    totalInitialGross > 0
      ? (taxResult.totalIncomeTaxPence + employeeNiResult.periodNiPence) / totalInitialGross
      : 0;

  return {
    taxYearId,
    region: taxResult.region,
    taxCodeUsed: taxResult.taxCode,
    grossTotalBeforeSacrificePence: totalInitialGross,
    salarySacrificeTotalPence,
    contractualGrossAfterSacrificePence,
    personalAllowancePence: taxResult.personalAllowancePence,
    taxableIncomePence: taxResult.taxableIncomePence,
    incomeTaxAnnualPence: taxResult.totalIncomeTaxPence,
    incomeTaxBands: taxResult.bandBreakdowns,
    employeeNiAnnualPence: employeeNiResult.periodNiPence,
    studentLoanAnnualPence: studentLoanResult.totalAnnualPence,
    undergradLoanAnnualPence: studentLoanResult.undergradAnnualPence,
    postgradLoanAnnualPence: studentLoanResult.postgradAnnualPence,
    employeePensionNetOutOfPocketPence,
    employeePensionTaxReliefAtSourcePence,
    employeePensionGrossIntoPotPence,
    employerPensionContributionPence,
    totalPensionPotContributionPence,
    evBikTaxableBenefitPence,
    netTakeHomeAnnualPence,
    employerNiAnnualPence: employerNiResult.annualEmployerNiDuePence,
    totalEmployerCostAnnualPence,
    effectiveTaxAndNiRate,
    marginalRate: taxResult.marginalRate,
    annual: annualSummary,
    monthly: scalePeriod(annualSummary, 12),
    fourWeekly: scalePeriod(annualSummary, 13),
    fortnightly: scalePeriod(annualSummary, 26),
    weekly: scalePeriod(annualSummary, 52),
    warnings,
  };
}
