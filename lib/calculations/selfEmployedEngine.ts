import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import { roundHalfUpPence } from '@/lib/formatting/money';
import { calculateIncomeTax, type TaxBandBreakdown } from './incomeTax';
import { calculateClass1EmployeeNi, calculateSelfEmployedNi } from './nationalInsurance';
import { SELF_EMPLOYED_TAX_YEAR_2026_27 } from './selfEmployedRates2026_27';
import { calculateStudentLoanRepayments, type UndergraduatePlan } from './studentLoan';

export type SelfEmployedInputMode = 'turnover' | 'profit';
export type SelfEmployedExpenseMode = 'auto' | 'actual' | 'trading-allowance';

export interface Class4NiBandBreakdown {
  bandName: string;
  rate: number;
  profitInBandPence: number;
  niPence: number;
}

export interface SelfEmployedInput {
  taxYearId?: TaxYearId;
  inputMode?: SelfEmployedInputMode;
  directProfitPence?: number;
  annualTurnoverPence: number;
  allowableExpensesPence: number;
  expenseMode?: SelfEmployedExpenseMode;
  useTradingAllowance?: boolean;
  /** Optional PAYE employment gross salary alongside self-employment */
  payeSalaryPence?: number;
  payeTaxAlreadyPaidPence?: number;
  otherTaxableIncomePence?: number;
  dividendIncomePence?: number;
  savingsInterestPence?: number;
  /** Gross Relief at Source personal pension contribution */
  pensionReliefAtSourceGrossPence?: number;
  /** Net cash contributed to a Relief at Source personal pension (grossed up / 0.8 if provided) */
  pensionReliefAtSourceNetPence?: number;
  region: UkTaxRegion;
  includeVoluntaryClass2?: boolean;
  undergradPlan?: UndergraduatePlan;
  hasPostgradLoan?: boolean;
  studentLoanRoundToWholePounds?: boolean;
  /** Internal flag to prevent recursion during marginal next-pound probe */
  skipMarginalProbe?: boolean;
}

export interface SelfEmployedResult {
  taxYearId: TaxYearId;
  region: UkTaxRegion;
  inputMode: SelfEmployedInputMode;
  expenseModeUsed: 'direct-profit' | 'trading-allowance' | 'actual-expenses';
  turnoverPence: number;
  actualExpensesEnteredPence: number;
  deductionAppliedPence: number;
  tradingAllowanceApplied: boolean;
  tradingAllowanceBetterThanActual: boolean;
  rawProfitBeforeLossFloorPence: number;
  hasTradingLoss: boolean;
  taxableSelfEmployedProfitPence: number;
  payeSalaryPence: number;
  totalNonSavingsIncomePence: number;
  adjustedNetIncomePence: number;
  pensionNetPence: number;
  pensionGrossPence: number;
  pensionExceedsAnnualAllowance: boolean;
  pensionExceedsRelevantEarnings: boolean;
  personalAllowancePence: number;
  nonSavingsTaxablePence: number;
  nonSavingsIncomeTaxPence: number;
  nonSavingsTaxBands: TaxBandBreakdown[];
  payeIncomeTaxEstimatePence: number;
  saIncomeTaxDuePence: number;
  savingsTaxPence: number;
  dividendTaxPence: number;
  totalIncomeTaxPence: number;
  class4MainBandPence: number;
  class4UpperBandPence: number;
  class4Bands: Class4NiBandBreakdown[];
  class4NiPence: number;
  class2VoluntaryPence: number;
  class2CreditProtected: boolean;
  totalSelfEmployedNiPence: number;
  payeClass1NiPence: number;
  studentLoanAnnualPence: number;
  payeStudentLoanEstimatePence: number;
  saStudentLoanDuePence: number;
  totalTaxAndSelfEmployedNiPence: number;
  estimatedSelfAssessmentDuePence: number;
  paymentsOnAccountBasePence: number;
  paymentsOnAccountRequired: boolean;
  suggestedFirstPaymentOnAccountPence: number;
  firstJanuaryCashDemandPence: number;
  monthlySetAsidePence: number;
  quarterlySetAsidePence: number;
  weeklySetAsidePence: number;
  netSelfEmployedProfitAfterTaxPence: number;
  monthlyNetSelfEmployedProfitAfterTaxPence: number;
  quarterlyNetSelfEmployedProfitAfterTaxPence: number;
  weeklyNetSelfEmployedProfitAfterTaxPence: number;
  pensionBasicReliefAtSourcePence: number;
  pensionSelfAssessmentTaxReductionPence: number;
  pensionTotalTaxReliefBenefitPence: number;
  vatThresholdPence: number;
  exceedsVatThreshold: boolean;
  mtdApril2026ThresholdPence: number;
  exceedsMtdApril2026Threshold: boolean;
  exceedsMtdApril2027Threshold: boolean;
  exceedsMtdApril2028Threshold: boolean;
  effectiveRateOnTotalIncome: number;
  effectiveRateOnProfit: number;
  marginalRateOnNextPound: number;
  marginalIncomeTaxRate: number;
  marginalClass4NiRate: number;
  marginalStudentLoanRate: number;
}

export function calculateSelfEmployedTax(input: SelfEmployedInput): SelfEmployedResult {
  const taxYearId = input.taxYearId ?? '2026-27';
  const config = getTaxYearConfig(taxYearId);
  const rules = SELF_EMPLOYED_TAX_YEAR_2026_27;

  const inputMode: SelfEmployedInputMode = input.inputMode ?? 'turnover';
  const tradingAllowancePence = rules.tradingAllowance.amountPence;

  let turnover = 0;
  let actualExpensesEnteredPence = 0;
  let deductionAppliedPence = 0;
  let tradingAllowanceApplied = false;
  let tradingAllowanceBetterThanActual = false;
  let rawProfitBeforeLossFloorPence = 0;
  let hasTradingLoss = false;
  let taxableSelfEmployedProfitPence = 0;
  let expenseModeUsed: 'direct-profit' | 'trading-allowance' | 'actual-expenses' = 'actual-expenses';

  if (inputMode === 'profit') {
    const directProfit = Math.round(input.directProfitPence ?? 0);
    rawProfitBeforeLossFloorPence = directProfit;
    hasTradingLoss = directProfit < 0;
    taxableSelfEmployedProfitPence = Math.max(0, directProfit);
    turnover = taxableSelfEmployedProfitPence;
    expenseModeUsed = 'direct-profit';
  } else {
    turnover = Math.max(0, Math.round(input.annualTurnoverPence));
    actualExpensesEnteredPence = Math.max(0, Math.round(input.allowableExpensesPence));
    tradingAllowanceBetterThanActual = actualExpensesEnteredPence < tradingAllowancePence;

    const resolvedExpenseMode: SelfEmployedExpenseMode =
      input.expenseMode ?? (input.useTradingAllowance ? 'trading-allowance' : 'actual');

    if (resolvedExpenseMode === 'auto') {
      tradingAllowanceApplied = tradingAllowanceBetterThanActual;
    } else if (resolvedExpenseMode === 'trading-allowance') {
      // Allow explicit £1,000 Trading Allowance or if expenses omitted
      tradingAllowanceApplied = true;
    } else {
      tradingAllowanceApplied = false;
    }

    if (tradingAllowanceApplied) {
      expenseModeUsed = 'trading-allowance';
      deductionAppliedPence = Math.min(turnover, tradingAllowancePence);
      rawProfitBeforeLossFloorPence = turnover - deductionAppliedPence;
      hasTradingLoss = false;
      taxableSelfEmployedProfitPence = Math.max(0, rawProfitBeforeLossFloorPence);
    } else {
      expenseModeUsed = 'actual-expenses';
      deductionAppliedPence = actualExpensesEnteredPence;
      rawProfitBeforeLossFloorPence = turnover - actualExpensesEnteredPence;
      hasTradingLoss = rawProfitBeforeLossFloorPence < 0;
      taxableSelfEmployedProfitPence = Math.max(0, rawProfitBeforeLossFloorPence);
    }
  }

  const payeSalary = Math.max(0, Math.round(input.payeSalaryPence ?? 0));
  const otherTaxable = Math.max(0, Math.round(input.otherTaxableIncomePence ?? 0));
  const dividends = Math.max(0, Math.round(input.dividendIncomePence ?? 0));
  const savings = Math.max(0, Math.round(input.savingsInterestPence ?? 0));

  let rasPensionGross = Math.max(0, Math.round(input.pensionReliefAtSourceGrossPence ?? 0));
  let pensionNetPence = roundHalfUpPence(
    new Decimal(rasPensionGross).mul(rules.pensions.reliefAtSourceNetMultiplier),
  );
  if (input.pensionReliefAtSourceNetPence !== undefined) {
    pensionNetPence = Math.max(0, Math.round(input.pensionReliefAtSourceNetPence));
    rasPensionGross = roundHalfUpPence(
      new Decimal(pensionNetPence).div(rules.pensions.reliefAtSourceNetMultiplier),
    );
  }

  const totalNonSavingsIncomePence = taxableSelfEmployedProfitPence + payeSalary + otherTaxable;
  const totalGrossIncome = totalNonSavingsIncomePence + savings + dividends;
  const adjustedNetIncomePence = Math.max(0, totalGrossIncome - rasPensionGross);

  const pensionExceedsAnnualAllowance = rasPensionGross > rules.pensions.annualAllowancePence;
  const relevantUkEarningsPence = taxableSelfEmployedProfitPence + payeSalary;
  const pensionExceedsRelevantEarnings =
    rasPensionGross > Math.max(3_600_00, relevantUkEarningsPence);

  const nonSavingsTax = calculateIncomeTax({
    grossTaxableSourcePence: totalNonSavingsIncomePence,
    adjustedNetIncomePence,
    region: input.region,
    reliefAtSourceGrossPence: rasPensionGross,
    config,
  });

  const remainingPaAfterNonSavings = Math.max(
    0,
    nonSavingsTax.personalAllowancePence - totalNonSavingsIncomePence,
  );
  const savingsAfterPa = Math.max(0, savings - remainingPaAfterNonSavings);
  const remainingPaAfterSavings = Math.max(0, remainingPaAfterNonSavings - savings);
  const dividendsAfterPa = Math.max(0, dividends - remainingPaAfterSavings);

  const ds = config.dividendAndSavings;
  const rUkBasicLimit = 37_700_00 + rasPensionGross;
  const rUkHigherCeiling = 125_140_00 + rasPensionGross;
  const nonSavingsTaxable = nonSavingsTax.taxableIncomePence;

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

  let dividendTaxPence = 0;
  if (dividendsAfterPa > 0) {
    const chargeableDividends = Math.max(0, dividendsAfterPa - ds.dividendAllowancePence);
    let remainingDiv = chargeableDividends;
    let cursor =
      nonSavingsTaxable + savingsAfterPa + Math.min(dividendsAfterPa, ds.dividendAllowancePence);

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

  // Class 4 & Class 2 NI strictly on self-employed profit (never PAYE salary, not reduced by pension)
  const seNi = calculateSelfEmployedNi(
    taxableSelfEmployedProfitPence,
    Boolean(input.includeVoluntaryClass2),
    config,
  );

  const class4ExemptPence = Math.min(
    taxableSelfEmployedProfitPence,
    config.selfEmployedNi.class4LowerProfitsLimitPence,
  );
  const class4MainTaxPence = roundHalfUpPence(
    new Decimal(seNi.class4MainBandPence).mul(config.selfEmployedNi.class4MainRate),
  );
  const class4UpperTaxPence = roundHalfUpPence(
    new Decimal(seNi.class4UpperBandPence).mul(config.selfEmployedNi.class4UpperRate),
  );
  const class4Bands: Class4NiBandBreakdown[] = [
    {
      bandName: 'Exempt profit (up to Lower Profits Limit)',
      rate: 0,
      profitInBandPence: class4ExemptPence,
      niPence: 0,
    },
    ...(seNi.class4MainBandPence > 0
      ? [
          {
            bandName: 'Main Class 4 band (£12,570 to £50,270)',
            rate: config.selfEmployedNi.class4MainRate,
            profitInBandPence: seNi.class4MainBandPence,
            niPence: class4MainTaxPence,
          },
        ]
      : []),
    ...(seNi.class4UpperBandPence > 0
      ? [
          {
            bandName: 'Upper Class 4 band (over £50,270)',
            rate: config.selfEmployedNi.class4UpperRate,
            profitInBandPence: seNi.class4UpperBandPence,
            niPence: class4UpperTaxPence,
          },
        ]
      : []),
  ];

  // PAYE Class 1 NI strictly on PAYE salary (informational)
  const payeClass1NiPence =
    payeSalary > 0 ? calculateClass1EmployeeNi(payeSalary, 'annual', config).periodNiPence : 0;

  // Student loan applies to combined relevant income (PAYE + self-employed profit)
  const roundSl = input.studentLoanRoundToWholePounds ?? false;
  const studentLoan = calculateStudentLoanRepayments(
    totalNonSavingsIncomePence,
    input.undergradPlan ?? 'none',
    Boolean(input.hasPostgradLoan),
    config,
    { roundToWholePounds: roundSl },
  );

  const payeIncomeTaxEstimatePence =
    input.payeTaxAlreadyPaidPence !== undefined
      ? Math.max(0, Math.round(input.payeTaxAlreadyPaidPence))
      : payeSalary > 0
        ? calculateIncomeTax({
            grossTaxableSourcePence: payeSalary,
            region: input.region,
            config,
          }).totalIncomeTaxPence
        : 0;

  const payeStudentLoanEstimatePence =
    payeSalary > 0
      ? calculateStudentLoanRepayments(
          payeSalary,
          input.undergradPlan ?? 'none',
          Boolean(input.hasPostgradLoan),
          config,
          { roundToWholePounds: roundSl },
        ).totalAnnualPence
      : 0;

  const saIncomeTaxDuePence = Math.max(0, totalIncomeTaxPence - payeIncomeTaxEstimatePence);
  const saStudentLoanDuePence = Math.max(0, studentLoan.totalAnnualPence - payeStudentLoanEstimatePence);

  const totalTaxAndSelfEmployedNiPence = totalIncomeTaxPence + seNi.totalSelfEmployedNiPence;

  const estimatedSelfAssessmentDuePence = Math.max(
    0,
    saIncomeTaxDuePence + seNi.totalSelfEmployedNiPence + saStudentLoanDuePence,
  );

  // HMRC Payments on Account rule:
  // Applies if SA Income Tax + Class 4 NI exceeds £1,000 AND <80% of total Income Tax+Class 4 was collected via PAYE.
  // Student loans and voluntary Class 2 are excluded from the PoA threshold and PoA instalments.
  const paymentsOnAccountBasePence = Math.max(0, saIncomeTaxDuePence + seNi.class4NiPence);
  const totalIncomeTaxAndClass4Pence = totalIncomeTaxPence + seNi.class4NiPence;
  const payeShare =
    totalIncomeTaxAndClass4Pence > 0
      ? payeIncomeTaxEstimatePence / totalIncomeTaxAndClass4Pence
      : 0;
  const paymentsOnAccountRequired =
    paymentsOnAccountBasePence > rules.selfAssessment.paymentsOnAccountMinBillPence &&
    payeShare < rules.selfAssessment.maxAtSourceShareExempt;

  const suggestedFirstPaymentOnAccountPence = paymentsOnAccountRequired
    ? roundHalfUpPence(
        new Decimal(paymentsOnAccountBasePence).mul(rules.selfAssessment.instalmentFraction),
      )
    : 0;

  const firstJanuaryCashDemandPence =
    estimatedSelfAssessmentDuePence + suggestedFirstPaymentOnAccountPence;

  const monthlySetAsidePence = roundHalfUpPence(
    new Decimal(estimatedSelfAssessmentDuePence).div(12),
  );
  const quarterlySetAsidePence = roundHalfUpPence(
    new Decimal(estimatedSelfAssessmentDuePence).div(4),
  );
  const weeklySetAsidePence = roundHalfUpPence(
    new Decimal(estimatedSelfAssessmentDuePence).div(52),
  );

  const netSelfEmployedProfitAfterTaxPence = Math.max(
    0,
    taxableSelfEmployedProfitPence - estimatedSelfAssessmentDuePence,
  );
  const monthlyNetSelfEmployedProfitAfterTaxPence = roundHalfUpPence(
    new Decimal(netSelfEmployedProfitAfterTaxPence).div(12),
  );
  const quarterlyNetSelfEmployedProfitAfterTaxPence = roundHalfUpPence(
    new Decimal(netSelfEmployedProfitAfterTaxPence).div(4),
  );
  const weeklyNetSelfEmployedProfitAfterTaxPence = roundHalfUpPence(
    new Decimal(netSelfEmployedProfitAfterTaxPence).div(52),
  );

  const pensionBasicReliefAtSourcePence = Math.max(0, rasPensionGross - pensionNetPence);
  let pensionSelfAssessmentTaxReductionPence = 0;
  if (!input.skipMarginalProbe && rasPensionGross > 0) {
    const noPensionBaseline = calculateSelfEmployedTax({
      ...input,
      pensionReliefAtSourceNetPence: undefined,
      pensionReliefAtSourceGrossPence: 0,
      skipMarginalProbe: true,
    });
    pensionSelfAssessmentTaxReductionPence = Math.max(
      0,
      noPensionBaseline.totalIncomeTaxPence - totalIncomeTaxPence,
    );
  }
  const pensionTotalTaxReliefBenefitPence =
    pensionBasicReliefAtSourcePence + pensionSelfAssessmentTaxReductionPence;

  const grossThresholdBasisPence =
    inputMode === 'turnover' ? turnover : taxableSelfEmployedProfitPence;
  const vatThresholdPence = config.vat.registrationThresholdPence;
  const exceedsVatThreshold = grossThresholdBasisPence > vatThresholdPence;
  const mtdApril2026ThresholdPence = 50_000_00;
  const exceedsMtdApril2026Threshold = grossThresholdBasisPence > mtdApril2026ThresholdPence;
  const exceedsMtdApril2027Threshold = grossThresholdBasisPence > 30_000_00;
  const exceedsMtdApril2028Threshold = grossThresholdBasisPence > 20_000_00;

  const effectiveRateOnTotalIncome =
    totalGrossIncome > 0
      ? (totalIncomeTaxPence +
          seNi.totalSelfEmployedNiPence +
          payeClass1NiPence +
          studentLoan.totalAnnualPence) /
        totalGrossIncome
      : 0;

  const effectiveRateOnProfit =
    taxableSelfEmployedProfitPence > 0
      ? estimatedSelfAssessmentDuePence / taxableSelfEmployedProfitPence
      : 0;

  // Exact next-£1 marginal rate on taxable self-employed profit via £1.00 probe
  let marginalIncomeTaxRate = 0;
  let marginalClass4NiRate = 0;
  let marginalStudentLoanRate = 0;
  let marginalRateOnNextPound = 0;

  if (!input.skipMarginalProbe && !hasTradingLoss) {
    const deltaPence = 100; // £1.00 probe
    const nextResult = calculateSelfEmployedTax({
      ...input,
      inputMode: 'profit',
      directProfitPence: taxableSelfEmployedProfitPence + deltaPence,
      pensionReliefAtSourceNetPence: undefined,
      pensionReliefAtSourceGrossPence: rasPensionGross,
      skipMarginalProbe: true,
    });
    marginalIncomeTaxRate =
      (nextResult.saIncomeTaxDuePence - saIncomeTaxDuePence) / deltaPence;
    marginalClass4NiRate = (nextResult.class4NiPence - seNi.class4NiPence) / deltaPence;
    marginalStudentLoanRate =
      (nextResult.saStudentLoanDuePence - saStudentLoanDuePence) / deltaPence;
    marginalRateOnNextPound =
      marginalIncomeTaxRate + marginalClass4NiRate + marginalStudentLoanRate;
  }

  return {
    taxYearId,
    region: nonSavingsTax.region,
    inputMode,
    expenseModeUsed,
    turnoverPence: turnover,
    actualExpensesEnteredPence,
    deductionAppliedPence,
    tradingAllowanceApplied,
    tradingAllowanceBetterThanActual,
    rawProfitBeforeLossFloorPence,
    hasTradingLoss,
    taxableSelfEmployedProfitPence,
    payeSalaryPence: payeSalary,
    totalNonSavingsIncomePence,
    adjustedNetIncomePence,
    pensionNetPence,
    pensionGrossPence: rasPensionGross,
    pensionExceedsAnnualAllowance,
    pensionExceedsRelevantEarnings,
    personalAllowancePence: nonSavingsTax.personalAllowancePence,
    nonSavingsTaxablePence: nonSavingsTaxable,
    nonSavingsIncomeTaxPence: nonSavingsTax.totalIncomeTaxPence,
    nonSavingsTaxBands: nonSavingsTax.bandBreakdowns,
    payeIncomeTaxEstimatePence,
    saIncomeTaxDuePence,
    savingsTaxPence,
    dividendTaxPence,
    totalIncomeTaxPence,
    class4MainBandPence: seNi.class4MainBandPence,
    class4UpperBandPence: seNi.class4UpperBandPence,
    class4Bands,
    class4NiPence: seNi.class4NiPence,
    class2VoluntaryPence: seNi.class2VoluntaryAnnualPence,
    class2CreditProtected: seNi.class2CreditProtected,
    totalSelfEmployedNiPence: seNi.totalSelfEmployedNiPence,
    payeClass1NiPence,
    studentLoanAnnualPence: studentLoan.totalAnnualPence,
    payeStudentLoanEstimatePence,
    saStudentLoanDuePence,
    totalTaxAndSelfEmployedNiPence,
    estimatedSelfAssessmentDuePence,
    paymentsOnAccountBasePence,
    paymentsOnAccountRequired,
    suggestedFirstPaymentOnAccountPence,
    firstJanuaryCashDemandPence,
    monthlySetAsidePence,
    quarterlySetAsidePence,
    weeklySetAsidePence,
    netSelfEmployedProfitAfterTaxPence,
    monthlyNetSelfEmployedProfitAfterTaxPence,
    quarterlyNetSelfEmployedProfitAfterTaxPence,
    weeklyNetSelfEmployedProfitAfterTaxPence,
    pensionBasicReliefAtSourcePence,
    pensionSelfAssessmentTaxReductionPence,
    pensionTotalTaxReliefBenefitPence,
    vatThresholdPence,
    exceedsVatThreshold,
    mtdApril2026ThresholdPence,
    exceedsMtdApril2026Threshold,
    exceedsMtdApril2027Threshold,
    exceedsMtdApril2028Threshold,
    effectiveRateOnTotalIncome,
    effectiveRateOnProfit,
    marginalRateOnNextPound,
    marginalIncomeTaxRate,
    marginalClass4NiRate,
    marginalStudentLoanRate,
  };
}
