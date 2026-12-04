export type TaxYearId = '2026-27';

export type TaxRegion = 'rUK' | 'scotland';

export type PayPeriod =
  | 'annual'
  | 'monthly'
  | 'fourWeekly'
  | 'weekly'
  | 'daily'
  | 'hourly';

export type PensionSchemeType =
  | 'none'
  | 'net-pay'
  | 'relief-at-source'
  | 'salary-sacrifice';

export type StudentLoanPlan = 'none' | 'plan1' | 'plan2' | 'plan4' | 'plan5';

export interface TaxBandConfig {
  id: string;
  name: string;
  rate: number;
  /** Width of taxable income covered by this band in GBP; null means unlimited top band */
  width: number | null;
}

export interface TeachersPensionTier {
  label: string;
  minSalary: number;
  maxSalary: number | null;
  rate: number;
}

export interface TaxYearConfig {
  id: TaxYearId;
  label: string;
  effectiveFrom: string;
  effectiveTo: string;
  lastUpdated: string;
  defaultTaxCode: string;
  personalAllowance: {
    standard: number;
    taperThreshold: number;
    /** Income level at which Personal Allowance reaches £0 for standard 1257L (£125,140) */
    taperZeroAt: number;
    taperRatio: number; // £1 lost for every £2 over threshold (0.5)
  };
  incomeTax: Record<TaxRegion, {
    label: string;
    bands: TaxBandConfig[];
  }>;
  nationalInsurance: {
    primaryThresholdAnnual: number;
    primaryThresholdMonthly: number;
    primaryThresholdWeekly: number;
    upperEarningsLimitAnnual: number;
    upperEarningsLimitMonthly: number;
    upperEarningsLimitWeekly: number;
    mainRate: number;
    upperRate: number;
  };
  studentLoans: Record<Exclude<StudentLoanPlan, 'none'> | 'postgrad', {
    id: Exclude<StudentLoanPlan, 'none'> | 'postgrad';
    name: string;
    annualThreshold: number;
    monthlyThreshold: number;
    weeklyThreshold: number;
    rate: number;
  }>;
  defaults: {
    hoursPerWeek: number;
    daysPerWeek: number;
    weeksPerYear: number;
    monthsPerYear: number;
    fourWeeklyPeriodsPerYear: number;
  };
  teachersPensionEAndW: TeachersPensionTier[];
}

export const DEFAULT_TAX_YEAR: TaxYearId = '2026-27';

/**
 * Single source of truth for UK 2026/27 tax rates and thresholds (6 April 2026 – 5 April 2027).
 *
 * Pre-publish HMRC / gov.scot verification notes:
 * - Personal Allowance (£12,570) & rUK bands (20%/40%/45%, £37,700 basic width, £125,140 additional): frozen until April 2028 (gov.uk/income-tax-rates).
 * - Scotland 2026/27 bands (19%/20%/21%/42%/45%/48%): verify annually against gov.scot Scottish Budget / gov.uk/scottish-income-tax.
 * - Class 1 Employee NI (Category A): PT £12,570 (£242/wk, £1,048/mo), UEL £50,270 (£967/wk, £4,189/mo), 8% / 2%: verify against gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027.
 * - Student Loans 2026/27: Plan 1 £26,900, Plan 2 £29,385, Plan 4 £33,795, Plan 5 £25,000 (all 9%), Postgrad £21,000 (6%): verify against gov.uk/repaying-your-student-loan/what-you-pay.
 * - Teachers' Pension Scheme E&W tiers from 1 April 2026: verify annually against teacherspensions.co.uk.
 */
export const TAX_YEARS: Record<TaxYearId, TaxYearConfig> = {
  '2026-27': {
    id: '2026-27',
    label: '2026/27',
    effectiveFrom: '6 April 2026',
    effectiveTo: '5 April 2027',
    lastUpdated: '6 April 2026',
    defaultTaxCode: '1257L',
    personalAllowance: {
      standard: 12570,
      taperThreshold: 100000,
      taperZeroAt: 125140,
      taperRatio: 0.5,
    },
    incomeTax: {
      rUK: {
        label: 'England, Wales & Northern Ireland',
        bands: [
          { id: 'basic', name: 'Basic rate', rate: 0.20, width: 37700 },
          { id: 'higher', name: 'Higher rate', rate: 0.40, width: 87440 },
          { id: 'additional', name: 'Additional rate', rate: 0.45, width: null },
        ],
      },
      scotland: {
        label: 'Scotland',
        bands: [
          { id: 'starter', name: 'Starter rate', rate: 0.19, width: 3967 },
          { id: 'basic', name: 'Basic rate', rate: 0.20, width: 12989 },
          { id: 'intermediate', name: 'Intermediate rate', rate: 0.21, width: 14136 },
          { id: 'higher', name: 'Higher rate', rate: 0.42, width: 31338 },
          { id: 'advanced', name: 'Advanced rate', rate: 0.45, width: 62710 },
          { id: 'top', name: 'Top rate', rate: 0.48, width: null },
        ],
      },
    },
    nationalInsurance: {
      primaryThresholdAnnual: 12570,
      primaryThresholdMonthly: 1048,
      primaryThresholdWeekly: 242,
      upperEarningsLimitAnnual: 50270,
      upperEarningsLimitMonthly: 4189,
      upperEarningsLimitWeekly: 967,
      mainRate: 0.08,
      upperRate: 0.02,
    },
    studentLoans: {
      plan1: {
        id: 'plan1',
        name: 'Plan 1',
        annualThreshold: 26900,
        monthlyThreshold: 2241.66,
        weeklyThreshold: 517.30,
        rate: 0.09,
      },
      plan2: {
        id: 'plan2',
        name: 'Plan 2',
        annualThreshold: 29385,
        monthlyThreshold: 2448.75,
        weeklyThreshold: 565.09,
        rate: 0.09,
      },
      plan4: {
        id: 'plan4',
        name: 'Plan 4 (Scotland)',
        annualThreshold: 33795,
        monthlyThreshold: 2816.25,
        weeklyThreshold: 649.90,
        rate: 0.09,
      },
      plan5: {
        id: 'plan5',
        name: 'Plan 5',
        annualThreshold: 25000,
        monthlyThreshold: 2083.33,
        weeklyThreshold: 480.76,
        rate: 0.09,
      },
      postgrad: {
        id: 'postgrad',
        name: 'Postgraduate Loan',
        annualThreshold: 21000,
        monthlyThreshold: 1750.00,
        weeklyThreshold: 403.84,
        rate: 0.06,
      },
    },
    defaults: {
      hoursPerWeek: 37.5,
      daysPerWeek: 5,
      weeksPerYear: 52,
      monthsPerYear: 12,
      fourWeeklyPeriodsPerYear: 13,
    },
    teachersPensionEAndW: [
      { label: 'Up to £36,198.99', minSalary: 0, maxSalary: 36198.99, rate: 0.074 },
      { label: '£36,199 to £48,727.99', minSalary: 36199, maxSalary: 48727.99, rate: 0.089 },
      { label: '£48,728 to £57,776.99', minSalary: 48728, maxSalary: 57776.99, rate: 0.099 },
      { label: '£57,777 to £76,572.99', minSalary: 57777, maxSalary: 76572.99, rate: 0.105 },
      { label: '£76,573 to £104,413.99', minSalary: 76573, maxSalary: 104413.99, rate: 0.116 },
      { label: '£104,414 and above', minSalary: 104414, maxSalary: null, rate: 0.120 },
    ],
  },
};

export const EXAMPLE_SALARIES = [
  20000, 25000, 30000, 35000, 40000, 50000, 60000, 80000, 100000,
] as const;

export const PROGRAMMATIC_SALARIES: number[] = Array.from(
  { length: (150000 - 15000) / 5000 + 1 },
  (_, index) => 15000 + index * 5000,
);
