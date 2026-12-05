export type AgeBand = '21plus' | '18to20' | 'under18' | 'apprentice';

export type WeeksBasis = '52' | '52.14' | 'exclude-holiday';

export interface MinimumWageSchedule {
  effectiveFrom: string;
  nlw21Plus: number;
  age18to20: number;
  under18: number;
  apprentice: number;
}

/**
 * UK National Minimum Wage & National Living Wage rates (GBP per hour).
 *
 * Pre-publish & annual April update notice:
 * Verify all figures against https://www.gov.uk/national-minimum-wage-rates
 * and holiday entitlement rules against https://www.gov.uk/holiday-entitlement-rights
 * before publishing, and update `current` / `upcoming` every April when statutory rates change.
 */
export const MINIMUM_WAGE: {
  current: MinimumWageSchedule;
  upcoming: MinimumWageSchedule;
} = {
  current: {
    effectiveFrom: '2026-04-01',
    nlw21Plus: 12.71,
    age18to20: 10.85,
    under18: 8.00,
    apprentice: 8.00,
  },
  upcoming: {
    effectiveFrom: '2027-04-01',
    nlw21Plus: 13.21,
    age18to20: 11.27,
    under18: 8.31,
    apprentice: 8.31,
  },
};

export const STATUTORY_HOLIDAY_WEEKS = 5.6;
export const STATUTORY_HOLIDAY_CAP_DAYS = 28;
export const HOLIDAY_ACCRUAL = 0.1207;
export const DEFAULT_FT_HOURS = 37.5;
export const DEFAULT_FT_DAYS = 5;
export const DEFAULT_HOURS = DEFAULT_FT_HOURS;
export const DEFAULT_DAYS_PER_WEEK = DEFAULT_FT_DAYS;
export const WEEKS_PER_YEAR = 52;
export const WEEKS_365 = 365 / 7;

export const AGE_BAND_OPTIONS: Array<{
  id: AgeBand;
  label: string;
  rateLabel: string;
}> = [
  { id: '21plus', label: 'Aged 21 and over (National Living Wage)', rateLabel: '£12.71/hr' },
  { id: '18to20', label: 'Aged 18 to 20', rateLabel: '£10.85/hr' },
  { id: 'under18', label: 'Under 18 (above school leaving age)', rateLabel: '£8.00/hr' },
  { id: 'apprentice', label: 'Apprentice (under 19 or first year)', rateLabel: '£8.00/hr' },
];

export const WEEKS_BASIS_OPTIONS: Array<{
  id: WeeksBasis;
  label: string;
  helperText: string;
  weeks: number;
}> = [
  {
    id: '52',
    label: '52 weeks (standard)',
    helperText: 'Standard UK payroll basis including paid statutory annual leave.',
    weeks: WEEKS_PER_YEAR,
  },
  {
    id: '52.14',
    label: '52.14 weeks (365 ÷ 7)',
    helperText: 'Exact calendar-year weeks (365 days divided by 7).',
    weeks: WEEKS_365,
  },
  {
    id: 'exclude-holiday',
    label: 'Exclude 5.6 weeks paid holiday (46.4 worked)',
    helperText: 'Rate per physically worked hour excluding statutory paid leave.',
    weeks: WEEKS_PER_YEAR - STATUTORY_HOLIDAY_WEEKS,
  },
];

const EXTRA_HOURLY_RATES = [10.5, 11.5, 12.71, 13.5, 14.5];

export const HOURLY_TO_ANNUAL_RATES: number[] = Array.from(
  new Set([
    ...Array.from({ length: 41 }, (_, idx) => 10 + idx),
    ...EXTRA_HOURLY_RATES,
  ]),
).sort((a, b) => a - b);

export const ANNUAL_TO_HOURLY_SALARIES: number[] = [
  ...Array.from({ length: (50000 - 15000) / 1000 + 1 }, (_, idx) => 15000 + idx * 1000),
  ...Array.from({ length: (100000 - 52500) / 2500 + 1 }, (_, idx) => 52500 + idx * 2500),
];

export const PART_TIME_FTE_SALARIES: number[] = [
  20000, 22500, 25000, 27500, 30000, 32500, 35000, 37500, 40000, 45000, 50000, 55000, 60000,
];

export const PART_TIME_DAYS: number[] = [1, 2, 3, 4];

export const PART_TIME_CONVERSION_SALARIES: number[] = [
  20000, 25000, 30000, 35000, 40000, 45000, 50000, 55000, 60000,
];

export const PART_TIME_CONVERSION_HOURS: number[] = [20, 24, 30];

export function formatRateSlug(rate: number): string {
  return Number.isInteger(rate) ? String(rate) : rate.toFixed(2).replace('.', '-');
}

export function parseRateSlug(slug: string): number | null {
  if (!/^\d+(-\d{1,2})?$/.test(slug)) return null;
  const parsed = Number(slug.replace('-', '.'));
  const match = HOURLY_TO_ANNUAL_RATES.find((r) => Math.abs(r - parsed) < 0.001);
  return match ?? null;
}

export function parseSalarySlug(slug: string): number | null {
  if (!/^\d+$/.test(slug)) return null;
  const parsed = Number.parseInt(slug, 10);
  return ANNUAL_TO_HOURLY_SALARIES.includes(parsed) ? parsed : null;
}

export function parsePartTimeFteSlug(slug: string): number | null {
  if (!/^\d+$/.test(slug)) return null;
  const parsed = Number.parseInt(slug, 10);
  return PART_TIME_FTE_SALARIES.includes(parsed) ? parsed : null;
}

export function parsePartTimeDaysSlug(slug: string): number | null {
  if (!/^\d+$/.test(slug)) return null;
  const parsed = Number.parseInt(slug, 10);
  return PART_TIME_DAYS.includes(parsed) ? parsed : null;
}
