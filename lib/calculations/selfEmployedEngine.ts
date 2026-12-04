import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import { roundHalfUpPence } from '@/lib/formatting/money';
import { calculateIncomeTax, type TaxBandBreakdown } from './incomeTax';
import { calculateClass1EmployeeNi, calculateSelfEmployedNi } from './nationalInsurance';
import { calculateStudentLoanRepayments, type UndergraduatePlan } from './studentLoan';

export interface SelfEmployedInput {
  taxYearId?: TaxYearId;
  annualTurnoverPence: number;
  allowableExpensesPence: number;
  useTradingAllowance?: boolean;
  /** Optional PAYE employment gross salary alongside self-employment */
  payeSalaryPence?: number;
  payeTaxAlreadyPaidPence?: number;
  otherTaxableIncomePence?: number;
  dividendIncomePence?: number;
  savingsInterestPence?: number;
  pensionReliefAtSourceGrossPence?: number;
  region: UkTaxRegion;
  includeVoluntaryClass2?: boolean;
  undergradPlan?: UndergraduatePlan;
  hasPostgradLoan?: boolean;
}

export interface SelfEmployedResult {
  taxYearId: TaxYearId;
  region: UkTaxRegion;
  turnoverPence: number;
  deductionAppliedPence: number;
  tradingAllowanceApplied: boolean;
  taxableSelfEmployedProfitPence: number;
  totalNonSavingsIncomePence: number;
  personalAllowancePence: number;
  nonSavingsTaxablePence: number;
  nonSavingsIncomeTaxPence: number;
  nonSavingsTaxBands: TaxBandBreakdown[];
  savingsTaxPence: number;
  dividendTaxPence: number;
  totalIncomeTaxPence: number;
  class4NiPence: number;
  class2VoluntaryPence: number;
  class2CreditProtected: boolean;
  payeClass1NiPence: number;
  studentLoanAnnualPence: number;
  totalTaxAndSelfEmployedNiPence: number;
  estimatedSelfAssessmentDuePence: number;
  paymentsOnAccountRequired: boolean;
  suggestedFirstPaymentOnAccountPence: number;
  netSelfEmployedProfitAfterTaxPence: number;
  effectiveRateOnTotalIncome: number;
}

export function calculateSelfEmployedTax(input: SelfEmployedInput): SelfEmployedResult {
  const taxYearId = input.taxYearId ?? '2026-27';
  const config = getTaxYearConfig(taxYearId);

  const turnover = Math.max(0, Math.round(input.annualTurnoverPence));
  const expenses = Math.max(0, Math.round(input.allowableExpensesPence));
  const tradingAllowancePence = 1_000_00;

  const tradingAllowanceApplied = Boolean(input.useTradingAllowance && expenses < tradingAllowancePence);
  const deductionAppliedPence = tradingAllowanceApplied
    ? Math.min(turnover, tradingAllowancePence)
    : Math.min(turnover, expenses);

  const taxableSelfEmployedProfitPence = Math.max(0, turnover - deductionAppliedPence);

  const payeSalary = Math.max(0, Math.round(input.payeSalaryPence ?? 0));
  const otherTaxable = Math.max(0, Math.round(input.otherTaxableIncomePence ?? 0));
  const dividends = Math.max(0, Math.round(input.dividendIncomePence ?? 0));
  const savings = Math.max(0, Math.round(input.savingsInterestPence ?? 0));
  const rasPensionGross = Math.max(0, Math.round(input.pensionReliefAtSourceGrossPence ?? 0));

  const totalNonSavingsIncomePence = taxableSelfEmployedProfitPence + payeSalary + otherTaxable;
  const totalGrossIncome = totalNonSavingsIncomePence + savings + dividends;
  const adjustedNetIncome = Math.max(0, totalGrossIncome - rasPensionGross);

  const nonSavingsTax = calculateIncomeTax({
    grossTaxableSourcePence: totalNonSavingsIncomePence,
    adjustedNetIncomePence: adjustedNetIncome,
    region: input.region,
    reliefAtSourceGrossPence: rasPensionGross,
    config,
  });

  // Remaining Personal Allowance after non-savings income can offset savings then dividends
  const remainingPaAfterNonSavings = Math.max(
    0,
    nonSavingsTax.personalAllowancePence - totalNonSavingsIncomePence,
  );
  const savingsAfterPa = Math.max(0, savings - remainingPaAfterNonSavings);
  const remainingPaAfterSavings = Math.max(0, remainingPaAfterNonSavings - savings);
  const dividendsAfterPa = Math.max(0, dividends - remainingPaAfterSavings);

  // Determine overall marginal band on non-savings + savings + dividends using rUK bands for savings & dividends
  const ds = config.dividendAndSavings;
  const rUkBasicLimit = 37_700_00 + rasPensionGross;
  const rUkHigherCeiling = 125_140_00 + rasPensionGross;

  const nonSavingsTaxable = nonSavingsTax.taxableIncomePence;

  // Savings tax: Starting rate (up to £5,000 if nonSavingsTaxable < £5,000) + PSA (£1,000 basic / £500 higher / £0 additional)
  let savingsTaxPence = 0;
  if (savingsAfterPa > 0) {
    const startingRateAvailable = Math.max(0, ds.savingsStartingRateMaxPence - nonSavingsTaxable);
    const startingRateUsed = Math.min(savingsAfterPa, startingRateAvailable);
    const taxableAfterStartingRate = savingsAfterPa - startingRateUsed;

    const totalBeforeDividends = nonSavingsTaxable + savingsAfterPa;
    const psa =
      totalBeforeDividends > rUkHigherCeiling
        ? ds.savingsAllowanceAdditionalPence
        : totalBeforeDividends > rUkBasicLimit
          ? ds.savingsAllowanceHigherPence
          : ds.savingsAllowanceBasicPence;

    let remainingSavings = Math.max(0, taxableAfterStartingRate - psa);
    let cursor = nonSavingsTaxable + startingRateUsed + psa;

    if (remainingSavings > 0 && cursor < rUkBasicLimit) {
      const slice = Math.min(remainingSavings, rUkBasicLimit - cursor);
      savingsTaxPence += roundHalfUpPence(new Decimal(slice).mul(0.2));
      remainingSavings -= slice;
      cursor += slice;
    }
    if (remainingSavings > 0 && cursor < rUkHigherCeiling) {
      const slice = Math.min(remainingSavings, rUkHigherCeiling - cursor);
      savingsTaxPence += roundHalfUpPence(new Decimal(slice).mul(0.4));
      remainingSavings -= slice;
      cursor += slice;
    }
    if (remainingSavings > 0) {
      savingsTaxPence += roundHalfUpPence(new Decimal(remainingSavings).mul(0.45));
    }
  }

  // Dividend tax (UK-wide rates apply even in Scotland for dividends)
  let dividendTaxPence = 0;
  if (dividendsAfterPa > 0) {
    const chargeableDividends = Math.max(0, dividendsAfterPa - ds.dividendAllowancePence);
    let remainingDiv = chargeableDividends;
    let cursor = nonSavingsTaxable + savingsAfterPa + Math.min(dividendsAfterPa, ds.dividendAllowancePence);

    if (remainingDiv > 0 && cursor < rUkBasicLimit) {
      const slice = Math.min(remainingDiv, rUkBasicLimit - cursor);
      dividendTaxPence += roundHalfUpPence(new Decimal(slice).mul(ds.dividendBasicRate));
      remainingDiv -= slice;
      cursor += slice;
    }
    if (remainingDiv > 0 && cursor < rUkHigherCeiling) {
      const slice = Math.min(remainingDiv, rUkHigherCeiling - cursor);
      dividendTaxPence += roundHalfUpPence(new Decimal(slice).mul(ds.dividendHigherRate));
      remainingDiv -= slice;
      cursor += slice;
    }
    if (remainingDiv > 0) {
      dividendTaxPence += roundHalfUpPence(new Decimal(remainingDiv).mul(ds.dividendAdditionalRate));
    }
  }

  const totalIncomeTaxPence =
    nonSavingsTax.totalIncomeTaxPence + savingsTaxPence + dividendTaxPence;

  // Self-employed NI strictly on self-employed profit (never PAYE salary)
  const seNi = calculateSelfEmployedNi(
    taxableSelfEmployedProfitPence,
    Boolean(input.includeVoluntaryClass2),
    config,
  );

  // PAYE Class 1 NI strictly on PAYE salary (never self-employed profit)
  const payeClass1NiPence =
    payeSalary > 0 ? calculateClass1EmployeeNi(payeSalary, 'annual', config).periodNiPence : 0;

  // Student loan applies to combined relevant income (PAYE + self-employed profit)
  const studentLoan = calculateStudentLoanRepayments(
    totalNonSavingsIncomePence,
    input.undergradPlan ?? 'none',
    Boolean(input.hasPostgradLoan),
    config,
  );

  const payeIncomeTaxEstimate =
    input.payeTaxAlreadyPaidPence !== undefined
      ? Math.max(0, Math.round(input.payeTaxAlreadyPaidPence))
      : payeSalary > 0
        ? calculateIncomeTax({
            grossTaxableSourcePence: payeSalary,
            region: input.region,
            config,
          }).totalIncomeTaxPence
        : 0;

  const payeStudentLoanEstimate =
    payeSalary > 0
      ? calculateStudentLoanRepayments(
          payeSalary,
          input.undergradPlan ?? 'none',
          Boolean(input.hasPostgradLoan),
          config,
        ).totalAnnualPence
      : 0;

  const totalTaxAndSelfEmployedNiPence = totalIncomeTaxPence + seNi.totalSelfEmployedNiPence;

  const estimatedSelfAssessmentDuePence = Math.max(
    0,
    totalIncomeTaxPence -
      payeIncomeTaxEstimate +
      seNi.totalSelfEmployedNiPence +
      Math.max(0, studentLoan.totalAnnualPence - payeStudentLoanEstimate),
  );

  // HMRC Payments on Account rule: applies if SA bill > £1,000 AND <80% of total Income Tax+Class4 was collected at source
  const payeShare =
    totalIncomeTaxPence > 0 ? payeIncomeTaxEstimate / totalIncomeTaxPence : 0;
  const paymentsOnAccountRequired =
    estimatedSelfAssessmentDuePence > 1_000_00 && payeShare < 0.8;

  // Each Payment on Account is 50% of previous year's SA bill (excluding student loan & voluntary Class 2 in strict HMRC PoA)
  const poaBase = Math.max(
    0,
    totalIncomeTaxPence - payeIncomeTaxEstimate + seNi.class4NiPence,
  );
  const suggestedFirstPaymentOnAccountPence = paymentsOnAccountRequired
    ? roundHalfUpPence(new Decimal(poaBase).mul(0.5))
    : 0;

  const netSelfEmployedProfitAfterTaxPence = Math.max(
    0,
    taxableSelfEmployedProfitPence - estimatedSelfAssessmentDuePence,
  );

  const effectiveRateOnTotalIncome =
    totalGrossIncome > 0
      ? (totalIncomeTaxPence + seNi.totalSelfEmployedNiPence + payeClass1NiPence) / totalGrossIncome
      : 0;

  return {
    taxYearId,
    region: nonSavingsTax.region,
    turnoverPence: turnover,
    deductionAppliedPence,
    tradingAllowanceApplied,
    taxableSelfEmployedProfitPence,
    totalNonSavingsIncomePence,
    personalAllowancePence: nonSavingsTax.personalAllowancePence,
    nonSavingsTaxablePence: nonSavingsTaxable,
    nonSavingsIncomeTaxPence: nonSavingsTax.totalIncomeTaxPence,
    nonSavingsTaxBands: nonSavingsTax.bandBreakdowns,
    savingsTaxPence,
    dividendTaxPence,
    totalIncomeTaxPence,
    class4NiPence: seNi.class4NiPence,
    class2VoluntaryPence: seNi.class2VoluntaryAnnualPence,
    class2CreditProtected: seNi.class2CreditProtected,
    payeClass1NiPence,
    studentLoanAnnualPence: studentLoan.totalAnnualPence,
    totalTaxAndSelfEmployedNiPence,
    estimatedSelfAssessmentDuePence,
    paymentsOnAccountRequired,
    suggestedFirstPaymentOnAccountPence,
    netSelfEmployedProfitAfterTaxPence,
    effectiveRateOnTotalIncome,
  };
}
