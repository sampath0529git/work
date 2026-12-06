import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { calculateStatutorySickPay } from '@/lib/calculations/statutoryPay';
import { getTaxYearConfig } from '@/lib/tax/registry';
import { sspSchema } from '@/lib/validation/calculators';

describe('Statutory Sick Pay (SSP) 2026/27 Engine, Validation & SEO', () => {
  it('applies post-6 April 2026 Day-1 rules, £123.25 flat cap, and 80% AWE rule accurately', () => {
    const config = getTaxYearConfig('2026-27');
    expect(config.statutoryPayments.sspWeeklyRatePence).toBe(123_25);
    expect(config.statutoryPayments.sspEarningsPercentCap).toBe(0.8);
    expect(config.statutoryPayments.sspLowerEarningsLimitWeeklyPence).toBeNull();
    expect(config.statutoryPayments.sspWaitingDays).toBe(0);
    expect(config.statutoryPayments.sspMaxWeeks).toBe(28);

    // Standard full-time £450/wk -> £123.25/wk (£24.65/day)
    const standard = calculateStatutorySickPay({
      averageWeeklyEarningsPence: 450_00,
      qualifyingDaysPerWeek: 5,
      sickDaysInPeriod: 5,
    });
    expect(standard.eligible).toBe(true);
    expect(standard.waitingDaysApplied).toBe(0);
    expect(standard.used80PercentRule).toBe(false);
    expect(standard.weeklySspPence).toBe(123_25);
    expect(standard.dailySspPence).toBe(24_65);
    expect(standard.totalSspPayablePence).toBe(123_25);
    expect(standard.max28WeekTotalPence).toBe(3451_00);
    expect(standard.employerCanReclaimSsp).toBe(false);

    // Lower earner £100/wk -> 80% = £80.00/wk (£16.00/day), no LEL floor
    const lowEarner = calculateStatutorySickPay({
      averageWeeklyEarningsPence: 100_00,
      qualifyingDaysPerWeek: 5,
      sickDaysInPeriod: 5,
    });
    expect(lowEarner.eligible).toBe(true);
    expect(lowEarner.used80PercentRule).toBe(true);
    expect(lowEarner.weeklySspPence).toBe(80_00);
    expect(lowEarner.dailySspPence).toBe(16_00);
    expect(lowEarner.totalSspPayablePence).toBe(80_00);

    // 3-day part-time worker at £185/wk -> 80% = £148 > £123.25 -> £123.25/3 = £41.08/day
    const partTime3 = calculateStatutorySickPay({
      averageWeeklyEarningsPence: 185_00,
      qualifyingDaysPerWeek: 3,
      sickDaysInPeriod: 3,
    });
    expect(partTime3.weeklySspPence).toBe(123_25);
    expect(partTime3.dailySspPence).toBe(41_08);
    expect(partTime3.totalSspPayablePence).toBe(123_25);
  });

  it('supports 8-week gross total, annual salary mode, linked 28-week caps, and contractual comparison', () => {
    const eightWeek = calculateStatutorySickPay({
      averageWeeklyEarningsPence: 2_400_00, // £2,400 / 8 = £300/wk
      earningsInputMode: 'eight-week-total',
      qualifyingDaysPerWeek: 5,
      sickDaysInPeriod: 10,
    });
    expect(eightWeek.effectiveAwePence).toBe(300_00);
    expect(eightWeek.weeklySspPence).toBe(123_25);
    expect(eightWeek.totalSspPayablePence).toBe(246_50);

    const annualMode = calculateStatutorySickPay({
      averageWeeklyEarningsPence: 6_500_00, // £6,500 / 52 = £125/wk -> 80% = £100/wk
      earningsInputMode: 'annual-salary',
      qualifyingDaysPerWeek: 5,
      sickDaysInPeriod: 5,
    });
    expect(annualMode.effectiveAwePence).toBe(125_00);
    expect(annualMode.weeklySspPence).toBe(100_00);
    expect(annualMode.used80PercentRule).toBe(true);

    // Linked spell: 26 weeks already paid -> max 2 weeks (10 days) remaining out of 20 requested
    const linkedCap = calculateStatutorySickPay({
      averageWeeklyEarningsPence: 450_00,
      qualifyingDaysPerWeek: 5,
      sickDaysInPeriod: 20,
      isLinkedPeriod: true,
      priorLinkedSspWeeksUsed: 26,
      contractualDailySickPayPence: 100_00,
    });
    expect(linkedCap.cappedAt28Weeks).toBe(true);
    expect(linkedCap.payableDays).toBe(10);
    expect(linkedCap.unpaidExcessDays).toBe(10);
    expect(linkedCap.totalSspPayablePence).toBe(246_50);
    expect(linkedCap.remainingLinkedWeeksAfterSpell).toBe(0);
    expect(linkedCap.contractualTotalPence).toBe(2_000_00);
    expect(linkedCap.contractualTopUpOverSspPence).toBe(1_753_50);
  });

  it('handles self-employed workers, exhausted 28-week linked spells, and zero inputs cleanly', () => {
    const selfEmployed = calculateStatutorySickPay({
      averageWeeklyEarningsPence: 600_00,
      qualifyingDaysPerWeek: 5,
      sickDaysInPeriod: 5,
      employmentStatus: 'self-employed',
    });
    expect(selfEmployed.eligible).toBe(false);
    expect(selfEmployed.totalSspPayablePence).toBe(0);

    const exhausted = calculateStatutorySickPay({
      averageWeeklyEarningsPence: 450_00,
      qualifyingDaysPerWeek: 5,
      sickDaysInPeriod: 5,
      isLinkedPeriod: true,
      priorLinkedSspWeeksUsed: 28,
    });
    expect(exhausted.eligible).toBe(false);
    expect(exhausted.cappedAt28Weeks).toBe(true);
    expect(exhausted.totalSspPayablePence).toBe(0);

    const zeroEarnings = calculateStatutorySickPay({
      averageWeeklyEarningsPence: 0,
      qualifyingDaysPerWeek: 5,
      sickDaysInPeriod: 5,
    });
    expect(zeroEarnings.eligible).toBe(false);
    expect(zeroEarnings.totalSspPayablePence).toBe(0);

    const zeroSickDays = calculateStatutorySickPay({
      averageWeeklyEarningsPence: 450_00,
      qualifyingDaysPerWeek: 5,
      sickDaysInPeriod: 0,
    });
    expect(zeroSickDays.eligible).toBe(false);
    expect(zeroSickDays.totalSspPayablePence).toBe(0);
  });

  it('strictly validates SSP Zod inputs', () => {
    expect(
      sspSchema.safeParse({
        averageWeeklyEarnings: 400,
        qualifyingDaysPerWeek: 5,
        sickDaysInPeriod: 5,
      }).success,
    ).toBe(true);

    expect(
      sspSchema.safeParse({
        averageWeeklyEarnings: '',
        qualifyingDaysPerWeek: 5,
        sickDaysInPeriod: 5,
      }).success,
    ).toBe(false);

    expect(
      sspSchema.safeParse({
        averageWeeklyEarnings: -50,
        qualifyingDaysPerWeek: 5,
        sickDaysInPeriod: 5,
      }).success,
    ).toBe(false);

    expect(
      sspSchema.safeParse({
        averageWeeklyEarnings: 'abc',
        qualifyingDaysPerWeek: 5,
        sickDaysInPeriod: 5,
      }).success,
    ).toBe(false);

    expect(
      sspSchema.safeParse({
        averageWeeklyEarnings: 400,
        qualifyingDaysPerWeek: 8,
        sickDaysInPeriod: 5,
      }).success,
    ).toBe(false);

    expect(
      sspSchema.safeParse({
        averageWeeklyEarnings: 400,
        qualifyingDaysPerWeek: 5,
        sickDaysInPeriod: 400,
      }).success,
    ).toBe(false);

    expect(
      sspSchema.safeParse({
        averageWeeklyEarnings: 400,
        qualifyingDaysPerWeek: 5,
        sickDaysInPeriod: 5,
        priorLinkedSspWeeksUsed: 30,
      }).success,
    ).toBe(false);
  });

  it('enforces exact SEO metadata, >=300 pre-calculator words, and strictly 2 supplied FAQ questions', () => {
    const spec = KEYWORD_MAP['statutory-sick-pay'];
    expect(spec.seoTitle.length).toBeLessThanOrEqual(60);
    expect(spec.metaDescription.length).toBeLessThanOrEqual(160);
    expect(spec.primaryKeyword).toBe('sick pay calculator');
    expect(spec.secondaryKeywords).toEqual(['statutory sick pay calculator']);
    expect(spec.supportingKeywords).toEqual([
      'calculating statutory sick pay',
      'calculate statutory sick pay',
      'sick pay calculator uk',
    ]);
    expect(spec.questionKeywords).toEqual([
      'how is statutory sick pay calculated',
      'how to calculate statutory sick pay',
    ]);

    const pageSource = fs.readFileSync(
      path.join(import.meta.dirname, '..', 'app', 'statutory-sick-pay-calculator', 'page.tsx'),
      'utf8',
    );
    expect(pageSource).toContain('includeSchema={false}');
    expect(pageSource).toContain('£123.25');
    expect(pageSource).toContain('80%');
    expect(pageSource).toContain('28 weeks');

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
