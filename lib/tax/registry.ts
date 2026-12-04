import { TAX_YEAR_2026_27 } from './2026-27';
import type { TaxYearConfig, TaxYearId, TaxYearMetadata } from './types';

const TAX_YEAR_CONFIGS: Record<TaxYearId, TaxYearConfig> = {
  '2026-27': TAX_YEAR_2026_27,
};

export const TAX_YEAR_REGISTRY: Record<TaxYearId, TaxYearMetadata> = {
  '2026-27': TAX_YEAR_2026_27.meta,
};

export function getAvailableTaxYears(): TaxYearMetadata[] {
  return Object.values(TAX_YEAR_REGISTRY).filter((year) => year.enabled);
}

export function getDefaultTaxYearId(): TaxYearId {
  return '2026-27';
}

export function isSupportedTaxYear(id: string): id is TaxYearId {
  return id in TAX_YEAR_REGISTRY && TAX_YEAR_REGISTRY[id as TaxYearId].enabled;
}

export function getTaxYearConfig(taxYearId: TaxYearId = '2026-27'): TaxYearConfig {
  return TAX_YEAR_CONFIGS[taxYearId];
}
