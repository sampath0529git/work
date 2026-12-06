import Decimal from 'decimal.js';
import { roundHalfUpPence } from '@/lib/formatting/money';
import type { TaxYearConfig } from '@/lib/tax/types';
import {
  APPRENTICESHIP_LEVY_RATE,
  APPRENTICESHIP_LEVY_THRESHOLD_ANNUAL_PENCE,
  calculateClass1EmployerNi,
  getPeriodMultiplier,
  isEmployerUpperSecondaryZeroCategory,
  type EmployerNiCategory,
  type NiPayPeriod,
} from './nationalInsurance';
import type { PensionBaseBasis } from './payrollEngine';

export type EmploymentCostMode = 'single' | 'workforce';
export type EmploymentCostWorkerType = 'full-time' | 'part-time' | 'director';

export interface EmploymentCostStaffGroupInput {
  id?: string;
  label?: string;
  grossPayPeriodPence: number;
  annualBonusPence?: number;
  employeeCount: number;
  employmentType?: EmploymentCostWorkerType;
  isDirector?: boolean;
  category: EmployerNiCategory;
  pensionBasis?: PensionBaseBasis;
  employerPensionPercent: number;
  employeePensionPercent?: number;
  usePensionSalarySacrifice?: boolean;
  taxableBenefitsAnnualPence?: number;
  nonTaxableOverheadsAnnualPence?: number;
}

export interface EmploymentCostPayrollInput {
  mode: EmploymentCostMode;
  period: NiPayPeriod;
  staffGroups: EmploymentCostStaffGroupInput[];
  applyEmploymentAllowance: boolean;
  isSoleDirectorCompany?: boolean;
  includeApprenticeshipLevy?: boolean;
  config: TaxYearConfig;
}

export interface EmploymentCostStaffGroupResult {
  id: string;
  label: string;
  employeeCount: number;
  employmentType: EmploymentCostWorkerType;
  isDirector: boolean;
  category: EmployerNiCategory;
  pensionBasis: PensionBaseBasis;
  annualBasePayPerEmployeePence: number;
  annualBonusPerEmployeePence: number;
  annualGrossPayPerEmployeePence: number;
  pensionableEarningsPerEmployeePence: number;
  belowAutoEnrolmentTrigger: boolean;
  belowQualifyingLowerLimit: boolean;
  employerPensionPerEmployeeAnnualPence: number;
  employeePensionPerEmployeeAnnualPence: number;
  totalPensionPotPerEmployeeAnnualPence: number;
  usePensionSalarySacrifice: boolean;
  niAbleAnnualPayPerEmployeePence: number;
  effectiveAnnualNiThresholdPence: number;
  employerClass1NiBeforeAllowancePerEmployeeAnnualPence: number;
  employerNiSavedBySacrificePerEmployeeAnnualPence: number;
  taxableBenefitsPerEmployeeAnnualPence: number;
  class1ANiOnBenefitsPerEmployeeAnnualPence: number;
  nonTaxableOverheadsPerEmployeeAnnualPence: number;
  groupAnnualGrossPayPence: number;
  groupAnnualNiAblePayrollPence: number;
  groupAnnualEmployerClass1NiBeforeAllowancePence: number;
  groupAnnualClass1ANiPence: number;
  groupAnnualEmployerPensionPence: number;
  groupAnnualEmployeePensionPence: number;
  groupAnnualBenefitsPence: number;
  groupAnnualOverheadsPence: number;
  groupAnnualTotalCostBeforeEaAndLevyPence: number;
  belowNlwSacrificeFloor: boolean;
}

export interface EmploymentCostPayrollResult {
  mode: EmploymentCostMode;
  period: NiPayPeriod;
  periodMultiplier: number;
  staffGroups: EmploymentCostStaffGroupResult[];
  totalEmployees: number;
  hasAnyDirector: boolean;
  totalAnnualBaseSalariesPence: number;
  totalAnnualBonusesPence: number;
  totalAnnualGrossPayBeforeSacrificePence: number;
  totalAnnualEmployeePensionSacrificePence: number;
  totalAnnualNiAblePayrollPence: number;
  totalAnnualEmployerClass1NiBeforeAllowancePence: number;
  applyEmploymentAllowanceRequested: boolean;
  employmentAllowanceEligible: boolean;
  employmentAllowanceIneligibleReason: string | null;
  employmentAllowanceMaxAnnualPence: number;
  employmentAllowanceUsedPence: number;
  employmentAllowanceRemainingPence: number;
  totalAnnualNetEmployerClass1NiPence: number;
  totalAnnualClass1ANiOnBenefitsPence: number;
  totalAnnualEmployerNiCombinedPence: number;
  totalAnnualEmployerNiSavedBySacrificePence: number;
  totalAnnualEmployerPensionPence: number;
  totalAnnualEmployeePensionPence: number;
  totalAnnualCombinedPensionPotPence: number;
  totalAnnualTaxableBenefitsPence: number;
  totalAnnualNonTaxableOverheadsPence: number;
  includeApprenticeshipLevy: boolean;
  exceedsApprenticeshipLevyThreshold: boolean;
  apprenticeshipLevyIfApplicableAnnualPence: number;
  apprenticeshipLevyAnnualPence: number;
  totalAnnualCostToEmployerPence: number;
  monthlyTotalCostPence: number;
  fortnightlyTotalCostPence: number;
  weeklyTotalCostPence: number;
  costPerEmployeeAnnualPence: number;
  costPerEmployeeMonthlyPence: number;
  totalEmployerOnCostsAnnualPence: number;
  onCostPercentageOverGross: number;
  anyBelowAutoEnrolmentTrigger: boolean;
  anyBelowQualifyingLowerLimit: boolean;
  anyBelowNlwSacrificeFloor: boolean;
}

function getQualifyingEarningsPence(
  annualGrossPence: number,
  lowerPence: number,
  upperPence: number,
): number {
  if (annualGrossPence <= lowerPence) return 0;
  return Math.min(annualGrossPence, upperPence) - lowerPence;
}

export function calculateEmploymentCostPayroll(
  input: EmploymentCostPayrollInput,
): EmploymentCostPayrollResult {
  const { config, period, mode } = input;
  const multiplier = getPeriodMultiplier(period);
  const empNiConfig = config.employerNi;
  const pensionConfig = config.pension;
  const nlwAnnualFloorPence = Math.round(
    config.minimumWage.nationalLivingWage21PlusPence * 37.5 * 52,
  );

  let totalEmployees = 0;
  let totalAnnualBaseSalariesPence = 0;
  let totalAnnualBonusesPence = 0;
  let totalAnnualGrossPayBeforeSacrificePence = 0;
  let totalAnnualEmployeePensionSacrificePence = 0;
  let totalAnnualNiAblePayrollPence = 0;
  let totalAnnualEmployerClass1NiBeforeAllowancePence = 0;
  let totalAnnualClass1ANiOnBenefitsPence = 0;
  let totalAnnualEmployerNiSavedBySacrificePence = 0;
  let totalAnnualEmployerPensionPence = 0;
  let totalAnnualEmployeePensionPence = 0;
  let totalAnnualTaxableBenefitsPence = 0;
  let totalAnnualNonTaxableOverheadsPence = 0;
  let directorAboveStCount = 0;
  let nonDirectorAboveStCount = 0;
  let hasAnyDirector = false;
  let anyBelowAutoEnrolmentTrigger = false;
  let anyBelowQualifyingLowerLimit = false;
  let anyBelowNlwSacrificeFloor = false;

  const staffGroups: EmploymentCostStaffGroupResult[] = input.staffGroups.map((group, idx) => {
    const count = Math.max(0, Math.min(500, Math.round(group.employeeCount)));
    const safeBasePeriod = Math.max(0, Math.round(group.grossPayPeriodPence));
    const annualBasePerEmp = safeBasePeriod * multiplier;
    const annualBonusPerEmp = Math.max(0, Math.round(group.annualBonusPence ?? 0));
    const annualGrossPerEmp = annualBasePerEmp + annualBonusPerEmp;

    const employmentType: EmploymentCostWorkerType =
      group.employmentType ?? (group.isDirector ? 'director' : 'full-time');
    const isDirector = group.isDirector ?? employmentType === 'director';
    if (isDirector) hasAnyDirector = true;

    const pensionBasis: PensionBaseBasis = group.pensionBasis ?? 'qualifying-earnings';
    const erPct = Math.max(0, Math.min(100, group.employerPensionPercent)) / 100;
    const eePct = Math.max(0, Math.min(100, group.employeePensionPercent ?? 5)) / 100;

    const pensionableBase =
      pensionBasis === 'qualifying-earnings'
        ? getQualifyingEarningsPence(
            annualGrossPerEmp,
            pensionConfig.lowerQualifyingEarningsAnnualPence,
            pensionConfig.upperQualifyingEarningsAnnualPence,
          )
        : annualGrossPerEmp;

    const employerPensionPerEmp = roundHalfUpPence(new Decimal(pensionableBase).mul(erPct));
    const rawEmployeePension = roundHalfUpPence(new Decimal(pensionableBase).mul(eePct));
    const employeePensionPerEmp = Math.min(annualGrossPerEmp, rawEmployeePension);

    const useSacrifice = Boolean(group.usePensionSalarySacrifice);
    const sacrificeAnnualPerEmp = useSacrifice ? employeePensionPerEmp : 0;
    const niAbleAnnualPerEmp = Math.max(0, annualGrossPerEmp - sacrificeAnnualPerEmp);

    // Note: when bonuses are 0 and non-director, periodic NI respects weekly/monthly/fortnightly thresholds;
    // when directors or annual bonuses apply, annualised NI matches HMRC annual/cumulative earnings rules.
    const usePeriodicNi = !isDirector && annualBonusPerEmp === 0 && period !== 'annual';
    const niAblePeriodPerEmp = Math.round(niAbleAnnualPerEmp / multiplier);
    const grossPeriodPerEmp = Math.round(annualGrossPerEmp / multiplier);

    const erPost = usePeriodicNi
      ? calculateClass1EmployerNi(niAblePeriodPerEmp, period, group.category, false, config)
      : calculateClass1EmployerNi(niAbleAnnualPerEmp, 'annual', group.category, false, config);

    const erPre = usePeriodicNi
      ? calculateClass1EmployerNi(grossPeriodPerEmp, period, group.category, false, config)
      : calculateClass1EmployerNi(annualGrossPerEmp, 'annual', group.category, false, config);

    const erNiBeforeEaPerEmp = erPost.annualEmployerNiBeforeAllowancePence;
    const erNiSavedPerEmp = Math.max(
      0,
      erPre.annualEmployerNiBeforeAllowancePence - erNiBeforeEaPerEmp,
    );

    const effectiveAnnualNiThresholdPence = isEmployerUpperSecondaryZeroCategory(group.category)
      ? empNiConfig.under21UpperSecondaryThresholdAnnualPence
      : empNiConfig.secondaryThresholdAnnualPence;

    const taxableBenefitsPerEmp = Math.max(
      0,
      Math.round(group.taxableBenefitsAnnualPence ?? 0),
    );
    // 2026/27 Class 1A Employer NI on taxable Benefits in Kind is 15%
    const class1ANiPerEmp = roundHalfUpPence(
      new Decimal(taxableBenefitsPerEmp).mul(empNiConfig.rate),
    );
    const nonTaxableOverheadsPerEmp = Math.max(
      0,
      Math.round(group.nonTaxableOverheadsAnnualPence ?? 0),
    );

    const belowTrigger =
      annualGrossPerEmp > 0 &&
      annualGrossPerEmp < pensionConfig.automaticEnrolmentTriggerAnnualPence;
    const belowQualLower =
      annualGrossPerEmp > 0 &&
      annualGrossPerEmp <= pensionConfig.lowerQualifyingEarningsAnnualPence;
    const belowNlwFloor =
      useSacrifice &&
      sacrificeAnnualPerEmp > 0 &&
      employmentType !== 'part-time' &&
      niAbleAnnualPerEmp < nlwAnnualFloorPence;

    if (count > 0) {
      if (belowTrigger) anyBelowAutoEnrolmentTrigger = true;
      if (belowQualLower) anyBelowQualifyingLowerLimit = true;
      if (belowNlwFloor) anyBelowNlwSacrificeFloor = true;

      if (niAbleAnnualPerEmp > empNiConfig.secondaryThresholdAnnualPence) {
        if (isDirector) {
          directorAboveStCount += count;
        } else {
          nonDirectorAboveStCount += count;
        }
      }
    }

    const groupGross = annualGrossPerEmp * count;
    const groupNiAble = niAbleAnnualPerEmp * count;
    const groupErNi = erNiBeforeEaPerEmp * count;
    const groupClass1ANi = class1ANiPerEmp * count;
    const groupErPension = employerPensionPerEmp * count;
    const groupEePension = employeePensionPerEmp * count;
    const groupBenefits = taxableBenefitsPerEmp * count;
    const groupOverheads = nonTaxableOverheadsPerEmp * count;
    const groupCostBeforeEaAndLevy =
      groupGross + groupErNi + groupClass1ANi + groupErPension + groupBenefits + groupOverheads;

    totalEmployees += count;
    totalAnnualBaseSalariesPence += annualBasePerEmp * count;
    totalAnnualBonusesPence += annualBonusPerEmp * count;
    totalAnnualGrossPayBeforeSacrificePence += groupGross;
    totalAnnualEmployeePensionSacrificePence += sacrificeAnnualPerEmp * count;
    totalAnnualNiAblePayrollPence += groupNiAble;
    totalAnnualEmployerClass1NiBeforeAllowancePence += groupErNi;
    totalAnnualClass1ANiOnBenefitsPence += groupClass1ANi;
    totalAnnualEmployerNiSavedBySacrificePence += erNiSavedPerEmp * count;
    totalAnnualEmployerPensionPence += groupErPension;
    totalAnnualEmployeePensionPence += groupEePension;
    totalAnnualTaxableBenefitsPence += groupBenefits;
    totalAnnualNonTaxableOverheadsPence += groupOverheads;

    return {
      id: group.id ?? `group-${idx + 1}`,
      label: group.label?.trim() || `Role Group ${idx + 1}`,
      employeeCount: count,
      employmentType,
      isDirector,
      category: group.category,
      pensionBasis,
      annualBasePayPerEmployeePence: annualBasePerEmp,
      annualBonusPerEmployeePence: annualBonusPerEmp,
      annualGrossPayPerEmployeePence: annualGrossPerEmp,
      pensionableEarningsPerEmployeePence: pensionableBase,
      belowAutoEnrolmentTrigger: belowTrigger,
      belowQualifyingLowerLimit: belowQualLower,
      employerPensionPerEmployeeAnnualPence: employerPensionPerEmp,
      employeePensionPerEmployeeAnnualPence: employeePensionPerEmp,
      totalPensionPotPerEmployeeAnnualPence: employerPensionPerEmp + employeePensionPerEmp,
      usePensionSalarySacrifice: useSacrifice,
      niAbleAnnualPayPerEmployeePence: niAbleAnnualPerEmp,
      effectiveAnnualNiThresholdPence,
      employerClass1NiBeforeAllowancePerEmployeeAnnualPence: erNiBeforeEaPerEmp,
      employerNiSavedBySacrificePerEmployeeAnnualPence: erNiSavedPerEmp,
      taxableBenefitsPerEmployeeAnnualPence: taxableBenefitsPerEmp,
      class1ANiOnBenefitsPerEmployeeAnnualPence: class1ANiPerEmp,
      nonTaxableOverheadsPerEmployeeAnnualPence: nonTaxableOverheadsPerEmp,
      groupAnnualGrossPayPence: groupGross,
      groupAnnualNiAblePayrollPence: groupNiAble,
      groupAnnualEmployerClass1NiBeforeAllowancePence: groupErNi,
      groupAnnualClass1ANiPence: groupClass1ANi,
      groupAnnualEmployerPensionPence: groupErPension,
      groupAnnualEmployeePensionPence: groupEePension,
      groupAnnualBenefitsPence: groupBenefits,
      groupAnnualOverheadsPence: groupOverheads,
      groupAnnualTotalCostBeforeEaAndLevyPence: groupCostBeforeEaAndLevy,
      belowNlwSacrificeFloor: belowNlwFloor,
    };
  });

  const autoDetectedSoleDirector =
    nonDirectorAboveStCount === 0 && directorAboveStCount === 1 && totalEmployees === 1;
  const soleDirectorBlocked = Boolean(input.isSoleDirectorCompany) || autoDetectedSoleDirector;
  const employmentAllowanceEligible = !soleDirectorBlocked;
  const employmentAllowanceIneligibleReason = soleDirectorBlocked
    ? 'Single-director limited companies where the only employee earning above the £5,000 Secondary Threshold is a director cannot claim the £10,500 Employment Allowance under HMRC rules.'
    : null;

  // Employment Allowance offsets Class 1 Secondary Employer NI only (not Class 1A on benefits)
  const maxEa = empNiConfig.employmentAllowanceAnnualPence;
  const employmentAllowanceUsedPence =
    input.applyEmploymentAllowance && employmentAllowanceEligible
      ? Math.min(totalAnnualEmployerClass1NiBeforeAllowancePence, maxEa)
      : 0;
  const employmentAllowanceRemainingPence =
    input.applyEmploymentAllowance && employmentAllowanceEligible
      ? Math.max(0, maxEa - employmentAllowanceUsedPence)
      : 0;

  const totalAnnualNetEmployerClass1NiPence = Math.max(
    0,
    totalAnnualEmployerClass1NiBeforeAllowancePence - employmentAllowanceUsedPence,
  );
  const totalAnnualEmployerNiCombinedPence =
    totalAnnualNetEmployerClass1NiPence + totalAnnualClass1ANiOnBenefitsPence;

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

  const totalAnnualCostToEmployerPence =
    totalAnnualGrossPayBeforeSacrificePence +
    totalAnnualNetEmployerClass1NiPence +
    totalAnnualClass1ANiOnBenefitsPence +
    totalAnnualEmployerPensionPence +
    totalAnnualTaxableBenefitsPence +
    totalAnnualNonTaxableOverheadsPence +
    apprenticeshipLevyAnnualPence;

  const totalEmployerOnCostsAnnualPence = Math.max(
    0,
    totalAnnualCostToEmployerPence - totalAnnualGrossPayBeforeSacrificePence,
  );

  return {
    mode,
    period,
    periodMultiplier: multiplier,
    staffGroups,
    totalEmployees,
    hasAnyDirector,
    totalAnnualBaseSalariesPence,
    totalAnnualBonusesPence,
    totalAnnualGrossPayBeforeSacrificePence,
    totalAnnualEmployeePensionSacrificePence,
    totalAnnualNiAblePayrollPence,
    totalAnnualEmployerClass1NiBeforeAllowancePence,
    applyEmploymentAllowanceRequested: input.applyEmploymentAllowance,
    employmentAllowanceEligible,
    employmentAllowanceIneligibleReason,
    employmentAllowanceMaxAnnualPence: maxEa,
    employmentAllowanceUsedPence,
    employmentAllowanceRemainingPence,
    totalAnnualNetEmployerClass1NiPence,
    totalAnnualClass1ANiOnBenefitsPence,
    totalAnnualEmployerNiCombinedPence,
    totalAnnualEmployerNiSavedBySacrificePence,
    totalAnnualEmployerPensionPence,
    totalAnnualEmployeePensionPence,
    totalAnnualCombinedPensionPotPence:
      totalAnnualEmployerPensionPence + totalAnnualEmployeePensionPence,
    totalAnnualTaxableBenefitsPence,
    totalAnnualNonTaxableOverheadsPence,
    includeApprenticeshipLevy: Boolean(input.includeApprenticeshipLevy),
    exceedsApprenticeshipLevyThreshold,
    apprenticeshipLevyIfApplicableAnnualPence,
    apprenticeshipLevyAnnualPence,
    totalAnnualCostToEmployerPence,
    monthlyTotalCostPence: Math.round(totalAnnualCostToEmployerPence / 12),
    fortnightlyTotalCostPence: Math.round(totalAnnualCostToEmployerPence / 26),
    weeklyTotalCostPence: Math.round(totalAnnualCostToEmployerPence / 52),
    costPerEmployeeAnnualPence:
      totalEmployees > 0 ? Math.round(totalAnnualCostToEmployerPence / totalEmployees) : 0,
    costPerEmployeeMonthlyPence:
      totalEmployees > 0 ? Math.round(totalAnnualCostToEmployerPence / totalEmployees / 12) : 0,
    totalEmployerOnCostsAnnualPence,
    onCostPercentageOverGross:
      totalAnnualGrossPayBeforeSacrificePence > 0
        ? totalEmployerOnCostsAnnualPence / totalAnnualGrossPayBeforeSacrificePence
        : 0,
    anyBelowAutoEnrolmentTrigger,
    anyBelowQualifyingLowerLimit,
    anyBelowNlwSacrificeFloor,
  };
}
