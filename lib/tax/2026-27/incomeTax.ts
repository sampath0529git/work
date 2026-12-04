import type {
  DividendAndSavingsConfig,
  IncomeTaxRegionConfig,
  PersonalAllowanceConfig,
  UkTaxRegion,
} from '../types';

export const PERSONAL_ALLOWANCE_2026_27: PersonalAllowanceConfig = {
  standardAllowancePence: 12_570_00,
  taperThresholdPence: 100_000_00,
  taperRatioNumerator: 1,
  taperRatioDenominator: 2,
  defaultTaxCode: '1257L',
};

export const INCOME_TAX_REGIONS_2026_27: Record<UkTaxRegion, IncomeTaxRegionConfig> = {
  rUK: {
    region: 'rUK',
    label: 'England, Wales & Northern Ireland',
    bands: [
      { name: 'Basic rate', rate: 0.2, widthPence: 37_700_00 },
      { name: 'Higher rate', rate: 0.4, widthPence: 87_440_00 },
      { name: 'Additional rate', rate: 0.45, widthPence: null },
    ],
  },
  scotland: {
    region: 'scotland',
    label: 'Scotland',
    bands: [
      { name: 'Starter rate', rate: 0.19, widthPence: 3_967_00 },
      { name: 'Basic rate', rate: 0.2, widthPence: 12_989_00 },
      { name: 'Intermediate rate', rate: 0.21, widthPence: 14_136_00 },
      { name: 'Higher rate', rate: 0.42, widthPence: 31_338_00 },
      { name: 'Advanced rate', rate: 0.45, widthPence: 62_710_00 },
      { name: 'Top rate', rate: 0.48, widthPence: null },
    ],
  },
};

export const DIVIDEND_AND_SAVINGS_2026_27: DividendAndSavingsConfig = {
  dividendAllowancePence: 500_00,
  dividendBasicRate: 0.1075,
  dividendHigherRate: 0.3575,
  dividendAdditionalRate: 0.3935,
  savingsAllowanceBasicPence: 1_000_00,
  savingsAllowanceHigherPence: 500_00,
  savingsAllowanceAdditionalPence: 0,
  savingsStartingRateMaxPence: 5_000_00,
  savingsStartingRateIncomeLimitPence: 17_570_00,
};
