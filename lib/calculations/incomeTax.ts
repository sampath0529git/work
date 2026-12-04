import Decimal from 'decimal.js';
import { roundHalfUpPence } from '@/lib/formatting/money';
import type { TaxYearConfig, UkTaxRegion } from '@/lib/tax/types';
import { calculateTaperedPersonalAllowance, parseUkTaxCode } from './taxCode';

export interface TaxBandBreakdown {
  bandName: string;
  rate: number;
  taxableIncomePence: number;
  taxPence: number;
}

export interface IncomeTaxResult {
  region: UkTaxRegion;
  taxCode: string;
  personalAllowancePence: number;
  taxableIncomePence: number;
  totalIncomeTaxPence: number;
  marginalRate: number;
  bandBreakdowns: TaxBandBreakdown[];
  warnings: string[];
}

export interface IncomeTaxInput {
  grossTaxableSourcePence: number;
  adjustedNetIncomePence?: number;
  region: UkTaxRegion;
  taxCode?: string;
  /** Gross Relief at Source pension contribution extends basic-rate / lower bands in pence */
  reliefAtSourceGrossPence?: number;
  config: TaxYearConfig;
}

export function calculateIncomeTax({
  grossTaxableSourcePence,
  adjustedNetIncomePence,
  region,
  taxCode,
  reliefAtSourceGrossPence = 0,
  config,
}: IncomeTaxInput): IncomeTaxResult {
  const safeGross = Math.max(0, Math.round(grossTaxableSourcePence));
  const safeAdjustedNet = Math.max(
    0,
    Math.round(adjustedNetIncomePence ?? safeGross - reliefAtSourceGrossPence),
  );

  const parsed = parseUkTaxCode(taxCode, region, config);
  const effectiveRegion = parsed.effectiveRegion;

  if (parsed.mode === 'no-tax') {
    return {
      region: effectiveRegion,
      taxCode: parsed.normalizedCode,
      personalAllowancePence: safeGross,
      taxableIncomePence: 0,
      totalIncomeTaxPence: 0,
      marginalRate: 0,
      bandBreakdowns: [],
      warnings: parsed.warnings,
    };
  }

  if (parsed.mode === 'flat-rate') {
    const rate = parsed.flatRateDecimal ?? 0.2;
    const taxPence = roundHalfUpPence(new Decimal(safeGross).mul(rate));
    return {
      region: effectiveRegion,
      taxCode: parsed.normalizedCode,
      personalAllowancePence: 0,
      taxableIncomePence: safeGross,
      totalIncomeTaxPence: taxPence,
      marginalRate: rate,
      bandBreakdowns:
        safeGross > 0
          ? [
              {
                bandName: `Flat tax code (${parsed.normalizedCode})`,
                rate,
                taxableIncomePence: safeGross,
                taxPence,
              },
            ]
          : [],
      warnings: parsed.warnings,
    };
  }

  const personalAllowancePence = parsed.isStandardPersonalAllowanceCode
    ? calculateTaperedPersonalAllowance(parsed.baseAllowancePence, safeAdjustedNet, config)
    : parsed.baseAllowancePence;

  const taxableIncomePence = Math.max(
    0,
    safeGross - personalAllowancePence + parsed.kAdditionPence,
  );

  const regionBands = config.incomeTax[effectiveRegion].bands;
  let remaining = taxableIncomePence;
  let totalTax = 0;
  let marginalRate = 0;
  const bandBreakdowns: TaxBandBreakdown[] = [];

  for (let i = 0; i < regionBands.length; i++) {
    const band = regionBands[i];
    if (remaining <= 0) break;

    let effectiveWidth = band.widthPence;
    // Under HMRC Relief at Source rules, basic rate limit extends by gross RAS contribution
    if (effectiveWidth !== null && reliefAtSourceGrossPence > 0) {
      if (effectiveRegion === 'rUK' && i === 0) {
        effectiveWidth += reliefAtSourceGrossPence;
      } else if (effectiveRegion === 'scotland' && i === 1) {
        // In Scotland, Basic rate band extends for RAS relief at source
        effectiveWidth += reliefAtSourceGrossPence;
      }
    }

    const slice =
      effectiveWidth === null ? remaining : Math.min(remaining, effectiveWidth);

    if (slice > 0) {
      const bandTax = roundHalfUpPence(new Decimal(slice).mul(band.rate));
      totalTax += bandTax;
      marginalRate = band.rate;
      bandBreakdowns.push({
        bandName: band.name,
        rate: band.rate,
        taxableIncomePence: slice,
        taxPence: bandTax,
      });
      remaining -= slice;
    }
  }

  return {
    region: effectiveRegion,
    taxCode: parsed.normalizedCode,
    personalAllowancePence,
    taxableIncomePence,
    totalIncomeTaxPence: totalTax,
    marginalRate,
    bandBreakdowns,
    warnings: parsed.warnings,
  };
}
