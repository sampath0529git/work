import Decimal from 'decimal.js';
import { roundHalfUpPence } from '@/lib/formatting/money';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import { calculateCorporationTaxPence } from './ltdComparison';
import { calculateIncomeTax, type TaxBandBreakdown } from './incomeTax';
import { calculateClass1EmployeeNi } from './nationalInsurance';
import { calculateEmployeePayroll } from './payrollEngine';
import { calculateStudentLoanRepayments, type UndergraduatePlan } from './studentLoan';

export type Ir35RateMode = 'day-rate' | 'hourly-rate' | 'annual';
export type Ir35ContractArrangement = 'umbrella-off-payroll' | 'small-client-5pct';

export interface Ir35Input {
  taxYearId?: TaxYearId;
  rateMode?: Ir35RateMode;
  dayRatePence?: number;
  daysPerWeek?: number;
  hourlyRatePence?: number;
  hoursPerWeek?: number;
  weeksPerYear?: number;
  annualContractPence?: number;
  region: UkTaxRegion;
  taxCode?: string;
  /** Inside IR35 settings */
  arrangement?: Ir35ContractArrangement;
  umbrellaMarginWeeklyPence?: number;
  includeApprenticeshipLevy?: boolean;
  insidePensionPercent?: number;
  /** Outside IR35 Ltd settings */
  outsideExpensesAnnualPence?: number;
  outsidePensionAnnualPence?: number;
  desiredDirectorSalaryPence?: number;
  applyEmploymentAllowance?: boolean;
  /** Optional external PAYE salary (rare for full-time contractors, defaults to 0) */
  externalPayeSalaryPence?: number;
  /** Student Loans */
  undergradPlan?: UndergraduatePlan;
  hasPostgradLoan?: boolean;
}

export interface InsideIr35Breakdown {
  grossContractIncomePence: number;
  umbrellaMarginAnnualPence: number;
  fivePercentAllowancePence: number;
  pensionSacrificeAnnualPence: number;
  assignmentRateAfterCostsPence: number;
  employerNiPence: number;
  apprenticeshipLevyPence: number;
  deemedGrossSalaryPence: number;
  personalAllowancePence: number;
  incomeTaxPence: number;
  incomeTaxBands: TaxBandBreakdown[];
  employeeClass1NiPence: number;
  studentLoanPence: number;
  totalTaxAndDeductionsPence: number;
  netTakeHomeAnnualPence: number;
  netTakeHomeMonthlyPence: number;
  netTakeHomeWeeklyPence: number;
  netTakeHomeDailyPence: number;
  effectiveKeepPercent: number;
  effectiveDeductionRate: number;
}

export interface OutsideIr35Breakdown {
  grossContractIncomePence: number;
  businessExpensesAnnualPence: number;
  employerPensionAnnualPence: number;
  preTaxProfitBeforeSalaryPence: number;
  directorSalaryPence: number;
  employerNiPence: number;
  companyProfitBeforeCorpTaxPence: number;
  corporationTaxRateLabel: string;
  corporationTaxPence: number;
  distributableDividendsPence: number;
  personalAllowancePence: number;
  incomeTaxOnSalaryPence: number;
  employeeClass1NiPence: number;
  dividendTaxPence: number;
  studentLoanPence: number;
  totalTaxAndDeductionsPence: number;
  netTakeHomeAnnualPence: number;
  netTakeHomeMonthlyPence: number;
  netTakeHomeWeeklyPence: number;
  netTakeHomeDailyPence: number;
  effectiveKeepPercent: number;
  effectiveDeductionRate: number;
}

export interface Ir35ComparisonResult {
  taxYearId: TaxYearId;
  region: UkTaxRegion;
  rateMode: Ir35RateMode;
  arrangement: Ir35ContractArrangement;
  grossContractIncomePence: number;
  billableDaysPerYear: number;
  billableHoursPerYear: number;
  weeksPerYear: number;
  inside: InsideIr35Breakdown;
  outside: OutsideIr35Breakdown;
  outsideAdvantageAnnualPence: number;
  outsideAdvantageMonthlyPence: number;
  equivalentInsideContractPence: number;
  equivalentInsideDayRatePence: number;
  equivalentInsideHourlyRatePence: number;
  requiredDayRateUpliftPercent: number;
}

const APPRENTICESHIP_LEVY_RATE = 0.005;
const OPTIMAL_DIRECTOR_SALARY_PENCE = 12_570_00;

function computeInsideBreakdown(params: {
  grossContractIncomePence: number;
  billableDaysPerYear: number;
  weeksPerYear: number;
  arrangement: Ir35ContractArrangement;
  umbrellaMarginWeeklyPence: number;
  includeApprenticeshipLevy: boolean;
  insidePensionPercent: number;
  region: UkTaxRegion;
  taxCode?: string;
  undergradPlan: UndergraduatePlan;
  hasPostgradLoan: boolean;
  taxYearId: TaxYearId;
}): InsideIr35Breakdown {
  const config = getTaxYearConfig(params.taxYearId);
  const gross = Math.max(0, Math.round(params.grossContractIncomePence));

  const umbrellaMarginAnnualPence =
    params.arrangement === 'umbrella-off-payroll'
      ? Math.min(gross, Math.round(Math.max(0, params.umbrellaMarginWeeklyPence) * params.weeksPerYear))
      : 0;

  const fivePercentAllowancePence =
    params.arrangement === 'small-client-5pct'
      ? roundHalfUpPence(new Decimal(gross).mul(0.05))
      : 0;

  const afterCosts = Math.max(0, gross - umbrellaMarginAnnualPence - fivePercentAllowancePence);

  // Inside IR35 salary sacrifice pension reduces the pot before Employer NI, Levy, Income Tax, and Employee NI
  const pensionPct = Math.min(80, Math.max(0, params.insidePensionPercent)) / 100;
  const pensionSacrificeAnnualPence = roundHalfUpPence(new Decimal(afterCosts).mul(pensionPct));
  const employmentPot = Math.max(0, afterCosts - pensionSacrificeAnnualPence);

  const erSt = config.employerNi.secondaryThresholdAnnualPence;
  const erRate = config.employerNi.rate;
  const levyRate =
    params.arrangement === 'umbrella-off-payroll' && params.includeApprenticeshipLevy
      ? APPRENTICESHIP_LEVY_RATE
      : 0;

  // Solve: G + max(0, G - erSt)*erRate + G*levyRate <= employmentPot
  let deemedGrossSalaryPence = 0;
  if (employmentPot > 0) {
    const candidateBelowSt = Math.floor(
      new Decimal(employmentPot).div(new Decimal(1).plus(levyRate)).toNumber(),
    );
    if (candidateBelowSt <= erSt) {
      deemedGrossSalaryPence = candidateBelowSt;
    } else {
      deemedGrossSalaryPence = Math.floor(
        new Decimal(employmentPot)
          .plus(new Decimal(erSt).mul(erRate))
          .div(new Decimal(1).plus(erRate).plus(levyRate))
          .toNumber(),
      );
    }
  }

  const employerNiPence =
    deemedGrossSalaryPence > erSt
      ? roundHalfUpPence(new Decimal(deemedGrossSalaryPence - erSt).mul(erRate))
      : 0;
  const apprenticeshipLevyPence =
    levyRate > 0
      ? roundHalfUpPence(new Decimal(deemedGrossSalaryPence).mul(levyRate))
      : 0;

  // Reconcile deemed gross if rounding pushed total 1p over employmentPot
  if (deemedGrossSalaryPence + employerNiPence + apprenticeshipLevyPence > employmentPot) {
    deemedGrossSalaryPence = Math.max(
      0,
      employmentPot - employerNiPence - apprenticeshipLevyPence,
    );
  }

  const paye = calculateEmployeePayroll({
    taxYearId: params.taxYearId,
    annualGrossSalaryPence: deemedGrossSalaryPence,
    region: params.region,
    taxCode: params.taxCode,
    undergradPlan: params.undergradPlan,
    hasPostgradLoan: params.hasPostgradLoan,
  });

  const netTakeHomeAnnualPence = Math.max(0, paye.netTakeHomeAnnualPence);
  const totalTaxAndDeductionsPence = Math.max(
    0,
    gross - netTakeHomeAnnualPence - pensionSacrificeAnnualPence,
  );

  return {
    grossContractIncomePence: gross,
    umbrellaMarginAnnualPence,
    fivePercentAllowancePence,
    pensionSacrificeAnnualPence,
    assignmentRateAfterCostsPence: employmentPot,
    employerNiPence,
    apprenticeshipLevyPence,
    deemedGrossSalaryPence,
    personalAllowancePence: paye.personalAllowancePence,
    incomeTaxPence: paye.incomeTaxAnnualPence,
    incomeTaxBands: paye.incomeTaxBands,
    employeeClass1NiPence: paye.employeeNiAnnualPence,
    studentLoanPence: paye.studentLoanAnnualPence,
    totalTaxAndDeductionsPence,
    netTakeHomeAnnualPence,
    netTakeHomeMonthlyPence: roundHalfUpPence(new Decimal(netTakeHomeAnnualPence).div(12)),
    netTakeHomeWeeklyPence: roundHalfUpPence(new Decimal(netTakeHomeAnnualPence).div(52)),
    netTakeHomeDailyPence:
      params.billableDaysPerYear > 0
        ? roundHalfUpPence(
            new Decimal(netTakeHomeAnnualPence).div(params.billableDaysPerYear),
          )
        : 0,
    effectiveKeepPercent: gross > 0 ? netTakeHomeAnnualPence / gross : 0,
    effectiveDeductionRate: gross > 0 ? totalTaxAndDeductionsPence / gross : 0,
  };
}

function computeOutsideBreakdown(params: {
  grossContractIncomePence: number;
  billableDaysPerYear: number;
  businessExpensesAnnualPence: number;
  employerPensionAnnualPence: number;
  desiredDirectorSalaryPence: number;
  applyEmploymentAllowance: boolean;
  externalPayeSalaryPence: number;
  region: UkTaxRegion;
  undergradPlan: UndergraduatePlan;
  hasPostgradLoan: boolean;
  taxYearId: TaxYearId;
}): OutsideIr35Breakdown {
  const config = getTaxYearConfig(params.taxYearId);
  const gross = Math.max(0, Math.round(params.grossContractIncomePence));
  const expenses = Math.min(gross, Math.max(0, Math.round(params.businessExpensesAnnualPence)));
  const remainingAfterExpenses = Math.max(0, gross - expenses);
  const employerPension = Math.min(
    remainingAfterExpenses,
    Math.max(0, Math.round(params.employerPensionAnnualPence)),
  );
  const preTaxProfitBeforeSalary = Math.max(0, remainingAfterExpenses - employerPension);

  const requestedSalary = Math.max(0, Math.round(params.desiredDirectorSalaryPence));
  const erSt = config.employerNi.secondaryThresholdAnnualPence;
  const erRate = config.employerNi.rate;

  let directorSalaryPence = Math.min(requestedSalary, preTaxProfitBeforeSalary);
  let employerNiPence = 0;

  if (!params.applyEmploymentAllowance && directorSalaryPence > erSt) {
    const rawErNi = roundHalfUpPence(new Decimal(directorSalaryPence - erSt).mul(erRate));
    if (directorSalaryPence + rawErNi > preTaxProfitBeforeSalary) {
      const maxS = Math.floor(
        new Decimal(preTaxProfitBeforeSalary)
          .plus(new Decimal(erSt).mul(erRate))
          .div(new Decimal(1).plus(erRate))
          .toNumber(),
      );
      directorSalaryPence = Math.max(0, maxS);
      employerNiPence =
        directorSalaryPence > erSt
          ? roundHalfUpPence(new Decimal(directorSalaryPence - erSt).mul(erRate))
          : 0;
    } else {
      employerNiPence = rawErNi;
    }
  }

  const companyProfitBeforeCorpTaxPence = Math.max(
    0,
    preTaxProfitBeforeSalary - directorSalaryPence - employerNiPence,
  );
  const { corpTaxPence, rateLabel } = calculateCorporationTaxPence(companyProfitBeforeCorpTaxPence);
  const distributableDividendsPence = Math.max(0, companyProfitBeforeCorpTaxPence - corpTaxPence);

  const employeeClass1NiPence =
    directorSalaryPence > 0
      ? calculateClass1EmployeeNi(directorSalaryPence, 'annual', config).periodNiPence
      : 0;

  const externalPaye = Math.max(0, Math.round(params.externalPayeSalaryPence));
  const combinedNonSavings = externalPaye + directorSalaryPence;
  const combinedPersonalGross = combinedNonSavings + distributableDividendsPence;

  const nonSavingsTaxWithDirector = calculateIncomeTax({
    grossTaxableSourcePence: combinedNonSavings,
    adjustedNetIncomePence: combinedPersonalGross,
    region: params.region,
    config,
  });

  const baselineExternalTax =
    externalPaye > 0
      ? calculateIncomeTax({
          grossTaxableSourcePence: externalPaye,
          region: params.region,
          config,
        }).totalIncomeTaxPence
      : 0;

  const incomeTaxOnSalaryPence = Math.max(
    0,
    nonSavingsTaxWithDirector.totalIncomeTaxPence - baselineExternalTax,
  );

  const remainingPaAfterSalary = Math.max(
    0,
    nonSavingsTaxWithDirector.personalAllowancePence - combinedNonSavings,
  );
  const dividendsAfterPa = Math.max(0, distributableDividendsPence - remainingPaAfterSalary);

  const ds = config.dividendAndSavings;
  const ukBasicCeiling = 37_700_00;
  const ukHigherCeiling = 125_140_00 - nonSavingsTaxWithDirector.personalAllowancePence;
  let dividendTaxPence = 0;

  if (dividendsAfterPa > 0) {
    const chargeableDividends = Math.max(0, dividendsAfterPa - ds.dividendAllowancePence);
    let remainingDiv = chargeableDividends;
    let cursor =
      nonSavingsTaxWithDirector.taxableIncomePence +
      Math.min(dividendsAfterPa, ds.dividendAllowancePence);

    if (remainingDiv > 0 && cursor < ukBasicCeiling) {
      const slice = Math.min(remainingDiv, ukBasicCeiling - cursor);
      dividendTaxPence += roundHalfUpPence(new Decimal(slice).mul(ds.dividendBasicRate));
      remainingDiv -= slice;
      cursor += slice;
    }
    if (remainingDiv > 0 && cursor < ukHigherCeiling) {
      const slice = Math.min(remainingDiv, ukHigherCeiling - cursor);
      dividendTaxPence += roundHalfUpPence(new Decimal(slice).mul(ds.dividendHigherRate));
      remainingDiv -= slice;
      cursor += slice;
    }
    if (remainingDiv > 0) {
      dividendTaxPence += roundHalfUpPence(new Decimal(remainingDiv).mul(ds.dividendAdditionalRate));
    }
  }

  const unearnedForSl = distributableDividendsPence > 2_000_00 ? distributableDividendsPence : 0;
  const totalIncomeForSl = combinedNonSavings + unearnedForSl;
  const combinedSl = calculateStudentLoanRepayments(
    totalIncomeForSl,
    params.undergradPlan,
    params.hasPostgradLoan,
    config,
    { roundToWholePounds: false },
  ).totalAnnualPence;
  const baselineSl =
    externalPaye > 0
      ? calculateStudentLoanRepayments(
          externalPaye,
          params.undergradPlan,
          params.hasPostgradLoan,
          config,
          { roundToWholePounds: false },
        ).totalAnnualPence
      : 0;
  const studentLoanPence = Math.max(0, combinedSl - baselineSl);

  const totalTaxesAndNi =
    employerNiPence +
    corpTaxPence +
    employeeClass1NiPence +
    incomeTaxOnSalaryPence +
    dividendTaxPence +
    studentLoanPence;

  const netTakeHomeAnnualPence = Math.max(0, preTaxProfitBeforeSalary - totalTaxesAndNi);
  const totalTaxAndDeductionsPence = Math.max(0, gross - netTakeHomeAnnualPence - employerPension);

  return {
    grossContractIncomePence: gross,
    businessExpensesAnnualPence: expenses,
    employerPensionAnnualPence: employerPension,
    preTaxProfitBeforeSalaryPence: preTaxProfitBeforeSalary,
    directorSalaryPence,
    employerNiPence,
    companyProfitBeforeCorpTaxPence,
    corporationTaxRateLabel: rateLabel,
    corporationTaxPence: corpTaxPence,
    distributableDividendsPence,
    personalAllowancePence: nonSavingsTaxWithDirector.personalAllowancePence,
    incomeTaxOnSalaryPence,
    employeeClass1NiPence,
    dividendTaxPence,
    studentLoanPence,
    totalTaxAndDeductionsPence,
    netTakeHomeAnnualPence,
    netTakeHomeMonthlyPence: roundHalfUpPence(new Decimal(netTakeHomeAnnualPence).div(12)),
    netTakeHomeWeeklyPence: roundHalfUpPence(new Decimal(netTakeHomeAnnualPence).div(52)),
    netTakeHomeDailyPence:
      params.billableDaysPerYear > 0
        ? roundHalfUpPence(
            new Decimal(netTakeHomeAnnualPence).div(params.billableDaysPerYear),
          )
        : 0,
    effectiveKeepPercent: gross > 0 ? netTakeHomeAnnualPence / gross : 0,
    effectiveDeductionRate: gross > 0 ? totalTaxAndDeductionsPence / gross : 0,
  };
}

export function calculateIr35Comparison(input: Ir35Input): Ir35ComparisonResult {
  const taxYearId = input.taxYearId ?? '2026-27';
  const rateMode: Ir35RateMode = input.rateMode ?? 'day-rate';
  const arrangement: Ir35ContractArrangement = input.arrangement ?? 'umbrella-off-payroll';

  const weeksPerYear = Math.min(52, Math.max(1, input.weeksPerYear ?? 46));
  const daysPerWeek = Math.min(7, Math.max(0.5, input.daysPerWeek ?? 5));
  const hoursPerWeek = Math.min(168, Math.max(1, input.hoursPerWeek ?? 37.5));

  const billableDaysPerYear = Number(new Decimal(daysPerWeek).mul(weeksPerYear).toFixed(2));
  const billableHoursPerYear = Number(new Decimal(hoursPerWeek).mul(weeksPerYear).toFixed(2));

  let grossContractIncomePence = 0;
  if (rateMode === 'day-rate') {
    const safeDayRate = Math.max(0, Math.round(input.dayRatePence ?? 0));
    grossContractIncomePence = roundHalfUpPence(
      new Decimal(safeDayRate).mul(daysPerWeek).mul(weeksPerYear),
    );
  } else if (rateMode === 'hourly-rate') {
    const safeHourlyRate = Math.max(0, Math.round(input.hourlyRatePence ?? 0));
    grossContractIncomePence = roundHalfUpPence(
      new Decimal(safeHourlyRate).mul(hoursPerWeek).mul(weeksPerYear),
    );
  } else {
    grossContractIncomePence = Math.max(0, Math.round(input.annualContractPence ?? 0));
  }

  const umbrellaMarginWeeklyPence = Math.max(0, Math.round(input.umbrellaMarginWeeklyPence ?? 25_00));
  const includeApprenticeshipLevy = Boolean(input.includeApprenticeshipLevy);
  const insidePensionPercent = Math.min(80, Math.max(0, input.insidePensionPercent ?? 0));
  const undergradPlan = input.undergradPlan ?? 'none';
  const hasPostgradLoan = Boolean(input.hasPostgradLoan);

  const inside = computeInsideBreakdown({
    grossContractIncomePence,
    billableDaysPerYear,
    weeksPerYear,
    arrangement,
    umbrellaMarginWeeklyPence,
    includeApprenticeshipLevy,
    insidePensionPercent,
    region: input.region,
    taxCode: input.taxCode,
    undergradPlan,
    hasPostgradLoan,
    taxYearId,
  });

  const outside = computeOutsideBreakdown({
    grossContractIncomePence,
    billableDaysPerYear,
    businessExpensesAnnualPence: input.outsideExpensesAnnualPence ?? 2_500_00,
    employerPensionAnnualPence: input.outsidePensionAnnualPence ?? 0,
    desiredDirectorSalaryPence: input.desiredDirectorSalaryPence ?? OPTIMAL_DIRECTOR_SALARY_PENCE,
    applyEmploymentAllowance: Boolean(input.applyEmploymentAllowance),
    externalPayeSalaryPence: input.externalPayeSalaryPence ?? 0,
    region: input.region,
    undergradPlan,
    hasPostgradLoan,
    taxYearId,
  });

  const outsideAdvantageAnnualPence =
    outside.netTakeHomeAnnualPence - inside.netTakeHomeAnnualPence;
  const outsideAdvantageMonthlyPence = roundHalfUpPence(
    new Decimal(outsideAdvantageAnnualPence).div(12),
  );

  // Binary search for equivalent Inside IR35 contract value that matches Outside IR35 net take-home
  let equivalentInsideContractPence = grossContractIncomePence;
  if (outside.netTakeHomeAnnualPence > 0 && grossContractIncomePence > 0) {
    let low = 0;
    let high = Math.max(grossContractIncomePence * 3, 2_000_000_00);
    for (let i = 0; i < 32; i++) {
      const mid = Math.floor((low + high) / 2);
      const probe = computeInsideBreakdown({
        grossContractIncomePence: mid,
        billableDaysPerYear,
        weeksPerYear,
        arrangement,
        umbrellaMarginWeeklyPence,
        includeApprenticeshipLevy,
        insidePensionPercent,
        region: input.region,
        taxCode: input.taxCode,
        undergradPlan,
        hasPostgradLoan,
        taxYearId,
      });
      if (probe.netTakeHomeAnnualPence < outside.netTakeHomeAnnualPence) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    equivalentInsideContractPence = high;
  } else if (outside.netTakeHomeAnnualPence <= 0) {
    equivalentInsideContractPence = 0;
  }

  const equivalentInsideDayRatePence =
    billableDaysPerYear > 0
      ? roundHalfUpPence(new Decimal(equivalentInsideContractPence).div(billableDaysPerYear))
      : 0;
  const equivalentInsideHourlyRatePence =
    billableHoursPerYear > 0
      ? roundHalfUpPence(new Decimal(equivalentInsideContractPence).div(billableHoursPerYear))
      : 0;

  const requiredDayRateUpliftPercent =
    grossContractIncomePence > 0
      ? (equivalentInsideContractPence - grossContractIncomePence) / grossContractIncomePence
      : 0;

  return {
    taxYearId,
    region: input.region,
    rateMode,
    arrangement,
    grossContractIncomePence,
    billableDaysPerYear,
    billableHoursPerYear,
    weeksPerYear,
    inside,
    outside,
    outsideAdvantageAnnualPence,
    outsideAdvantageMonthlyPence,
    equivalentInsideContractPence,
    equivalentInsideDayRatePence,
    equivalentInsideHourlyRatePence,
    requiredDayRateUpliftPercent,
  };
}
