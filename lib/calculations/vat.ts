import Decimal from 'decimal.js';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId } from '@/lib/tax/types';
import { roundHalfUpPence } from '@/lib/formatting/money';

export type VatOperation = 'add' | 'remove';

export type VatCalculatorMode = 'standard' | 'flat-rate' | 'margin' | 'bulk';

export interface VatFlatRateSector {
  id: string;
  label: string;
  ratePercent: number;
  notes: string;
}

export const VAT_FLAT_RATE_SECTORS: VatFlatRateSector[] = [
  {
    id: 'limited-cost',
    label: '16.5% — Limited cost trader (<2% goods)',
    ratePercent: 16.5,
    notes: 'Mandatory if goods purchased are <2% of turnover (or <£1,000/yr).',
  },
  {
    id: 'it-consultancy',
    label: '14.5% — IT consultancy / Accountancy / Law',
    ratePercent: 14.5,
    notes: 'Standard HMRC FRS sector rate (subject to limited-cost test).',
  },
  {
    id: 'management-consultancy',
    label: '14.0% — Management consultancy',
    ratePercent: 14.0,
    notes: 'Standard HMRC FRS sector rate (subject to limited-cost test).',
  },
  {
    id: 'hairdressing',
    label: '13.0% — Hairdressing / beauty services',
    ratePercent: 13.0,
    notes: 'Standard HMRC FRS sector rate for hairdressing & beauty treatments.',
  },
  {
    id: 'catering',
    label: '12.5% — Catering, restaurants & takeaways',
    ratePercent: 12.5,
    notes: 'Standard HMRC FRS sector rate for catering and hospitality food.',
  },
  {
    id: 'advertising',
    label: '11.0% — Advertising / Veterinary / Financial',
    ratePercent: 11.0,
    notes: 'Standard HMRC FRS sector rate for advertising agencies & veterinary.',
  },
  {
    id: 'hotel',
    label: '10.5% — Hotel or accommodation',
    ratePercent: 10.5,
    notes: 'Standard HMRC FRS sector rate for hotels and guest accommodation.',
  },
  {
    id: 'transport',
    label: '10.0% — Transport, storage & couriers',
    ratePercent: 10.0,
    notes: 'Standard HMRC FRS sector rate for transport and courier businesses.',
  },
  {
    id: 'general-retail',
    label: '7.5% — Retailing (not elsewhere listed)',
    ratePercent: 7.5,
    notes: 'Standard HMRC FRS rate for general retail businesses.',
  },
  {
    id: 'food-retail',
    label: '4.0% — Retailing food, confectionery & news',
    ratePercent: 4.0,
    notes: 'Lower HMRC FRS rate reflecting zero-rated food sales mix.',
  },
];

export interface VatCalculationInput {
  amountPence: number;
  operation: VatOperation;
  vatRatePercent: number; // e.g. 20, 5, 0, or custom
  taxYearId?: TaxYearId;
}

export interface VatCalculationResult {
  operation: VatOperation;
  vatRatePercent: number;
  netAmountPence: number;
  vatAmountPence: number;
  grossAmountPence: number;
  vatFractionGrossLabel: string;
  vatFractionNetLabel: string;
  registrationThresholdPence: number;
  deregistrationThresholdPence: number;
  exceedsRegistrationThreshold: boolean;
  quarterlyEquivalentVatPence: number;
}

export function getVatFractionLabels(ratePercent: number): {
  grossLabel: string;
  netLabel: string;
} {
  if (ratePercent === 0) {
    return { grossLabel: '0 (Zero-rated / 0% VAT)', netLabel: '0% of net' };
  }
  if (ratePercent === 20) {
    return { grossLabel: '1/6 of gross (Gross ÷ 6)', netLabel: '1/5 of net (20%)' };
  }
  if (ratePercent === 5) {
    return { grossLabel: '1/21 of gross (Gross ÷ 21)', netLabel: '1/20 of net (5%)' };
  }
  return {
    grossLabel: `${ratePercent} / ${100 + ratePercent} of gross`,
    netLabel: `${ratePercent}% of net`,
  };
}

export function calculateVat(input: VatCalculationInput): VatCalculationResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const amount = Math.max(0, Math.round(input.amountPence));
  const ratePercent = Math.max(0, Math.min(100, input.vatRatePercent));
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

  const fractions = getVatFractionLabels(ratePercent);

  return {
    operation: input.operation,
    vatRatePercent: ratePercent,
    netAmountPence,
    vatAmountPence,
    grossAmountPence,
    vatFractionGrossLabel: fractions.grossLabel,
    vatFractionNetLabel: fractions.netLabel,
    registrationThresholdPence: config.vat.registrationThresholdPence,
    deregistrationThresholdPence: config.vat.deregistrationThresholdPence,
    exceedsRegistrationThreshold: netAmountPence >= config.vat.registrationThresholdPence,
    quarterlyEquivalentVatPence: Math.round(vatAmountPence / 4),
  };
}

export interface FlatRateVatInput {
  turnoverPence: number;
  turnoverIsInclusive: boolean;
  customerVatRatePercent: number;
  flatRatePercent: number;
  applyFirstYearDiscount: boolean;
  taxYearId?: TaxYearId;
}

export interface FlatRateVatResult {
  netTurnoverExVatPence: number;
  grossTurnoverIncVatPence: number;
  customerVatChargedPence: number;
  baseFlatRatePercent: number;
  effectiveFlatRatePercent: number;
  firstYearDiscountApplied: boolean;
  hmrcFlatRateVatPayablePence: number;
  vatMarginRetainedPence: number;
  netSalesRetainedPence: number;
  quarterlyHmrcPayablePence: number;
  flatRateJoinLimitExVatPence: number;
  flatRateLeaveLimitIncVatPence: number;
  exceedsJoinLimit: boolean;
  exceedsLeaveLimit: boolean;
}

export function calculateFlatRateVat(input: FlatRateVatInput): FlatRateVatResult {
  const config = getTaxYearConfig(input.taxYearId ?? '2026-27');
  const safeTurnover = Math.max(0, Math.round(input.turnoverPence));
  const customerRate = Math.max(0, Math.min(100, input.customerVatRatePercent));
  const baseFrsRate = Math.max(0, Math.min(100, input.flatRatePercent));
  const effectiveFrsRate = Math.max(
    0,
    input.applyFirstYearDiscount
      ? Number(
          new Decimal(baseFrsRate)
            .minus(config.vat.flatRateFirstYearDiscountPercent)
            .toFixed(2),
        )
      : baseFrsRate,
  );

  const std = calculateVat({
    amountPence: safeTurnover,
    operation: input.turnoverIsInclusive ? 'remove' : 'add',
    vatRatePercent: customerRate,
    taxYearId: input.taxYearId,
  });

  const hmrcFlatRateVatPayablePence = roundHalfUpPence(
    new Decimal(std.grossAmountPence).mul(effectiveFrsRate).div(100),
  );
  const vatMarginRetainedPence = std.vatAmountPence - hmrcFlatRateVatPayablePence;
  const netSalesRetainedPence = std.grossAmountPence - hmrcFlatRateVatPayablePence;

  return {
    netTurnoverExVatPence: std.netAmountPence,
    grossTurnoverIncVatPence: std.grossAmountPence,
    customerVatChargedPence: std.vatAmountPence,
    baseFlatRatePercent: baseFrsRate,
    effectiveFlatRatePercent: effectiveFrsRate,
    firstYearDiscountApplied: input.applyFirstYearDiscount,
    hmrcFlatRateVatPayablePence,
    vatMarginRetainedPence,
    netSalesRetainedPence,
    quarterlyHmrcPayablePence: Math.round(hmrcFlatRateVatPayablePence / 4),
    flatRateJoinLimitExVatPence: config.vat.flatRateJoinLimitExVatPence,
    flatRateLeaveLimitIncVatPence: config.vat.flatRateLeaveLimitIncVatPence,
    exceedsJoinLimit: std.netAmountPence > config.vat.flatRateJoinLimitExVatPence,
    exceedsLeaveLimit: std.grossAmountPence > config.vat.flatRateLeaveLimitIncVatPence,
  };
}

export interface VatMarginSchemeInput {
  sellingPricePence: number;
  purchasePricePence: number;
  vatRatePercent: number; // typically 20% -> 1/6 of margin
}

export interface VatMarginSchemeResult {
  sellingPricePence: number;
  purchasePricePence: number;
  grossMarginPence: number;
  hasLossOrZeroMargin: boolean;
  vatRatePercent: number;
  vatDuePence: number;
  netMarginExVatPence: number;
  proceedsAfterVatPence: number;
  vatFractionLabel: string;
}

export function calculateVatMarginScheme(input: VatMarginSchemeInput): VatMarginSchemeResult {
  const selling = Math.max(0, Math.round(input.sellingPricePence));
  const purchase = Math.max(0, Math.round(input.purchasePricePence));
  const ratePercent = Math.max(0, Math.min(100, input.vatRatePercent));
  const rawMargin = selling - purchase;
  const grossMarginPence = Math.max(0, rawMargin);
  const hasLossOrZeroMargin = rawMargin <= 0;

  let vatDuePence = 0;
  if (grossMarginPence > 0 && ratePercent > 0) {
    // HMRC Margin Scheme uses VAT fraction: rate / (100 + rate) of gross margin
    vatDuePence = roundHalfUpPence(
      new Decimal(grossMarginPence).mul(ratePercent).div(new Decimal(100).plus(ratePercent)),
    );
  }

  const netMarginExVatPence = grossMarginPence - vatDuePence;
  const proceedsAfterVatPence = selling - vatDuePence;
  const fractions = getVatFractionLabels(ratePercent);

  return {
    sellingPricePence: selling,
    purchasePricePence: purchase,
    grossMarginPence,
    hasLossOrZeroMargin,
    vatRatePercent: ratePercent,
    vatDuePence,
    netMarginExVatPence,
    proceedsAfterVatPence,
    vatFractionLabel: fractions.grossLabel,
  };
}

export interface BulkVatLineInput {
  label: string;
  amountPence: number;
  operation: VatOperation;
  vatRatePercent: number;
}

export interface BulkVatResult {
  lines: Array<BulkVatLineInput & VatCalculationResult>;
  totalNetPence: number;
  totalVatPence: number;
  totalGrossPence: number;
  exceedsRegistrationThreshold: boolean;
}

export function calculateBulkVat(
  lines: BulkVatLineInput[],
  taxYearId?: TaxYearId,
): BulkVatResult {
  const config = getTaxYearConfig(taxYearId ?? '2026-27');
  const calculatedLines = lines.map((line) => ({
    ...line,
    ...calculateVat({
      amountPence: line.amountPence,
      operation: line.operation,
      vatRatePercent: line.vatRatePercent,
      taxYearId,
    }),
  }));

  const totalNetPence = calculatedLines.reduce((acc, item) => acc + item.netAmountPence, 0);
  const totalVatPence = calculatedLines.reduce((acc, item) => acc + item.vatAmountPence, 0);
  const totalGrossPence = calculatedLines.reduce((acc, item) => acc + item.grossAmountPence, 0);

  return {
    lines: calculatedLines,
    totalNetPence,
    totalVatPence,
    totalGrossPence,
    exceedsRegistrationThreshold: totalNetPence >= config.vat.registrationThresholdPence,
  };
}
