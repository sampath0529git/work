import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId } from '@/lib/tax/types';
import { roundHalfUpPence } from '@/lib/formatting/money';

export type VatOperation = 'add' | 'remove';

export interface VatCalculationInput {
  amountPence: number;
  operation: VatOperation;
  vatRatePercent: number; // e.g. 20, 5, 0
  taxYearId?: TaxYearId;
}

export interface VatCalculationResult {
  operation: VatOperation;
  vatRatePercent: number;
  netAmountPence: number;
  vatAmountPence: number;
  grossAmountPence: number;
  registrationThresholdPence: number;
  deregistrationThresholdPence: number;
  exceedsRegistrationThreshold: boolean;
}

export function calculateVat(input: VatCalculationInput): VatCalculationResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const amount = Math.max(0, Math.round(input.amountPence));
  const ratePercent = Math.max(0, input.vatRatePercent);
  const rateDecimal = new Decimal(ratePercent).div(100);

  let netAmountPence = 0;
  let vatAmountPence = 0;
  let grossAmountPence = 0;

  if (input.operation === 'add') {
    netAmountPence = amount;
    vatAmountPence = roundHalfUpPence(new Decimal(netAmountPence).mul(rateDecimal));
    grossAmountPence = netAmountPence + vatAmountPence;
  } else {
    grossAmountPence = amount;
    const divisor = new Decimal(1).plus(rateDecimal);
    netAmountPence = roundHalfUpPence(new Decimal(grossAmountPence).div(divisor));
    vatAmountPence = grossAmountPence - netAmountPence;
  }

  return {
    operation: input.operation,
    vatRatePercent: ratePercent,
    netAmountPence,
    vatAmountPence,
    grossAmountPence,
    registrationThresholdPence: config.vat.registrationThresholdPence,
    deregistrationThresholdPence: config.vat.deregistrationThresholdPence,
    exceedsRegistrationThreshold: netAmountPence >= config.vat.registrationThresholdPence,
  };
}
