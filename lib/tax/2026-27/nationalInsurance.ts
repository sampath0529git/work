import type {
  EmployeeNiConfig,
  EmployerNiConfig,
  SelfEmployedNiConfig,
} from '../types';

export const EMPLOYEE_NI_2026_27: EmployeeNiConfig = {
  lowerEarningsLimitAnnualPence: 6_708_00,
  lowerEarningsLimitWeeklyPence: 129_00,
  lowerEarningsLimitFortnightlyPence: 258_00,
  lowerEarningsLimitMonthlyPence: 559_00,
  primaryThresholdAnnualPence: 12_570_00,
  upperEarningsLimitAnnualPence: 50_270_00,
  primaryThresholdWeeklyPence: 242_00,
  upperEarningsLimitWeeklyPence: 967_00,
  primaryThresholdFortnightlyPence: 484_00,
  upperEarningsLimitFortnightlyPence: 1_934_00,
  primaryThresholdMonthlyPence: 1_048_00,
  upperEarningsLimitMonthlyPence: 4_189_00,
  mainRate: 0.08,
  upperRate: 0.02,
  categoryBMainRate: 0.0185,
  categoryJDeferredRate: 0.02,
};

export const EMPLOYER_NI_2026_27: EmployerNiConfig = {
  secondaryThresholdAnnualPence: 5_000_00,
  secondaryThresholdWeeklyPence: 96_00,
  secondaryThresholdFortnightlyPence: 192_00,
  secondaryThresholdMonthlyPence: 417_00,
  rate: 0.15,
  under21UpperSecondaryThresholdAnnualPence: 50_270_00,
  apprenticeUpperSecondaryThresholdAnnualPence: 50_270_00,
  veteranUpperSecondaryThresholdAnnualPence: 50_270_00,
  employmentAllowanceAnnualPence: 10_500_00,
};

export const SELF_EMPLOYED_NI_2026_27: SelfEmployedNiConfig = {
  class4LowerProfitsLimitPence: 12_570_00,
  class4UpperProfitsLimitPence: 50_270_00,
  class4MainRate: 0.06,
  class4UpperRate: 0.02,
  class2SmallProfitsThresholdPence: 7_105_00,
  class2WeeklyRatePence: 365,
  class2Mandatory: false,
  class3WeeklyRatePence: 18_40,
  tradingAllowanceAnnualPence: 1_000_00,
};
