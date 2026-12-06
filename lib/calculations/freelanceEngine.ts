import Decimal from 'decimal.js';
import { roundHalfUpPence } from '@/lib/formatting/money';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import {
  calculateLtdComparison,
  type LtdComparisonResult,
} from './ltdComparison';
import { calculateEmployeePayroll } from './payrollEngine';
import {
  calculateSelfEmployedTax,
  type SelfEmployedExpenseMode,
  type SelfEmployedResult,
} from './selfEmployedEngine';
import type { UndergraduatePlan } from './studentLoan';

export type FreelanceIncomeMode = 'turnover' | 'day-rate' | 'hourly-rate' | 'profit';

export interface FreelanceTaxInput {
  taxYearId?: TaxYearId;
  incomeMode?: FreelanceIncomeMode;
  /** Used in 'turnover' mode */
  annualTurnoverPence?: number;
  /** Used in 'day-rate' mode */
  dayRatePence?: number;
  daysPerWeek?: number;
  /** Used in 'hourly-rate' mode */
  hourlyRatePence?: number;
  hoursPerWeek?: number;
  /** Billable weeks per year for day-rate / hourly-rate modes (default 46) */
  weeksPerYear?: number;
  /** Used in 'profit' mode */
  directProfitPence?: number;
  /** Allowable business expenses in pence (ignored in 'profit' mode) */
  allowableExpensesPence?: number;
  expenseMode?: SelfEmployedExpenseMode;
  /** Optional PAYE day-job / side-hustle salary in pence */
  payeSalaryPence?: number;
  /** Net cash contributed to Relief at Source personal pension */
  pensionReliefAtSourceNetPence?: number;
  region: UkTaxRegion;
  includeVoluntaryClass2?: boolean;
  undergradPlan?: UndergraduatePlan;
  hasPostgradLoan?: boolean;
  /** Whether to compute Ltd Company (Outside IR35) comparison */
  compareLtd?: boolean;
  desiredDirectorSalaryPence?: number;
  applyEmploymentAllowance?: boolean;
  /** Whether to compute Inside IR35 deemed PAYE comparison */
  compareInsideIr35?: boolean;
}

export interface InsideIr35Estimate {
  availableContractProfitPence: number;
  deemedGrossPayeSalaryPence: number;
  employerNiPence: number;
  incomeTaxPence: number;
  employeeClass1NiPence: number;
  studentLoanPence: number;
  totalTaxAndNiPence: number;
  netTakeHomePence: number;
  effectiveRate: number;
}

export interface FreelanceTaxResult {
  taxYearId: TaxYearId;
  incomeMode: FreelanceIncomeMode;
  derivedGrossTurnoverPence: number;
  billableDaysPerYear: number;
  billableHoursPerYear: number;
  tax: SelfEmployedResult;
  ltdComparison: LtdComparisonResult | null;
  insideIr35Estimate: InsideIr35Estimate | null;
  effectiveNetHourlyPence: number;
  effectiveNetDailyPence: number;
}

export function calculateFreelanceTax(input: FreelanceTaxInput): FreelanceTaxResult {
  const taxYearId = input.taxYearId ?? '2026-27';
  const incomeMode: FreelanceIncomeMode = input.incomeMode ?? 'turnover';

  const weeksPerYear = Math.min(52, Math.max(0, input.weeksPerYear ?? 46));
  const daysPerWeek = Math.min(7, Math.max(0, input.daysPerWeek ?? 5));
  const hoursPerWeek = Math.min(168, Math.max(0, input.hoursPerWeek ?? 37.5));

  const billableDaysPerYear = Number(new Decimal(daysPerWeek).mul(weeksPerYear).toFixed(2));
  const billableHoursPerYear = Number(new Decimal(hoursPerWeek).mul(weeksPerYear).toFixed(2));

  let derivedGrossTurnoverPence = 0;

  if (incomeMode === 'day-rate') {
    const safeDayRate = Math.max(0, Math.round(input.dayRatePence ?? 0));
    derivedGrossTurnoverPence = roundHalfUpPence(
      new Decimal(safeDayRate).mul(daysPerWeek).mul(weeksPerYear),
    );
  } else if (incomeMode === 'hourly-rate') {
    const safeHourlyRate = Math.max(0, Math.round(input.hourlyRatePence ?? 0));
    derivedGrossTurnoverPence = roundHalfUpPence(
      new Decimal(safeHourlyRate).mul(hoursPerWeek).mul(weeksPerYear),
    );
  } else if (incomeMode === 'turnover') {
    derivedGrossTurnoverPence = Math.max(0, Math.round(input.annualTurnoverPence ?? 0));
  } else {
    derivedGrossTurnoverPence = Math.max(0, Math.round(input.directProfitPence ?? 0));
  }

  const tax = calculateSelfEmployedTax({
    taxYearId,
    inputMode: incomeMode === 'profit' ? 'profit' : 'turnover',
    directProfitPence: input.directProfitPence ?? 0,
    annualTurnoverPence: derivedGrossTurnoverPence,
    allowableExpensesPence: input.allowableExpensesPence ?? 0,
    expenseMode: input.expenseMode ?? 'auto',
    payeSalaryPence: input.payeSalaryPence ?? 0,
    pensionReliefAtSourceNetPence: input.pensionReliefAtSourceNetPence ?? 0,
    region: input.region,
    includeVoluntaryClass2: Boolean(input.includeVoluntaryClass2),
    undergradPlan: input.undergradPlan ?? 'none',
    hasPostgradLoan: Boolean(input.hasPostgradLoan),
    studentLoanRoundToWholePounds: false,
  });

  const ltdComparison = input.compareLtd
    ? calculateLtdComparison({
        taxYearId,
        tradingProfitPence: tax.taxableSelfEmployedProfitPence,
        desiredDirectorSalaryPence: input.desiredDirectorSalaryPence,
        applyEmploymentAllowance: Boolean(input.applyEmploymentAllowance),
        externalPayeSalaryPence: input.payeSalaryPence ?? 0,
        region: input.region,
        undergradPlan: input.undergradPlan ?? 'none',
        hasPostgradLoan: Boolean(input.hasPostgradLoan),
      })
    : null;

  let insideIr35Estimate: InsideIr35Estimate | null = null;
  if (input.compareInsideIr35) {
    const available = tax.taxableSelfEmployedProfitPence;
    const config = getTaxYearConfig(taxYearId);
    const erSt = config.employerNi.secondaryThresholdAnnualPence;
    const erRate = config.employerNi.rate;

    // Solve deemedGross + max(0, deemedGross - erSt) * erRate <= available
    let deemedGross = available;
    let employerNi = 0;
    if (available > erSt) {
      deemedGross = Math.floor(
        new Decimal(available)
          .plus(new Decimal(erSt).mul(erRate))
          .div(new Decimal(1).plus(erRate))
          .toNumber(),
      );
      employerNi = Math.max(0, available - deemedGross);
    }

    const payePayroll = calculateEmployeePayroll({
      taxYearId,
      annualGrossSalaryPence: deemedGross,
      region: input.region,
      undergradPlan: input.undergradPlan ?? 'none',
      hasPostgradLoan: Boolean(input.hasPostgradLoan),
    });

    const totalTaxAndNi =
      employerNi +
      payePayroll.incomeTaxAnnualPence +
      payePayroll.employeeNiAnnualPence +
      payePayroll.studentLoanAnnualPence;
    const netTakeHome = Math.max(0, available - totalTaxAndNi);

    insideIr35Estimate = {
      availableContractProfitPence: available,
      deemedGrossPayeSalaryPence: deemedGross,
      employerNiPence: employerNi,
      incomeTaxPence: payePayroll.incomeTaxAnnualPence,
      employeeClass1NiPence: payePayroll.employeeNiAnnualPence,
      studentLoanPence: payePayroll.studentLoanAnnualPence,
      totalTaxAndNiPence: totalTaxAndNi,
      netTakeHomePence: netTakeHome,
      effectiveRate: available > 0 ? totalTaxAndNi / available : 0,
    };
  }

  const effectiveNetDailyPence =
    billableDaysPerYear > 0
      ? roundHalfUpPence(new Decimal(tax.netSelfEmployedProfitAfterTaxPence).div(billableDaysPerYear))
      : 0;
  const effectiveNetHourlyPence =
    billableHoursPerYear > 0
      ? roundHalfUpPence(
          new Decimal(tax.netSelfEmployedProfitAfterTaxPence).div(billableHoursPerYear),
        )
      : 0;

  return {
    taxYearId,
    incomeMode,
    derivedGrossTurnoverPence,
    billableDaysPerYear,
    billableHoursPerYear,
    tax,
    ltdComparison,
    insideIr35Estimate,
    effectiveNetHourlyPence,
    effectiveNetDailyPence,
  };
}
