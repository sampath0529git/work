import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import { roundHalfUpPence } from '@/lib/formatting/money';
import { calculateIncomeTax } from './incomeTax';

export interface PensionDrawdownInput {
  taxYearId?: TaxYearId;
  startingPotPence: number;
  takeTaxFreeLumpSum25Percent: boolean;
  annualWithdrawalGrossPence: number;
  annualGrowthPercent: number;
  annualFeePercent: number;
  annualInflationPercent: number;
  otherAnnualTaxableIncomePence?: number;
  projectionYears: number;
  region: UkTaxRegion;
}

export interface DrawdownYearRow {
  year: number;
  openingBalancePence: number;
  investmentGrowthPence: number;
  feesPence: number;
  grossWithdrawalPence: number;
  estimatedTaxOnWithdrawalPence: number;
  netWithdrawalPence: number;
  closingBalancePence: number;
}

export interface PensionDrawdownResult {
  taxFreeLumpSumPence: number;
  initialDrawdownPotPence: number;
  yearsBeforeDepletion: number | null;
  totalGrossWithdrawnPence: number;
  totalEstimatedTaxPence: number;
  totalNetWithdrawnPence: number;
  finalRemainingBalancePence: number;
  schedule: DrawdownYearRow[];
}

export function calculatePensionDrawdown(
  input: PensionDrawdownInput,
): PensionDrawdownResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const startingPot = Math.max(0, Math.round(input.startingPotPence));
  const lumpSum = input.takeTaxFreeLumpSum25Percent
    ? roundHalfUpPence(new Decimal(startingPot).mul(0.25))
    : 0;

  let balance = Math.max(0, startingPot - lumpSum);
  const initialDrawdownPotPence = balance;

  const growthRate = input.annualGrowthPercent / 100;
  const feeRate = Math.max(0, input.annualFeePercent) / 100;
  const inflationRate = Math.max(0, input.annualInflationPercent) / 100;
  const baseWithdrawal = Math.max(0, Math.round(input.annualWithdrawalGrossPence));
  const otherIncome = Math.max(0, Math.round(input.otherAnnualTaxableIncomePence ?? 0));
  const maxYears = Math.min(50, Math.max(1, Math.round(input.projectionYears)));

  const schedule: DrawdownYearRow[] = [];
  let yearsBeforeDepletion: number | null = null;
  let totalGrossWithdrawnPence = 0;
  let totalEstimatedTaxPence = 0;
  let totalNetWithdrawnPence = 0;

  for (let year = 1; year <= maxYears; year++) {
    if (balance <= 0) break;

    const openingBalancePence = balance;
    const targetWithdrawal = roundHalfUpPence(
      new Decimal(baseWithdrawal).mul(new Decimal(1 + inflationRate).pow(year - 1)),
    );

    const investmentGrowthPence = roundHalfUpPence(
      new Decimal(openingBalancePence).mul(growthRate),
    );
    const afterGrowth = Math.max(0, openingBalancePence + investmentGrowthPence);
    const feesPence = roundHalfUpPence(new Decimal(afterGrowth).mul(feeRate));
    const availableBeforeWithdrawal = Math.max(0, afterGrowth - feesPence);

    const grossWithdrawalPence = Math.min(availableBeforeWithdrawal, targetWithdrawal);

    const baseOtherTax =
      otherIncome > 0
        ? calculateIncomeTax({
            grossTaxableSourcePence: otherIncome,
            region: input.region,
            config,
          }).totalIncomeTaxPence
        : 0;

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

    totalGrossWithdrawnPence += grossWithdrawalPence;
    totalEstimatedTaxPence += estimatedTaxOnWithdrawalPence;
    totalNetWithdrawnPence += netWithdrawalPence;

    schedule.push({
      year,
      openingBalancePence,
      investmentGrowthPence,
      feesPence,
      grossWithdrawalPence,
      estimatedTaxOnWithdrawalPence,
      netWithdrawalPence,
      closingBalancePence,
    });

    balance = closingBalancePence;
    if (closingBalancePence === 0 && yearsBeforeDepletion === null) {
      yearsBeforeDepletion = year;
    }
  }

  return {
    taxFreeLumpSumPence: lumpSum,
    initialDrawdownPotPence,
    yearsBeforeDepletion,
    totalGrossWithdrawnPence,
    totalEstimatedTaxPence,
    totalNetWithdrawnPence,
    finalRemainingBalancePence: balance,
    schedule,
  };
}
