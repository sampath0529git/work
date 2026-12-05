import { describe, expect, it } from 'vitest';
import {
  annualiseSalary,
  applyHolidayAccrual,
  applyOvertime,
  applyUnpaidBreaks,
  checkMinimumWage,
  fteFromPartTime,
  hourlyToEarnings,
  partTimeFromHourly,
  proRataHoliday,
  proRataSalary,
  salaryToHourly,
} from './calc';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

describe('UK Hourly Wage & Salary Conversion Engine (2026/27)', () => {
  it('converts £15/h at 37.5h/week for 52 weeks to £562.50/wk, £29,250/yr, £2,437.50/mo', () => {
    const res = hourlyToEarnings({
      hourlyRate: 15,
      hoursPerWeek: 37.5,
      weeksPerYear: 52,
    });
    expect(round2(res.baseWeekly)).toBe(562.5);
    expect(round2(res.baseAnnual)).toBe(29250);
    expect(round2(res.baseMonthly)).toBe(2437.5);
    expect(round2(res.baseFourWeekly)).toBe(2250);
  });

  it('converts £12.71/h National Living Wage at 37.5h/week to £24,784.50/year', () => {
    const res = hourlyToEarnings({
      hourlyRate: 12.71,
      hoursPerWeek: 37.5,
      weeksPerYear: 52,
    });
    expect(round2(res.baseAnnual)).toBe(24784.5);
    expect(res.minimumWage.isCompliant).toBe(true);
    expect(res.minimumWage.status).toBe('equal');
  });

  it('converts £30,000 annual salary to £15.38/h (37.5h) and £14.42/h (40h) on 52-week basis', () => {
    const at375 = salaryToHourly({
      salary: 30000,
      salaryPeriod: 'annual',
      hoursPerWeek: 37.5,
      weeksBasis: '52',
    });
    expect(round2(at375.hourlyRate)).toBe(15.38);

    const at40 = salaryToHourly({
      salary: 30000,
      salaryPeriod: 'annual',
      hoursPerWeek: 40,
      weeksBasis: '52',
    });
    expect(round2(at40.hourlyRate)).toBe(14.42);
  });

  it('converts £30,000 annual salary at 40h/week on 52.14-week (365/7) basis to ~£14.38/h', () => {
    const res = salaryToHourly({
      salary: 30000,
      salaryPeriod: 'annual',
      hoursPerWeek: 40,
      weeksBasis: '52.14',
    });
    expect(Math.abs(res.hourlyRate - 14.38)).toBeLessThan(0.01);
  });

  it('calculates overtime correctly: 5 hours at £12.71 × 1.5 = £95.325 per week', () => {
    const overtimeWeekly = applyOvertime(12.71, 5, 1.5);
    expect(overtimeWeekly).toBeCloseTo(95.325, 4);

    const full = hourlyToEarnings({
      hourlyRate: 12.71,
      hoursPerWeek: 37.5,
      weeksPerYear: 52,
      overtimeHoursPerWeek: 5,
      overtimeMultiplier: 1.5,
    });
    expect(full.overtimeWeekly).toBeCloseTo(95.325, 4);
    expect(round2(full.totalWeekly)).toBe(round2(476.625 + 95.325));
  });

  it('calculates 12.07% irregular-hours holiday accrual accurately: £12.71 × 1.1207 ≈ £14.24', () => {
    const rolledUp = applyHolidayAccrual(12.71, true);
    expect(round2(rolledUp)).toBe(14.24);

    const res = hourlyToEarnings({
      hourlyRate: 12.71,
      hoursPerWeek: 37.5,
      weeksPerYear: 46.4,
      holidayPayMode: 'accrual-12-07',
    });
    expect(round2(res.effectiveHourlyRate)).toBe(14.24);
  });

  it('annualises monthly (£2,500 -> £30,000) and weekly (£600 -> £31,200) salary inputs', () => {
    const fromMonthly = salaryToHourly({
      salary: 2500,
      salaryPeriod: 'monthly',
      hoursPerWeek: 37.5,
      weeksBasis: '52',
    });
    expect(round2(fromMonthly.annualSalary)).toBe(30000);
    expect(round2(fromMonthly.hourlyRate)).toBe(15.38);

    const fromWeekly = salaryToHourly({
      salary: 600,
      salaryPeriod: 'weekly',
      hoursPerWeek: 40,
      weeksBasis: '52',
    });
    expect(round2(fromWeekly.annualSalary)).toBe(31200);
    expect(round2(fromWeekly.hourlyRate)).toBe(15);
  });

  it('deducts unpaid breaks cleanly without rounding drift', () => {
    expect(applyUnpaidBreaks(40, 30, 5)).toBe(37.5);
    const res = hourlyToEarnings({
      hourlyRate: 16,
      hoursPerWeek: 40,
      daysPerWeek: 5,
      unpaidBreakMinutesPerDay: 30,
      weeksPerYear: 52,
    });
    expect(res.paidHoursPerWeek).toBe(37.5);
    expect(res.baseWeekly).toBe(600);
    expect(res.baseAnnual).toBe(31200);
  });

  it('handles edge cases safely without NaN or Infinity (0 hours, negative, empty/NaN, large salary)', () => {
    const zeroHours = salaryToHourly({ salary: 30000, hoursPerWeek: 0 });
    expect(Number.isFinite(zeroHours.hourlyRate)).toBe(true);
    expect(zeroHours.hourlyRate).toBe(0);

    const negative = hourlyToEarnings({ hourlyRate: -15, hoursPerWeek: -10 });
    expect(negative.baseAnnual).toBe(0);
    expect(negative.baseHourlyRate).toBe(0);

    const nanInput = hourlyToEarnings({ hourlyRate: Number.NaN, hoursPerWeek: Number.NaN });
    expect(Number.isFinite(nanInput.baseAnnual)).toBe(true);
    expect(nanInput.baseAnnual).toBe(0);

    const largeSalary = salaryToHourly({ salary: 1_500_000, hoursPerWeek: 37.5, weeksBasis: '52' });
    expect(round2(largeSalary.hourlyRate)).toBe(769.23);
  });

  it('checks UK 2026/27 Minimum Wage accurately across all age bands (below, equal, above)', () => {
    expect(checkMinimumWage(12.7, '21plus').status).toBe('below');
    expect(checkMinimumWage(12.71, '21plus').status).toBe('equal');
    expect(checkMinimumWage(13.0, '21plus').status).toBe('above');

    expect(checkMinimumWage(10.5, '18to20').status).toBe('below');
    expect(checkMinimumWage(10.85, '18to20').status).toBe('equal');
    expect(checkMinimumWage(11.0, '18to20').status).toBe('above');

    expect(checkMinimumWage(7.9, 'under18').status).toBe('below');
    expect(checkMinimumWage(8.0, 'under18').status).toBe('equal');
    expect(checkMinimumWage(9.0, 'under18').status).toBe('above');

    expect(checkMinimumWage(7.5, 'apprentice').status).toBe('below');
    expect(checkMinimumWage(8.0, 'apprentice').status).toBe('equal');
    expect(checkMinimumWage(10.0, 'apprentice').status).toBe('above');
  });
});

describe('UK Part-Time Salary & Pro-Rata Engine (2026/27)', () => {
  it('calculates pro-rata salaries by hours and days accurately', () => {
    // £30,000 FTE, 37.5 FT hours, 22.5 PT hours -> £18,000 (fraction 0.6)
    const ex1 = proRataSalary({
      fullTimeSalary: 30000,
      basis: 'hours',
      fullTimeHours: 37.5,
      partTimeHours: 22.5,
    });
    expect(round2(ex1.annualSalary)).toBe(18000);
    expect(ex1.fteFraction).toBeCloseTo(0.6, 6);
    expect(ex1.hourlyRate).toBeCloseTo(15.3846, 3);

    // £30,000 FTE, 5 FT days, 3 PT days -> £18,000
    const ex2 = proRataSalary({
      fullTimeSalary: 30000,
      basis: 'days',
      fullTimeDays: 5,
      partTimeDays: 3,
    });
    expect(round2(ex2.annualSalary)).toBe(18000);
    expect(ex2.fteFraction).toBeCloseTo(0.6, 6);

    // £30,000 FTE, 5 FT days, 2.5 PT days -> £15,000
    const ex3 = proRataSalary({
      fullTimeSalary: 30000,
      basis: 'days',
      fullTimeDays: 5,
      partTimeDays: 2.5,
    });
    expect(round2(ex3.annualSalary)).toBe(15000);
    expect(ex3.fteFraction).toBeCloseTo(0.5, 6);

    // £40,000 FTE, 40 FT hours, 24 PT hours -> £24,000
    const ex4 = proRataSalary({
      fullTimeSalary: 40000,
      basis: 'hours',
      fullTimeHours: 40,
      partTimeHours: 24,
    });
    expect(round2(ex4.annualSalary)).toBe(24000);

    // £25,000 FTE, 37.5 FT hours, 30 PT hours -> £20,000
    const ex5 = proRataSalary({
      fullTimeSalary: 25000,
      basis: 'hours',
      fullTimeHours: 37.5,
      partTimeHours: 30,
    });
    expect(round2(ex5.annualSalary)).toBe(20000);
  });

  it('reverses part-time salary back to Full-Time Equivalent (FTE) salary', () => {
    const res = fteFromPartTime({
      partTimeSalary: 18000,
      basis: 'hours',
      fullTimeHours: 37.5,
      partTimeHours: 22.5,
    });
    expect(res.fteFraction).toBeCloseTo(0.6, 6);
    expect(round2(res.fteAnnualSalary)).toBe(30000);
  });

  it('calculates term-time / part-year pay for 39 worked weeks (£30,000 -> £22,500)', () => {
    const res = proRataSalary({
      fullTimeSalary: 30000,
      basis: 'hours',
      fullTimeHours: 37.5,
      partTimeHours: 37.5,
      weeksWorked: 39,
      partYearSchedule: 'worked-only',
    });
    expect(round2(res.annualSalary)).toBe(22500);
    expect(round2(res.monthlyPay)).toBe(1875);
    expect(round2(res.weeklyPayDuringWorkedWeeks)).toBe(round2(22500 / 39));
  });

  it('calculates part-time salary from hourly rate (£15 × 20 × 52 = £15,600)', () => {
    const res = partTimeFromHourly({
      hourlyRate: 15,
      hoursPerWeek: 20,
      weeksPerYear: 52,
    });
    expect(round2(res.annualSalary)).toBe(15600);
    expect(round2(res.weeklyPay)).toBe(300);
    expect(round2(res.monthlyPay)).toBe(1300);
  });

  it('calculates statutory pro-rata holiday entitlement with 28-day cap', () => {
    const threeDays = proRataHoliday({ daysPerWeek: 3, hoursPerWeek: 22.5 });
    expect(round2(threeDays.days)).toBe(16.8);
    expect(round2(threeDays.hours)).toBe(126);
    expect(threeDays.cappedAt28Days).toBe(false);

    const fiveDays = proRataHoliday({ daysPerWeek: 5, hoursPerWeek: 37.5 });
    expect(round2(fiveDays.days)).toBe(28);
    expect(fiveDays.cappedAt28Days).toBe(false);

    const sixDays = proRataHoliday({ daysPerWeek: 6, hoursPerWeek: 45 });
    expect(sixDays.days).toBe(28);
    expect(sixDays.cappedAt28Days).toBe(true);
  });

  it('annualises monthly and weekly pay inputs accurately', () => {
    expect(annualiseSalary(1500, 'monthly')).toBe(18000);
    expect(round2(annualiseSalary(346.15, 'weekly'))).toBe(17999.8);
  });

  it('handles part-time edge cases (0 hours, negative, NaN, above full-time, large salary)', () => {
    const zeroHours = proRataSalary({
      fullTimeSalary: 30000,
      basis: 'hours',
      fullTimeHours: 37.5,
      partTimeHours: 0,
    });
    expect(zeroHours.annualSalary).toBe(0);
    expect(Number.isFinite(zeroHours.hourlyRate)).toBe(true);

    const negative = proRataSalary({
      fullTimeSalary: -30000,
      basis: 'hours',
      fullTimeHours: 37.5,
      partTimeHours: -10,
    });
    expect(negative.annualSalary).toBe(0);

    const nanInput = proRataSalary({
      fullTimeSalary: Number.NaN,
      partTimeHours: Number.NaN,
    });
    expect(Number.isFinite(nanInput.annualSalary)).toBe(true);
    expect(nanInput.annualSalary).toBe(0);

    const aboveFt = proRataSalary({
      fullTimeSalary: 30000,
      basis: 'hours',
      fullTimeHours: 37.5,
      partTimeHours: 45,
    });
    expect(aboveFt.isAboveFullTime).toBe(true);
    expect(round2(aboveFt.annualSalary)).toBe(36000);

    const large = proRataSalary({
      fullTimeSalary: 2_000_000,
      basis: 'days',
      fullTimeDays: 5,
      partTimeDays: 3,
    });
    expect(round2(large.annualSalary)).toBe(1_200_000);
  });
});
