import { describe, expect, it } from 'vitest';
import {
  annualiseSalary,
  applyHolidayAccrual,
  applyOvertime,
  applyUnpaidBreaks,
  calcWageNetBreakdown,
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
    expect(round2(res.totalDaily253)).toBe(round2(29250 / 253));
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
    expect(round2(at375.dailyPay253)).toBe(round2(30000 / 253));

    const at40 = salaryToHourly({
      salary: 30000,
      salaryPeriod: 'annual',
      hoursPerWeek: 40,
      weeksBasis: '52',
    });
    expect(round2(at40.hourlyRate)).toBe(14.42);
  });

  it('maintains two-directional round-trip consistency between hourlyToEarnings and salaryToHourly', () => {
    const forward = hourlyToEarnings({
      hourlyRate: 18,
      hoursPerWeek: 37.5,
      weeksPerYear: 52,
    });
    const reverse = salaryToHourly({
      salary: forward.totalAnnual,
      salaryPeriod: 'annual',
      hoursPerWeek: 37.5,
      weeksBasis: '52',
    });
    expect(reverse.hourlyRate).toBeCloseTo(18, 6);
  });

  it('adds annual bonus/commission accurately in both hourly-to-earnings and salary-to-hourly modes', () => {
    const hourlyBonus = hourlyToEarnings({
      hourlyRate: 15,
      hoursPerWeek: 37.5,
      weeksPerYear: 52,
      bonusAnnual: 3000,
    });
    expect(hourlyBonus.bonusAnnual).toBe(3000);
    expect(round2(hourlyBonus.totalAnnual)).toBe(32250);
    expect(round2(hourlyBonus.totalDaily253)).toBe(round2(32250 / 253));

    const salaryBonus = salaryToHourly({
      salary: 30000,
      salaryPeriod: 'annual',
      hoursPerWeek: 37.5,
      weeksBasis: '52',
      bonusAnnual: 3000,
    });
    expect(salaryBonus.baseAnnualSalary).toBe(30000);
    expect(salaryBonus.annualSalary).toBe(33000);
    expect(round2(salaryBonus.hourlyRate)).toBe(round2(33000 / 1950));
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

  it('calculates 2026/27 net hourly & annual take-home pay for Employed PAYE (rUK, Scotland, boundary, pensions, loans) and Self-Employed', () => {
    const zeroPay = calcWageNetBreakdown({
      grossAnnual: 0,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
    });
    expect(zeroPay.netAnnual).toBe(0);
    expect(zeroPay.incomeTax).toBe(0);
    expect(zeroPay.nationalInsurance).toBe(0);

    const allowanceEdge = calcWageNetBreakdown({
      grossAnnual: 12570,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
    });
    expect(allowanceEdge.incomeTax).toBe(0);
    expect(allowanceEdge.nationalInsurance).toBe(0);
    expect(allowanceEdge.netAnnual).toBe(12570);

    const employed30k = calcWageNetBreakdown({
      grossAnnual: 30000,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
      employmentStatus: 'employed',
      region: 'rUK',
      taxCode: '1257L',
    });
    expect(round2(employed30k.incomeTax)).toBe(3486);
    expect(round2(employed30k.nationalInsurance)).toBe(1394.4);
    expect(round2(employed30k.netAnnual)).toBe(25119.6);
    expect(round2(employed30k.netHourly)).toBe(round2(25119.6 / 1950));
    expect(round2(employed30k.netDaily253)).toBe(round2(25119.6 / 253));

    const scottish30k = calcWageNetBreakdown({
      grossAnnual: 30000,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
      employmentStatus: 'employed',
      region: 'scotland',
    });
    expect(scottish30k.region).toBe('scotland');
    expect(scottish30k.incomeTax).not.toBe(employed30k.incomeTax);

    const highEarnerLoanAndPension = calcWageNetBreakdown({
      grossAnnual: 60000,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
      employmentStatus: 'employed',
      region: 'rUK',
      taxCode: '1257L',
      pension: { type: 'salary-sacrifice', mode: 'percent', value: 5 },
      studentLoanPlan: 'plan2',
      postgradLoan: true,
    });
    expect(round2(highEarnerLoanAndPension.pensionCashDeduction)).toBe(3000);
    expect(highEarnerLoanAndPension.studentLoan).toBeGreaterThan(0);
    expect(highEarnerLoanAndPension.netAnnual).toBeLessThan(60000);

    const selfEmployed50k = calcWageNetBreakdown({
      grossAnnual: 50000,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
      employmentStatus: 'self-employed',
      region: 'rUK',
      pension: { type: 'relief-at-source', mode: 'percent', value: 5 },
    });
    expect(selfEmployed50k.employmentStatus).toBe('self-employed');
    expect(selfEmployed50k.niLabel).toContain('Class 4');
    expect(selfEmployed50k.nationalInsurance).toBeGreaterThan(0);
    expect(selfEmployed50k.pensionCashDeduction).toBeGreaterThan(0);
    expect(selfEmployed50k.netAnnual).toBeLessThan(50000);

    const invalidCode = calcWageNetBreakdown({
      grossAnnual: 30000,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
      taxCode: 'K450',
    });
    expect(invalidCode.warnings.length).toBeGreaterThan(0);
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

    const zeroSalary = proRataSalary({
      fullTimeSalary: 0,
      basis: 'hours',
      fullTimeHours: 37.5,
      partTimeHours: 22.5,
    });
    expect(zeroSalary.annualSalary).toBe(0);
    expect(zeroSalary.hourlyRate).toBe(0);

    const zeroDays = proRataSalary({
      fullTimeSalary: 32000,
      basis: 'days',
      fullTimeDays: 5,
      partTimeDays: 0,
    });
    expect(zeroDays.annualSalary).toBe(0);
    expect(zeroDays.fteFraction).toBe(0);
    expect(zeroDays.holidayEntitlement.days).toBe(0);

    const minOneHour = proRataSalary({
      fullTimeSalary: 37500,
      basis: 'hours',
      fullTimeHours: 37.5,
      partTimeHours: 1,
    });
    expect(round2(minOneHour.annualSalary)).toBe(1000);
    expect(round2(minOneHour.hourlyRate)).toBeCloseTo(19.23, 2);

    const sixtyHours = proRataSalary({
      fullTimeSalary: 30000,
      basis: 'hours',
      fullTimeHours: 37.5,
      partTimeHours: 60,
    });
    expect(sixtyHours.isAboveFullTime).toBe(true);
    expect(sixtyHours.fteFraction).toBeCloseTo(1.6, 6);
    expect(round2(sixtyHours.annualSalary)).toBe(48000);
    expect(sixtyHours.holidayEntitlement.cappedAt28Days).toBe(true);
    expect(sixtyHours.holidayEntitlement.days).toBe(28);
  });

  it('supports 35h, 37.5h, 39h, and 40h full-time hour standards accurately', () => {
    const h35 = proRataSalary({
      fullTimeSalary: 35000,
      basis: 'hours',
      fullTimeHours: 35,
      partTimeHours: 21,
    });
    expect(h35.fteFraction).toBeCloseTo(0.6, 6);
    expect(round2(h35.annualSalary)).toBe(21000);

    const h39 = proRataSalary({
      fullTimeSalary: 30000,
      basis: 'hours',
      fullTimeHours: 39,
      partTimeHours: 25,
    });
    expect(h39.fteFraction).toBeCloseTo(25 / 39, 6);
    expect(round2(h39.annualSalary)).toBe(19230.77);

    const h40 = proRataSalary({
      fullTimeSalary: 40000,
      basis: 'hours',
      fullTimeHours: 40,
      partTimeHours: 20,
    });
    expect(h40.fteFraction).toBeCloseTo(0.5, 6);
    expect(round2(h40.annualSalary)).toBe(20000);
  });

  it('includes bonus in annual/monthly totals without inflating base hourly rate or masking NMW check', () => {
    const lowBaseWithBonus = proRataSalary({
      fullTimeSalary: 20000, // ~£10.26/hr at 37.5h/wk, below £12.71 21+ NLW
      basis: 'hours',
      fullTimeHours: 37.5,
      partTimeHours: 22.5,
      bonusAnnual: 6000,
      ageBand: '21plus',
    });
    expect(round2(lowBaseWithBonus.baseAnnualSalary)).toBe(12000);
    expect(round2(lowBaseWithBonus.annualSalary)).toBe(18000);
    expect(round2(lowBaseWithBonus.monthlyPay)).toBe(1500);
    expect(lowBaseWithBonus.hourlyRate).toBeCloseTo(12000 / (52 * 22.5), 6);
    expect(lowBaseWithBonus.minimumWage.isCompliant).toBe(false);

    const fteWithBonus = fteFromPartTime({
      partTimeSalary: 18000,
      basis: 'hours',
      fullTimeHours: 37.5,
      partTimeHours: 22.5,
      bonusAnnual: 2000,
    });
    expect(round2(fteWithBonus.fteAnnualSalary)).toBe(30000);
    expect(round2(fteWithBonus.partTimeAnnualSalary)).toBe(20000);
    expect(fteWithBonus.hourlyRate).toBeCloseTo(18000 / (52 * 22.5), 6);

    const hourlyWithBonus = partTimeFromHourly({
      hourlyRate: 15,
      hoursPerWeek: 20,
      weeksPerYear: 52,
      bonusAnnual: 1200,
    });
    expect(round2(hourlyWithBonus.baseAnnualSalary)).toBe(15600);
    expect(round2(hourlyWithBonus.annualSalary)).toBe(16800);
    expect(round2(hourlyWithBonus.monthlyPay)).toBe(1400);
    expect(hourlyWithBonus.hourlyRate).toBe(15);
  });

  it('applies 2026/27 UK tax, Class 1 NI, student loan, Scotland & pension rules to pro-rata pay', () => {
    // Zero earnings -> zero tax, zero NI
    const zeroNet = calcWageNetBreakdown({
      grossAnnual: 0,
      annualPaidHours: 0,
      daysPerWeek: 0,
      weeksPerYear: 52,
    });
    expect(zeroNet.incomeTax).toBe(0);
    expect(zeroNet.nationalInsurance).toBe(0);
    expect(zeroNet.netAnnual).toBe(0);

    // £12,570 Personal Allowance & NI Primary Threshold -> zero tax and zero Class 1 NI
    const atThreshold = calcWageNetBreakdown({
      grossAnnual: 12570,
      annualPaidHours: 900,
      daysPerWeek: 3,
      weeksPerYear: 52,
      region: 'rUK',
      taxCode: '1257L',
    });
    expect(atThreshold.incomeTax).toBe(0);
    expect(atThreshold.nationalInsurance).toBe(0);
    expect(round2(atThreshold.netAnnual)).toBe(12570);

    // £18,000 pro-rata (rUK 1257L): Tax = 20% * (18000 - 12570) = £1,086; NI = 8% * 5430 = £434.40
    const proRata18k = calcWageNetBreakdown({
      grossAnnual: 18000,
      annualPaidHours: 1170,
      daysPerWeek: 3,
      weeksPerYear: 52,
      region: 'rUK',
      taxCode: '1257L',
    });
    expect(round2(proRata18k.incomeTax)).toBe(1086);
    expect(round2(proRata18k.nationalInsurance)).toBe(434.4);
    expect(round2(proRata18k.netAnnual)).toBe(16479.6);

    // £60,000 part-time executive: crosses £50,270 UEL & Higher Rate threshold
    const exec60k = calcWageNetBreakdown({
      grossAnnual: 60000,
      annualPaidHours: 1170,
      daysPerWeek: 3,
      weeksPerYear: 52,
      region: 'rUK',
      taxCode: '1257L',
    });
    // Tax: (50270-12570)*0.2 + (60000-50270)*0.4 = 7540 + 3892 = 11432
    // NI: (50270-12570)*0.08 + (60000-50270)*0.02 = 3016 + 194.60 = 3210.60
    expect(round2(exec60k.incomeTax)).toBe(11432);
    expect(round2(exec60k.nationalInsurance)).toBe(3210.6);

    // £110,000 & £125,140 Personal Allowance taper (60% marginal tax band)
    const taper110k = calcWageNetBreakdown({
      grossAnnual: 110000,
      annualPaidHours: 1170,
      daysPerWeek: 3,
      weeksPerYear: 52,
      region: 'rUK',
      taxCode: '1257L',
    });
    const noPa125k = calcWageNetBreakdown({
      grossAnnual: 125140,
      annualPaidHours: 1170,
      daysPerWeek: 3,
      weeksPerYear: 52,
      region: 'rUK',
      taxCode: '1257L',
    });
    expect(taper110k.incomeTax).toBeGreaterThan(30000);
    expect(noPa125k.incomeTax).toBeGreaterThan(taper110k.incomeTax);

    // Student Loan 2026/27 thresholds on £35,000 pro-rata pay
    const loansCheck = {
      annualPaidHours: 1500,
      daysPerWeek: 4,
      weeksPerYear: 52,
    };
    const plan1 = calcWageNetBreakdown({ grossAnnual: 35000, ...loansCheck, studentLoanPlan: 'plan1' });
    const plan2 = calcWageNetBreakdown({ grossAnnual: 35000, ...loansCheck, studentLoanPlan: 'plan2' });
    const plan4 = calcWageNetBreakdown({ grossAnnual: 35000, ...loansCheck, studentLoanPlan: 'plan4' });
    const plan5 = calcWageNetBreakdown({ grossAnnual: 35000, ...loansCheck, studentLoanPlan: 'plan5' });
    const postgrad = calcWageNetBreakdown({
      grossAnnual: 35000,
      ...loansCheck,
      studentLoanPlan: 'none',
      postgradLoan: true,
    });
    expect(round2(plan1.studentLoan)).toBe(round2((35000 - 26900) * 0.09)); // £729.00
    expect(round2(plan2.studentLoan)).toBe(round2((35000 - 29385) * 0.09)); // £505.35
    expect(round2(plan4.studentLoan)).toBe(round2((35000 - 33795) * 0.09)); // £108.45
    expect(round2(plan5.studentLoan)).toBe(round2((35000 - 25000) * 0.09)); // £900.00
    expect(round2(postgrad.studentLoan)).toBe(round2((35000 - 21000) * 0.06)); // £840.00

    // Scotland vs rUK income tax comparison
    const scot60k = calcWageNetBreakdown({
      grossAnnual: 60000,
      annualPaidHours: 1170,
      daysPerWeek: 3,
      weeksPerYear: 52,
      region: 'scotland',
      taxCode: 'S1257L',
    });
    expect(scot60k.incomeTax).toBeGreaterThan(exec60k.incomeTax);
    expect(round2(scot60k.nationalInsurance)).toBe(round2(exec60k.nationalInsurance));

    // Pension salary sacrifice reduces both Income Tax and Class 1 NI
    const baseline30k = calcWageNetBreakdown({
      grossAnnual: 30000,
      annualPaidHours: 1170,
      daysPerWeek: 3,
      weeksPerYear: 52,
    });
    const sacrifice30k = calcWageNetBreakdown({
      grossAnnual: 30000,
      annualPaidHours: 1170,
      daysPerWeek: 3,
      weeksPerYear: 52,
      pension: { type: 'salary-sacrifice', mode: 'percent', value: 5 },
    });
    // 5% of 30,000 = £1,500 sacrifice -> saves £300 tax (20%) + £120 NI (8%) = £420
    expect(round2(baseline30k.incomeTax - sacrifice30k.incomeTax)).toBe(300);
    expect(round2(baseline30k.nationalInsurance - sacrifice30k.nationalInsurance)).toBe(120);
  });
});
