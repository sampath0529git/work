import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import { roundHalfUpPence } from '@/lib/formatting/money';
import { calculateIncomeTax } from './incomeTax';

export type DrawdownWithdrawalMode = 'inflation-adjusted' | 'fixed' | 'percentage';

export interface PensionDrawdownInput {
  taxYearId?: TaxYearId;
  startingPotPence: number;
  takeTaxFreeLumpSum25Percent: boolean;
  annualWithdrawalGrossPence: number;
  withdrawalMode?: DrawdownWithdrawalMode;
  withdrawalPercentOfPot?: number;
  annualGrowthPercent: number;
  annualFeePercent: number;
  annualInflationPercent: number;
  otherAnnualTaxableIncomePence?: number;
  startAge?: number;
  projectionYears: number;
  region: UkTaxRegion;
}

export interface DrawdownYearRow {
  year: number;
  age: number;
  openingBalancePence: number;
  investmentGrowthPence: number;
  feesPence: number;
  grossWithdrawalPence: number;
  realGrossWithdrawalPence: number;
  estimatedTaxOnWithdrawalPence: number;
  netWithdrawalPence: number;
  realNetWithdrawalPence: number;
  closingBalancePence: number;
  realClosingBalancePence: number;
  cumulativeGrossWithdrawnPence: number;
  effectiveTaxRatePercent: number;
}

export type DrawdownSustainabilityStatus = 'sustainable' | 'borderline' | 'depletes' | 'zero-pot';

export interface PensionDrawdownResult {
  taxFreeLumpSumPence: number;
  uncapped25PercentPence: number;
  taxFreeLumpSumCapped: boolean;
  lumpSumAllowancePence: number;
  initialDrawdownPotPence: number;
  yearsBeforeDepletion: number | null;
  depletionAge: number | null;
  startAge: number;
  endAge: number;
  withdrawalMode: DrawdownWithdrawalMode;
  yearOneGrossWithdrawalPence: number;
  yearOneMonthlyGrossPence: number;
  yearOneEstimatedTaxPence: number;
  yearOneNetWithdrawalPence: number;
  yearOneMonthlyNetPence: number;
  initialWithdrawalRatePercent: number;
  fourPercentRuleAnnualGrossPence: number;
  totalGrossWithdrawnPence: number;
  totalEstimatedTaxPence: number;
  totalNetWithdrawnPence: number;
  realTotalNetWithdrawnPence: number;
  finalRemainingBalancePence: number;
  realFinalRemainingBalancePence: number;
  sustainabilityStatus: DrawdownSustainabilityStatus;
  annualGrowthPercent: number;
  annualFeePercent: number;
  annualInflationPercent: number;
  otherAnnualTaxableIncomePence: number;
  schedule: DrawdownYearRow[];
}

export function calculatePensionDrawdown(
  input: PensionDrawdownInput,
): PensionDrawdownResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const startingPot = Math.max(0, Math.round(input.startingPotPence));
  const lumpSumAllowancePence = config.pension.lumpSumAllowancePence;
  const uncapped25PercentPence = input.takeTaxFreeLumpSum25Percent
    ? roundHalfUpPence(new Decimal(startingPot).mul(0.25))
    : 0;
  const taxFreeLumpSumCapped =
    input.takeTaxFreeLumpSum25Percent && uncapped25PercentPence > lumpSumAllowancePence;
  const lumpSum = input.takeTaxFreeLumpSum25Percent
    ? Math.min(uncapped25PercentPence, lumpSumAllowancePence)
    : 0;

  let balance = Math.max(0, startingPot - lumpSum);
  const initialDrawdownPotPence = balance;

  const startAge = Math.min(95, Math.max(55, Math.round(input.startAge ?? 65)));
  const withdrawalMode: DrawdownWithdrawalMode = input.withdrawalMode ?? 'inflation-adjusted';
  const growthRate = Math.max(-1, input.annualGrowthPercent / 100);
  const feeRate = Math.min(1, Math.max(0, input.annualFeePercent / 100));
  const inflationRate = Math.min(1, Math.max(0, input.annualInflationPercent / 100));
  const baseWithdrawal = Math.max(0, Math.round(input.annualWithdrawalGrossPence));
  const pctOfPotRate = Math.min(100, Math.max(0, input.withdrawalPercentOfPot ?? 4)) / 100;
  const otherIncome = Math.max(0, Math.round(input.otherAnnualTaxableIncomePence ?? 0));
  const maxYears = Math.min(50, Math.max(1, Math.round(input.projectionYears)));

  const baseOtherTax =
    otherIncome > 0
      ? calculateIncomeTax({
          grossTaxableSourcePence: otherIncome,
          region: input.region,
          config,
        }).totalIncomeTaxPence
      : 0;

  const schedule: DrawdownYearRow[] = [];
  let yearsBeforeDepletion: number | null = null;
  let depletionAge: number | null = null;
  let totalGrossWithdrawnPence = 0;
  let totalEstimatedTaxPence = 0;
  let totalNetWithdrawnPence = 0;
  let realTotalNetWithdrawnPence = 0;

  for (let year = 1; year <= maxYears; year++) {
    if (balance <= 0) break;

    const age = startAge + year - 1;
    const openingBalancePence = balance;

    let targetWithdrawal: number;
    if (withdrawalMode === 'percentage') {
      targetWithdrawal = roundHalfUpPence(new Decimal(openingBalancePence).mul(pctOfPotRate));
    } else if (withdrawalMode === 'fixed') {
      targetWithdrawal = baseWithdrawal;
    } else {
      targetWithdrawal = roundHalfUpPence(
        new Decimal(baseWithdrawal).mul(new Decimal(1 + inflationRate).pow(year - 1)),
      );
    }

    const investmentGrowthPence = roundHalfUpPence(
      new Decimal(openingBalancePence).mul(growthRate),
    );
    const afterGrowth = Math.max(0, openingBalancePence + investmentGrowthPence);
    const feesPence = roundHalfUpPence(new Decimal(afterGrowth).mul(feeRate));
    const availableBeforeWithdrawal = Math.max(0, afterGrowth - feesPence);

    const grossWithdrawalPence = Math.min(availableBeforeWithdrawal, targetWithdrawal);

    const combinedTax = calculateIncomeTax({
      grossTaxableSourcePence: otherIncome + grossWithdrawalPence,
      region: input.region,
      config,
    }).totalIncomeTaxPence;

    const estimatedTaxOnWithdrawalPence = Math.max(0, combinedTax - baseOtherTax);
    const netWithdrawalPence = Math.max(
      0,
      grossWithdrawalPence - estimatedTaxOnWithdrawalPence,
    );
    const closingBalancePence = Math.max(
      0,
      availableBeforeWithdrawal - grossWithdrawalPence,
    );

    const discountFactorStart = new Decimal(1 + inflationRate).pow(year - 1);
    const discountFactorEnd = new Decimal(1 + inflationRate).pow(year);
    const realGrossWithdrawalPence = roundHalfUpPence(
      new Decimal(grossWithdrawalPence).div(discountFactorStart),
    );
    const realNetWithdrawalPence = roundHalfUpPence(
      new Decimal(netWithdrawalPence).div(discountFactorStart),
    );
    const realClosingBalancePence = roundHalfUpPence(
      new Decimal(closingBalancePence).div(discountFactorEnd),
    );

    totalGrossWithdrawnPence += grossWithdrawalPence;
    totalEstimatedTaxPence += estimatedTaxOnWithdrawalPence;
    totalNetWithdrawnPence += netWithdrawalPence;
    realTotalNetWithdrawnPence += realNetWithdrawalPence;

    const effectiveTaxRatePercent =
      grossWithdrawalPence > 0
        ? Number(((estimatedTaxOnWithdrawalPence / grossWithdrawalPence) * 100).toFixed(1))
        : 0;

    schedule.push({
      year,
      age,
      openingBalancePence,
      investmentGrowthPence,
      feesPence,
      grossWithdrawalPence,
      realGrossWithdrawalPence,
      estimatedTaxOnWithdrawalPence,
      netWithdrawalPence,
      realNetWithdrawalPence,
      closingBalancePence,
      realClosingBalancePence,
      cumulativeGrossWithdrawnPence: totalGrossWithdrawnPence,
      effectiveTaxRatePercent,
    });

    balance = closingBalancePence;
    if (closingBalancePence === 0 && yearsBeforeDepletion === null) {
      yearsBeforeDepletion = year;
      depletionAge = age;
    }
  }

  const firstRow = schedule[0];
  const lastRow = schedule[schedule.length - 1];
  const yearOneGrossWithdrawalPence = firstRow?.grossWithdrawalPence ?? 0;
  const yearOneEstimatedTaxPence = firstRow?.estimatedTaxOnWithdrawalPence ?? 0;
  const yearOneNetWithdrawalPence = firstRow?.netWithdrawalPence ?? 0;
  const initialWithdrawalRatePercent =
    initialDrawdownPotPence > 0
      ? Number(((yearOneGrossWithdrawalPence / initialDrawdownPotPence) * 100).toFixed(2))
      : 0;
  const fourPercentRuleAnnualGrossPence = roundHalfUpPence(
    new Decimal(initialDrawdownPotPence).mul(0.04),
  );
  const realFinalRemainingBalancePence = lastRow?.realClosingBalancePence ?? 0;

  let sustainabilityStatus: DrawdownSustainabilityStatus = 'sustainable';
  if (initialDrawdownPotPence === 0) {
    sustainabilityStatus = 'zero-pot';
  } else if (yearsBeforeDepletion !== null) {
    sustainabilityStatus = 'depletes';
  } else if (
    initialWithdrawalRatePercent > 5 ||
    balance < Math.round(initialDrawdownPotPence * 0.25)
  ) {
    sustainabilityStatus = 'borderline';
  }

  return {
    taxFreeLumpSumPence: lumpSum,
    uncapped25PercentPence,
    taxFreeLumpSumCapped,
    lumpSumAllowancePence,
    initialDrawdownPotPence,
    yearsBeforeDepletion,
    depletionAge,
    startAge,
    endAge: lastRow?.age ?? startAge,
    withdrawalMode,
    yearOneGrossWithdrawalPence,
    yearOneMonthlyGrossPence: Math.round(yearOneGrossWithdrawalPence / 12),
    yearOneEstimatedTaxPence,
    yearOneNetWithdrawalPence,
    yearOneMonthlyNetPence: Math.round(yearOneNetWithdrawalPence / 12),
    initialWithdrawalRatePercent,
    fourPercentRuleAnnualGrossPence,
    totalGrossWithdrawnPence,
    totalEstimatedTaxPence,
    totalNetWithdrawnPence,
    realTotalNetWithdrawnPence,
    finalRemainingBalancePence: balance,
    realFinalRemainingBalancePence,
    sustainabilityStatus,
    annualGrowthPercent: input.annualGrowthPercent,
    annualFeePercent: input.annualFeePercent,
    annualInflationPercent: input.annualInflationPercent,
    otherAnnualTaxableIncomePence: otherIncome,
    schedule,
  };
}

export interface CappedDrawdownBasisInput {
  taxYearId?: TaxYearId;
  totalFundPence: number;
  takeTaxFreeLumpSum25Percent: boolean;
  /** Official HMRC/GAD table figure (£ per £1,000 of drawdown fund) from 1 Sep 2025 tables. */
  gadRatePerThousandPounds: number;
  /** Capped drawdown statutory maximum is 150% of Basis Amount. */
  drawdownPercentage: number;
  otherAnnualTaxableIncomePence?: number;
  region: UkTaxRegion;
}

export interface CappedDrawdownBasisResult {
  totalFundPence: number;
  taxFreeLumpSumPence: number;
  taxFreeLumpSumCapped: boolean;
  designatedDrawdownFundPence: number;
  gadRatePerThousandPounds: number;
  drawdownPercentage: number;
  basisAmountAnnualPence: number;
  maximumAnnualDrawdownPence: number;
  maximumMonthlyDrawdownPence: number;
  estimatedTaxAtMaxAnnualPence: number;
  estimatedNetAtMaxAnnualPence: number;
  estimatedNetAtMaxMonthlyPence: number;
}

export function calculateCappedDrawdownBasis(
  input: CappedDrawdownBasisInput,
): CappedDrawdownBasisResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const totalFundPence = Math.max(0, Math.round(input.totalFundPence));
  const lumpSumAllowancePence = config.pension.lumpSumAllowancePence;
  const uncapped25 = input.takeTaxFreeLumpSum25Percent
    ? roundHalfUpPence(new Decimal(totalFundPence).mul(0.25))
    : 0;
  const taxFreeLumpSumCapped =
    input.takeTaxFreeLumpSum25Percent && uncapped25 > lumpSumAllowancePence;
  const taxFreeLumpSumPence = input.takeTaxFreeLumpSum25Percent
    ? Math.min(uncapped25, lumpSumAllowancePence)
    : 0;
  const designatedDrawdownFundPence = Math.max(0, totalFundPence - taxFreeLumpSumPence);

  const gadRatePerThousandPounds = Math.max(0, input.gadRatePerThousandPounds);
  const drawdownPercentage = Math.min(
    config.pension.cappedDrawdownMaxPercent,
    Math.max(0, input.drawdownPercentage),
  );

  // Basis Amount = (Designated Fund in £ ÷ 1,000) × GAD Rate per £1,000
  const basisAmountAnnualPence = roundHalfUpPence(
    new Decimal(designatedDrawdownFundPence).mul(gadRatePerThousandPounds).div(1000),
  );
  const maximumAnnualDrawdownPence = roundHalfUpPence(
    new Decimal(basisAmountAnnualPence).mul(drawdownPercentage).div(100),
  );
  const maximumMonthlyDrawdownPence = Math.round(maximumAnnualDrawdownPence / 12);

  const otherIncome = Math.max(0, Math.round(input.otherAnnualTaxableIncomePence ?? 0));
  const baseOtherTax =
    otherIncome > 0
      ? calculateIncomeTax({
          grossTaxableSourcePence: otherIncome,
          region: input.region,
          config,
        }).totalIncomeTaxPence
      : 0;
  const combinedTax = calculateIncomeTax({
    grossTaxableSourcePence: otherIncome + maximumAnnualDrawdownPence,
    region: input.region,
    config,
  }).totalIncomeTaxPence;
  const estimatedTaxAtMaxAnnualPence = Math.max(0, combinedTax - baseOtherTax);
  const estimatedNetAtMaxAnnualPence = Math.max(
    0,
    maximumAnnualDrawdownPence - estimatedTaxAtMaxAnnualPence,
  );

  return {
    totalFundPence,
    taxFreeLumpSumPence,
    taxFreeLumpSumCapped,
    designatedDrawdownFundPence,
    gadRatePerThousandPounds,
    drawdownPercentage,
    basisAmountAnnualPence,
    maximumAnnualDrawdownPence,
    maximumMonthlyDrawdownPence,
    estimatedTaxAtMaxAnnualPence,
    estimatedNetAtMaxAnnualPence,
    estimatedNetAtMaxMonthlyPence: Math.round(estimatedNetAtMaxAnnualPence / 12),
  };
}
