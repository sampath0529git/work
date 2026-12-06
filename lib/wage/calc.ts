import {
  DEFAULT_DAYS_PER_WEEK,
  DEFAULT_FT_DAYS,
  DEFAULT_FT_HOURS,
  DEFAULT_HOURS,
  HOLIDAY_ACCRUAL,
  MINIMUM_WAGE,
  STATUTORY_HOLIDAY_CAP_DAYS,
  STATUTORY_HOLIDAY_WEEKS,
  WEEKS_365,
  WEEKS_PER_YEAR,
  type AgeBand,
  type WeeksBasis,
} from './config';
import { calcTakeHome, type PensionInput } from '@/lib/tax/calc';
import type { StudentLoanPlan, TaxRegion } from '@/lib/tax/config';
import { calculateSelfEmployedTax } from '@/lib/calculations/selfEmployedEngine';

export type EmploymentStatus = 'employed' | 'self-employed';

export interface WageTaxNetInput {
  grossAnnual: number;
  annualPaidHours: number;
  daysPerWeek: number;
  weeksPerYear: number;
  employmentStatus?: EmploymentStatus;
  region?: TaxRegion;
  taxCode?: string;
  pension?: PensionInput;
  studentLoanPlan?: StudentLoanPlan;
  postgradLoan?: boolean;
}

export interface WageTaxNetBreakdown {
  employmentStatus: EmploymentStatus;
  region: TaxRegion;
  effectiveTaxCode: string;
  grossAnnual: number;
  incomeTax: number;
  nationalInsurance: number;
  niLabel: string;
  studentLoan: number;
  pensionCashDeduction: number;
  pensionGrossContribution: number;
  netAnnual: number;
  netMonthly: number;
  netFourWeekly: number;
  netWeekly: number;
  netDaily: number;
  netDaily253: number;
  netHourly: number;
  effectiveDeductionRate: number;
  marginalRate: number;
  warnings: string[];
}

export type HolidayPayMode = 'included' | 'accrual-12-07';
export type SalaryInputPeriod = 'annual' | 'monthly' | 'weekly';
export type PartTimeBasis = 'hours' | 'days';
export type PartYearPaySchedule = 'spread' | 'worked-only';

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
  bonusAnnual?: number;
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
  bonusAnnual: number;
  totalDaily: number;
  totalDaily253: number;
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
  bonusAnnual?: number;
  ageBand?: AgeBand;
}

export interface SalaryToHourlyResult {
  inputSalary: number;
  salaryPeriod: SalaryInputPeriod;
  baseAnnualSalary: number;
  bonusAnnual: number;
  annualSalary: number;
  hoursPerWeek: number;
  daysPerWeek: number;
  weeksBasis: WeeksBasis;
  weeksDivisor: number;
  annualPaidHours: number;
  hourlyRate: number;
  dailyPay: number;
  dailyPay253: number;
  weeklyPay: number;
  fourWeeklyPay: number;
  monthlyPay: number;
  minimumWage: MinimumWageCheck;
}

export interface ProRataHolidayResult {
  daysPerWeek: number;
  hoursPerWeek: number;
  days: number;
  hours: number;
  cappedAt28Days: boolean;
}

export interface ProRataSalaryInput {
  fullTimeSalary: number;
  salaryPeriod?: SalaryInputPeriod;
  basis?: PartTimeBasis;
  fullTimeHours?: number;
  partTimeHours?: number;
  fullTimeDays?: number;
  partTimeDays?: number;
  weeksWorked?: number;
  partYearSchedule?: PartYearPaySchedule;
  bonusAnnual?: number;
  ageBand?: AgeBand;
}

export interface ProRataSalaryResult {
  fullTimeAnnualSalary: number;
  baseAnnualSalary: number;
  bonusAnnual: number;
  basis: PartTimeBasis;
  fullTimeHours: number;
  partTimeHours: number;
  fullTimeDays: number;
  partTimeDays: number;
  weeksWorked: number;
  partYearSchedule: PartYearPaySchedule;
  fteFraction: number;
  ftePercentage: number;
  isAboveFullTime: boolean;
  annualPaidHours: number;
  annualSalary: number;
  monthlyPay: number;
  weeklyPay: number;
  weeklyPayDuringWorkedWeeks: number;
  dailyPay: number;
  dailyPay253: number;
  hourlyRate: number;
  holidayEntitlement: ProRataHolidayResult;
  minimumWage: MinimumWageCheck;
}

export interface FteFromPartTimeInput {
  partTimeSalary: number;
  salaryPeriod?: SalaryInputPeriod;
  basis?: PartTimeBasis;
  fullTimeHours?: number;
  partTimeHours?: number;
  fullTimeDays?: number;
  partTimeDays?: number;
  bonusAnnual?: number;
  ageBand?: AgeBand;
}

export interface FteFromPartTimeResult {
  basePartTimeAnnualSalary: number;
  bonusAnnual: number;
  partTimeAnnualSalary: number;
  basis: PartTimeBasis;
  partTimeHours: number;
  fullTimeHours: number;
  partTimeDays: number;
  fullTimeDays: number;
  fteFraction: number;
  ftePercentage: number;
  isAboveFullTime: boolean;
  annualPaidHours: number;
  fteAnnualSalary: number;
  fteMonthlyPay: number;
  fteWeeklyPay: number;
  dailyPay253: number;
  hourlyRate: number;
  holidayEntitlement: ProRataHolidayResult;
  minimumWage: MinimumWageCheck;
}

export interface PartTimeFromHourlyInput {
  hourlyRate: number;
  hoursPerWeek?: number;
  daysPerWeek?: number;
  weeksPerYear?: number;
  fullTimeHours?: number;
  bonusAnnual?: number;
  ageBand?: AgeBand;
}

export interface PartTimeFromHourlyResult {
  hourlyRate: number;
  hoursPerWeek: number;
  daysPerWeek: number;
  weeksPerYear: number;
  fteFraction: number;
  ftePercentage: number;
  annualPaidHours: number;
  baseAnnualSalary: number;
  bonusAnnual: number;
  annualSalary: number;
  monthlyPay: number;
  weeklyPay: number;
  dailyPay: number;
  dailyPay253: number;
  holidayEntitlement: ProRataHolidayResult;
  minimumWage: MinimumWageCheck;
}

function clampNonNeg(val: number): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return val;
}

export function annualiseSalary(
  amount: number,
  period: SalaryInputPeriod = 'annual',
): number {
  const clean = clampNonNeg(amount);
  switch (period) {
    case 'monthly':
      return clean * 12;
    case 'weekly':
      return clean * WEEKS_PER_YEAR;
    case 'annual':
      return clean;
  }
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

export function proRataHoliday(input: {
  daysPerWeek: number;
  hoursPerWeek: number;
}): ProRataHolidayResult {
  const cleanDays = Math.min(7, clampNonNeg(input.daysPerWeek));
  const cleanHours = Math.min(168, clampNonNeg(input.hoursPerWeek));
  const rawDays = STATUTORY_HOLIDAY_WEEKS * cleanDays;
  const days = Math.min(STATUTORY_HOLIDAY_CAP_DAYS, rawDays);
  const hours = STATUTORY_HOLIDAY_WEEKS * cleanHours;

  return {
    daysPerWeek: cleanDays,
    hoursPerWeek: cleanHours,
    days,
    hours,
    cappedAt28Days: rawDays > STATUTORY_HOLIDAY_CAP_DAYS,
  };
}

export function proRataSalary(input: ProRataSalaryInput): ProRataSalaryResult {
  const fullTimeAnnualSalary = annualiseSalary(
    input.fullTimeSalary,
    input.salaryPeriod ?? 'annual',
  );
  const basis: PartTimeBasis = input.basis ?? 'hours';

  const fullTimeHours =
    input.fullTimeHours !== undefined && Number.isFinite(input.fullTimeHours) && input.fullTimeHours > 0
      ? clampNonNeg(input.fullTimeHours)
      : DEFAULT_FT_HOURS;
  const fullTimeDays =
    input.fullTimeDays !== undefined && Number.isFinite(input.fullTimeDays) && input.fullTimeDays > 0
      ? Math.min(7, clampNonNeg(input.fullTimeDays))
      : DEFAULT_FT_DAYS;

  const rawPartTimeHours =
    input.partTimeHours !== undefined && Number.isFinite(input.partTimeHours)
      ? clampNonNeg(input.partTimeHours)
      : 22.5;
  const rawPartTimeDays =
    input.partTimeDays !== undefined && Number.isFinite(input.partTimeDays)
      ? Math.min(7, clampNonNeg(input.partTimeDays))
      : 3;

  const fteFraction =
    basis === 'hours'
      ? fullTimeHours > 0
        ? rawPartTimeHours / fullTimeHours
        : 0
      : fullTimeDays > 0
        ? rawPartTimeDays / fullTimeDays
        : 0;

  const effectiveHoursPerWeek =
    basis === 'hours' ? rawPartTimeHours : fullTimeHours * fteFraction;
  const effectiveDaysPerWeek =
    basis === 'days'
      ? rawPartTimeDays
      : Math.min(7, Math.max(0, DEFAULT_FT_DAYS * fteFraction));

  const weeksWorked =
    input.weeksWorked !== undefined && Number.isFinite(input.weeksWorked)
      ? Math.min(WEEKS_PER_YEAR, clampNonNeg(input.weeksWorked))
      : WEEKS_PER_YEAR;
  const partYearSchedule: PartYearPaySchedule = input.partYearSchedule ?? 'spread';

  const yearFactor = weeksWorked / WEEKS_PER_YEAR;
  const baseAnnualSalary = fullTimeAnnualSalary * fteFraction * yearFactor;
  const bonusAnnual = clampNonNeg(input.bonusAnnual ?? 0);
  const annualSalary = baseAnnualSalary + bonusAnnual;
  const monthlyPay = annualSalary / 12;
  const weeklyPay = annualSalary / WEEKS_PER_YEAR;
  const weeklyPayDuringWorkedWeeks = weeksWorked > 0 ? annualSalary / weeksWorked : 0;
  const dailyPay =
    effectiveDaysPerWeek > 0 ? weeklyPayDuringWorkedWeeks / effectiveDaysPerWeek : 0;
  const dailyPay253 = annualSalary / 253;
  const annualPaidHours = effectiveHoursPerWeek * weeksWorked;
  const hourlyRate =
    effectiveHoursPerWeek > 0 && weeksWorked > 0
      ? baseAnnualSalary / weeksWorked / effectiveHoursPerWeek
      : 0;

  const holidayEntitlement = proRataHoliday({
    daysPerWeek: effectiveDaysPerWeek * yearFactor,
    hoursPerWeek: effectiveHoursPerWeek * yearFactor,
  });

  return {
    fullTimeAnnualSalary,
    baseAnnualSalary,
    bonusAnnual,
    basis,
    fullTimeHours,
    partTimeHours: effectiveHoursPerWeek,
    fullTimeDays,
    partTimeDays: effectiveDaysPerWeek,
    weeksWorked,
    partYearSchedule,
    fteFraction,
    ftePercentage: fteFraction * 100,
    isAboveFullTime: fteFraction > 1.0001,
    annualPaidHours,
    annualSalary,
    monthlyPay,
    weeklyPay,
    weeklyPayDuringWorkedWeeks,
    dailyPay,
    dailyPay253,
    hourlyRate,
    holidayEntitlement,
    minimumWage: checkMinimumWage(hourlyRate, input.ageBand ?? '21plus'),
  };
}

export function fteFromPartTime(input: FteFromPartTimeInput): FteFromPartTimeResult {
  const basePartTimeAnnualSalary = annualiseSalary(
    input.partTimeSalary,
    input.salaryPeriod ?? 'annual',
  );
  const bonusAnnual = clampNonNeg(input.bonusAnnual ?? 0);
  const partTimeAnnualSalary = basePartTimeAnnualSalary + bonusAnnual;
  const basis: PartTimeBasis = input.basis ?? 'hours';

  const fullTimeHours =
    input.fullTimeHours !== undefined && Number.isFinite(input.fullTimeHours) && input.fullTimeHours > 0
      ? clampNonNeg(input.fullTimeHours)
      : DEFAULT_FT_HOURS;
  const fullTimeDays =
    input.fullTimeDays !== undefined && Number.isFinite(input.fullTimeDays) && input.fullTimeDays > 0
      ? Math.min(7, clampNonNeg(input.fullTimeDays))
      : DEFAULT_FT_DAYS;

  const rawPartTimeHours =
    input.partTimeHours !== undefined && Number.isFinite(input.partTimeHours)
      ? clampNonNeg(input.partTimeHours)
      : 22.5;
  const rawPartTimeDays =
    input.partTimeDays !== undefined && Number.isFinite(input.partTimeDays)
      ? Math.min(7, clampNonNeg(input.partTimeDays))
      : 3;

  const fteFraction =
    basis === 'hours'
      ? fullTimeHours > 0
        ? rawPartTimeHours / fullTimeHours
        : 0
      : fullTimeDays > 0
        ? rawPartTimeDays / fullTimeDays
        : 0;

  const effectiveHours =
    basis === 'hours' ? rawPartTimeHours : fullTimeHours * fteFraction;
  const effectiveDays =
    basis === 'days' ? rawPartTimeDays : Math.min(7, DEFAULT_FT_DAYS * fteFraction);

  const fteAnnualSalary = fteFraction > 0 ? basePartTimeAnnualSalary / fteFraction : 0;
  const fteMonthlyPay = fteAnnualSalary / 12;
  const fteWeeklyPay = fteAnnualSalary / WEEKS_PER_YEAR;
  const dailyPay253 = partTimeAnnualSalary / 253;
  const annualPaidHours = effectiveHours * WEEKS_PER_YEAR;
  const hourlyRate =
    effectiveHours > 0 ? basePartTimeAnnualSalary / WEEKS_PER_YEAR / effectiveHours : 0;

  return {
    basePartTimeAnnualSalary,
    bonusAnnual,
    partTimeAnnualSalary,
    basis,
    partTimeHours: effectiveHours,
    fullTimeHours,
    partTimeDays: effectiveDays,
    fullTimeDays,
    fteFraction,
    ftePercentage: fteFraction * 100,
    isAboveFullTime: fteFraction > 1.0001,
    annualPaidHours,
    fteAnnualSalary,
    fteMonthlyPay,
    fteWeeklyPay,
    dailyPay253,
    hourlyRate,
    holidayEntitlement: proRataHoliday({
      daysPerWeek: effectiveDays,
      hoursPerWeek: effectiveHours,
    }),
    minimumWage: checkMinimumWage(hourlyRate, input.ageBand ?? '21plus'),
  };
}

export function partTimeFromHourly(
  input: PartTimeFromHourlyInput,
): PartTimeFromHourlyResult {
  const hourlyRate = clampNonNeg(input.hourlyRate);
  const hoursPerWeek =
    input.hoursPerWeek !== undefined && Number.isFinite(input.hoursPerWeek)
      ? clampNonNeg(input.hoursPerWeek)
      : 20;
  const fullTimeHours =
    input.fullTimeHours !== undefined && Number.isFinite(input.fullTimeHours) && input.fullTimeHours > 0
      ? clampNonNeg(input.fullTimeHours)
      : DEFAULT_FT_HOURS;
  const weeksPerYear =
    input.weeksPerYear !== undefined && Number.isFinite(input.weeksPerYear)
      ? Math.min(WEEKS_365, clampNonNeg(input.weeksPerYear))
      : WEEKS_PER_YEAR;

  const fteFraction = fullTimeHours > 0 ? hoursPerWeek / fullTimeHours : 0;
  const daysPerWeek =
    input.daysPerWeek !== undefined && Number.isFinite(input.daysPerWeek) && input.daysPerWeek > 0
      ? Math.min(7, clampNonNeg(input.daysPerWeek))
      : Math.min(7, DEFAULT_FT_DAYS * fteFraction);

  const baseWeeklyPay = hourlyRate * hoursPerWeek;
  const baseAnnualSalary = baseWeeklyPay * weeksPerYear;
  const bonusAnnual = clampNonNeg(input.bonusAnnual ?? 0);
  const annualSalary = baseAnnualSalary + bonusAnnual;
  const weeklyPay =
    bonusAnnual > 0 && weeksPerYear > 0 ? annualSalary / weeksPerYear : baseWeeklyPay;
  const monthlyPay = annualSalary / 12;
  const dailyPay = daysPerWeek > 0 ? weeklyPay / daysPerWeek : 0;
  const dailyPay253 = annualSalary / 253;
  const annualPaidHours = hoursPerWeek * weeksPerYear;

  const yearFactor = weeksPerYear / WEEKS_PER_YEAR;
  return {
    hourlyRate,
    hoursPerWeek,
    daysPerWeek,
    weeksPerYear,
    fteFraction,
    ftePercentage: fteFraction * 100,
    annualPaidHours,
    baseAnnualSalary,
    bonusAnnual,
    annualSalary,
    monthlyPay,
    weeklyPay,
    dailyPay,
    dailyPay253,
    holidayEntitlement: proRataHoliday({
      daysPerWeek: daysPerWeek * yearFactor,
      hoursPerWeek: hoursPerWeek * yearFactor,
    }),
    minimumWage: checkMinimumWage(hourlyRate, input.ageBand ?? '21plus'),
  };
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

  const baseWeekly = effectiveWeeksPerYear > 0 ? effectiveHourlyRate * paidHoursPerWeek : 0;
  const baseAnnual = baseWeekly * effectiveWeeksPerYear;
  const baseMonthly = baseAnnual / 12;
  const baseFourWeekly = baseWeekly * 4;
  const baseDaily = daysPerWeek > 0 ? baseWeekly / daysPerWeek : 0;

  const overtimeHoursPerWeek = clampNonNeg(input.overtimeHoursPerWeek ?? 0);
  const overtimeMultiplier = clampNonNeg(input.overtimeMultiplier ?? 1.5);
  const overtimeHourlyRate = baseHourlyRate * overtimeMultiplier;
  const overtimeWeekly =
    effectiveWeeksPerYear > 0
      ? applyOvertime(baseHourlyRate, overtimeHoursPerWeek, overtimeMultiplier)
      : 0;
  const overtimeAnnual = overtimeWeekly * effectiveWeeksPerYear;
  const overtimeMonthly = overtimeAnnual / 12;
  const overtimeFourWeekly = overtimeWeekly * 4;
  const overtimeDaily = daysPerWeek > 0 ? overtimeWeekly / daysPerWeek : 0;

  const bonusAnnual = clampNonNeg(input.bonusAnnual ?? 0);

  const totalWeekly =
    bonusAnnual > 0 && effectiveWeeksPerYear > 0
      ? (baseAnnual + overtimeAnnual + bonusAnnual) / effectiveWeeksPerYear
      : baseWeekly + overtimeWeekly;
  const totalAnnual = baseAnnual + overtimeAnnual + bonusAnnual;
  const totalMonthly = totalAnnual / 12;
  const totalFourWeekly = totalWeekly * 4;
  const totalDaily =
    bonusAnnual > 0
      ? daysPerWeek > 0
        ? totalWeekly / daysPerWeek
        : 0
      : baseDaily + overtimeDaily;
  const totalDaily253 = totalAnnual / 253;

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
    bonusAnnual,
    totalDaily,
    totalDaily253,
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
  const baseAnnualSalary = annualiseSalary(inputSalary, salaryPeriod);
  const bonusAnnual = clampNonNeg(input.bonusAnnual ?? 0);
  const annualSalary = baseAnnualSalary + bonusAnnual;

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
  const dailyPay253 = annualSalary / 253;
  const fourWeeklyPay = weeklyPay * 4;
  const monthlyPay = annualSalary / 12;

  return {
    inputSalary,
    salaryPeriod,
    baseAnnualSalary,
    bonusAnnual,
    annualSalary,
    hoursPerWeek,
    daysPerWeek,
    weeksBasis,
    weeksDivisor,
    annualPaidHours,
    hourlyRate,
    dailyPay,
    dailyPay253,
    weeklyPay,
    fourWeeklyPay,
    monthlyPay,
    minimumWage: checkMinimumWage(hourlyRate, input.ageBand ?? '21plus'),
  };
}

export function calcWageNetBreakdown(input: WageTaxNetInput): WageTaxNetBreakdown {
  const cleanGross = clampNonNeg(input.grossAnnual);
  const safeHoursAnnual = clampNonNeg(input.annualPaidHours);
  const safeWeeks = input.weeksPerYear > 0 && Number.isFinite(input.weeksPerYear) ? input.weeksPerYear : WEEKS_PER_YEAR;
  const safeDays = input.daysPerWeek > 0 && Number.isFinite(input.daysPerWeek) ? Math.min(7, input.daysPerWeek) : DEFAULT_DAYS_PER_WEEK;
  const employmentStatus: EmploymentStatus = input.employmentStatus ?? 'employed';
  const region: TaxRegion = input.region ?? 'rUK';
  const studentLoanPlan: StudentLoanPlan = input.studentLoanPlan ?? 'none';
  const postgradLoan = Boolean(input.postgradLoan);

  if (employmentStatus === 'self-employed') {
    const pensionPct =
      input.pension && input.pension.type !== 'none'
        ? input.pension.mode === 'percent'
          ? cleanGross * (Math.min(clampNonNeg(input.pension.value), 100) / 100)
          : Math.min(clampNonNeg(input.pension.value), cleanGross)
        : 0;
    const se = calculateSelfEmployedTax({
      taxYearId: '2026-27',
      inputMode: 'profit',
      directProfitPence: Math.round(cleanGross * 100),
      annualTurnoverPence: Math.round(cleanGross * 100),
      allowableExpensesPence: 0,
      expenseMode: 'actual',
      region,
      undergradPlan: studentLoanPlan,
      hasPostgradLoan: postgradLoan,
      pensionReliefAtSourceGrossPence: Math.round(pensionPct * 100),
    });

    const incomeTax = se.totalIncomeTaxPence / 100;
    const nationalInsurance = se.totalTaxAndSelfEmployedNiPence / 100 - incomeTax;
    const studentLoan = se.studentLoanAnnualPence / 100;
    const pensionCashDeduction = se.pensionNetPence / 100;
    const pensionGrossContribution = se.pensionGrossPence / 100;
    const netAnnual = Math.max(
      0,
      se.netSelfEmployedProfitAfterTaxPence / 100 - pensionCashDeduction,
    );
    const netWeekly = safeWeeks > 0 ? netAnnual / safeWeeks : 0;

    return {
      employmentStatus,
      region,
      effectiveTaxCode: 'SA (2026/27)',
      grossAnnual: cleanGross,
      incomeTax,
      nationalInsurance,
      niLabel: 'Class 4 NI (6% / 2%)',
      studentLoan,
      pensionCashDeduction,
      pensionGrossContribution,
      netAnnual,
      netMonthly: netAnnual / 12,
      netFourWeekly: netWeekly * 4,
      netWeekly,
      netDaily: safeDays > 0 ? netWeekly / safeDays : 0,
      netDaily253: netAnnual / 253,
      netHourly: safeHoursAnnual > 0 ? netAnnual / safeHoursAnnual : 0,
      effectiveDeductionRate: cleanGross > 0 ? (cleanGross - netAnnual) / cleanGross : 0,
      marginalRate: se.marginalRateOnNextPound,
      warnings: [],
    };
  }

  const res = calcTakeHome({
    taxYear: '2026-27',
    grossPay: cleanGross,
    payPeriod: 'annual',
    hoursPerWeek: safeHoursAnnual > 0 && safeWeeks > 0 ? safeHoursAnnual / safeWeeks : undefined,
    daysPerWeek: safeDays,
    region,
    taxCode: input.taxCode,
    pension: input.pension,
    studentLoanPlan,
    postgradLoan,
  });

  const netAnnual = res.takeHomePay;
  const netWeekly = safeWeeks > 0 ? netAnnual / safeWeeks : 0;

  return {
    employmentStatus,
    region: res.region,
    effectiveTaxCode: res.effectiveTaxCode,
    grossAnnual: cleanGross,
    incomeTax: res.incomeTax,
    nationalInsurance: res.nationalInsurance,
    niLabel: 'Class 1 NI (8% / 2%)',
    studentLoan: res.totalStudentLoan,
    pensionCashDeduction: res.pension.employeeCashDeduction,
    pensionGrossContribution: res.pension.grossContribution,
    netAnnual,
    netMonthly: netAnnual / 12,
    netFourWeekly: netWeekly * 4,
    netWeekly,
    netDaily: safeDays > 0 ? netWeekly / safeDays : 0,
    netDaily253: netAnnual / 253,
    netHourly: safeHoursAnnual > 0 ? netAnnual / safeHoursAnnual : 0,
    effectiveDeductionRate: res.effectiveTotalDeductionRate,
    marginalRate: res.marginalRate,
    warnings: res.warnings,
  };
}
