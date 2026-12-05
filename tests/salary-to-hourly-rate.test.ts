import { describe, expect, it } from 'vitest';
import {
  calculateRatePerHourToSalary,
  calculateSalaryToHourly,
} from '@/lib/calculations/hourly';
import {
  ratePerHourToSalarySchema,
  salaryToHourlySchema,
} from '@/lib/validation/calculators';

describe('Salary to Hourly Rate Engine & Two-Way Conversion (2026/27)', () => {
  it('handles £0 annual salary and £0 hourly rate cleanly without NaN or Infinity', () => {
    const zeroSalary = calculateSalaryToHourly({
      annualSalaryPence: 0,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(zeroSalary.hourlyRatePence).toBe(0);
    expect(zeroSalary.hourlyNetPence).toBe(0);
    expect(zeroSalary.annualNetPence).toBe(0);
    expect(zeroSalary.belowNationalLivingWage).toBe(false);
    expect(zeroSalary.belowStatutoryMinimumForAge).toBe(false);
    expect(Number.isFinite(zeroSalary.effectiveDeductionRate)).toBe(true);

    const zeroRate = calculateRatePerHourToSalary({
      hourlyRatePence: 0,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(zeroRate.totalAnnualGrossPence).toBe(0);
    expect(zeroRate.hourlyRatePence).toBe(0);
  });

  it('compares paid 52 weeks vs 52.143 calendar weeks vs 46.4 worked weeks and 253 working days', () => {
    const res = calculateSalaryToHourly({
      annualSalaryPence: 39_000_00,
      hoursPerWeek: 37.5,
      daysPerWeek: 5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });

    expect(res.paidBasisHourlyRatePence).toBe(20_00);
    expect(res.workedBasisHourlyRatePence).toBe(22_41);
    expect(res.dailyRateAssumingFiveDaysPence).toBe(150_00);
    expect(res.daily253GrossPence).toBe(154_15); // £39,000 / 253 = £154.1502

    const calendarRes = calculateSalaryToHourly({
      annualSalaryPence: 39_000_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52.143,
      unpaidHolidayWeeks: 0,
    });
    expect(calendarRes.hourlyRatePence).toBe(19_95);
  });

  it('converts two-directionally between hourly rate and annual salary consistently', () => {
    const forward = calculateSalaryToHourly({
      annualSalaryPence: 46_800_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(forward.hourlyRatePence).toBe(24_00);

    const reverse = calculateRatePerHourToSalary({
      hourlyRatePence: forward.hourlyRatePence,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(reverse.totalAnnualGrossPence).toBe(46_800_00);
    expect(reverse.hourlyRatePence).toBe(24_00);
    expect(reverse.annualNetPence).toBe(forward.annualNetPence);
  });

  it('applies 2026/27 Income Tax, NI, Personal Allowance taper, and Scotland tax bands accurately', () => {
    // At £12,570 PA/PT threshold -> zero Income Tax and zero Class 1 NI
    const atThreshold = calculateSalaryToHourly({
      annualSalaryPence: 12_570_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(atThreshold.incomeTaxAnnualPence).toBe(0);
    expect(atThreshold.niAnnualPence).toBe(0);
    expect(atThreshold.annualNetPence).toBe(12_570_00);

    // Higher rate / UEL boundary (£50,270) vs £125,140 (PA fully tapered to £0)
    const uel = calculateSalaryToHourly({
      annualSalaryPence: 50_270_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(uel.incomeTaxAnnualPence).toBe(7_540_00);
    expect(uel.niAnnualPence).toBe(3_016_00);

    const noPa = calculateSalaryToHourly({
      annualSalaryPence: 125_140_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(noPa.marginalRate).toBe(0.4); // 40% Income Tax marginal rate up to £125,140; 45% above

    const additional = calculateSalaryToHourly({
      annualSalaryPence: 130_000_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(additional.marginalRate).toBe(0.45);

    const scotland = calculateSalaryToHourly({
      annualSalaryPence: 50_000_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
      region: 'scotland',
      taxCode: 'S1257L',
    });
    expect(scotland.region).toBe('scotland');
    expect(scotland.incomeTaxAnnualPence).toBeGreaterThan(uel.incomeTaxAnnualPence);
  });

  it('computes pension salary sacrifice savings, student loan plans, and self-employed Class 4 NI', () => {
    const noPension = calculateSalaryToHourly({
      annualSalaryPence: 45_000_00,
      annualBonusPence: 5_000_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
      undergradPlan: 'plan2',
      hasPostgradLoan: true,
    });

    const withSacrifice = calculateSalaryToHourly({
      annualSalaryPence: 45_000_00,
      annualBonusPence: 5_000_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
      pensionMethod: 'salary-sacrifice',
      employeePensionPercent: 5,
      undergradPlan: 'plan2',
      hasPostgradLoan: true,
    });

    expect(noPension.totalAnnualGrossPence).toBe(50_000_00);
    expect(noPension.studentLoanAnnualPence).toBeGreaterThan(0);
    expect(withSacrifice.pensionSacrificeAnnualPence).toBe(2_500_00);
    expect(withSacrifice.pensionGrossIntoPotAnnualPence).toBe(2_500_00);
    expect(withSacrifice.pensionEmployeeCashAnnualPence).toBe(0);
    expect(withSacrifice.pensionTaxAndNiSavedAnnualPence).toBeGreaterThan(0);
    expect(withSacrifice.incomeTaxAnnualPence).toBeLessThan(noPension.incomeTaxAnnualPence);

    const selfEmployed = calculateSalaryToHourly({
      annualSalaryPence: 50_000_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
      employmentStatus: 'self-employed',
    });
    expect(selfEmployed.niLabel).toContain('Class 4');
    // Class 4 NI: 6% of (£50,000 - £12,570) = £2,245.80
    expect(selfEmployed.niAnnualPence).toBe(2_245_80);
  });

  it('checks 2026/27 statutory minimum wage across age bands and flags invalid tax codes', () => {
    // £11.50/hr is below 21+ (£12.71) but above 18-20 (£10.85)
    const twentyOnePlus = calculateRatePerHourToSalary({
      hourlyRatePence: 11_50,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
      ageBand: '21plus',
    });
    expect(twentyOnePlus.belowStatutoryMinimumForAge).toBe(true);
    expect(twentyOnePlus.statutoryMinimumRatePence).toBe(12_71);

    const youth = calculateRatePerHourToSalary({
      hourlyRatePence: 11_50,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
      ageBand: '18to20',
    });
    expect(youth.belowStatutoryMinimumForAge).toBe(false);
    expect(youth.statutoryMinimumRatePence).toBe(10_85);

    const under18 = calculateRatePerHourToSalary({
      hourlyRatePence: 7_50,
      hoursPerWeek: 30,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
      ageBand: 'under18',
    });
    expect(under18.belowStatutoryMinimumForAge).toBe(true);
    expect(under18.statutoryMinimumRatePence).toBe(8_00);

    const badCode = calculateSalaryToHourly({
      annualSalaryPence: 35_000_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
      taxCode: 'INVALID99',
    });
    expect(badCode.warnings.length).toBeGreaterThan(0);
  });

  it('validates invalid and boundary inputs cleanly via Zod schemas', () => {
    expect(
      salaryToHourlySchema.safeParse({
        annualSalary: -100,
        hoursPerWeek: 37.5,
      }).success,
    ).toBe(false);

    expect(
      salaryToHourlySchema.safeParse({
        annualSalary: 35000,
        hoursPerWeek: 0,
      }).success,
    ).toBe(false);

    expect(
      ratePerHourToSalarySchema.safeParse({
        hourlyRate: 18.5,
        hoursPerWeek: 37.5,
        paidWeeksPerYear: 52.143,
        unpaidHolidayWeeks: 0,
      }).success,
    ).toBe(true);
  });
});
