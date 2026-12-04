import { describe, expect, it } from 'vitest';
import { calculateVat } from '@/lib/calculations/vat';
import {
  calculateHourlyWage,
  calculateOvertimePay,
  calculatePartTimeSalary,
  calculateSalaryToHourly,
} from '@/lib/calculations/hourly';
import { calculateAnnualLeave } from '@/lib/calculations/annualLeave';
import {
  calculateStatutoryMaternityPay,
  calculateStatutoryRedundancy,
  calculateStatutorySickPay,
} from '@/lib/calculations/statutoryPay';
import { calculatePensionDrawdown } from '@/lib/calculations/pensionDrawdown';

describe('Phase 3 Hourly, Part-Time, Overtime & VAT Engines', () => {
  it('adds and removes UK VAT accurately without rounding drift', () => {
    const added = calculateVat({
      amountPence: 100_00,
      operation: 'add',
      vatRatePercent: 20,
    });
    expect(added.netAmountPence).toBe(100_00);
    expect(added.vatAmountPence).toBe(20_00);
    expect(added.grossAmountPence).toBe(120_00);

    const removed = calculateVat({
      amountPence: 120_00,
      operation: 'remove',
      vatRatePercent: 20,
    });
    expect(removed.netAmountPence).toBe(100_00);
    expect(removed.vatAmountPence).toBe(20_00);
    expect(removed.grossAmountPence).toBe(120_00);
  });

  it('converts hourly wage to earnings and annual salary to hourly rate with explicit holiday weeks', () => {
    const hourly = calculateHourlyWage({
      hourlyRatePence: 15_00,
      hoursPerDay: 8,
      daysPerWeek: 5,
      weeksPerYear: 52,
    });
    expect(hourly.dailyGrossPence).toBe(120_00);
    expect(hourly.weeklyGrossPence).toBe(600_00);
    expect(hourly.annualGrossPence).toBe(31_200_00);
    expect(hourly.monthlyGrossPence).toBe(2_600_00);
    expect(hourly.belowNationalLivingWage).toBe(false);

    // £39,000 / (37.5 * 52 = 1,950 hrs) = £20.00/hr
    const s2h = calculateSalaryToHourly({
      annualSalaryPence: 39_000_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(s2h.hourlyRatePence).toBe(20_00);

    // Part-time 22.5h / 37.5h = 60% of £50,000 = £30,000
    const pt = calculatePartTimeSalary({
      fullTimeAnnualSalaryPence: 50_000_00,
      fullTimeHoursPerWeek: 37.5,
      partTimeHoursPerWeek: 22.5,
      region: 'rUK',
    });
    expect(pt.fteRatio).toBeCloseTo(0.6, 5);
    expect(pt.proRataAnnualGrossPence).toBe(30_000_00);

    // Overtime 10h @ £20 * 1.5 = £300 gross; with tax/NI impact on £30k base (20% tax + 8% NI = 28% marginal)
    const ot = calculateOvertimePay({
      baseHourlyRatePence: 20_00,
      overtimeHours: 10,
      multiplier: 1.5,
      regularAnnualSalaryPence: 30_000_00,
      includeEstimatedTaxImpact: true,
      region: 'rUK',
    });
    expect(ot.overtimeHourlyRatePence).toBe(30_00);
    expect(ot.grossOvertimePayPence).toBe(300_00);
    expect(ot.estimatedExtraTaxPence).toBe(60_00);
    expect(ot.estimatedExtraNiPence).toBe(24_00);
    expect(ot.estimatedNetOvertimePayPence).toBe(216_00);
  });
});

describe('Phase 3 Statutory Employment & Pension Drawdown Engines', () => {
  it('calculates statutory annual leave across full-time, 6-day cap, part-time, leaver dates, and 12.07%', () => {
    expect(calculateAnnualLeave({ basis: 'days', daysPerWeek: 5 }).proRataEntitlement).toBe(28);
    expect(calculateAnnualLeave({ basis: 'days', daysPerWeek: 6 }).cappedAtStatutory28Days).toBe(true);
    expect(calculateAnnualLeave({ basis: 'days', daysPerWeek: 6 }).proRataEntitlement).toBe(28);
    expect(calculateAnnualLeave({ basis: 'days', daysPerWeek: 3 }).proRataEntitlement).toBe(16.8);
    expect(
      calculateAnnualLeave({ basis: 'irregular-hours', irregularHoursWorked: 100 })
        .proRataEntitlement,
    ).toBe(12.07);

    // Mid-year leaver: half-year in 2026 (183/365 or exact fraction 0.5)
    const halfYear = calculateAnnualLeave({
      basis: 'days',
      daysPerWeek: 5,
      employmentMode: 'leaver',
      leaveYearFraction: 0.5,
    });
    expect(halfYear.proRataEntitlement).toBe(14);
  });

  it('applies 2026/27 SSP day-1 and 80% AWE / £123.25 cap rules accurately', () => {
    // £400/wk AWE -> capped at £123.25/wk, 0 waiting days
    const standardSsp = calculateStatutorySickPay({
      averageWeeklyEarningsPence: 400_00,
      qualifyingDaysPerWeek: 5,
      sickDaysInPeriod: 5,
    });
    expect(standardSsp.eligible).toBe(true);
    expect(standardSsp.waitingDaysApplied).toBe(0);
    expect(standardSsp.used80PercentRule).toBe(false);
    expect(standardSsp.weeklySspPence).toBe(123_25);
    expect(standardSsp.totalSspPayablePence).toBe(123_25);

    // £100/wk AWE -> 80% rule = £80.00/wk (no LEL cutoff from April 2026)
    const lowEarnerSsp = calculateStatutorySickPay({
      averageWeeklyEarningsPence: 100_00,
      qualifyingDaysPerWeek: 5,
      sickDaysInPeriod: 5,
    });
    expect(lowEarnerSsp.eligible).toBe(true);
    expect(lowEarnerSsp.used80PercentRule).toBe(true);
    expect(lowEarnerSsp.weeklySspPence).toBe(80_00);
    expect(lowEarnerSsp.totalSspPayablePence).toBe(80_00);
  });

  it('calculates 2026/27 SMP (6 weeks 90% + 33 weeks £194.32 cap) and checks £129 LEL', () => {
    const smp = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 500_00,
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(smp.eligible).toBe(true);
    expect(smp.firstSixWeeksWeeklyPence).toBe(450_00);
    expect(smp.firstSixWeeksTotalPence).toBe(2_700_00);
    expect(smp.remainingWeeksWeeklyPence).toBe(194_32);
    expect(smp.remainingWeeksTotalPence).toBe(6_412_56);
    expect(smp.totalGrossSmpPence).toBe(9_112_56);

    const ineligible = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 120_00,
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(ineligible.eligible).toBe(false);
    expect(ineligible.totalGrossSmpPence).toBe(0);
  });

  it('calculates 2026/27 statutory redundancy pay with age brackets, 20-year cap, and £751/wk cap', () => {
    // Under 2 years service -> £0
    expect(
      calculateStatutoryRedundancy({
        ageAtDismissal: 35,
        completeYearsOfService: 1,
        grossWeeklyPayPence: 600_00,
      }).eligible,
    ).toBe(false);

    // Age 44, 6 years (ages 43, 42, 41 = 3*1.5=4.5; ages 40, 39, 38 = 3*1.0=3.0 => 7.5 weeks) * £751 cap = £5,632.50
    const red = calculateStatutoryRedundancy({
      ageAtDismissal: 44,
      completeYearsOfService: 6,
      grossWeeklyPayPence: 900_00,
    });
    expect(red.years41Plus).toBe(3);
    expect(red.years22To40).toBe(3);
    expect(red.totalMultiplierWeeks).toBe(7.5);
    expect(red.cappedWeeklyPayPence).toBe(751_00);
    expect(red.statutoryRedundancyPayPence).toBe(5_632_50);

    // Maximum statutory payout: age 65, 25 years (capped at 20), £1,000/wk (capped at £751) => 30 * £751 = £22,530
    const maxRed = calculateStatutoryRedundancy({
      ageAtDismissal: 65,
      completeYearsOfService: 25,
      grossWeeklyPayPence: 1_000_00,
    });
    expect(maxRed.cappedYearsOfService).toBe(20);
    expect(maxRed.statutoryRedundancyPayPence).toBe(22_530_00);
  });

  it('projects illustrative pension drawdown with 25% lump sum and fees', () => {
    const drawdown = calculatePensionDrawdown({
      startingPotPence: 200_000_00,
      takeTaxFreeLumpSum25Percent: true,
      annualWithdrawalGrossPence: 12_570_00, // within PA -> £0 tax
      annualGrowthPercent: 4,
      annualFeePercent: 0.5,
      annualInflationPercent: 0,
      projectionYears: 10,
      region: 'rUK',
    });

    expect(drawdown.taxFreeLumpSumPence).toBe(50_000_00);
    expect(drawdown.initialDrawdownPotPence).toBe(150_000_00);
    expect(drawdown.schedule).toHaveLength(10);
    expect(drawdown.totalEstimatedTaxPence).toBe(0);
    expect(drawdown.finalRemainingBalancePence).toBeGreaterThan(0);
  });
});
