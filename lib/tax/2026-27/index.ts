import type { TaxYearConfig } from '../types';
import {
  DIVIDEND_AND_SAVINGS_2026_27,
  INCOME_TAX_REGIONS_2026_27,
  PERSONAL_ALLOWANCE_2026_27,
} from './incomeTax';
import {
  EMPLOYEE_NI_2026_27,
  EMPLOYER_NI_2026_27,
  SELF_EMPLOYED_NI_2026_27,
} from './nationalInsurance';
import { EV_BIK_2026_27, PENSION_CONFIG_2026_27 } from './pensions';
import {
  HOLIDAY_2026_27,
  MINIMUM_WAGE_2026_27,
  REDUNDANCY_2026_27,
  STATUTORY_PAYMENTS_2026_27,
} from './statutory';
import { STUDENT_LOANS_2026_27 } from './studentLoans';
import { NHS_PAY_POINTS_ENGLAND_2026_27, VAT_2026_27 } from './vat';

export const TAX_YEAR_2026_27: TaxYearConfig = {
  meta: {
    id: '2026-27',
    label: '2026/27 (6 April 2026 – 5 April 2027)',
    startsOn: '2026-04-06',
    endsOn: '2027-04-05',
    enabled: true,
    verificationSummary: {
      allCoreVerified: true,
      unverifiedKeys: [
        'NHS Bands 8c/8d/9 intermediate steps, NHS Scotland/Wales/NI AfC scales, and 2026/27 HCAS caps (excluded from presets)',
      ],
      lastAudited: '2026-12-02',
    },
  },
  personalAllowance: PERSONAL_ALLOWANCE_2026_27,
  incomeTax: INCOME_TAX_REGIONS_2026_27,
  dividendAndSavings: DIVIDEND_AND_SAVINGS_2026_27,
  employeeNi: EMPLOYEE_NI_2026_27,
  employerNi: EMPLOYER_NI_2026_27,
  selfEmployedNi: SELF_EMPLOYED_NI_2026_27,
  studentLoans: STUDENT_LOANS_2026_27,
  pension: PENSION_CONFIG_2026_27,
  statutoryPayments: STATUTORY_PAYMENTS_2026_27,
  redundancy: REDUNDANCY_2026_27,
  holiday: HOLIDAY_2026_27,
  vat: VAT_2026_27,
  evBik: EV_BIK_2026_27,
  minimumWage: MINIMUM_WAGE_2026_27,
  nhsPayPointsEngland: NHS_PAY_POINTS_ENGLAND_2026_27,
};
