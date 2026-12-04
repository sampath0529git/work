import { describe, expect, it } from 'vitest';
import {
  applyHolidayAccrual,
  applyOvertime,
  applyUnpaidBreaks,
  checkMinimumWage,
  hourlyToEarnings,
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
    expect(checkMinimumWage(12.70, '21plus').status).toBe('below');
    expect(checkMinimumWage(12.71, '21plus').status).toBe('equal');
    expect(checkMinimumWage(13.00, '21plus').status).toBe('above');

    expect(checkMinimumWage(10.50, '18to20').status).toBe('below');
    expect(checkMinimumWage(10.85, '18to20').status).toBe('equal');
    expect(checkMinimumWage(11.00, '18to20').status).toBe('above');

    expect(checkMinimumWage(7.90, 'under18').status).toBe('below');
    expect(checkMinimumWage(8.00, 'under18').status).toBe('equal');
    expect(checkMinimumWage(9.00, 'under18').status).toBe('above');

    expect(checkMinimumWage(7.50, 'apprentice').status).toBe('below');
    expect(checkMinimumWage(8.00, 'apprentice').status).toBe('equal');
    expect(checkMinimumWage(10.00, 'apprentice').status).toBe('above');
  });
});
