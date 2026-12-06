import Decimal from 'decimal.js';
import { roundHalfUpPence } from '@/lib/formatting/money';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import { calculateIncomeTax, type TaxBandBreakdown } from './incomeTax';
import { calculateClass1EmployeeNi, calculateSelfEmployedNi } from './nationalInsurance';
import { SELF_EMPLOYED_TAX_YEAR_2026_27 } from './selfEmployedRates2026_27';
import { calculateStudentLoanRepayments, type UndergraduatePlan } from './studentLoan';

export type AllowanceSelectionMode = 'auto' | 'actual' | 'allowance';

export interface SelfAssessmentInput {
  taxYearId?: TaxYearId;
  region: UkTaxRegion;
  taxCode?: string;

  /** Employment PAYE salary + optional taxable benefits (P11D) */
  payeSalaryPence?: number;
  taxableBenefitsP11dPence?: number;
  /** Optional explicit PAYE tax already paid; undefined auto-estimates via taxCode/region */
  payeTaxAlreadyPaidPence?: number;
  /** CIS deductions suffered at source by subcontractors */
  cisDeductionsPence?: number;

  /** Self-employment trading turnover & allowable expenses */
  selfEmploymentTurnoverPence?: number;
  selfEmploymentExpensesPence?: number;
  tradingAllowanceMode?: AllowanceSelectionMode;

  /** UK property / rental income & allowable rental expenses */
  rentalGrossIncomePence?: number;
  rentalExpensesPence?: number;
  propertyAllowanceMode?: AllowanceSelectionMode;

  /** Taxable pension income & other non-savings income (not subject to NI) */
  pensionIncomePence?: number;
  otherTaxableIncomePence?: number;

  /** Savings interest & dividend income (outside ISAs) */
  savingsInterestPence?: number;
  dividendIncomePence?: number;

  /** Tax reliefs (net payments grossed up ÷ 0.8) */
  pensionReliefAtSourceNetPence?: number;
  giftAidNetPence?: number;

  /** National Insurance & Student Loans */
  includeVoluntaryClass2?: boolean;
  undergradPlan?: UndergraduatePlan;
  hasPostgradLoan?: boolean;

  /** Payments on Account already paid toward this tax year & toggle for next year's PoAs */
  priorPaymentsOnAccountPaidPence?: number;
  includeNextYearPaymentsOnAccount?: boolean;
}

export interface SelfAssessmentResult {
  taxYearId: TaxYearId;
  region: UkTaxRegion;
  taxCodeApplied: string;
  taxCodeWarnings: string[];

  // Income source breakdown
  employmentAndBenefitsPence: number;
  payeSalaryPence: number;
  taxableBenefitsP11dPence: number;
  selfEmploymentTurnoverPence: number;
  selfEmploymentExpensesEnteredPence: number;
  selfEmploymentDeductionAppliedPence: number;
  tradingAllowanceApplied: boolean;
  tradingAllowanceBetterThanActual: boolean;
  selfEmploymentLossPence: number;
  taxableTradingProfitPence: number;

  rentalGrossIncomePence: number;
  rentalExpensesEnteredPence: number;
  rentalDeductionAppliedPence: number;
  propertyAllowanceApplied: boolean;
  propertyAllowanceBetterThanActual: boolean;
  rentalLossPence: number;
  taxablePropertyProfitPence: number;

  pensionIncomePence: number;
  otherTaxableIncomePence: number;
  savingsInterestPence: number;
  dividendIncomePence: number;

  // Aggregated income & reliefs
  totalGrossReceiptsBeforeExpensesPence: number;
  totalTaxableSourcesBeforePaPence: number;
  totalNonSavingsIncomePence: number;
  pensionNetPence: number;
  pensionGrossPence: number;
  giftAidNetPence: number;
  giftAidGrossPence: number;
  totalGrossReliefsPence: number;
  adjustedNetIncomePence: number;
  pensionExceedsAnnualAllowance: boolean;

  // Allowances & Income Tax
  personalAllowancePence: number;
  nonSavingsTaxablePence: number;
  nonSavingsIncomeTaxPence: number;
  nonSavingsTaxBands: TaxBandBreakdown[];
  savingsStartingRateUsedPence: number;
  personalSavingsAllowancePence: number;
  savingsTaxPence: number;
  dividendAllowanceUsedPence: number;
  dividendTaxPence: number;
  totalIncomeTaxPence: number;

  // National Insurance & Student Loans
  payeClass1NiPence: number;
  class4NiPence: number;
  class4MainBandPence: number;
  class4UpperBandPence: number;
  class2VoluntaryPence: number;
  class2CreditProtected: boolean;
  totalSelfEmployedNiPence: number;
  studentLoanAnnualTotalPence: number;
  payeStudentLoanEstimatePence: number;
  saStudentLoanDuePence: number;

  // Tax already paid, Balancing Payment & Payments on Account
  payeTaxCreditedPence: number;
  payeTaxAutoEstimated: boolean;
  cisDeductionsPence: number;
  totalAtSourceTaxCreditedPence: number;
  totalTaxAndNiLiabilityBeforeCreditsPence: number;
  saLiabilityBeforePriorPoaPence: number;
  priorPaymentsOnAccountPaidPence: number;
  /** Positive = Balancing Payment owed 31 Jan; Negative = Refund due from HMRC */
  balancingPaymentOrRefundPence: number;
  isRefundDue: boolean;

  paymentsOnAccountBasePence: number;
  paymentsOnAccountRequired: boolean;
  firstPaymentOnAccountPence: number;
  secondPaymentOnAccountPence: number;
  firstJanuaryCashDemandPence: number;

  // Summary take-home & rates
  totalIncomeTaxesAndDeductionsPence: number;
  netAnnualIncomeAfterTaxPence: number;
  netMonthlyIncomeAfterTaxPence: number;
  netWeeklyIncomeAfterTaxPence: number;
  effectiveTaxRate: number;
  marginalIncomeTaxRate: number;

  // Compliance threshold checks (2026/27)
  qualifyingMtdGrossIncomePence: number;
  exceedsMtdApril2026Threshold: boolean;
  exceedsVatThreshold: boolean;
}

const PROPERTY_ALLOWANCE_PENCE = 1_000_00;
const UNEARNED_SL_THRESHOLD_PENCE = 2_000_00;

export function calculateSelfAssessment(input: SelfAssessmentInput): SelfAssessmentResult {
  const taxYearId = input.taxYearId ?? '2026-27';
  const config = getTaxYearConfig(taxYearId);
  const rules = SELF_EMPLOYED_TAX_YEAR_2026_27;
  const tradingAllowancePence = rules.tradingAllowance.amountPence;

  const payeSalaryPence = Math.max(0, Math.round(input.payeSalaryPence ?? 0));
  const taxableBenefitsP11dPence = Math.max(0, Math.round(input.taxableBenefitsP11dPence ?? 0));
  const employmentAndBenefitsPence = payeSalaryPence + taxableBenefitsP11dPence;

  // Self-employment trading profit & Trading Allowance (£1,000)
  const seTurnover = Math.max(0, Math.round(input.selfEmploymentTurnoverPence ?? 0));
  const seExpenses = Math.max(0, Math.round(input.selfEmploymentExpensesPence ?? 0));
  const seMode = input.tradingAllowanceMode ?? 'auto';
  const tradingAllowanceBetterThanActual = seTurnover > 0 && seExpenses < tradingAllowancePence;
  const tradingAllowanceApplied =
    seTurnover > 0 &&
    (seMode === 'allowance' || (seMode === 'auto' && tradingAllowanceBetterThanActual));

  let seDeductionApplied = 0;
  let taxableTradingProfitPence = 0;
  let selfEmploymentLossPence = 0;
  if (seTurnover > 0 || seExpenses > 0) {
    if (tradingAllowanceApplied) {
      seDeductionApplied = Math.min(seTurnover, tradingAllowancePence);
      taxableTradingProfitPence = Math.max(0, seTurnover - seDeductionApplied);
    } else {
      seDeductionApplied = seExpenses;
      const raw = seTurnover - seExpenses;
      selfEmploymentLossPence = raw < 0 ? Math.abs(raw) : 0;
      taxableTradingProfitPence = Math.max(0, raw);
    }
  }

  // Property rental profit & Property Allowance (£1,000)
  const rentalGross = Math.max(0, Math.round(input.rentalGrossIncomePence ?? 0));
  const rentalExpenses = Math.max(0, Math.round(input.rentalExpensesPence ?? 0));
  const propMode = input.propertyAllowanceMode ?? 'auto';
  const propertyAllowanceBetterThanActual =
    rentalGross > 0 && rentalExpenses < PROPERTY_ALLOWANCE_PENCE;
  const propertyAllowanceApplied =
    rentalGross > 0 &&
    (propMode === 'allowance' || (propMode === 'auto' && propertyAllowanceBetterThanActual));

  let rentalDeductionApplied = 0;
  let taxablePropertyProfitPence = 0;
  let rentalLossPence = 0;
  if (rentalGross > 0 || rentalExpenses > 0) {
    if (propertyAllowanceApplied) {
      rentalDeductionApplied = Math.min(rentalGross, PROPERTY_ALLOWANCE_PENCE);
      taxablePropertyProfitPence = Math.max(0, rentalGross - rentalDeductionApplied);
    } else {
      rentalDeductionApplied = rentalExpenses;
      const raw = rentalGross - rentalExpenses;
      rentalLossPence = raw < 0 ? Math.abs(raw) : 0;
      taxablePropertyProfitPence = Math.max(0, raw);
    }
  }

  const pensionIncomePence = Math.max(0, Math.round(input.pensionIncomePence ?? 0));
  const otherTaxableIncomePence = Math.max(0, Math.round(input.otherTaxableIncomePence ?? 0));
  const savingsInterestPence = Math.max(0, Math.round(input.savingsInterestPence ?? 0));
  const dividendIncomePence = Math.max(0, Math.round(input.dividendIncomePence ?? 0));

  // Relief at Source pension + Gift Aid donations (both gross up ÷ 0.8)
  const pensionNetPence = Math.max(0, Math.round(input.pensionReliefAtSourceNetPence ?? 0));
  const pensionGrossPence =
    pensionNetPence > 0
      ? roundHalfUpPence(new Decimal(pensionNetPence).div(rules.pensions.reliefAtSourceNetMultiplier))
      : 0;
  const giftAidNetPence = Math.max(0, Math.round(input.giftAidNetPence ?? 0));
  const giftAidGrossPence =
    giftAidNetPence > 0 ? roundHalfUpPence(new Decimal(giftAidNetPence).div(0.8)) : 0;
  const totalGrossReliefsPence = pensionGrossPence + giftAidGrossPence;

  const totalNonSavingsIncomePence =
    employmentAndBenefitsPence +
    taxableTradingProfitPence +
    taxablePropertyProfitPence +
    pensionIncomePence +
    otherTaxableIncomePence;

  const totalTaxableSourcesBeforePaPence =
    totalNonSavingsIncomePence + savingsInterestPence + dividendIncomePence;
  const totalGrossReceiptsBeforeExpensesPence =
    employmentAndBenefitsPence +
    seTurnover +
    rentalGross +
    pensionIncomePence +
    otherTaxableIncomePence +
    savingsInterestPence +
    dividendIncomePence;

  const adjustedNetIncomePence = Math.max(
    0,
    totalTaxableSourcesBeforePaPence - totalGrossReliefsPence,
  );
  const pensionExceedsAnnualAllowance = pensionGrossPence > rules.pensions.annualAllowancePence;

  // Step 1: Non-savings Income Tax (handles PA taper + tax code + RAS/Gift Aid basic-band boost)
  const trimmedTaxCode = input.taxCode?.trim() || undefined;
  const nonSavingsTax = calculateIncomeTax({
    grossTaxableSourcePence: totalNonSavingsIncomePence,
    adjustedNetIncomePence,
    region: input.region,
    taxCode: trimmedTaxCode,
    reliefAtSourceGrossPence: totalGrossReliefsPence,
    config,
  });

  // Step 2: Savings Interest & Dividend Income on top of non-savings
  const remainingPaAfterNonSavings = Math.max(
    0,
    nonSavingsTax.personalAllowancePence - totalNonSavingsIncomePence,
  );
  const savingsAfterPa = Math.max(0, savingsInterestPence - remainingPaAfterNonSavings);
  const remainingPaAfterSavings = Math.max(0, remainingPaAfterNonSavings - savingsInterestPence);
  const dividendsAfterPa = Math.max(0, dividendIncomePence - remainingPaAfterSavings);

  const ds = config.dividendAndSavings;
  const rUkBasicLimit = 37_700_00 + totalGrossReliefsPence;
  const rUkHigherCeiling = 125_140_00 + totalGrossReliefsPence;
  const nonSavingsTaxable = nonSavingsTax.taxableIncomePence;

  let savingsStartingRateUsedPence = 0;
  let personalSavingsAllowancePence = 0;
  let savingsTaxPence = 0;

  if (savingsAfterPa > 0) {
    const startingRateAvailable = Math.max(0, ds.savingsStartingRateMaxPence - nonSavingsTaxable);
    savingsStartingRateUsedPence = Math.min(savingsAfterPa, startingRateAvailable);
    const taxableAfterStartingRate = savingsAfterPa - savingsStartingRateUsedPence;

    const totalBeforeDividends = nonSavingsTaxable + savingsAfterPa;
    const psa =
      totalBeforeDividends > rUkHigherCeiling
        ? ds.savingsAllowanceAdditionalPence
        : totalBeforeDividends > rUkBasicLimit
          ? ds.savingsAllowanceHigherPence
          : ds.savingsAllowanceBasicPence;
    personalSavingsAllowancePence = Math.min(taxableAfterStartingRate, psa);

    let remainingSavings = Math.max(0, taxableAfterStartingRate - psa);
    let cursor = nonSavingsTaxable + savingsStartingRateUsedPence + psa;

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

  let dividendAllowanceUsedPence = 0;
  let dividendTaxPence = 0;
  if (dividendsAfterPa > 0) {
    dividendAllowanceUsedPence = Math.min(dividendsAfterPa, ds.dividendAllowancePence);
    const chargeableDividends = Math.max(0, dividendsAfterPa - ds.dividendAllowancePence);
    let remainingDiv = chargeableDividends;
    let cursor = nonSavingsTaxable + savingsAfterPa + dividendAllowanceUsedPence;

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

  // Step 3: National Insurance (Class 1 on PAYE salary only; Class 4/2 on SE trading profit only)
  const payeClass1NiPence =
    payeSalaryPence > 0
      ? calculateClass1EmployeeNi(payeSalaryPence, 'annual', config).periodNiPence
      : 0;

  const seNi = calculateSelfEmployedNi(
    taxableTradingProfitPence,
    Boolean(input.includeVoluntaryClass2) && (seTurnover > 0 || taxableTradingProfitPence > 0),
    config,
  );

  // Step 4: Student Loans (unearned income > £2,000 counts in Self Assessment under HMRC rules)
  const earnedAndPensionForSl =
    employmentAndBenefitsPence + taxableTradingProfitPence + pensionIncomePence + otherTaxableIncomePence;
  const totalUnearnedForSl = taxablePropertyProfitPence + savingsInterestPence + dividendIncomePence;
  const slAssessableIncomePence =
    earnedAndPensionForSl +
    (totalUnearnedForSl > UNEARNED_SL_THRESHOLD_PENCE ? totalUnearnedForSl : 0);

  const undergradPlan = input.undergradPlan ?? 'none';
  const hasPostgradLoan = Boolean(input.hasPostgradLoan);

  const totalStudentLoan = calculateStudentLoanRepayments(
    slAssessableIncomePence,
    undergradPlan,
    hasPostgradLoan,
    config,
    { roundToWholePounds: false },
  ).totalAnnualPence;

  const payeStudentLoanEstimatePence =
    payeSalaryPence > 0
      ? calculateStudentLoanRepayments(
          payeSalaryPence,
          undergradPlan,
          hasPostgradLoan,
          config,
          { roundToWholePounds: false },
        ).totalAnnualPence
      : 0;

  const saStudentLoanDuePence = Math.max(0, totalStudentLoan - payeStudentLoanEstimatePence);

  // Step 5: PAYE & CIS credits, Balancing Payment & Payments on Account
  const payeTaxAutoEstimated = input.payeTaxAlreadyPaidPence === undefined;
  const payeTaxCreditedPence =
    input.payeTaxAlreadyPaidPence !== undefined
      ? Math.max(0, Math.round(input.payeTaxAlreadyPaidPence))
      : employmentAndBenefitsPence > 0
        ? calculateIncomeTax({
            grossTaxableSourcePence: employmentAndBenefitsPence,
            region: input.region,
            taxCode: trimmedTaxCode,
            config,
          }).totalIncomeTaxPence
        : 0;
  const cisDeductionsPence = Math.max(0, Math.round(input.cisDeductionsPence ?? 0));
  const totalAtSourceTaxCreditedPence = payeTaxCreditedPence + cisDeductionsPence;

  const totalTaxAndNiLiabilityBeforeCreditsPence =
    totalIncomeTaxPence + seNi.totalSelfEmployedNiPence + saStudentLoanDuePence;

  const saLiabilityBeforePriorPoaPence =
    totalTaxAndNiLiabilityBeforeCreditsPence - totalAtSourceTaxCreditedPence;

  const priorPaymentsOnAccountPaidPence = Math.max(
    0,
    Math.round(input.priorPaymentsOnAccountPaidPence ?? 0),
  );
  const balancingPaymentOrRefundPence =
    saLiabilityBeforePriorPoaPence - priorPaymentsOnAccountPaidPence;
  const isRefundDue = balancingPaymentOrRefundPence < 0;

  // Next year Payments on Account (SA Income Tax after PAYE/CIS + Class 4 NI > £1,000 and <80% paid at source)
  const saIncomeTaxAfterSource = Math.max(0, totalIncomeTaxPence - totalAtSourceTaxCreditedPence);
  const paymentsOnAccountBasePence = Math.max(0, saIncomeTaxAfterSource + seNi.class4NiPence);
  const totalIncomeTaxAndClass4 = totalIncomeTaxPence + seNi.class4NiPence;
  const atSourceShare =
    totalIncomeTaxAndClass4 > 0 ? totalAtSourceTaxCreditedPence / totalIncomeTaxAndClass4 : 0;

  const includePoa = input.includeNextYearPaymentsOnAccount ?? true;
  const paymentsOnAccountRequired =
    includePoa &&
    paymentsOnAccountBasePence > rules.selfAssessment.paymentsOnAccountMinBillPence &&
    atSourceShare < rules.selfAssessment.maxAtSourceShareExempt;

  const firstPaymentOnAccountPence = paymentsOnAccountRequired
    ? roundHalfUpPence(new Decimal(paymentsOnAccountBasePence).mul(0.5))
    : 0;
  const secondPaymentOnAccountPence = firstPaymentOnAccountPence;

  const firstJanuaryCashDemandPence = Math.max(
    0,
    balancingPaymentOrRefundPence + firstPaymentOnAccountPence,
  );

  // Overall deductions across all sources (for annual/monthly/weekly net summary)
  const totalIncomeTaxesAndDeductionsPence =
    totalIncomeTaxPence +
    payeClass1NiPence +
    seNi.totalSelfEmployedNiPence +
    totalStudentLoan;
  const netAnnualIncomeAfterTaxPence = Math.max(
    0,
    totalTaxableSourcesBeforePaPence - totalIncomeTaxesAndDeductionsPence,
  );
  const netMonthlyIncomeAfterTaxPence = roundHalfUpPence(
    new Decimal(netAnnualIncomeAfterTaxPence).div(12),
  );
  const netWeeklyIncomeAfterTaxPence = roundHalfUpPence(
    new Decimal(netAnnualIncomeAfterTaxPence).div(52),
  );

  const effectiveTaxRate =
    totalTaxableSourcesBeforePaPence > 0
      ? totalIncomeTaxesAndDeductionsPence / totalTaxableSourcesBeforePaPence
      : 0;

  const qualifyingMtdGrossIncomePence = seTurnover + rentalGross;

  return {
    taxYearId,
    region: nonSavingsTax.region,
    taxCodeApplied: nonSavingsTax.taxCode,
    taxCodeWarnings: nonSavingsTax.warnings,

    employmentAndBenefitsPence,
    payeSalaryPence,
    taxableBenefitsP11dPence,
    selfEmploymentTurnoverPence: seTurnover,
    selfEmploymentExpensesEnteredPence: seExpenses,
    selfEmploymentDeductionAppliedPence: seDeductionApplied,
    tradingAllowanceApplied,
    tradingAllowanceBetterThanActual,
    selfEmploymentLossPence,
    taxableTradingProfitPence,

    rentalGrossIncomePence: rentalGross,
    rentalExpensesEnteredPence: rentalExpenses,
    rentalDeductionAppliedPence: rentalDeductionApplied,
    propertyAllowanceApplied,
    propertyAllowanceBetterThanActual,
    rentalLossPence,
    taxablePropertyProfitPence,

    pensionIncomePence,
    otherTaxableIncomePence,
    savingsInterestPence,
    dividendIncomePence,

    totalGrossReceiptsBeforeExpensesPence,
    totalTaxableSourcesBeforePaPence,
    totalNonSavingsIncomePence,
    pensionNetPence,
    pensionGrossPence,
    giftAidNetPence,
    giftAidGrossPence,
    totalGrossReliefsPence,
    adjustedNetIncomePence,
    pensionExceedsAnnualAllowance,

    personalAllowancePence: nonSavingsTax.personalAllowancePence,
    nonSavingsTaxablePence: nonSavingsTaxable,
    nonSavingsIncomeTaxPence: nonSavingsTax.totalIncomeTaxPence,
    nonSavingsTaxBands: nonSavingsTax.bandBreakdowns,
    savingsStartingRateUsedPence,
    personalSavingsAllowancePence,
    savingsTaxPence,
    dividendAllowanceUsedPence,
    dividendTaxPence,
    totalIncomeTaxPence,

    payeClass1NiPence,
    class4NiPence: seNi.class4NiPence,
    class4MainBandPence: seNi.class4MainBandPence,
    class4UpperBandPence: seNi.class4UpperBandPence,
    class2VoluntaryPence: seNi.class2VoluntaryAnnualPence,
    class2CreditProtected: seNi.class2CreditProtected,
    totalSelfEmployedNiPence: seNi.totalSelfEmployedNiPence,
    studentLoanAnnualTotalPence: totalStudentLoan,
    payeStudentLoanEstimatePence,
    saStudentLoanDuePence,

    payeTaxCreditedPence,
    payeTaxAutoEstimated,
    cisDeductionsPence,
    totalAtSourceTaxCreditedPence,
    totalTaxAndNiLiabilityBeforeCreditsPence,
    saLiabilityBeforePriorPoaPence,
    priorPaymentsOnAccountPaidPence,
    balancingPaymentOrRefundPence,
    isRefundDue,

    paymentsOnAccountBasePence,
    paymentsOnAccountRequired,
    firstPaymentOnAccountPence,
    secondPaymentOnAccountPence,
    firstJanuaryCashDemandPence,

    totalIncomeTaxesAndDeductionsPence,
    netAnnualIncomeAfterTaxPence,
    netMonthlyIncomeAfterTaxPence,
    netWeeklyIncomeAfterTaxPence,
    effectiveTaxRate,
    marginalIncomeTaxRate: nonSavingsTax.marginalRate,

    qualifyingMtdGrossIncomePence,
    exceedsMtdApril2026Threshold: qualifyingMtdGrossIncomePence > 50_000_00,
    exceedsVatThreshold: seTurnover > config.vat.registrationThresholdPence,
  };
}
