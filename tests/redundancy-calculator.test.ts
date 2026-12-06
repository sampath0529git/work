import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getCalculatorContent } from '@/data/calculators/content';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateStatutoryRedundancy,
  deriveWeeklyPayPenceFromMode,
} from '@/lib/calculations/statutoryPay';
import { redundancySchema } from '@/lib/validation/calculators';

describe('Statutory Redundancy Pay Engine (2026/27 UK GB & NI Rules)', () => {
  it('calculates normal uncapped and capped GB scenarios accurately', () => {
    // Age 44, 8 yrs, £680/wk -> 3 yrs @ 1.5x (4.5) + 5 yrs @ 1.0x (5.0) = 9.5 * £680 = £6,460.00
    const res1 = calculateStatutoryRedundancy({
      ageAtDismissal: 44,
      completeYearsOfService: 8,
      grossWeeklyPayPence: 680_00,
      jurisdiction: 'gb',
    });
    expect(res1.eligible).toBe(true);
    expect(res1.years41Plus).toBe(3);
    expect(res1.years22To40).toBe(5);
    expect(res1.yearsUnder22).toBe(0);
    expect(res1.totalMultiplierWeeks).toBe(9.5);
    expect(res1.isWeeklyPayCapped).toBe(false);
    expect(res1.cappedWeeklyPayPence).toBe(680_00);
    expect(res1.statutoryRedundancyPayPence).toBe(6_460_00);
    expect(res1.statutoryNoticeWeeks).toBe(8);
    expect(res1.isWithinTaxFreeLimit).toBe(true);

    // Reference V1 Example: Age 45, 12 yrs, £800/wk (capped at £751)
    // 8 yrs (22-40) * 1 * £751 = £6,008 + 4 yrs (41+) * 1.5 * £751 = £4,506 => £10,514.00
    const res2 = calculateStatutoryRedundancy({
      ageAtDismissal: 45,
      completeYearsOfService: 12,
      grossWeeklyPayPence: 800_00,
      jurisdiction: 'gb',
    });
    expect(res2.years41Plus).toBe(4);
    expect(res2.years22To40).toBe(8);
    expect(res2.amount41PlusPence).toBe(4_506_00);
    expect(res2.amount22To40Pence).toBe(6_008_00);
    expect(res2.isWeeklyPayCapped).toBe(true);
    expect(res2.cappedWeeklyPayPence).toBe(751_00);
    expect(res2.statutoryRedundancyPayPence).toBe(10_514_00);
    expect(res2.statutoryNoticeWeeks).toBe(12); // capped at 12 weeks
  });

  it('enforces exact GB (£751 / £22,530) and Northern Ireland (£783 / £23,490) caps and thresholds', () => {
    const at750 = calculateStatutoryRedundancy({
      ageAtDismissal: 45,
      completeYearsOfService: 10,
      grossWeeklyPayPence: 750_00,
    });
    expect(at750.isWeeklyPayCapped).toBe(false);
    expect(at750.cappedWeeklyPayPence).toBe(750_00);

    const at751 = calculateStatutoryRedundancy({
      ageAtDismissal: 45,
      completeYearsOfService: 10,
      grossWeeklyPayPence: 751_00,
    });
    expect(at751.isWeeklyPayCapped).toBe(false);
    expect(at751.cappedWeeklyPayPence).toBe(751_00);

    const above751 = calculateStatutoryRedundancy({
      ageAtDismissal: 45,
      completeYearsOfService: 10,
      grossWeeklyPayPence: 752_00,
    });
    expect(above751.isWeeklyPayCapped).toBe(true);
    expect(above751.cappedWeeklyPayPence).toBe(751_00);

    const maxGb = calculateStatutoryRedundancy({
      ageAtDismissal: 61,
      completeYearsOfService: 25,
      grossWeeklyPayPence: 1_200_00,
      jurisdiction: 'gb',
    });
    expect(maxGb.isServiceCapped).toBe(true);
    expect(maxGb.cappedYearsOfService).toBe(20);
    expect(maxGb.totalMultiplierWeeks).toBe(30);
    expect(maxGb.statutoryRedundancyPayPence).toBe(22_530_00);

    const niCap = calculateStatutoryRedundancy({
      ageAtDismissal: 45,
      completeYearsOfService: 12,
      grossWeeklyPayPence: 850_00,
      jurisdiction: 'ni',
    });
    expect(niCap.cappedWeeklyPayPence).toBe(783_00);
    expect(niCap.statutoryRedundancyPayPence).toBe(10_962_00); // 14 wks * £783

    const maxNi = calculateStatutoryRedundancy({
      ageAtDismissal: 61,
      completeYearsOfService: 20,
      grossWeeklyPayPence: 1_000_00,
      jurisdiction: 'ni',
    });
    expect(maxNi.statutoryRedundancyPayPence).toBe(23_490_00);
  });

  it('handles exact age band boundaries (22, 41), <2 years eligibility, and £0 weekly pay', () => {
    // Under 22 throughout: Age 21, 3 yrs -> 3 * 0.5 = 1.5 weeks
    const under22 = calculateStatutoryRedundancy({
      ageAtDismissal: 21,
      completeYearsOfService: 3,
      grossWeeklyPayPence: 400_00,
    });
    expect(under22.yearsUnder22).toBe(3);
    expect(under22.totalMultiplierWeeks).toBe(1.5);
    expect(under22.statutoryRedundancyPayPence).toBe(600_00);

    // Straddling 22nd birthday: Age 23, 2 yrs (age during years: 22 -> 1.0x, 21 -> 0.5x) = 1.5 wks
    const straddle22 = calculateStatutoryRedundancy({
      ageAtDismissal: 23,
      completeYearsOfService: 2,
      grossWeeklyPayPence: 400_00,
    });
    expect(straddle22.years22To40).toBe(1);
    expect(straddle22.yearsUnder22).toBe(1);
    expect(straddle22.totalMultiplierWeeks).toBe(1.5);

    // Straddling 41st birthday: Age 42, 2 yrs (age during years: 41 -> 1.5x, 40 -> 1.0x) = 2.5 wks
    const straddle41 = calculateStatutoryRedundancy({
      ageAtDismissal: 42,
      completeYearsOfService: 2,
      grossWeeklyPayPence: 500_00,
    });
    expect(straddle41.years41Plus).toBe(1);
    expect(straddle41.years22To40).toBe(1);
    expect(straddle41.totalMultiplierWeeks).toBe(2.5);
    expect(straddle41.statutoryRedundancyPayPence).toBe(1_250_00);

    // Exactly 2 years service -> eligible; 1 year -> ineligible
    expect(
      calculateStatutoryRedundancy({
        ageAtDismissal: 30,
        completeYearsOfService: 2,
        grossWeeklyPayPence: 500_00,
      }).statutoryRedundancyPayPence,
    ).toBe(1_000_00);

    const zeroYears = calculateStatutoryRedundancy({
      ageAtDismissal: 30,
      completeYearsOfService: 0,
      grossWeeklyPayPence: 500_00,
    });
    expect(zeroYears.eligible).toBe(false);
    expect(zeroYears.statutoryRedundancyPayPence).toBe(0);

    const zeroPay = calculateStatutoryRedundancy({
      ageAtDismissal: 45,
      completeYearsOfService: 10,
      grossWeeklyPayPence: 0,
    });
    expect(zeroPay.eligible).toBe(true);
    expect(zeroPay.statutoryRedundancyPayPence).toBe(0);
  });

  it('converts 12-week total, monthly, and annual pay modes consistently and checks £30k tax-free limit', () => {
    expect(deriveWeeklyPayPenceFromMode(9_012_00, 'twelve-week-total')).toBe(751_00);
    expect(deriveWeeklyPayPenceFromMode(52_000_00, 'annual')).toBe(1_000_00);
    expect(deriveWeeklyPayPenceFromMode(2_600_00, 'monthly')).toBe(600_00); // 2600 * 12 / 52 = 600

    const enhancedPackage = calculateStatutoryRedundancy({
      ageAtDismissal: 50,
      completeYearsOfService: 15,
      grossWeeklyPayPence: 0,
      payInputMode: 'annual',
      payInputAmountPence: 52_000_00, // £1,000/wk -> capped at £751/wk
      contractualEnhancedPayPence: 40_000_00, // £40,000 enhanced
      noticePayPence: 6_000_00,
      holidayPayPence: 1_200_00,
    });
    expect(enhancedPackage.uncappedWeeklyPayPence).toBe(1_000_00);
    expect(enhancedPackage.cappedWeeklyPayPence).toBe(751_00);
    expect(enhancedPackage.taxFreeRedundancyPortionPence).toBe(30_000_00);
    expect(enhancedPackage.taxableExcessOver30kPence).toBe(10_000_00);
    expect(enhancedPackage.isWithinTaxFreeLimit).toBe(false);
  });
});

describe('Redundancy Validation Schema', () => {
  it('accepts valid payloads and strictly rejects empty, non-numeric, negative, fractional, or out-of-range inputs', () => {
    expect(
      redundancySchema.safeParse({
        ageAtDismissal: '45',
        completeYearsOfService: '12',
        grossWeeklyPay: '800',
        payInputMode: 'weekly',
        jurisdiction: 'gb',
        contractualEnhancedPay: '',
        noticePay: '0',
        holidayPay: '250',
      }).success,
    ).toBe(true);

    // Reject empty pay, non-numeric pay, negative pay, negative years, fractional age/years, age < 16 or > 90
    expect(
      redundancySchema.safeParse({
        ageAtDismissal: 45,
        completeYearsOfService: 10,
        grossWeeklyPay: '',
      }).success,
    ).toBe(false);

    expect(
      redundancySchema.safeParse({
        ageAtDismissal: 45,
        completeYearsOfService: 10,
        grossWeeklyPay: 'abc',
      }).success,
    ).toBe(false);

    expect(
      redundancySchema.safeParse({
        ageAtDismissal: 45,
        completeYearsOfService: 10,
        grossWeeklyPay: -50,
      }).success,
    ).toBe(false);

    expect(
      redundancySchema.safeParse({
        ageAtDismissal: 45,
        completeYearsOfService: -1,
        grossWeeklyPay: 500,
      }).success,
    ).toBe(false);

    expect(
      redundancySchema.safeParse({
        ageAtDismissal: 45.5,
        completeYearsOfService: 5,
        grossWeeklyPay: 500,
      }).success,
    ).toBe(false);

    expect(
      redundancySchema.safeParse({
        ageAtDismissal: 45,
        completeYearsOfService: 5.5,
        grossWeeklyPay: 500,
      }).success,
    ).toBe(false);

    expect(
      redundancySchema.safeParse({
        ageAtDismissal: 15,
        completeYearsOfService: 2,
        grossWeeklyPay: 500,
      }).success,
    ).toBe(false);

    expect(
      redundancySchema.safeParse({
        ageAtDismissal: 91,
        completeYearsOfService: 10,
        grossWeeklyPay: 500,
      }).success,
    ).toBe(false);
  });
});

describe('Redundancy Page On-Page SEO & Strict FAQ Compliance', () => {
  const pageSource = fs.readFileSync(
    path.join(import.meta.dirname, '..', 'app', 'redundancy-calculator', 'page.tsx'),
    'utf8',
  );

  it('meets SEO metadata, keyword placement, single H1, and >=300-word pre-calculator header standards', () => {
    const spec = KEYWORD_MAP['redundancy'];
    expect(spec.primaryKeyword).toBe('redundancy calculator');
    expect(spec.seoTitle.toLowerCase()).toContain('redundancy calculator');
    expect(spec.seoTitle.length).toBeGreaterThanOrEqual(50);
    expect(spec.seoTitle.length).toBeLessThanOrEqual(60);
    expect(spec.metaDescription.length).toBeGreaterThanOrEqual(150);
    expect(spec.metaDescription.length).toBeLessThanOrEqual(160);
    expect(spec.metaDescription.toLowerCase()).toContain('redundancy calculator');
    expect(spec.metaDescription.toLowerCase()).toContain('redundancy pay calculator');
    expect(spec.metaDescription).toContain('£751');
    expect(spec.metaDescription).toContain('£22,530');

    expect((pageSource.match(/<h1\b/g) ?? []).length).toBe(1);

    const headerStart = pageSource.indexOf('<header');
    const headerEnd = pageSource.indexOf('</header>');
    expect(headerStart).toBeGreaterThan(-1);
    expect(headerEnd).toBeGreaterThan(headerStart);
    const headerText = pageSource
      .slice(headerStart, headerEnd)
      .replace(/<[^>]+>/g, ' ')
      .replace(/\{spec\.h1\}/g, spec.h1)
      .replace(/\s+/g, ' ')
      .trim();

    const words = headerText.split(' ').filter(Boolean);
    expect(words.length).toBeGreaterThanOrEqual(300);

    const lowerHeader = headerText.toLowerCase();
    expect(lowerHeader).toContain('redundancy calculator');
    expect(lowerHeader).toContain('redundancy pay calculator');
    expect(lowerHeader).toContain('redundancy calculator uk');
    expect(lowerHeader).toContain('calculate redundancy pay');
    expect(lowerHeader).toContain('estimated redundancy payment');

    expect(pageSource).toContain('<JsonLd');
    expect(pageSource).toContain('<noscript>');
    expect(pageSource).toContain('<Suspense');
    expect(pageSource).toContain('includeSchema={false}');
  });

  it('renders strictly ONLY the 4 supplied question keywords in FAQ arrays', () => {
    const expectedQuestions = [
      'how much is a redundancy payment',
      'how much redundancy will i get',
      'how does redundancy pay work',
      'how is redundancy calculated',
    ];

    const content = getCalculatorContent('redundancy');
    expect(content?.faqs.length).toBe(4);
    const contentQuestions = (content?.faqs ?? []).map((f) =>
      f.question.replace(/[?]/g, '').trim().toLowerCase(),
    );
    expect(contentQuestions).toEqual(expectedQuestions);

    const faqArrayMatch = pageSource.match(
      /const REDUNDANCY_FAQS: FaqItem\[\] = \[([\s\S]*?)\];/,
    );
    expect(faqArrayMatch).not.toBeNull();
    const pageQuestions = [...(faqArrayMatch?.[1] ?? '').matchAll(/question:\s*'([^']+)'/g)].map(
      (m) => m[1].replace(/[?]/g, '').trim().toLowerCase(),
    );
    expect(pageQuestions).toEqual(expectedQuestions);
  });
});
