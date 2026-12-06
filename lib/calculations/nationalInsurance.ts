import Decimal from 'decimal.js';
import { roundHalfUpPence } from '@/lib/formatting/money';
import type { TaxYearConfig } from '@/lib/tax/types';

export type NiPayPeriod = 'annual' | 'monthly' | 'fortnightly' | 'weekly';

export type NiCategoryLetter = 'A' | 'B' | 'C' | 'H' | 'J' | 'M' | 'V' | 'Z';

export type EmployerNiCategory = NiCategoryLetter;

export type NiCalculationMode = 'employee' | 'employer' | 'self-employed' | 'voluntary';

export type SelfEmployedNiInputBasis = 'profit' | 'turnover';

export interface NiCategoryMetadata {
  letter: NiCategoryLetter;
  label: string;
  description: string;
  employeeSummary: string;
  employerSummary: string;
}

export const NI_CATEGORY_METADATA: Record<NiCategoryLetter, NiCategoryMetadata> = {
  A: {
    letter: 'A',
    label: 'Category A — Standard employee',
    description: 'Most UK employees aged 21 to State Pension age.',
    employeeSummary: '8% (£12,570–£50,270) + 2% (>£50,270)',
    employerSummary: '15% above £5,000 Secondary Threshold',
  },
  B: {
    letter: 'B',
    label: 'Category B — Married women / widows reduced rate',
    description: 'Valid pre-1977 reduced-rate election certificate only.',
    employeeSummary: '1.85% (£12,570–£50,270) + 2% (>£50,270)',
    employerSummary: '15% above £5,000 Secondary Threshold',
  },
  C: {
    letter: 'C',
    label: 'Category C — Over State Pension age',
    description: 'Employees over State Pension age pay 0% Class 1 NI.',
    employeeSummary: '0% Employee NI across all earnings',
    employerSummary: '15% above £5,000 Secondary Threshold',
  },
  H: {
    letter: 'H',
    label: 'Category H — Apprentice under 25',
    description: 'Employer pays 0% up to £50,270; employee pays standard 8% / 2%.',
    employeeSummary: '8% (£12,570–£50,270) + 2% (>£50,270)',
    employerSummary: '0% up to £50,270 UST, then 15% above',
  },
  J: {
    letter: 'J',
    label: 'Category J — Deferred NI (multiple employments)',
    description: 'Certificate of deferment when already paying full NI elsewhere.',
    employeeSummary: '2% on all earnings above £12,570',
    employerSummary: '15% above £5,000 Secondary Threshold',
  },
  M: {
    letter: 'M',
    label: 'Category M — Employee under 21',
    description: 'Employer pays 0% up to £50,270; employee pays standard 8% / 2%.',
    employeeSummary: '8% (£12,570–£50,270) + 2% (>£50,270)',
    employerSummary: '0% up to £50,270 UST, then 15% above',
  },
  V: {
    letter: 'V',
    label: 'Category V — Qualifying armed forces veteran (Year 1)',
    description: 'First 12 months of civilian employment: employer relief up to £50,270.',
    employeeSummary: '8% (£12,570–£50,270) + 2% (>£50,270)',
    employerSummary: '0% up to £50,270 UST, then 15% above',
  },
  Z: {
    letter: 'Z',
    label: 'Category Z — Under 21 with deferred NI',
    description: 'Employee under 21 holding a NI deferment certificate.',
    employeeSummary: '2% above £12,570',
    employerSummary: '0% up to £50,270 UST, then 15% above',
  },
};

export interface Class1EmployeeNiResult {
  period: NiPayPeriod;
  category: NiCategoryLetter;
  periodEarningsPence: number;
  lowerEarningsLimitPence: number;
  primaryThresholdPence: number;
  upperEarningsLimitPence: number;
  lelQualified: boolean;
  abovePtPence: number;
  mainBandPence: number;
  upperBandPence: number;
  mainBandRate: number;
  upperBandRate: number;
  mainBandNiPence: number;
  upperBandNiPence: number;
  periodNiPence: number;
  weeklyEquivalentNiPence: number;
  fortnightlyEquivalentNiPence: number;
  monthlyEquivalentNiPence: number;
  annualEquivalentNiPence: number;
  effectiveRate: number;
  remainingPayAfterNiPence: number;
  standardCatAPeriodNiPence: number;
  categorySavingsAnnualPence: number;
}

export interface Class1EmployerNiResult {
  period: NiPayPeriod;
  category: NiCategoryLetter;
  periodEarningsPence: number;
  effectiveThresholdPence: number;
  chargeableEarningsPence: number;
  periodEmployerNiBeforeAllowancePence: number;
  annualEmployerNiBeforeAllowancePence: number;
  weeklyEquivalentNiBeforeAllowancePence: number;
  monthlyEquivalentNiBeforeAllowancePence: number;
  employmentAllowanceUsedPence: number;
  annualEmployerNiDuePence: number;
  weeklyEmployerNiDuePence: number;
  monthlyEmployerNiDuePence: number;
  effectiveRate: number;
}

export interface SelfEmployedNiResult {
  annualProfitPence: number;
  class4MainBandPence: number;
  class4UpperBandPence: number;
  class4MainNiPence: number;
  class4UpperNiPence: number;
  class4NiPence: number;
  class2CreditProtected: boolean;
  class2VoluntaryAnnualPence: number;
  totalSelfEmployedNiPence: number;
  weeklyEquivalentNiPence: number;
  monthlyEquivalentNiPence: number;
  effectiveRate: number;
  remainingProfitAfterNiPence: number;
}

export interface VoluntaryClass3NiResult {
  weeks: number;
  weeklyRatePence: number;
  totalAnnualPence: number;
  monthlyEquivalentPence: number;
}

export function getPeriodMultiplier(period: NiPayPeriod): number {
  if (period === 'monthly') return 12;
  if (period === 'fortnightly') return 26;
  if (period === 'weekly') return 52;
  return 1;
}

export function getEmployeeRatesForCategory(
  category: NiCategoryLetter,
  config: TaxYearConfig,
): { mainRate: number; upperRate: number } {
  const ni = config.employeeNi;
  if (category === 'C') {
    return { mainRate: 0, upperRate: 0 };
  }
  if (category === 'B') {
    return { mainRate: ni.categoryBMainRate, upperRate: ni.upperRate };
  }
  if (category === 'J' || category === 'Z') {
    return { mainRate: ni.categoryJDeferredRate, upperRate: ni.upperRate };
  }
  return { mainRate: ni.mainRate, upperRate: ni.upperRate };
}

export function isEmployerUpperSecondaryZeroCategory(category: NiCategoryLetter): boolean {
  return category === 'H' || category === 'M' || category === 'V' || category === 'Z';
}

export function calculateClass1EmployeeNi(
  periodEarningsPence: number,
  period: NiPayPeriod,
  config: TaxYearConfig,
  category: NiCategoryLetter = 'A',
): Class1EmployeeNiResult {
  const safeEarnings = Math.max(0, Math.round(periodEarningsPence));
  const ni = config.employeeNi;
  const multiplier = getPeriodMultiplier(period);

  const lel =
    period === 'monthly'
      ? ni.lowerEarningsLimitMonthlyPence
      : period === 'fortnightly'
        ? ni.lowerEarningsLimitFortnightlyPence
        : period === 'weekly'
          ? ni.lowerEarningsLimitWeeklyPence
          : ni.lowerEarningsLimitAnnualPence;

  const pt =
    period === 'monthly'
      ? ni.primaryThresholdMonthlyPence
      : period === 'fortnightly'
        ? ni.primaryThresholdFortnightlyPence
        : period === 'weekly'
          ? ni.primaryThresholdWeeklyPence
          : ni.primaryThresholdAnnualPence;

  const uel =
    period === 'monthly'
      ? ni.upperEarningsLimitMonthlyPence
      : period === 'fortnightly'
        ? ni.upperEarningsLimitFortnightlyPence
        : period === 'weekly'
          ? ni.upperEarningsLimitWeeklyPence
          : ni.upperEarningsLimitAnnualPence;

  const abovePtPence = Math.max(0, safeEarnings - pt);
  const mainBandPence = Math.max(0, Math.min(safeEarnings, uel) - pt);
  const upperBandPence = Math.max(0, safeEarnings - uel);

  const { mainRate, upperRate } = getEmployeeRatesForCategory(category, config);
  const mainBandNiPence = roundHalfUpPence(new Decimal(mainBandPence).mul(mainRate));
  const upperBandNiPence = roundHalfUpPence(new Decimal(upperBandPence).mul(upperRate));
  const periodNiPence = mainBandNiPence + upperBandNiPence;

  const standardMainNi = roundHalfUpPence(new Decimal(mainBandPence).mul(ni.mainRate));
  const standardUpperNi = roundHalfUpPence(new Decimal(upperBandPence).mul(ni.upperRate));
  const standardCatAPeriodNiPence = standardMainNi + standardUpperNi;

  const annualEquivalentNiPence = periodNiPence * multiplier;

  return {
    period,
    category,
    periodEarningsPence: safeEarnings,
    lowerEarningsLimitPence: lel,
    primaryThresholdPence: pt,
    upperEarningsLimitPence: uel,
    lelQualified: safeEarnings >= lel,
    abovePtPence,
    mainBandPence,
    upperBandPence,
    mainBandRate: mainRate,
    upperBandRate: upperRate,
    mainBandNiPence,
    upperBandNiPence,
    periodNiPence,
    weeklyEquivalentNiPence: Math.round(annualEquivalentNiPence / 52),
    fortnightlyEquivalentNiPence: Math.round(annualEquivalentNiPence / 26),
    monthlyEquivalentNiPence: Math.round(annualEquivalentNiPence / 12),
    annualEquivalentNiPence,
    effectiveRate: safeEarnings > 0 ? periodNiPence / safeEarnings : 0,
    remainingPayAfterNiPence: Math.max(0, safeEarnings - periodNiPence),
    standardCatAPeriodNiPence,
    categorySavingsAnnualPence: (standardCatAPeriodNiPence - periodNiPence) * multiplier,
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
      : period === 'fortnightly'
        ? empNi.secondaryThresholdFortnightlyPence
        : period === 'weekly'
          ? empNi.secondaryThresholdWeeklyPence
          : empNi.secondaryThresholdAnnualPence;

  const ust =
    period === 'monthly'
      ? config.employeeNi.upperEarningsLimitMonthlyPence
      : period === 'fortnightly'
        ? config.employeeNi.upperEarningsLimitFortnightlyPence
        : period === 'weekly'
          ? config.employeeNi.upperEarningsLimitWeeklyPence
          : empNi.under21UpperSecondaryThresholdAnnualPence;

  const effectiveThresholdPence = isEmployerUpperSecondaryZeroCategory(category) ? ust : st;
  const chargeableEarningsPence = Math.max(0, safeEarnings - effectiveThresholdPence);
  const periodNi = roundHalfUpPence(new Decimal(chargeableEarningsPence).mul(empNi.rate));
  const annualBeforeAllowance = periodNi * multiplier;

  const allowanceUsed = applyEmploymentAllowance
    ? Math.min(annualBeforeAllowance, empNi.employmentAllowanceAnnualPence)
    : 0;
  const annualDue = Math.max(0, annualBeforeAllowance - allowanceUsed);
  const annualEarnings = safeEarnings * multiplier;

  return {
    period,
    category,
    periodEarningsPence: safeEarnings,
    effectiveThresholdPence,
    chargeableEarningsPence,
    periodEmployerNiBeforeAllowancePence: periodNi,
    annualEmployerNiBeforeAllowancePence: annualBeforeAllowance,
    weeklyEquivalentNiBeforeAllowancePence: Math.round(annualBeforeAllowance / 52),
    monthlyEquivalentNiBeforeAllowancePence: Math.round(annualBeforeAllowance / 12),
    employmentAllowanceUsedPence: allowanceUsed,
    annualEmployerNiDuePence: annualDue,
    weeklyEmployerNiDuePence: Math.round(annualDue / 52),
    monthlyEmployerNiDuePence: Math.round(annualDue / 12),
    effectiveRate: annualEarnings > 0 ? annualDue / annualEarnings : 0,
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

  const class4MainNiPence = roundHalfUpPence(new Decimal(class4MainBandPence).mul(se.class4MainRate));
  const class4UpperNiPence = roundHalfUpPence(
    new Decimal(class4UpperBandPence).mul(se.class4UpperRate),
  );
  const class4NiPence = class4MainNiPence + class4UpperNiPence;

  const class2CreditProtected = safeProfit >= se.class2SmallProfitsThresholdPence;
  const class2VoluntaryAnnualPence =
    !class2CreditProtected && includeVoluntaryClass2IfBelowThreshold
      ? se.class2WeeklyRatePence * 52
      : 0;
  const totalSelfEmployedNiPence = class4NiPence + class2VoluntaryAnnualPence;

  return {
    annualProfitPence: safeProfit,
    class4MainBandPence,
    class4UpperBandPence,
    class4MainNiPence,
    class4UpperNiPence,
    class4NiPence,
    class2CreditProtected,
    class2VoluntaryAnnualPence,
    totalSelfEmployedNiPence,
    weeklyEquivalentNiPence: Math.round(totalSelfEmployedNiPence / 52),
    monthlyEquivalentNiPence: Math.round(totalSelfEmployedNiPence / 12),
    effectiveRate: safeProfit > 0 ? totalSelfEmployedNiPence / safeProfit : 0,
    remainingProfitAfterNiPence: Math.max(0, safeProfit - totalSelfEmployedNiPence),
  };
}

export function calculateVoluntaryClass3Ni(
  weeks: number,
  config: TaxYearConfig,
): VoluntaryClass3NiResult {
  const safeWeeks = Math.max(0, Math.min(52, Math.round(weeks)));
  const weeklyRatePence = config.selfEmployedNi.class3WeeklyRatePence;
  const totalAnnualPence = safeWeeks * weeklyRatePence;

  return {
    weeks: safeWeeks,
    weeklyRatePence,
    totalAnnualPence,
    monthlyEquivalentPence: Math.round(totalAnnualPence / 12),
  };
}

export interface NationalInsuranceSummaryInput {
  mode: NiCalculationMode;
  period: NiPayPeriod;
  grossAmountPence: number;
  category: NiCategoryLetter;
  salarySacrificePeriodPence: number;
  applyEmploymentAllowance: boolean;
  selfEmployedInputBasis: SelfEmployedNiInputBasis;
  allowableExpensesPence: number;
  useTradingAllowance: boolean;
  includeVoluntaryClass2: boolean;
  voluntaryClass3Weeks: number;
  config: TaxYearConfig;
}

export interface NationalInsuranceSummaryResult {
  mode: NiCalculationMode;
  period: NiPayPeriod;
  periodMultiplier: number;
  grossInputPence: number;
  clampedSacrificePeriodPence: number;
  postSacrificePeriodPayPence: number;
  annualisedPostSacrificePayPence: number;
  nlwFullTimeAnnualFloorPence: number;
  belowNlwSacrificeFloor: boolean;
  employeePreSacrifice: Class1EmployeeNiResult;
  employeePostSacrifice: Class1EmployeeNiResult;
  employerPreSacrifice: Class1EmployerNiResult;
  employerPostSacrifice: Class1EmployerNiResult;
  employeeNiSavedPeriodPence: number;
  employeeNiSavedAnnualPence: number;
  employerNiSavedPeriodPence: number;
  employerNiSavedAnnualPence: number;
  combinedNiSavedAnnualPence: number;
  selfEmployedTurnoverPence: number;
  selfEmployedDeductionAppliedPence: number;
  selfEmployedTradingAllowanceUsed: boolean;
  selfEmployed: SelfEmployedNiResult;
  voluntaryClass3: VoluntaryClass3NiResult;
}

export function calculateNationalInsuranceSummary(
  input: NationalInsuranceSummaryInput,
): NationalInsuranceSummaryResult {
  const { config, period, category } = input;
  const multiplier = getPeriodMultiplier(period);
  const safeGross = Math.max(0, Math.round(input.grossAmountPence));
  const clampedSacrifice = Math.min(
    safeGross,
    Math.max(0, Math.round(input.salarySacrificePeriodPence)),
  );
  const postSacrificePay = Math.max(0, safeGross - clampedSacrifice);
  const annualisedPostSacrifice = postSacrificePay * multiplier;
  const nlwFullTimeAnnualFloorPence = Math.round(
    config.minimumWage.nationalLivingWage21PlusPence * 37.5 * 52,
  );
  const belowNlwSacrificeFloor =
    clampedSacrifice > 0 && annualisedPostSacrifice < nlwFullTimeAnnualFloorPence;

  const employeePreSacrifice = calculateClass1EmployeeNi(safeGross, period, config, category);
  const employeePostSacrifice = calculateClass1EmployeeNi(
    postSacrificePay,
    period,
    config,
    category,
  );

  const employerPreSacrifice = calculateClass1EmployerNi(
    safeGross,
    period,
    category,
    input.applyEmploymentAllowance,
    config,
  );
  const employerPostSacrifice = calculateClass1EmployerNi(
    postSacrificePay,
    period,
    category,
    input.applyEmploymentAllowance,
    config,
  );

  const employeeNiSavedPeriodPence = Math.max(
    0,
    employeePreSacrifice.periodNiPence - employeePostSacrifice.periodNiPence,
  );
  const employeeNiSavedAnnualPence = employeeNiSavedPeriodPence * multiplier;

  const employerNiSavedPeriodPence = Math.max(
    0,
    employerPreSacrifice.periodEmployerNiBeforeAllowancePence -
      employerPostSacrifice.periodEmployerNiBeforeAllowancePence,
  );
  const employerNiSavedAnnualPence = Math.max(
    0,
    employerPreSacrifice.annualEmployerNiBeforeAllowancePence -
      employerPostSacrifice.annualEmployerNiBeforeAllowancePence,
  );

  let selfEmployedProfit = safeGross;
  let selfEmployedDeductionApplied = 0;
  let selfEmployedTradingAllowanceUsed = false;

  if (input.selfEmployedInputBasis === 'turnover') {
    const safeExpenses = Math.max(0, Math.round(input.allowableExpensesPence));
    if (input.useTradingAllowance && safeGross > 0) {
      const allowance = Math.min(safeGross, config.selfEmployedNi.tradingAllowanceAnnualPence);
      if (allowance >= safeExpenses) {
        selfEmployedDeductionApplied = allowance;
        selfEmployedTradingAllowanceUsed = true;
      } else {
        selfEmployedDeductionApplied = Math.min(safeGross, safeExpenses);
      }
    } else {
      selfEmployedDeductionApplied = Math.min(safeGross, safeExpenses);
    }
    selfEmployedProfit = Math.max(0, safeGross - selfEmployedDeductionApplied);
  }

  const selfEmployed = calculateSelfEmployedNi(
    selfEmployedProfit,
    input.includeVoluntaryClass2,
    config,
  );

  const voluntaryClass3 = calculateVoluntaryClass3Ni(input.voluntaryClass3Weeks, config);

  return {
    mode: input.mode,
    period,
    periodMultiplier: multiplier,
    grossInputPence: safeGross,
    clampedSacrificePeriodPence: clampedSacrifice,
    postSacrificePeriodPayPence: postSacrificePay,
    annualisedPostSacrificePayPence: annualisedPostSacrifice,
    nlwFullTimeAnnualFloorPence,
    belowNlwSacrificeFloor,
    employeePreSacrifice,
    employeePostSacrifice,
    employerPreSacrifice,
    employerPostSacrifice,
    employeeNiSavedPeriodPence,
    employeeNiSavedAnnualPence,
    employerNiSavedPeriodPence,
    employerNiSavedAnnualPence,
    combinedNiSavedAnnualPence: employeeNiSavedAnnualPence + employerNiSavedAnnualPence,
    selfEmployedTurnoverPence: safeGross,
    selfEmployedDeductionAppliedPence: selfEmployedDeductionApplied,
    selfEmployedTradingAllowanceUsed,
    selfEmployed,
    voluntaryClass3,
  };
}

export type EmployerNiPayrollMode = 'single' | 'workforce';
export type EmployerNiEmploymentType = 'standard' | 'director' | 'part-time';

export const APPRENTICESHIP_LEVY_RATE = 0.005;
export const APPRENTICESHIP_LEVY_THRESHOLD_ANNUAL_PENCE = 3_000_000_00; // £3,000,000
export const APPRENTICESHIP_LEVY_ALLOWANCE_ANNUAL_PENCE = 15_000_00; // £15,000

export interface EmployerNiStaffGroupInput {
  id?: string;
  label?: string;
  grossPayPeriodPence: number;
  employeeCount: number;
  category: EmployerNiCategory;
  employmentType?: EmployerNiEmploymentType;
  isDirector?: boolean;
  salarySacrificePeriodPence?: number;
}

export interface EmployerNiPayrollInput {
  mode: EmployerNiPayrollMode;
  period: NiPayPeriod;
  staffGroups: EmployerNiStaffGroupInput[];
  applyEmploymentAllowance: boolean;
  isSoleDirectorCompany?: boolean;
  includeApprenticeshipLevy?: boolean;
  config: TaxYearConfig;
}

export interface EmployerNiStaffGroupResult {
  id: string;
  label: string;
  employeeCount: number;
  category: EmployerNiCategory;
  isDirector: boolean;
  employmentType: EmployerNiEmploymentType;
  grossPayPeriodPence: number;
  salarySacrificePeriodPence: number;
  niAblePayPeriodPence: number;
  annualGrossPayPerEmployeePence: number;
  annualNiAblePayPerEmployeePence: number;
  effectiveAnnualThresholdPence: number;
  annualChargeablePerEmployeePence: number;
  employerNiPerEmployeePeriodPence: number;
  employerNiPerEmployeeAnnualPence: number;
  employeeNiPerEmployeeAnnualPence: number;
  groupAnnualNiAblePayrollPence: number;
  groupAnnualEmployerNiBeforeAllowancePence: number;
  groupAnnualEmployeeNiPence: number;
  groupAnnualEmployerNiSavedBySacrificePence: number;
  belowNlwSacrificeFloor: boolean;
}

export interface EmployerNiPayrollResult {
  mode: EmployerNiPayrollMode;
  period: NiPayPeriod;
  periodMultiplier: number;
  staffGroups: EmployerNiStaffGroupResult[];
  totalEmployees: number;
  hasAnyDirector: boolean;
  totalAnnualGrossPayrollBeforeSacrificePence: number;
  totalAnnualSalarySacrificePence: number;
  totalAnnualNiAblePayrollPence: number;
  totalAnnualEmployerNiBeforeAllowancePence: number;
  weeklyEmployerNiBeforeAllowancePence: number;
  monthlyEmployerNiBeforeAllowancePence: number;
  applyEmploymentAllowanceRequested: boolean;
  employmentAllowanceEligible: boolean;
  employmentAllowanceIneligibleReason: string | null;
  employmentAllowanceMaxAnnualPence: number;
  employmentAllowanceUsedPence: number;
  employmentAllowanceRemainingPence: number;
  totalAnnualEmployerNiAfterAllowancePence: number;
  weeklyEmployerNiDuePence: number;
  fortnightlyEmployerNiDuePence: number;
  monthlyEmployerNiDuePence: number;
  totalAnnualEmployeeNiPence: number;
  monthlyEmployeeNiPence: number;
  totalAnnualEmployerNiSavedBySacrificePence: number;
  includeApprenticeshipLevy: boolean;
  exceedsApprenticeshipLevyThreshold: boolean;
  apprenticeshipLevyAnnualPence: number;
  apprenticeshipLevyIfApplicableAnnualPence: number;
  totalAnnualEmployerStatutoryPayablePence: number;
  totalAnnualPayrollPlusEmployerNiPence: number;
  effectiveEmployerNiBeforeAllowanceRate: number;
  effectiveEmployerNiAfterAllowanceRate: number;
  anyBelowNlwSacrificeFloor: boolean;
}

export function calculateEmployerNiPayroll(
  input: EmployerNiPayrollInput,
): EmployerNiPayrollResult {
  const { config, period, mode } = input;
  const multiplier = getPeriodMultiplier(period);
  const empNiConfig = config.employerNi;
  const nlwAnnualFloorPence = Math.round(
    config.minimumWage.nationalLivingWage21PlusPence * 37.5 * 52,
  );

  const safeGroups = input.staffGroups.length > 0 ? input.staffGroups : [];

  let totalEmployees = 0;
  let totalAnnualGrossPayrollBeforeSacrificePence = 0;
  let totalAnnualSalarySacrificePence = 0;
  let totalAnnualNiAblePayrollPence = 0;
  let totalAnnualEmployerNiBeforeAllowancePence = 0;
  let totalAnnualEmployeeNiPence = 0;
  let totalAnnualEmployerNiSavedBySacrificePence = 0;
  let directorAboveStCount = 0;
  let nonDirectorAboveStCount = 0;
  let hasAnyDirector = false;
  let anyBelowNlwSacrificeFloor = false;

  const staffGroups: EmployerNiStaffGroupResult[] = safeGroups.map((group, idx) => {
    const count = Math.max(0, Math.min(500, Math.round(group.employeeCount)));
    const safeGrossPeriod = Math.max(0, Math.round(group.grossPayPeriodPence));
    const safeSacrificePeriod = Math.min(
      safeGrossPeriod,
      Math.max(0, Math.round(group.salarySacrificePeriodPence ?? 0)),
    );
    const niAblePeriod = Math.max(0, safeGrossPeriod - safeSacrificePeriod);
    const employmentType: EmployerNiEmploymentType =
      group.employmentType ?? (group.isDirector ? 'director' : 'standard');
    const isDirector = group.isDirector ?? employmentType === 'director';
    if (isDirector) hasAnyDirector = true;

    const annualGrossPerEmployee = safeGrossPeriod * multiplier;
    const annualSacrificePerEmployee = safeSacrificePeriod * multiplier;
    const annualNiAblePerEmployee = niAblePeriod * multiplier;

    // Company directors are statutorily assessed using an annual earnings period
    // (£5,000 ST / £50,270 UST), whereas standard staff are assessed per pay period.
    const erPost = isDirector
      ? calculateClass1EmployerNi(annualNiAblePerEmployee, 'annual', group.category, false, config)
      : calculateClass1EmployerNi(niAblePeriod, period, group.category, false, config);

    const erPre = isDirector
      ? calculateClass1EmployerNi(annualGrossPerEmployee, 'annual', group.category, false, config)
      : calculateClass1EmployerNi(safeGrossPeriod, period, group.category, false, config);

    const eePost = isDirector
      ? calculateClass1EmployeeNi(annualNiAblePerEmployee, 'annual', config, group.category)
      : calculateClass1EmployeeNi(niAblePeriod, period, config, group.category);

    const erSavedPerEmpAnnual = Math.max(
      0,
      erPre.annualEmployerNiBeforeAllowancePence - erPost.annualEmployerNiBeforeAllowancePence,
    );

    const erPerEmpPeriod = isDirector
      ? Math.round(erPost.annualEmployerNiBeforeAllowancePence / multiplier)
      : erPost.periodEmployerNiBeforeAllowancePence;

    const effectiveAnnualThresholdPence = isEmployerUpperSecondaryZeroCategory(group.category)
      ? empNiConfig.under21UpperSecondaryThresholdAnnualPence
      : empNiConfig.secondaryThresholdAnnualPence;

    const annualChargeablePerEmp = Math.max(
      0,
      annualNiAblePerEmployee - effectiveAnnualThresholdPence,
    );

    if (annualNiAblePerEmployee > empNiConfig.secondaryThresholdAnnualPence && count > 0) {
      if (isDirector) {
        directorAboveStCount += count;
      } else {
        nonDirectorAboveStCount += count;
      }
    }

    const belowNlwSacrificeFloor =
      safeSacrificePeriod > 0 && annualNiAblePerEmployee < nlwAnnualFloorPence;
    if (belowNlwSacrificeFloor && count > 0) {
      anyBelowNlwSacrificeFloor = true;
    }

    const groupAnnualNiAble = annualNiAblePerEmployee * count;
    const groupAnnualErNi = erPost.annualEmployerNiBeforeAllowancePence * count;
    const groupAnnualEeNi = eePost.annualEquivalentNiPence * count;
    const groupAnnualErSaved = erSavedPerEmpAnnual * count;

    totalEmployees += count;
    totalAnnualGrossPayrollBeforeSacrificePence += annualGrossPerEmployee * count;
    totalAnnualSalarySacrificePence += annualSacrificePerEmployee * count;
    totalAnnualNiAblePayrollPence += groupAnnualNiAble;
    totalAnnualEmployerNiBeforeAllowancePence += groupAnnualErNi;
    totalAnnualEmployeeNiPence += groupAnnualEeNi;
    totalAnnualEmployerNiSavedBySacrificePence += groupAnnualErSaved;

    return {
      id: group.id ?? `group-${idx + 1}`,
      label: group.label?.trim() || `Staff Group ${idx + 1}`,
      employeeCount: count,
      category: group.category,
      isDirector,
      employmentType,
      grossPayPeriodPence: safeGrossPeriod,
      salarySacrificePeriodPence: safeSacrificePeriod,
      niAblePayPeriodPence: niAblePeriod,
      annualGrossPayPerEmployeePence: annualGrossPerEmployee,
      annualNiAblePayPerEmployeePence: annualNiAblePerEmployee,
      effectiveAnnualThresholdPence,
      annualChargeablePerEmployeePence: annualChargeablePerEmp,
      employerNiPerEmployeePeriodPence: erPerEmpPeriod,
      employerNiPerEmployeeAnnualPence: erPost.annualEmployerNiBeforeAllowancePence,
      employeeNiPerEmployeeAnnualPence: eePost.annualEquivalentNiPence,
      groupAnnualNiAblePayrollPence: groupAnnualNiAble,
      groupAnnualEmployerNiBeforeAllowancePence: groupAnnualErNi,
      groupAnnualEmployeeNiPence: groupAnnualEeNi,
      groupAnnualEmployerNiSavedBySacrificePence: groupAnnualErSaved,
      belowNlwSacrificeFloor,
    };
  });

  // HMRC sole-director exclusion: single-director companies where only one director
  // earns above the £5,000 Secondary Threshold (with no other non-director employees
  // above £5,000) cannot claim the £10,500 Employment Allowance.
  const autoDetectedSoleDirector =
    nonDirectorAboveStCount === 0 && directorAboveStCount === 1 && totalEmployees === 1;
  const soleDirectorBlocked = Boolean(input.isSoleDirectorCompany) || autoDetectedSoleDirector;

  const employmentAllowanceEligible = !soleDirectorBlocked;
  const employmentAllowanceIneligibleReason = soleDirectorBlocked
    ? 'Single-director limited companies where the only employee earning above the £5,000 Secondary Threshold is a director cannot claim the £10,500 Employment Allowance under HMRC rules.'
    : null;

  const maxAllowance = empNiConfig.employmentAllowanceAnnualPence;
  const employmentAllowanceUsedPence =
    input.applyEmploymentAllowance && employmentAllowanceEligible
      ? Math.min(totalAnnualEmployerNiBeforeAllowancePence, maxAllowance)
      : 0;
  const employmentAllowanceRemainingPence =
    input.applyEmploymentAllowance && employmentAllowanceEligible
      ? Math.max(0, maxAllowance - employmentAllowanceUsedPence)
      : 0;

  const totalAnnualEmployerNiAfterAllowancePence = Math.max(
    0,
    totalAnnualEmployerNiBeforeAllowancePence - employmentAllowanceUsedPence,
  );

  const exceedsApprenticeshipLevyThreshold =
    totalAnnualNiAblePayrollPence > APPRENTICESHIP_LEVY_THRESHOLD_ANNUAL_PENCE;
  const apprenticeshipLevyIfApplicableAnnualPence = exceedsApprenticeshipLevyThreshold
    ? roundHalfUpPence(
        new Decimal(totalAnnualNiAblePayrollPence - APPRENTICESHIP_LEVY_THRESHOLD_ANNUAL_PENCE).mul(
          APPRENTICESHIP_LEVY_RATE,
        ),
      )
    : 0;
  const apprenticeshipLevyAnnualPence = input.includeApprenticeshipLevy
    ? apprenticeshipLevyIfApplicableAnnualPence
    : 0;

  const totalAnnualEmployerStatutoryPayablePence =
    totalAnnualEmployerNiAfterAllowancePence + apprenticeshipLevyAnnualPence;
  const totalAnnualPayrollPlusEmployerNiPence =
    totalAnnualGrossPayrollBeforeSacrificePence + totalAnnualEmployerStatutoryPayablePence;

  return {
    mode,
    period,
    periodMultiplier: multiplier,
    staffGroups,
    totalEmployees,
    hasAnyDirector,
    totalAnnualGrossPayrollBeforeSacrificePence,
    totalAnnualSalarySacrificePence,
    totalAnnualNiAblePayrollPence,
    totalAnnualEmployerNiBeforeAllowancePence,
    weeklyEmployerNiBeforeAllowancePence: Math.round(
      totalAnnualEmployerNiBeforeAllowancePence / 52,
    ),
    monthlyEmployerNiBeforeAllowancePence: Math.round(
      totalAnnualEmployerNiBeforeAllowancePence / 12,
    ),
    applyEmploymentAllowanceRequested: input.applyEmploymentAllowance,
    employmentAllowanceEligible,
    employmentAllowanceIneligibleReason,
    employmentAllowanceMaxAnnualPence: maxAllowance,
    employmentAllowanceUsedPence,
    employmentAllowanceRemainingPence,
    totalAnnualEmployerNiAfterAllowancePence,
    weeklyEmployerNiDuePence: Math.round(totalAnnualEmployerNiAfterAllowancePence / 52),
    fortnightlyEmployerNiDuePence: Math.round(totalAnnualEmployerNiAfterAllowancePence / 26),
    monthlyEmployerNiDuePence: Math.round(totalAnnualEmployerNiAfterAllowancePence / 12),
    totalAnnualEmployeeNiPence,
    monthlyEmployeeNiPence: Math.round(totalAnnualEmployeeNiPence / 12),
    totalAnnualEmployerNiSavedBySacrificePence,
    includeApprenticeshipLevy: Boolean(input.includeApprenticeshipLevy),
    exceedsApprenticeshipLevyThreshold,
    apprenticeshipLevyAnnualPence,
    apprenticeshipLevyIfApplicableAnnualPence,
    totalAnnualEmployerStatutoryPayablePence,
    totalAnnualPayrollPlusEmployerNiPence,
    effectiveEmployerNiBeforeAllowanceRate:
      totalAnnualNiAblePayrollPence > 0
        ? totalAnnualEmployerNiBeforeAllowancePence / totalAnnualNiAblePayrollPence
        : 0,
    effectiveEmployerNiAfterAllowanceRate:
      totalAnnualNiAblePayrollPence > 0
        ? totalAnnualEmployerNiAfterAllowancePence / totalAnnualNiAblePayrollPence
        : 0,
    anyBelowNlwSacrificeFloor,
  };
}


