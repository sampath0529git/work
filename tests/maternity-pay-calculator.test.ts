import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateMaternityQualifyingDates,
  calculateStatutoryMaternityPay,
} from '@/lib/calculations/statutoryPay';
import { getTaxYearConfig } from '@/lib/tax/registry';
import { smpSchema } from '@/lib/validation/calculators';

describe('Statutory Maternity Pay (SMP) 2026/27 Engine, Validation & SEO', () => {
  it('applies 2026/27 SMP rates (90% weeks 1-6, £194.32/wk cap weeks 7-39, £129.00/wk LEL)', () => {
    const config = getTaxYearConfig('2026-27');
    expect(config.statutoryPayments.smpFirstSixWeeksRate).toBe(0.9);
    expect(config.statutoryPayments.smpStatutoryWeeklyRatePence).toBe(194_32);
    expect(config.statutoryPayments.smpLowerEarningsLimitWeeklyPence).toBe(129_00);
    expect(config.statutoryPayments.smpTotalWeeks).toBe(39);

    // GOV.UK standard example: £500/wk AWE -> 6*£450 + 33*£194.32 = £9,112.56
    const govuk500 = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 500_00,
      weeksOfMaternityLeave: 39,
      totalLeaveWeeks: 52,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(govuk500.eligible).toBe(true);
    expect(govuk500.effectiveAwePence).toBe(500_00);
    expect(govuk500.firstSixWeeksWeeklyPence).toBe(450_00);
    expect(govuk500.firstSixWeeksTotalPence).toBe(2_700_00);
    expect(govuk500.remainingWeeksCount).toBe(33);
    expect(govuk500.remainingWeeksWeeklyPence).toBe(194_32);
    expect(govuk500.remainingWeeksTotalPence).toBe(6_412_56);
    expect(govuk500.totalGrossSmpPence).toBe(9_112_56);
    expect(govuk500.unpaidLeaveWeeks).toBe(13);
    expect(govuk500.used90PercentCapInPhase2).toBe(false);

    // Standard £550/wk -> 6*£495 + 33*£194.32 = £9,382.56
    const standard550 = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 550_00,
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(standard550.firstSixWeeksTotalPence).toBe(2_970_00);
    expect(standard550.totalGrossSmpPence).toBe(9_382_56);

    // Low earner £180/wk -> 90% = £162/wk < £194.32 -> £162/wk across all 39 weeks = £6,318.00
    const low180 = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 180_00,
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(low180.eligible).toBe(true);
    expect(low180.used90PercentCapInPhase2).toBe(true);
    expect(low180.firstSixWeeksWeeklyPence).toBe(162_00);
    expect(low180.remainingWeeksWeeklyPence).toBe(162_00);
    expect(low180.totalGrossSmpPence).toBe(6_318_00);
  });

  it('supports 8-week gross total, monthly salary, and annual salary modes plus agency/self-employed checks', () => {
    const eightWeek = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 4_000_00, // £4,000 / 8 = £500/wk
      earningsInputMode: 'eight-week-total',
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(eightWeek.effectiveAwePence).toBe(500_00);
    expect(eightWeek.totalGrossSmpPence).toBe(9_112_56);

    const monthly = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 2_600_00, // £2,600 * 12 / 52 = £600/wk
      earningsInputMode: 'monthly-salary',
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(monthly.effectiveAwePence).toBe(600_00);
    expect(monthly.firstSixWeeksWeeklyPence).toBe(540_00);

    const annual = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 26_000_00, // £26,000 / 52 = £500/wk
      earningsInputMode: 'annual-salary',
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(annual.effectiveAwePence).toBe(500_00);
    expect(annual.totalGrossSmpPence).toBe(9_112_56);

    const agency = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 400_00,
      employmentStatus: 'agency',
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(agency.eligible).toBe(true);

    const selfEmployed = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 700_00,
      employmentStatus: 'self-employed',
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(selfEmployed.eligible).toBe(false);
    expect(selfEmployed.totalGrossSmpPence).toBe(0);
    expect(selfEmployed.ineligibleReason).toContain('Maternity Allowance');
  });

  it('enforces exact LEL boundaries (£129.00 vs £128.99), Phase 2 cap crossover, and partial week durations', () => {
    const exactLel = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 129_00,
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(exactLel.eligible).toBe(true);
    expect(exactLel.meetsEarningsThreshold).toBe(true);
    expect(exactLel.firstSixWeeksWeeklyPence).toBe(116_10);
    expect(exactLel.totalGrossSmpPence).toBe(4_527_90);

    const justBelowLel = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 128_99,
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(justBelowLel.eligible).toBe(false);
    expect(justBelowLel.meetsEarningsThreshold).toBe(false);
    expect(justBelowLel.totalGrossSmpPence).toBe(0);

    // Phase 2 crossover: 90% of £215.90 = £194.31 < £194.32; £216.00 -> £194.40 > £194.32
    const justBelowCap = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 215_90,
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(justBelowCap.used90PercentCapInPhase2).toBe(true);
    expect(justBelowCap.remainingWeeksWeeklyPence).toBe(194_31);

    const aboveCap = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 216_00,
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(aboveCap.used90PercentCapInPhase2).toBe(false);
    expect(aboveCap.remainingWeeksWeeklyPence).toBe(194_32);

    // 1 paid week and 6 paid weeks only (no Phase 2)
    const sixWeeksOnly = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 500_00,
      weeksOfMaternityLeave: 6,
      totalLeaveWeeks: 26,
      continuousService26WeeksByQualifyingWeek: true,
    });
    expect(sixWeeksOnly.firstSixWeeksCount).toBe(6);
    expect(sixWeeksOnly.remainingWeeksCount).toBe(0);
    expect(sixWeeksOnly.remainingWeeksTotalPence).toBe(0);
    expect(sixWeeksOnly.totalGrossSmpPence).toBe(2_700_00);
    expect(sixWeeksOnly.unpaidLeaveWeeks).toBe(20);

    // Zero earnings or missing 26-week service -> £0
    const noService = calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: 500_00,
      weeksOfMaternityLeave: 39,
      continuousService26WeeksByQualifyingWeek: false,
    });
    expect(noService.eligible).toBe(false);
    expect(noService.totalGrossSmpPence).toBe(0);
  });

  it('computes accurate GOV.UK Qualifying Week and 26-week service dates from a due date', () => {
    // Due date: Wednesday 2026-10-14 -> EWC Sun 2026-10-11 to Sat 2026-10-17
    const dates = calculateMaternityQualifyingDates('2026-10-14');
    expect(dates).not.toBeNull();
    expect(dates?.expectedWeekStartIso).toBe('2026-10-11');
    expect(dates?.expectedWeekEndIso).toBe('2026-10-17');
    expect(dates?.qualifyingWeekStartIso).toBe('2026-06-28');
    expect(dates?.qualifyingWeekEndIso).toBe('2026-07-04');
    expect(dates?.mustBeEmployedSinceIso).toBe('2026-01-10');
    expect(dates?.earliestSmpStartIso).toBe('2026-07-26');

    // Invalid calendar date returns null
    expect(calculateMaternityQualifyingDates('2026-02-31')).toBeNull();
  });

  it('strictly validates SMP Zod inputs and rejects invalid/malformed inputs', () => {
    expect(
      smpSchema.safeParse({
        averageWeeklyEarnings: 600,
        weeksOfMaternityLeave: 39,
        continuousService26Weeks: true,
      }).success,
    ).toBe(true);

    expect(
      smpSchema.safeParse({
        averageWeeklyEarnings: '',
        weeksOfMaternityLeave: 39,
        continuousService26Weeks: true,
      }).success,
    ).toBe(false);

    expect(
      smpSchema.safeParse({
        averageWeeklyEarnings: -10,
        weeksOfMaternityLeave: 39,
        continuousService26Weeks: true,
      }).success,
    ).toBe(false);

    expect(
      smpSchema.safeParse({
        averageWeeklyEarnings: 'abc',
        weeksOfMaternityLeave: 39,
        continuousService26Weeks: true,
      }).success,
    ).toBe(false);

    expect(
      smpSchema.safeParse({
        averageWeeklyEarnings: 500,
        weeksOfMaternityLeave: 40,
        continuousService26Weeks: true,
      }).success,
    ).toBe(false);

    expect(
      smpSchema.safeParse({
        averageWeeklyEarnings: 500,
        weeksOfMaternityLeave: 12.5,
        continuousService26Weeks: true,
      }).success,
    ).toBe(false);

    expect(
      smpSchema.safeParse({
        averageWeeklyEarnings: 500,
        weeksOfMaternityLeave: 30,
        totalLeaveWeeks: 20,
        continuousService26Weeks: true,
      }).success,
    ).toBe(false);

    expect(
      smpSchema.safeParse({
        averageWeeklyEarnings: 500,
        weeksOfMaternityLeave: 39,
        continuousService26Weeks: true,
        dueDate: '2026-02-31',
      }).success,
    ).toBe(false);
  });

  it('enforces exact SEO metadata, >=300 pre-calculator words, and strictly 2 supplied FAQ questions', () => {
    const spec = KEYWORD_MAP['maternity-pay'];
    expect(spec.seoTitle.length).toBeLessThanOrEqual(60);
    expect(spec.metaDescription.length).toBeGreaterThanOrEqual(140);
    expect(spec.metaDescription.length).toBeLessThanOrEqual(160);
    expect(spec.primaryKeyword).toBe('maternity pay calculator');
    expect(spec.secondaryKeywords).toEqual(['statutory maternity pay calculator']);
    expect(spec.supportingKeywords).toEqual([
      'calculator for maternity pay',
      'maternity pay calculator uk',
      'calculate maternity pay',
    ]);
    expect(spec.questionKeywords).toEqual([
      'how to calculate maternity pay',
      'how is maternity pay calculated',
    ]);

    const pageSource = fs.readFileSync(
      path.join(import.meta.dirname, '..', 'app', 'maternity-pay-calculator', 'page.tsx'),
      'utf8',
    );
    expect(pageSource).toContain('includeSchema={false}');
    expect(pageSource).toContain('£194.32');
    expect(pageSource).toContain('£129.00');
    expect(pageSource).toContain('90%');
    expect(pageSource).toContain('39');

    const header = pageSource.slice(pageSource.indexOf('<header'), pageSource.indexOf('</header>'));
    const headerText = header
      .replace(/<[^>]+>/g, ' ')
      .replace(/\{[^}]+\}/g, spec.h1)
      .replace(/\s+/g, ' ')
      .trim();
    expect(headerText.split(' ').length).toBeGreaterThanOrEqual(300);

    for (const kw of [
      spec.primaryKeyword,
      ...spec.secondaryKeywords,
      ...spec.supportingKeywords,
    ]) {
      expect(pageSource.toLowerCase()).toContain(kw.toLowerCase());
    }
    for (const qk of spec.questionKeywords) {
      expect(pageSource.toLowerCase()).toContain(qk.toLowerCase());
    }
  });
});
