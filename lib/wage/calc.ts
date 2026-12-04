import {
  DEFAULT_DAYS_PER_WEEK,
  DEFAULT_HOURS,
  HOLIDAY_ACCRUAL,
  MINIMUM_WAGE,
  STATUTORY_HOLIDAY_WEEKS,
  WEEKS_365,
  WEEKS_PER_YEAR,
  type AgeBand,
  type WeeksBasis,
} from './config';

export type HolidayPayMode = 'included' | 'accrual-12-07';
export type SalaryInputPeriod = 'annual' | 'monthly' | 'weekly';

export interface MinimumWageCheck {
  ageBand: AgeBand;
  statutoryRate: number;
  upcomingRate: number;
  effectiveHourlyRate: number;
  differencePerHour: number;
  status: 'below' | 'equal' | 'above';
  isCompliant: boolean;
}

export interface HourlyToEarningsInput {
  hourlyRate: number;
  hoursPerWeek?: number;
  daysPerWeek?: number;
  weeksPerYear?: number;
  unpaidWeeks?: number;
  unpaidBreakMinutesPerDay?: number;
  overtimeHoursPerWeek?: number;
  overtimeMultiplier?: number;
  holidayPayMode?: HolidayPayMode;
  ageBand?: AgeBand;
}

export interface HourlyToEarningsResult {
  baseHourlyRate: number;
  effectiveHourlyRate: number;
  holidayPayPerHour: number;
  holidayPayMode: HolidayPayMode;
  scheduledHoursPerWeek: number;
  paidHoursPerWeek: number;
  unpaidBreakHoursPerWeek: number;
  daysPerWeek: number;
  effectiveWeeksPerYear: number;
  baseDaily: number;
  baseWeekly: number;
  baseFourWeekly: number;
  baseMonthly: number;
  baseAnnual: number;
  overtimeHoursPerWeek: number;
  overtimeMultiplier: number;
  overtimeHourlyRate: number;
  overtimeDaily: number;
  overtimeWeekly: number;
  overtimeFourWeekly: number;
  overtimeMonthly: number;
  overtimeAnnual: number;
  totalDaily: number;
  totalWeekly: number;
  totalFourWeekly: number;
  totalMonthly: number;
  totalAnnual: number;
  minimumWage: MinimumWageCheck;
}

export interface SalaryToHourlyInput {
  salary: number;
  salaryPeriod?: SalaryInputPeriod;
  hoursPerWeek?: number;
  daysPerWeek?: number;
  weeksBasis?: WeeksBasis;
  ageBand?: AgeBand;
}

export interface SalaryToHourlyResult {
  inputSalary: number;
  salaryPeriod: SalaryInputPeriod;
  annualSalary: number;
  hoursPerWeek: number;
  daysPerWeek: number;
  weeksBasis: WeeksBasis;
  weeksDivisor: number;
  annualPaidHours: number;
  hourlyRate: number;
  dailyPay: number;
  weeklyPay: number;
  fourWeeklyPay: number;
  monthlyPay: number;
  minimumWage: MinimumWageCheck;
}

function clampNonNeg(val: number): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return val;
}

export function getStatutoryMinimumRate(
  ageBand: AgeBand = '21plus',
  schedule: 'current' | 'upcoming' = 'current',
): number {
  const rates = MINIMUM_WAGE[schedule];
  switch (ageBand) {
    case '21plus':
      return rates.nlw21Plus;
    case '18to20':
      return rates.age18to20;
    case 'under18':
      return rates.under18;
    case 'apprentice':
      return rates.apprentice;
  }
}

export function applyUnpaidBreaks(
  hoursPerWeek: number,
  unpaidBreakMinutesPerDay = 0,
  daysPerWeek = DEFAULT_DAYS_PER_WEEK,
): number {
  const cleanHours = clampNonNeg(hoursPerWeek);
  const cleanBreakMins = clampNonNeg(unpaidBreakMinutesPerDay);
  const cleanDays = clampNonNeg(daysPerWeek);
  const breakHours = (cleanBreakMins * cleanDays) / 60;
  return Math.max(0, cleanHours - breakHours);
}

export function applyHolidayAccrual(
  hourlyRate: number,
  includeAccrual = true,
): number {
  const cleanRate = clampNonNeg(hourlyRate);
  return includeAccrual ? cleanRate * (1 + HOLIDAY_ACCRUAL) : cleanRate;
}

export function applyOvertime(
  hourlyRate: number,
  overtimeHoursPerWeek: number,
  multiplier = 1.5,
): number {
  const cleanRate = clampNonNeg(hourlyRate);
  const cleanHours = clampNonNeg(overtimeHoursPerWeek);
  const cleanMultiplier = clampNonNeg(multiplier);
  return cleanHours * cleanRate * cleanMultiplier;
}

export function checkMinimumWage(
  effectiveHourlyRate: number,
  ageBand: AgeBand = '21plus',
): MinimumWageCheck {
  const cleanRate = clampNonNeg(effectiveHourlyRate);
  const statutoryRate = getStatutoryMinimumRate(ageBand, 'current');
  const upcomingRate = getStatutoryMinimumRate(ageBand, 'upcoming');
  const diff = cleanRate - statutoryRate;
  const roundedDiff = Math.round((diff + Number.EPSILON) * 100) / 100;

  let status: 'below' | 'equal' | 'above';
  if (Math.abs(diff) < 0.0049) {
    status = 'equal';
  } else if (diff < 0) {
    status = 'below';
  } else {
    status = 'above';
  }

  return {
    ageBand,
    statutoryRate,
    upcomingRate,
    effectiveHourlyRate: cleanRate,
    differencePerHour: roundedDiff,
    status,
    isCompliant: status !== 'below',
  };
}

export function getWeeksForBasis(basis: WeeksBasis = '52'): number {
  switch (basis) {
    case '52':
      return WEEKS_PER_YEAR;
    case '52.14':
      return WEEKS_365;
    case 'exclude-holiday':
      return WEEKS_PER_YEAR - STATUTORY_HOLIDAY_WEEKS;
  }
}

export function hourlyToEarnings(input: HourlyToEarningsInput): HourlyToEarningsResult {
  const baseHourlyRate = clampNonNeg(input.hourlyRate);
  const scheduledHoursPerWeek =
    input.hoursPerWeek !== undefined && Number.isFinite(input.hoursPerWeek)
      ? clampNonNeg(input.hoursPerWeek)
      : DEFAULT_HOURS;
  const daysPerWeek =
    input.daysPerWeek !== undefined && Number.isFinite(input.daysPerWeek) && input.daysPerWeek > 0
      ? Math.min(7, input.daysPerWeek)
      : DEFAULT_DAYS_PER_WEEK;
  const weeksPerYear =
    input.weeksPerYear !== undefined && Number.isFinite(input.weeksPerYear)
      ? Math.min(WEEKS_365, clampNonNeg(input.weeksPerYear))
      : WEEKS_PER_YEAR;
  const unpaidWeeks = clampNonNeg(input.unpaidWeeks ?? 0);
  const effectiveWeeksPerYear = Math.max(0, weeksPerYear - unpaidWeeks);

  const unpaidBreakMinutesPerDay = clampNonNeg(input.unpaidBreakMinutesPerDay ?? 0);
  const paidHoursPerWeek = applyUnpaidBreaks(
    scheduledHoursPerWeek,
    unpaidBreakMinutesPerDay,
    daysPerWeek,
  );
  const unpaidBreakHoursPerWeek = Math.max(0, scheduledHoursPerWeek - paidHoursPerWeek);

  const holidayPayMode: HolidayPayMode = input.holidayPayMode ?? 'included';
  const effectiveHourlyRate = applyHolidayAccrual(
    baseHourlyRate,
    holidayPayMode === 'accrual-12-07',
  );
  const holidayPayPerHour = effectiveHourlyRate - baseHourlyRate;

  const baseWeekly = effectiveHourlyRate * paidHoursPerWeek;
  const baseAnnual = baseWeekly * effectiveWeeksPerYear;
  const baseMonthly = baseAnnual / 12;
  const baseFourWeekly = baseWeekly * 4;
  const baseDaily = daysPerWeek > 0 ? baseWeekly / daysPerWeek : 0;

  const overtimeHoursPerWeek = clampNonNeg(input.overtimeHoursPerWeek ?? 0);
  const overtimeMultiplier = clampNonNeg(input.overtimeMultiplier ?? 1.5);
  const overtimeHourlyRate = baseHourlyRate * overtimeMultiplier;
  const overtimeWeekly = applyOvertime(baseHourlyRate, overtimeHoursPerWeek, overtimeMultiplier);
  const overtimeAnnual = overtimeWeekly * effectiveWeeksPerYear;
  const overtimeMonthly = overtimeAnnual / 12;
  const overtimeFourWeekly = overtimeWeekly * 4;
  const overtimeDaily = daysPerWeek > 0 ? overtimeWeekly / daysPerWeek : 0;

  const totalWeekly = baseWeekly + overtimeWeekly;
  const totalAnnual = baseAnnual + overtimeAnnual;
  const totalMonthly = totalAnnual / 12;
  const totalFourWeekly = totalWeekly * 4;
  const totalDaily = baseDaily + overtimeDaily;

  return {
    baseHourlyRate,
    effectiveHourlyRate,
    holidayPayPerHour,
    holidayPayMode,
    scheduledHoursPerWeek,
    paidHoursPerWeek,
    unpaidBreakHoursPerWeek,
    daysPerWeek,
    effectiveWeeksPerYear,
    baseDaily,
    baseWeekly,
    baseFourWeekly,
    baseMonthly,
    baseAnnual,
    overtimeHoursPerWeek,
    overtimeMultiplier,
    overtimeHourlyRate,
    overtimeDaily,
    overtimeWeekly,
    overtimeFourWeekly,
    overtimeMonthly,
    overtimeAnnual,
    totalDaily,
    totalWeekly,
    totalFourWeekly,
    totalMonthly,
    totalAnnual,
    minimumWage: checkMinimumWage(baseHourlyRate, input.ageBand ?? '21plus'),
  };
}

export function salaryToHourly(input: SalaryToHourlyInput): SalaryToHourlyResult {
  const inputSalary = clampNonNeg(input.salary);
  const salaryPeriod: SalaryInputPeriod = input.salaryPeriod ?? 'annual';
  const annualSalary =
    salaryPeriod === 'monthly'
      ? inputSalary * 12
      : salaryPeriod === 'weekly'
        ? inputSalary * 52
        : inputSalary;

  const hoursPerWeek =
    input.hoursPerWeek !== undefined && Number.isFinite(input.hoursPerWeek)
      ? clampNonNeg(input.hoursPerWeek)
      : DEFAULT_HOURS;
  const daysPerWeek =
    input.daysPerWeek !== undefined && Number.isFinite(input.daysPerWeek) && input.daysPerWeek > 0
      ? Math.min(7, input.daysPerWeek)
      : DEFAULT_DAYS_PER_WEEK;

  const weeksBasis: WeeksBasis = input.weeksBasis ?? '52';
  const weeksDivisor = getWeeksForBasis(weeksBasis);
  const annualPaidHours = weeksDivisor * hoursPerWeek;

  const hourlyRate = annualPaidHours > 0 ? annualSalary / annualPaidHours : 0;
  const weeklyPay = weeksDivisor > 0 ? annualSalary / weeksDivisor : 0;
  const dailyPay = daysPerWeek > 0 ? weeklyPay / daysPerWeek : 0;
  const fourWeeklyPay = weeklyPay * 4;
  const monthlyPay = annualSalary / 12;

  return {
    inputSalary,
    salaryPeriod,
    annualSalary,
    hoursPerWeek,
    daysPerWeek,
    weeksBasis,
    weeksDivisor,
    annualPaidHours,
    hourlyRate,
    dailyPay,
    weeklyPay,
    fourWeeklyPay,
    monthlyPay,
    minimumWage: checkMinimumWage(hourlyRate, input.ageBand ?? '21plus'),
  };
}
