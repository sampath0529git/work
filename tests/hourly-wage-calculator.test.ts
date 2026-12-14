import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getCalculatorContent } from '@/data/calculators/content';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { hourlyWageSchema } from '@/lib/validation/calculators';
import {
  calcWageNetBreakdown,
  checkMinimumWage,
  hourlyToEarnings,
  salaryToHourly,
} from '@/lib/wage/calc';
import { MINIMUM_WAGE } from '@/lib/wage/config';

const REQUIRED_FOUR_QUESTIONS = [
  'How do you calculate hourly wage from annual salary?',
  'How to calculate annual salary to hourly wage?',
  'How to calculate hourly wage from yearly salary?',
  'How to calculate your hourly wage from salary?',
];

describe('Hourly Wage Calculator Engine & Edge Cases (2026/27)', () => {
  it('calculates normal hourly-to-earnings and salary-to-hourly conversions accurately', () => {
    const res15 = hourlyToEarnings({
      hourlyRate: 15,
      hoursPerWeek: 37.5,
      daysPerWeek: 5,
      weeksPerYear: 52,
    });
    expect(res15.paidHoursPerWeek).toBe(37.5);
    expect(res15.totalWeekly).toBe(562.5);
    expect(res15.totalFourWeekly).toBe(2250);
    expect(res15.totalAnnual).toBe(29_250);
    expect(res15.totalMonthly).toBe(2_437.5);
    expect(res15.totalDaily).toBe(112.5);
    expect(res15.totalDaily253).toBeCloseTo(29_250 / 253, 6);

    const sal30k375 = salaryToHourly({
      salary: 30_000,
      hoursPerWeek: 37.5,
      daysPerWeek: 5,
      weeksBasis: '52',
    });
    expect(sal30k375.annualPaidHours).toBe(1950);
    expect(sal30k375.hourlyRate).toBeCloseTo(15.384615, 5);
    expect(sal30k375.monthlyPay).toBe(2500);
    expect(sal30k375.dailyPay253).toBeCloseTo(30_000 / 253, 6);

    const sal30k40 = salaryToHourly({
      salary: 30_000,
      hoursPerWeek: 40,
      weeksBasis: '52',
    });
    expect(sal30k40.annualPaidHours).toBe(2080);
    expect(sal30k40.hourlyRate).toBeCloseTo(14.423077, 5);
  });

  it('maintains two-directional round-trip consistency', () => {
    const forward = hourlyToEarnings({
      hourlyRate: 21.65,
      hoursPerWeek: 38,
      daysPerWeek: 5,
      weeksPerYear: 52,
    });
    const reverse = salaryToHourly({
      salary: forward.totalAnnual,
      hoursPerWeek: 38,
      daysPerWeek: 5,
      weeksBasis: '52',
    });
    expect(reverse.hourlyRate).toBeCloseTo(21.65, 6);
    expect(reverse.weeklyPay).toBeCloseTo(forward.totalWeekly, 6);
  });

  it('handles zero pay, zero worked weeks, and high values safely', () => {
    const zeroHourly = hourlyToEarnings({ hourlyRate: 0, hoursPerWeek: 37.5 });
    expect(zeroHourly.totalAnnual).toBe(0);
    expect(zeroHourly.totalMonthly).toBe(0);
    expect(zeroHourly.totalWeekly).toBe(0);
    expect(zeroHourly.totalDaily).toBe(0);

    const zeroNet = calcWageNetBreakdown({
      grossAnnual: 0,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
    });
    expect(zeroNet.netAnnual).toBe(0);
    expect(zeroNet.netHourly).toBe(0);
    expect(zeroNet.incomeTax).toBe(0);
    expect(zeroNet.nationalInsurance).toBe(0);

    const zeroWeeks = hourlyToEarnings({
      hourlyRate: 20,
      hoursPerWeek: 37.5,
      weeksPerYear: 52,
      unpaidWeeks: 52,
    });
    expect(zeroWeeks.effectiveWeeksPerYear).toBe(0);
    expect(zeroWeeks.baseWeekly).toBe(0);
    expect(zeroWeeks.baseAnnual).toBe(0);
    expect(zeroWeeks.totalAnnual).toBe(0);

    const zeroSalary = salaryToHourly({ salary: 0, hoursPerWeek: 37.5 });
    expect(zeroSalary.hourlyRate).toBe(0);

    const highHourly = hourlyToEarnings({
      hourlyRate: 10_000,
      hoursPerWeek: 40,
      weeksPerYear: 52,
    });
    expect(highHourly.totalAnnual).toBe(20_800_000);
    expect(Number.isFinite(highHourly.totalMonthly)).toBe(true);

    const highSalary = salaryToHourly({ salary: 1_500_000, hoursPerWeek: 40 });
    expect(highSalary.hourlyRate).toBeCloseTo(721.153846, 5);
  });

  it('models overtime, unpaid breaks, rolled-up 12.07% holiday pay, and 52 vs 52.14 vs 46.4 weeks', () => {
    const breaksAndOt = hourlyToEarnings({
      hourlyRate: 12.71,
      hoursPerWeek: 40,
      daysPerWeek: 5,
      unpaidBreakMinutesPerDay: 30,
      overtimeHoursPerWeek: 5,
      overtimeMultiplier: 1.5,
      holidayPayMode: 'accrual-12-07',
    });
    expect(breaksAndOt.paidHoursPerWeek).toBe(37.5);
    expect(breaksAndOt.unpaidBreakHoursPerWeek).toBe(2.5);
    expect(breaksAndOt.effectiveHourlyRate).toBeCloseTo(12.71 * 1.1207, 6);
    expect(breaksAndOt.overtimeHourlyRate).toBeCloseTo(19.065, 6);
    expect(breaksAndOt.overtimeWeekly).toBeCloseTo(95.325, 4);

    const w52 = salaryToHourly({ salary: 30_000, hoursPerWeek: 37.5, weeksBasis: '52' });
    const w5214 = salaryToHourly({ salary: 30_000, hoursPerWeek: 37.5, weeksBasis: '52.14' });
    const w464 = salaryToHourly({
      salary: 30_000,
      hoursPerWeek: 37.5,
      weeksBasis: 'exclude-holiday',
    });
    expect(w5214.weeksDivisor).toBeCloseTo(365 / 7, 6);
    expect(w464.weeksDivisor).toBeCloseTo(46.4, 6);
    expect(w464.hourlyRate).toBeGreaterThan(w52.hourlyRate);
    expect(w52.hourlyRate).toBeGreaterThan(w5214.hourlyRate);
  });

  it('checks verified April 2026 UK National Minimum Wage floors across all 4 age bands', () => {
    expect(MINIMUM_WAGE.current.nlw21Plus).toBe(12.71);
    expect(MINIMUM_WAGE.current.age18to20).toBe(10.85);
    expect(MINIMUM_WAGE.current.under18).toBe(8.0);
    expect(MINIMUM_WAGE.current.apprentice).toBe(8.0);

    expect(checkMinimumWage(12.7, '21plus').status).toBe('below');
    expect(checkMinimumWage(12.71, '21plus').status).toBe('equal');
    expect(checkMinimumWage(12.72, '21plus').status).toBe('above');

    expect(checkMinimumWage(10.84, '18to20').isCompliant).toBe(false);
    expect(checkMinimumWage(10.85, '18to20').isCompliant).toBe(true);

    expect(checkMinimumWage(7.99, 'under18').isCompliant).toBe(false);
    expect(checkMinimumWage(8.0, 'under18').isCompliant).toBe(true);
    expect(checkMinimumWage(7.99, 'apprentice').isCompliant).toBe(false);
    expect(checkMinimumWage(8.0, 'apprentice').isCompliant).toBe(true);
  });

  it('applies 2026/27 UK tax, NI, Scottish bands, student loans, and salary-sacrifice NLW checks', () => {
    // At exact Personal Allowance / NI PT (£12,570)
    const at12570 = calcWageNetBreakdown({
      grossAnnual: 12_570,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
    });
    expect(at12570.incomeTax).toBe(0);
    expect(at12570.nationalInsurance).toBe(0);
    expect(at12570.netAnnual).toBe(12_570);

    // Higher-rate / UEL boundary (£50,270 vs £50,271)
    const at50270 = calcWageNetBreakdown({
      grossAnnual: 50_270,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
    });
    expect(at50270.incomeTax).toBe(7540);
    expect(at50270.nationalInsurance).toBe(3016);

    const at50271 = calcWageNetBreakdown({
      grossAnnual: 50_271,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
    });
    expect(at50271.incomeTax).toBe(7540.4);
    expect(at50271.nationalInsurance).toBe(3016.02);

    // £100k taper & £125,140 zero Personal Allowance
    const at125140 = calcWageNetBreakdown({
      grossAnnual: 125_140,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
    });
    expect(at125140.marginalRate).toBeCloseTo(0.47, 2);

    // Verified 2026/27 student loan thresholds
    expect(
      calcWageNetBreakdown({
        grossAnnual: 26_900,
        annualPaidHours: 1950,
        daysPerWeek: 5,
        weeksPerYear: 52,
        studentLoanPlan: 'plan1',
      }).studentLoan,
    ).toBe(0);
    expect(
      calcWageNetBreakdown({
        grossAnnual: 27_900,
        annualPaidHours: 1950,
        daysPerWeek: 5,
        weeksPerYear: 52,
        studentLoanPlan: 'plan1',
      }).studentLoan,
    ).toBe(90);
    expect(
      calcWageNetBreakdown({
        grossAnnual: 30_385,
        annualPaidHours: 1950,
        daysPerWeek: 5,
        weeksPerYear: 52,
        studentLoanPlan: 'plan2',
      }).studentLoan,
    ).toBe(90);
    expect(
      calcWageNetBreakdown({
        grossAnnual: 34_795,
        annualPaidHours: 1950,
        daysPerWeek: 5,
        weeksPerYear: 52,
        studentLoanPlan: 'plan4',
      }).studentLoan,
    ).toBe(90);
    expect(
      calcWageNetBreakdown({
        grossAnnual: 26_000,
        annualPaidHours: 1950,
        daysPerWeek: 5,
        weeksPerYear: 52,
        studentLoanPlan: 'plan5',
      }).studentLoan,
    ).toBe(90);
    expect(
      calcWageNetBreakdown({
        grossAnnual: 22_000,
        annualPaidHours: 1950,
        daysPerWeek: 5,
        weeksPerYear: 52,
        postgradLoan: true,
      }).studentLoan,
    ).toBe(60);

    // Scottish vs rUK & Employed vs Self-Employed Class 4 NI
    const scot = calcWageNetBreakdown({
      grossAnnual: 40_000,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
      region: 'scotland',
    });
    const rUk = calcWageNetBreakdown({
      grossAnnual: 40_000,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
      region: 'rUK',
    });
    expect(scot.incomeTax).not.toBe(rUk.incomeTax);

    const selfEmp = calcWageNetBreakdown({
      grossAnnual: 40_000,
      annualPaidHours: 1950,
      daysPerWeek: 5,
      weeksPerYear: 52,
      employmentStatus: 'self-employed',
    });
    expect(selfEmp.niLabel).toContain('Class 4 NI');
    expect(selfEmp.nationalInsurance).toBeCloseTo((40_000 - 12_570) * 0.06, 2);

    // Part-time 20h/wk salary sacrifice passes actual hoursPerWeek so £13.50/hr below £12.71 after sacrifice triggers NLW warning accurately
    const partTimeSalSac = calcWageNetBreakdown({
      grossAnnual: 14_040, // £13.50/hr * 20h * 52w
      annualPaidHours: 1040,
      daysPerWeek: 3,
      weeksPerYear: 52,
      pension: { type: 'salary-sacrifice', mode: 'percent', value: 10 },
    });
    expect(partTimeSalSac.warnings.some((w) => w.includes('National Living Wage'))).toBe(true);
  });
});

describe('Hourly Wage Input Validation Schema', () => {
  it('accepts valid normal, decimal, and boundary values', () => {
    expect(
      hourlyWageSchema.safeParse({
        hourlyRate: 12.71,
        hoursPerDay: 7.5,
        daysPerWeek: 5,
        weeksPerYear: 52,
      }).success,
    ).toBe(true);

    expect(
      hourlyWageSchema.safeParse({
        hourlyRate: 0,
        hoursPerDay: 0.5,
        daysPerWeek: 1,
        weeksPerYear: 52.14,
      }).success,
    ).toBe(true);

    expect(
      hourlyWageSchema.safeParse({
        hourlyRate: 10_000,
        hoursPerDay: 24,
        daysPerWeek: 7,
        weeksPerYear: 52.15,
      }).success,
    ).toBe(true);
  });

  it('rejects empty strings, non-numeric inputs, negatives, NaN, Infinity, and out-of-range values', () => {
    const base = { hourlyRate: 15, hoursPerDay: 7.5, daysPerWeek: 5, weeksPerYear: 52 };

    expect(hourlyWageSchema.safeParse({ ...base, hourlyRate: '' }).success).toBe(false);
    expect(hourlyWageSchema.safeParse({ ...base, hourlyRate: 'abc' }).success).toBe(false);
    expect(hourlyWageSchema.safeParse({ ...base, hourlyRate: Number.NaN }).success).toBe(false);
    expect(hourlyWageSchema.safeParse({ ...base, hourlyRate: Number.POSITIVE_INFINITY }).success).toBe(false);
    expect(hourlyWageSchema.safeParse({ ...base, hourlyRate: -1 }).success).toBe(false);
    expect(hourlyWageSchema.safeParse({ ...base, hourlyRate: 10_001 }).success).toBe(false);

    expect(hourlyWageSchema.safeParse({ ...base, hoursPerDay: 0.4 }).success).toBe(false);
    expect(hourlyWageSchema.safeParse({ ...base, hoursPerDay: 25 }).success).toBe(false);

    expect(hourlyWageSchema.safeParse({ ...base, daysPerWeek: 0 }).success).toBe(false);
    expect(hourlyWageSchema.safeParse({ ...base, daysPerWeek: 8 }).success).toBe(false);

    expect(hourlyWageSchema.safeParse({ ...base, weeksPerYear: 0.5 }).success).toBe(false);
    expect(hourlyWageSchema.safeParse({ ...base, weeksPerYear: 53 }).success).toBe(false);
  });
});

describe('Hourly Wage On-Page SEO & Strict 4-Question FAQ Compliance', () => {
  const pageSource = fs.readFileSync(
    path.join(process.cwd(), 'app/hourly-wage-calculator/page.tsx'),
    'utf8',
  );
  const spec = KEYWORD_MAP['hourly-wage'];
  const registryContent = getCalculatorContent('hourly-wage');

  it('meets SEO title, meta description, and H1 keyword & length standards', () => {
    expect(spec.seoTitle.length).toBeGreaterThanOrEqual(50);
    expect(spec.seoTitle.length).toBeLessThanOrEqual(60);
    expect(spec.seoTitle.toLowerCase()).toContain('hourly wage calculator');
    expect(spec.seoTitle).toContain('2026/27');

    expect(spec.metaDescription.length).toBeGreaterThanOrEqual(150);
    expect(spec.metaDescription.length).toBeLessThanOrEqual(160);
    expect(spec.metaDescription.toLowerCase()).toContain('hourly wage calculator');
    expect(spec.metaDescription.toLowerCase()).toContain('hourly wage calculator uk');
    expect(spec.metaDescription.toLowerCase()).toContain('hours and wage calculator');

    expect(pageSource).toContain(spec.seoTitle);
    expect(pageSource).toContain(spec.metaDescription);
    expect(pageSource).toContain(spec.h1);

    const h1Matches = pageSource.match(/<h1[\s>]/g) ?? [];
    expect(h1Matches).toHaveLength(1);
  });

  it('includes >= 300-word intro in <header> with natural supporting keywords and GOV.UK sources', () => {
    const headerMatch = pageSource.match(/<header[^>]*>([\s\S]*?)<\/header>/);
    expect(headerMatch).not.toBeNull();
    const headerText = (headerMatch?.[1] ?? '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const wordCount = headerText.split(/\s+/).filter(Boolean).length;
    expect(wordCount).toBeGreaterThanOrEqual(300);

    const lower = pageSource.toLowerCase();
    for (const kw of [
      'hourly wage calculator',
      'hours and wage calculator',
      'hourly wage calculator uk',
      'wage calculator hourly',
      'wage per hour',
    ]) {
      expect(lower).toContain(kw);
    }

    expect(pageSource).toContain('<JsonLd data={webAppSchema}');
    expect(pageSource).toContain('<JsonLd data={faqSchema}');
    expect(pageSource).toContain('<JsonLd data={breadcrumbSchema}');
    expect(pageSource).toContain('<noscript>');
    expect(pageSource).toContain('<Suspense');
    expect(pageSource).toContain('https://www.gov.uk/national-minimum-wage-rates');
    expect(pageSource).toContain('https://www.gov.uk/income-tax-rates');
    expect(pageSource).toContain('https://www.gov.uk/repaying-your-student-loan/what-you-pay');
    expect(pageSource).toContain('Not tax advice:');
  });

  it('restricts FAQ items strictly to the 4 supplied question keywords in both page.tsx and contentSalaryTax.ts', () => {
    const faqBlockMatch = pageSource.match(
      /const HOURLY_WAGE_FAQS:[\s\S]*?=\s*\[([\s\S]*?)\];/,
    );
    expect(faqBlockMatch).not.toBeNull();
    const questionMatches = Array.from(
      (faqBlockMatch?.[1] ?? '').matchAll(/question:\s*'([^']+)'/g),
    ).map((m) => m[1]);

    expect(questionMatches).toEqual(REQUIRED_FOUR_QUESTIONS);
    expect(registryContent).toBeDefined();
    expect(registryContent?.faqs.map((f) => f.question)).toEqual(REQUIRED_FOUR_QUESTIONS);
  });
});
