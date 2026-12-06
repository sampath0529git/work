import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateAnnualLeave,
  resolveNationBankHolidays,
} from '@/lib/calculations/annualLeave';
import { getTaxYearConfig } from '@/lib/tax/registry';
import { annualLeaveSchema } from '@/lib/validation/calculators';

describe('Annual Leave Calculator 2026/27 Engine, Validation & SEO', () => {
  it('computes statutory full-time, part-time, and 28-day statutory cap accurately', () => {
    const config = getTaxYearConfig('2026-27');
    expect(config.holiday.statutoryWeeks).toBe(5.6);
    expect(config.holiday.statutoryDaysFullTimeCap).toBe(28);
    expect(config.holiday.reg13ACarryOverMaxWeeks).toBe(1.6);

    const ft5d = calculateAnnualLeave({ basis: 'days', daysPerWeek: 5 });
    expect(ft5d.totalEntitlementWithBankHolidays).toBe(28);
    expect(ft5d.equivalentHours).toBe(210);
    expect(ft5d.cappedAtStatutory28Days).toBe(false);
    expect(ft5d.maxStatutoryCarryOverUnits).toBe(8);

    const pt3d = calculateAnnualLeave({ basis: 'days', daysPerWeek: 3 });
    expect(pt3d.proRataEntitlement).toBe(16.8);
    expect(pt3d.roundedUpHalfDayEntitlement).toBe(17);
    expect(pt3d.proRataBankHolidays).toBe(4.8);
    expect(pt3d.remainingIfBankHolidaysIncluded).toBe(12);

    const sixDays = calculateAnnualLeave({ basis: 'days', daysPerWeek: 6 });
    expect(sixDays.statutoryFullYearEntitlement).toBe(28);
    expect(sixDays.cappedAtStatutory28Days).toBe(true);

    const sevenDays = calculateAnnualLeave({ basis: 'days', daysPerWeek: 7 });
    expect(sevenDays.statutoryFullYearEntitlement).toBe(28);
    expect(sevenDays.cappedAtStatutory28Days).toBe(true);
  });

  it('computes hours-worked statutory and contractual pro-rata entitlement with bank holidays', () => {
    const hours20 = calculateAnnualLeave({
      basis: 'hours',
      daysPerWeek: 3,
      hoursPerWeek: 20,
      fullTimeHoursPerWeek: 37.5,
      payRateUnit: 'hourly',
      payRatePence: 1500,
    });
    expect(hours20.proRataEntitlement).toBe(112);
    expect(hours20.proRataFtePercent).toBe(53.33);
    expect(hours20.totalEntitlementPayPence).toBe(1680_00);

    // 6-day worker in hours mode is also capped at 28 days equivalent (6/6 * 28 = 28 * dailyHrs)
    const hours6Days = calculateAnnualLeave({
      basis: 'hours',
      daysPerWeek: 6,
      hoursPerWeek: 48,
      fullTimeHoursPerWeek: 37.5,
    });
    // 28 days * (48 / 6 = 8 hrs/day) = 224 hrs (vs 48 * 5.6 = 268.8 hrs)
    expect(hours6Days.cappedAtStatutory28Days).toBe(true);
    expect(hours6Days.proRataEntitlement).toBe(224);
  });

  it('resolves UK nation bank holidays and NHS Agenda for Change Section 13 tiers accurately', () => {
    expect(resolveNationBankHolidays('england-wales')).toBe(8);
    expect(resolveNationBankHolidays('scotland')).toBe(9);
    expect(resolveNationBankHolidays('northern-ireland')).toBe(10);

    const nhsUnder5 = calculateAnnualLeave({
      basis: 'days',
      entitlementScheme: 'nhs-under-5',
      daysPerWeek: 5,
      ukNation: 'england-wales',
    });
    expect(nhsUnder5.proRataEntitlement).toBe(27);
    expect(nhsUnder5.proRataBankHolidays).toBe(8);
    expect(nhsUnder5.totalEntitlementWithBankHolidays).toBe(35);
    expect(nhsUnder5.equivalentHours).toBe(262.5);

    const nhs5To10 = calculateAnnualLeave({
      basis: 'days',
      entitlementScheme: 'nhs-5-to-10',
      daysPerWeek: 5,
      ukNation: 'england-wales',
    });
    expect(nhs5To10.proRataEntitlement).toBe(29);
    expect(nhs5To10.totalEntitlementWithBankHolidays).toBe(37);
    expect(nhs5To10.equivalentHours).toBe(277.5);

    const nhs10PlusScot = calculateAnnualLeave({
      basis: 'days',
      entitlementScheme: 'nhs-10-plus',
      daysPerWeek: 5,
      ukNation: 'scotland',
    });
    expect(nhs10PlusScot.proRataEntitlement).toBe(33);
    expect(nhs10PlusScot.proRataBankHolidays).toBe(9);
    expect(nhs10PlusScot.totalEntitlementWithBankHolidays).toBe(42);
  });

  it('handles 12.07% irregular-hours accrual, mid-year leavers, overtaken leave, and zero inputs', () => {
    const irregular = calculateAnnualLeave({
      basis: 'irregular-hours',
      irregularHoursWorked: 1000,
      fullTimeHoursPerWeek: 37.5,
      payRateUnit: 'hourly',
      payRatePence: 1350,
    });
    expect(irregular.proRataEntitlement).toBe(120.7);
    expect(irregular.totalEntitlementPayPence).toBe(1629_45);

    // Annual cap at 5.6 * 37.5 = 210 hours
    const irregularCapped = calculateAnnualLeave({
      basis: 'irregular-hours',
      irregularHoursWorked: 2500,
      fullTimeHoursPerWeek: 37.5,
    });
    expect(irregularCapped.proRataEntitlement).toBe(210);
    expect(irregularCapped.cappedAtStatutory28Days).toBe(true);

    // Leaver 1 Apr 2026 -> 30 Sep 2026 (183 / 365 days), 6 days taken, £135/day
    const leaver = calculateAnnualLeave({
      basis: 'days',
      daysPerWeek: 5,
      employmentMode: 'leaver',
      leaveYearStartIso: '2026-04-01',
      leaveYearEndIso: '2027-03-31',
      workerStartOrLeaveIso: '2026-09-30',
      leaveAlreadyTaken: 6,
      payRateUnit: 'daily',
      payRatePence: 135_00,
    });
    // 28 * (183/365) = 14.03835 -> 14.04 days; net = 14.04 - 6 = 8.04 days; pay = 8.04 * £135 = £1,085.40
    expect(leaver.proRataEntitlement).toBe(14.04);
    expect(leaver.netRemainingLeave).toBe(8.04);
    expect(leaver.isOvertakenLeave).toBe(false);
    expect(leaver.remainingOrFinalPayPence).toBe(1085_40);

    const overtaken = calculateAnnualLeave({
      basis: 'days',
      daysPerWeek: 5,
      employmentMode: 'leaver',
      leaveYearStartIso: '2026-04-01',
      leaveYearEndIso: '2027-03-31',
      workerStartOrLeaveIso: '2026-06-30',
      leaveAlreadyTaken: 15,
    });
    expect(overtaken.isOvertakenLeave).toBe(true);
    expect(overtaken.netRemainingLeave).toBeLessThan(0);

    const zeroDays = calculateAnnualLeave({ basis: 'days', daysPerWeek: 0 });
    expect(zeroDays.totalEntitlementWithBankHolidays).toBe(0);
    expect(zeroDays.equivalentHours).toBe(0);
  });

  it('strictly rejects invalid, negative, out-of-range, or inconsistent leave-year Zod inputs', () => {
    expect(annualLeaveSchema.safeParse({ basis: 'days', daysPerWeek: 5 }).success).toBe(true);
    expect(annualLeaveSchema.safeParse({ basis: 'days', daysPerWeek: '' }).success).toBe(false);
    expect(annualLeaveSchema.safeParse({ basis: 'days', daysPerWeek: 'abc' }).success).toBe(false);
    expect(annualLeaveSchema.safeParse({ basis: 'days', daysPerWeek: -1 }).success).toBe(false);
    expect(annualLeaveSchema.safeParse({ basis: 'days', daysPerWeek: 8 }).success).toBe(false);
    expect(
      annualLeaveSchema.safeParse({
        basis: 'hours',
        entitlementScheme: 'nhs-5-to-10',
        hoursPerWeek: 42,
        fullTimeHoursPerWeek: 37.5,
      }).success,
    ).toBe(false);
    expect(
      annualLeaveSchema.safeParse({
        basis: 'days',
        employmentMode: 'leaver',
        leaveYearStartIso: '2026-04-01',
        leaveYearEndIso: '2027-03-31',
        workerStartOrLeaveIso: '2025-12-01',
      }).success,
    ).toBe(false);
  });

  it('keeps SEO keywords exact, strictly uses the 7 supplied FAQ questions, and fixes Reg 13A carry-over wording', () => {
    const spec = KEYWORD_MAP['annual-leave'];
    expect(spec.seoTitle.length).toBeLessThanOrEqual(60);
    expect(spec.metaDescription.length).toBeLessThanOrEqual(160);
    expect(spec.primaryKeyword).toBe('annual leave calculator');
    expect(spec.secondaryKeywords).toEqual(['holiday entitlement calculator']);
    expect(spec.supportingKeywords).toHaveLength(8);
    expect(spec.questionKeywords).toHaveLength(7);

    const pageSource = fs.readFileSync(
      path.join(import.meta.dirname, '..', 'app', 'annual-leave-calculator', 'page.tsx'),
      'utf8',
    );
    expect(pageSource).toContain('includeSchema={false}');
    expect(pageSource).toContain('1.6 weeks');
    expect(pageSource).not.toContain('1.6 days');
    expect(pageSource).not.toContain('6,340');
    expect(pageSource).not.toContain('51,900');

    for (const kw of spec.supportingKeywords) {
      expect(pageSource.toLowerCase()).toContain(kw.toLowerCase());
    }
    for (const qk of spec.questionKeywords) {
      expect(pageSource.toLowerCase()).toContain(qk.toLowerCase());
    }
  });
});
