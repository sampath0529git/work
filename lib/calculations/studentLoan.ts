import Decimal from 'decimal.js';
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

function calculatePlanAnnualPence(
  annualEarningsPence: number,
  planId: StudentLoanPlanId,
  config: TaxYearConfig,
): number {
  const plan = config.studentLoans[planId];
  const excess = Math.max(0, annualEarningsPence - plan.annualThresholdPence);
  if (excess <= 0) return 0;
  // HMRC student loan deductions round down to whole pounds in payroll; for annual estimates round down to nearest pound (100p) or nearest penny
  return new Decimal(excess).mul(plan.rate).div(100).floor().mul(100).toNumber();
}

export function calculateStudentLoanRepayments(
  annualGrossForStudentLoanPence: number,
  undergradPlan: UndergraduatePlan,
  hasPostgradLoan: boolean,
  config: TaxYearConfig,
): StudentLoanBreakdown {
  const safeEarnings = Math.max(0, Math.round(annualGrossForStudentLoanPence));

  const undergradAnnualPence =
    undergradPlan === 'none'
      ? 0
      : calculatePlanAnnualPence(safeEarnings, undergradPlan, config);

  const postgradAnnualPence = hasPostgradLoan
    ? calculatePlanAnnualPence(safeEarnings, 'postgrad', config)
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
