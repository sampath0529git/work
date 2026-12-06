import { describe, expect, it } from 'vitest';
import { calculateIr35Comparison } from './ir35Engine';

describe('2026/27 IR35 Take Home Pay Engine', () => {
  it('computes £500/day (5 days × 46 weeks = £115,000) Inside vs Outside IR35 in rUK accurately', () => {
    const res = calculateIr35Comparison({
      taxYearId: '2026-27',
      rateMode: 'day-rate',
      dayRatePence: 500_00,
      daysPerWeek: 5,
      weeksPerYear: 46,
      region: 'rUK',
      arrangement: 'umbrella-off-payroll',
      umbrellaMarginWeeklyPence: 25_00,
      includeApprenticeshipLevy: false,
      outsideExpensesAnnualPence: 2_500_00,
      desiredDirectorSalaryPence: 12_570_00,
      applyEmploymentAllowance: false,
    });

    expect(res.grossContractIncomePence).toBe(115_000_00);
    expect(res.billableDaysPerYear).toBe(230);
    // Umbrella margin: £25 × 46 = £1,150
    expect(res.inside.umbrellaMarginAnnualPence).toBe(1_150_00);
    // Deemed gross + Employer NI (15% > £5,000) equals £113,850 assignment pot
    expect(
      res.inside.deemedGrossSalaryPence + res.inside.employerNiPence,
    ).toBeLessThanOrEqual(res.inside.assignmentRateAfterCostsPence);
    expect(
      res.inside.assignmentRateAfterCostsPence -
        (res.inside.deemedGrossSalaryPence + res.inside.employerNiPence),
    ).toBeLessThanOrEqual(2);
    // Outside IR35 net take-home exceeds Inside IR35 at £500/day
    expect(res.outside.netTakeHomeAnnualPence).toBeGreaterThan(res.inside.netTakeHomeAnnualPence);
    expect(res.outsideAdvantageAnnualPence).toBe(
      res.outside.netTakeHomeAnnualPence - res.inside.netTakeHomeAnnualPence,
    );
    expect(res.equivalentInsideDayRatePence).toBeGreaterThan(500_00);
  });

  it('applies 5% allowance in small-client Chapter 8 mode and 0.5% Apprenticeship Levy when enabled', () => {
    const smallClient = calculateIr35Comparison({
      taxYearId: '2026-27',
      rateMode: 'annual',
      annualContractPence: 100_000_00,
      region: 'rUK',
      arrangement: 'small-client-5pct',
    });

    expect(smallClient.inside.fivePercentAllowancePence).toBe(5_000_00);
    expect(smallClient.inside.umbrellaMarginAnnualPence).toBe(0);
    expect(smallClient.inside.assignmentRateAfterCostsPence).toBe(95_000_00);

    const umbrellaWithLevy = calculateIr35Comparison({
      taxYearId: '2026-27',
      rateMode: 'annual',
      annualContractPence: 100_000_00,
      region: 'rUK',
      arrangement: 'umbrella-off-payroll',
      umbrellaMarginWeeklyPence: 0,
      includeApprenticeshipLevy: true,
    });

    expect(umbrellaWithLevy.inside.apprenticeshipLevyPence).toBeGreaterThan(0);
    expect(
      umbrellaWithLevy.inside.deemedGrossSalaryPence +
        umbrellaWithLevy.inside.employerNiPence +
        umbrellaWithLevy.inside.apprenticeshipLevyPence,
    ).toBeLessThanOrEqual(100_000_00);
  });

  it('supports Scottish Income Tax, Student Loans, and Inside/Outside Pension contributions', () => {
    const rUk = calculateIr35Comparison({
      rateMode: 'day-rate',
      dayRatePence: 450_00,
      daysPerWeek: 5,
      weeksPerYear: 46,
      region: 'rUK',
      undergradPlan: 'plan2',
      hasPostgradLoan: true,
    });

    const scot = calculateIr35Comparison({
      rateMode: 'day-rate',
      dayRatePence: 450_00,
      daysPerWeek: 5,
      weeksPerYear: 46,
      region: 'scotland',
      undergradPlan: 'plan2',
      hasPostgradLoan: true,
    });

    expect(rUk.inside.studentLoanPence).toBeGreaterThan(0);
    expect(rUk.outside.studentLoanPence).toBeGreaterThan(0);
    // Scottish higher-earner pays more Income Tax than rUK
    expect(scot.inside.incomeTaxPence).toBeGreaterThan(rUk.inside.incomeTaxPence);

    const withPension = calculateIr35Comparison({
      rateMode: 'day-rate',
      dayRatePence: 550_00,
      daysPerWeek: 5,
      weeksPerYear: 46,
      region: 'rUK',
      insidePensionPercent: 10,
      outsidePensionAnnualPence: 15_000_00,
    });

    expect(withPension.inside.pensionSacrificeAnnualPence).toBeGreaterThan(0);
    expect(withPension.outside.employerPensionAnnualPence).toBe(15_000_00);
  });

  it('handles zero contract income cleanly without NaN or negative values', () => {
    const zero = calculateIr35Comparison({
      rateMode: 'annual',
      annualContractPence: 0,
      region: 'rUK',
    });

    expect(zero.inside.netTakeHomeAnnualPence).toBe(0);
    expect(zero.outside.netTakeHomeAnnualPence).toBe(0);
    expect(zero.equivalentInsideContractPence).toBe(0);
    expect(zero.requiredDayRateUpliftPercent).toBe(0);
  });
});
