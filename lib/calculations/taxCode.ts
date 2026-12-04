import type { TaxYearConfig, UkTaxRegion } from '@/lib/tax/types';

export type TaxCodeMode = 'standard' | 'flat-rate' | 'no-tax' | 'k-code';

export interface ParsedTaxCode {
  normalizedCode: string;
  effectiveRegion: UkTaxRegion;
  mode: TaxCodeMode;
  flatRateDecimal?: number;
  baseAllowancePence: number;
  kAdditionPence: number;
  isStandardPersonalAllowanceCode: boolean;
  warnings: string[];
}

export function parseUkTaxCode(
  rawCode: string | undefined,
  selectedRegion: UkTaxRegion,
  config: TaxYearConfig,
): ParsedTaxCode {
  const cleaned = (rawCode ?? config.personalAllowance.defaultTaxCode)
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');

  const warnings: string[] = [];
  let effectiveRegion: UkTaxRegion = selectedRegion;
  let body = cleaned;

  if (body.startsWith('S')) {
    effectiveRegion = 'scotland';
    body = body.slice(1);
    if (selectedRegion === 'rUK') {
      warnings.push('Tax code prefix S detected; Scottish Income Tax bands applied.');
    }
  } else if (body.startsWith('C')) {
    effectiveRegion = 'rUK';
    body = body.slice(1);
    if (selectedRegion === 'scotland') {
      warnings.push('Tax code prefix C (Wales) detected; rest-of-UK Income Tax bands applied.');
    }
  }

  // Strip Week1/Month1 emergency indicators (W1, M1, X) for annual estimate
  body = body.replace(/(W1|M1|X)$/, '');

  if (body === 'NT') {
    return {
      normalizedCode: cleaned || 'NT',
      effectiveRegion,
      mode: 'no-tax',
      baseAllowancePence: 0,
      kAdditionPence: 0,
      isStandardPersonalAllowanceCode: false,
      warnings,
    };
  }

  if (body === 'BR') {
    return {
      normalizedCode: cleaned,
      effectiveRegion,
      mode: 'flat-rate',
      flatRateDecimal: 0.2,
      baseAllowancePence: 0,
      kAdditionPence: 0,
      isStandardPersonalAllowanceCode: false,
      warnings,
    };
  }

  if (body === 'D0') {
    const rate = effectiveRegion === 'scotland' ? 0.21 : 0.4;
    return {
      normalizedCode: cleaned,
      effectiveRegion,
      mode: 'flat-rate',
      flatRateDecimal: rate,
      baseAllowancePence: 0,
      kAdditionPence: 0,
      isStandardPersonalAllowanceCode: false,
      warnings,
    };
  }

  if (body === 'D1') {
    const rate = effectiveRegion === 'scotland' ? 0.42 : 0.45;
    return {
      normalizedCode: cleaned,
      effectiveRegion,
      mode: 'flat-rate',
      flatRateDecimal: rate,
      baseAllowancePence: 0,
      kAdditionPence: 0,
      isStandardPersonalAllowanceCode: false,
      warnings,
    };
  }

  if (body === 'D2') {
    const rate = effectiveRegion === 'scotland' ? 0.45 : 0.45;
    return {
      normalizedCode: cleaned,
      effectiveRegion,
      mode: 'flat-rate',
      flatRateDecimal: rate,
      baseAllowancePence: 0,
      kAdditionPence: 0,
      isStandardPersonalAllowanceCode: false,
      warnings,
    };
  }

  if (body === 'D3' && effectiveRegion === 'scotland') {
    return {
      normalizedCode: cleaned,
      effectiveRegion,
      mode: 'flat-rate',
      flatRateDecimal: 0.48,
      baseAllowancePence: 0,
      kAdditionPence: 0,
      isStandardPersonalAllowanceCode: false,
      warnings,
    };
  }

  if (body === '0T') {
    return {
      normalizedCode: cleaned,
      effectiveRegion,
      mode: 'standard',
      baseAllowancePence: 0,
      kAdditionPence: 0,
      isStandardPersonalAllowanceCode: false,
      warnings,
    };
  }

  const kMatch = body.match(/^K(\d+)$/);
  if (kMatch) {
    const num = Number.parseInt(kMatch[1], 10);
    return {
      normalizedCode: cleaned,
      effectiveRegion,
      mode: 'k-code',
      baseAllowancePence: 0,
      kAdditionPence: num * 10 * 100,
      isStandardPersonalAllowanceCode: false,
      warnings,
    };
  }

  const standardMatch = body.match(/^(\d+)[LMNTY]$/);
  if (standardMatch) {
    const num = Number.parseInt(standardMatch[1], 10);
    const isStandard1257 = num === 1257;
    const baseAllowancePence = isStandard1257
      ? config.personalAllowance.standardAllowancePence
      : num * 10 * 100;

    return {
      normalizedCode: cleaned,
      effectiveRegion,
      mode: 'standard',
      baseAllowancePence,
      kAdditionPence: 0,
      isStandardPersonalAllowanceCode: isStandard1257,
      warnings,
    };
  }

  warnings.push(
    `Unrecognised tax code "${rawCode ?? ''}"; defaulted to standard ${config.personalAllowance.defaultTaxCode}.`,
  );
  return {
    normalizedCode: config.personalAllowance.defaultTaxCode,
    effectiveRegion,
    mode: 'standard',
    baseAllowancePence: config.personalAllowance.standardAllowancePence,
    kAdditionPence: 0,
    isStandardPersonalAllowanceCode: true,
    warnings,
  };
}

export function calculateTaperedPersonalAllowance(
  baseAllowancePence: number,
  adjustedNetIncomePence: number,
  config: TaxYearConfig,
): number {
  const { taperThresholdPence, taperRatioNumerator, taperRatioDenominator } =
    config.personalAllowance;

  if (adjustedNetIncomePence <= taperThresholdPence || baseAllowancePence <= 0) {
    return Math.max(0, baseAllowancePence);
  }

  const excess = adjustedNetIncomePence - taperThresholdPence;
  const reduction = Math.floor(
    (excess * taperRatioNumerator) / taperRatioDenominator,
  );
  return Math.max(0, baseAllowancePence - reduction);
}
