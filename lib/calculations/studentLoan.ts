import Decimal from 'decimal.js';
import { roundHalfUpPence } from '@/lib/formatting/money';
import type { StudentLoanPlanId, TaxYearConfig } from '@/lib/tax/types';

export type UndergraduatePlan = 'none' | 'plan1' | 'plan2' | 'plan4' | 'plan5';

export interface StudentLoanBreakdown {
  undergradPlan: UndergraduatePlan;
  hasPostgradLoan: boolean;
  undergradAnnualPence: number;
  postgradAnnualPence: number;
  totalAnnualPence: number;
  totalMonthlyPence: number;
  totalWeeklyPence: number;
}

export interface StudentLoanCalculationOptions {
  roundToWholePounds?: boolean;
}

function calculatePlanAnnualPence(
  annualEarningsPence: number,
  planId: StudentLoanPlanId,
  config: TaxYearConfig,
  roundToWholePounds: boolean,
): number {
  const plan = config.studentLoans[planId];
  const excess = Math.max(0, annualEarningsPence - plan.annualThresholdPence);
  if (excess <= 0) return 0;
  if (!roundToWholePounds) {
    return roundHalfUpPence(new Decimal(excess).mul(plan.rate));
  }
  // HMRC payroll student loan deductions round down to nearest whole pound
  return new Decimal(excess).mul(plan.rate).div(100).floor().mul(100).toNumber();
}

export function calculateStudentLoanRepayments(
  annualGrossForStudentLoanPence: number,
  undergradPlan: UndergraduatePlan,
  hasPostgradLoan: boolean,
  config: TaxYearConfig,
  options?: StudentLoanCalculationOptions,
): StudentLoanBreakdown {
  const safeEarnings = Math.max(0, Math.round(annualGrossForStudentLoanPence));
  const roundToWholePounds = options?.roundToWholePounds ?? true;

  const undergradAnnualPence =
    undergradPlan === 'none'
      ? 0
      : calculatePlanAnnualPence(safeEarnings, undergradPlan, config, roundToWholePounds);

  const postgradAnnualPence = hasPostgradLoan
    ? calculatePlanAnnualPence(safeEarnings, 'postgrad', config, roundToWholePounds)
    : 0;

  const totalAnnualPence = undergradAnnualPence + postgradAnnualPence;

  return {
    undergradPlan,
    hasPostgradLoan,
    undergradAnnualPence,
    postgradAnnualPence,
    totalAnnualPence,
    totalMonthlyPence: Math.floor(totalAnnualPence / 12),
    totalWeeklyPence: Math.floor(totalAnnualPence / 52),
  };
}
