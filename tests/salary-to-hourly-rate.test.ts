import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getCalculatorContent } from '@/data/calculators/content';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateRatePerHourToSalary,
  calculateSalaryToHourly,
} from '@/lib/calculations/hourly';
import {
  ratePerHourToSalarySchema,
  salaryToHourlySchema,
} from '@/lib/validation/calculators';

const REQUIRED_THREE_QUESTIONS = [
  'How to calculate hourly rate from an annual salary?',
  'How to calculate hourly rate from salary?',
  'How do you calculate a salary to an hourly rate?',
];

describe('Salary to Hourly Rate Engine & Two-Way Conversion (2026/27)', () => {
  it('handles £0 annual salary, £0 hourly rate, and 0 weekly hours cleanly without NaN or Infinity', () => {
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

    const zeroHours = calculateSalaryToHourly({
      annualSalaryPence: 35_000_00,
      hoursPerWeek: 0,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(zeroHours.hourlyRatePence).toBe(0);
    expect(zeroHours.hourlyNetPence).toBe(0);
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

    // £30,000 on 37.5h / 52w = £15.38/hr
    const sal30k = calculateSalaryToHourly({
      annualSalaryPence: 30_000_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(sal30k.hourlyRatePence).toBe(15_38);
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

  it('handles part-time hours (< 16h), term-time weeks, and high £999,999 salary cleanly', () => {
    const partTime = calculateSalaryToHourly({
      annualSalaryPence: 14_040_00,
      hoursPerWeek: 15,
      daysPerWeek: 3,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(partTime.hourlyRatePence).toBe(18_00);
    expect(partTime.belowStatutoryMinimumForAge).toBe(false);

    const termTime = calculateSalaryToHourly({
      annualSalaryPence: 28_500_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 13, // 39 worked weeks
    });
    expect(termTime.effectiveWorkedWeeks).toBe(39);
    expect(termTime.hourlyRatePence).toBe(19_49);

    const high = calculateSalaryToHourly({
      annualSalaryPence: 999_999_00,
      hoursPerWeek: 40,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(high.hourlyRatePence).toBe(480_77);
    expect(Number.isFinite(high.hourlyNetPence)).toBe(true);
    expect(high.annualNetPence).toBeGreaterThan(500_000_00);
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

    // £12,571 crosses PA/PT threshold
    const aboveThreshold = calculateSalaryToHourly({
      annualSalaryPence: 12_571_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(aboveThreshold.incomeTaxAnnualPence).toBe(20);
    expect(aboveThreshold.niAnnualPence).toBe(8);

    // Higher rate / UEL boundary (£50,270 vs £50,271)
    const uel = calculateSalaryToHourly({
      annualSalaryPence: 50_270_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(uel.incomeTaxAnnualPence).toBe(7_540_00);
    expect(uel.niAnnualPence).toBe(3_016_00);

    const aboveUel = calculateSalaryToHourly({
      annualSalaryPence: 50_271_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(aboveUel.incomeTaxAnnualPence).toBe(7_540_40);
    expect(aboveUel.niAnnualPence).toBe(3_016_02);

    // £100k taper & £125,140 zero PA
    const noPa = calculateSalaryToHourly({
      annualSalaryPence: 125_140_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    });
    expect(noPa.marginalRate).toBe(0.4);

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

  it('computes verified 2026/27 student loan thresholds across Plans 1, 2, 4, 5 and Postgraduate', () => {
    const base = {
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
    };

    expect(
      calculateSalaryToHourly({ ...base, annualSalaryPence: 26_900_00, undergradPlan: 'plan1' })
        .studentLoanAnnualPence,
    ).toBe(0);
    expect(
      calculateSalaryToHourly({ ...base, annualSalaryPence: 27_900_00, undergradPlan: 'plan1' })
        .studentLoanAnnualPence,
    ).toBe(90_00);

    expect(
      calculateSalaryToHourly({ ...base, annualSalaryPence: 29_385_00, undergradPlan: 'plan2' })
        .studentLoanAnnualPence,
    ).toBe(0);
    expect(
      calculateSalaryToHourly({ ...base, annualSalaryPence: 30_385_00, undergradPlan: 'plan2' })
        .studentLoanAnnualPence,
    ).toBe(90_00);

    expect(
      calculateSalaryToHourly({ ...base, annualSalaryPence: 33_795_00, undergradPlan: 'plan4' })
        .studentLoanAnnualPence,
    ).toBe(0);
    expect(
      calculateSalaryToHourly({ ...base, annualSalaryPence: 34_795_00, undergradPlan: 'plan4' })
        .studentLoanAnnualPence,
    ).toBe(90_00);

    expect(
      calculateSalaryToHourly({ ...base, annualSalaryPence: 25_000_00, undergradPlan: 'plan5' })
        .studentLoanAnnualPence,
    ).toBe(0);
    expect(
      calculateSalaryToHourly({ ...base, annualSalaryPence: 26_000_00, undergradPlan: 'plan5' })
        .studentLoanAnnualPence,
    ).toBe(90_00);

    expect(
      calculateSalaryToHourly({
        ...base,
        annualSalaryPence: 22_000_00,
        undergradPlan: 'none',
        hasPostgradLoan: true,
      }).studentLoanAnnualPence,
    ).toBe(60_00);
  });

  it('computes pension salary sacrifice savings, hours-aware NMW warnings, and self-employed Class 4 NI', () => {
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

    // Part-time 20h/wk £13.20/hr with 10% sacrifice drops below £12.71/hr -> triggers NMW warning
    const partTimeSacrificeBreach = calculateRatePerHourToSalary({
      hourlyRatePence: 13_20,
      hoursPerWeek: 20,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
      pensionMethod: 'salary-sacrifice',
      employeePensionPercent: 10,
      ageBand: '21plus',
    });
    expect(partTimeSacrificeBreach.warnings.some((w) => w.includes('Salary sacrifice reduces'))).toBe(
      true,
    );

    // Part-time 20h/wk £20.00/hr (£20,800/yr) with 5% sacrifice stays at £19.00/hr -> NO false full-time NLW warning
    const partTimeSacrificeSafe = calculateRatePerHourToSalary({
      hourlyRatePence: 20_00,
      hoursPerWeek: 20,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
      pensionMethod: 'salary-sacrifice',
      employeePensionPercent: 5,
      ageBand: '21plus',
    });
    expect(partTimeSacrificeSafe.warnings.length).toBe(0);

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

    const apprentice = calculateRatePerHourToSalary({
      hourlyRatePence: 8_00,
      hoursPerWeek: 30,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
      ageBand: 'apprentice',
    });
    expect(apprentice.belowStatutoryMinimumForAge).toBe(false);
    expect(apprentice.statutoryMinimumRatePence).toBe(8_00);

    const badCode = calculateSalaryToHourly({
      annualSalaryPence: 35_000_00,
      hoursPerWeek: 37.5,
      paidWeeksPerYear: 52,
      unpaidHolidayWeeks: 0,
      taxCode: 'INVALID99',
    });
    expect(badCode.warnings.length).toBeGreaterThan(0);
  });

  it('validates invalid, empty, NaN, Infinity, tax code, and boundary inputs cleanly via Zod schemas', () => {
    expect(
      salaryToHourlySchema.safeParse({
        annualSalary: 0,
        hoursPerWeek: 0.5,
        daysPerWeek: 1,
        paidWeeksPerYear: 52,
        unpaidHolidayWeeks: 0,
      }).success,
    ).toBe(true);

    expect(
      salaryToHourlySchema.safeParse({
        annualSalary: '',
        hoursPerWeek: 37.5,
      }).success,
    ).toBe(false);

    expect(
      salaryToHourlySchema.safeParse({
        annualSalary: 'abc',
        hoursPerWeek: 37.5,
      }).success,
    ).toBe(false);

    expect(
      salaryToHourlySchema.safeParse({
        annualSalary: Number.NaN,
        hoursPerWeek: 37.5,
      }).success,
    ).toBe(false);

    expect(
      salaryToHourlySchema.safeParse({
        annualSalary: Number.POSITIVE_INFINITY,
        hoursPerWeek: 37.5,
      }).success,
    ).toBe(false);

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
      salaryToHourlySchema.safeParse({
        annualSalary: 35000,
        hoursPerWeek: 169,
      }).success,
    ).toBe(false);

    expect(
      salaryToHourlySchema.safeParse({
        annualSalary: 35000,
        hoursPerWeek: 37.5,
        paidWeeksPerYear: 10,
        unpaidHolidayWeeks: 10,
      }).success,
    ).toBe(false);

    expect(
      salaryToHourlySchema.safeParse({
        annualSalary: 35000,
        hoursPerWeek: 37.5,
        employmentStatus: 'employed',
        taxCode: 'INVALID99',
      }).success,
    ).toBe(false);

    expect(
      salaryToHourlySchema.safeParse({
        annualSalary: 35000,
        hoursPerWeek: 37.5,
        employmentStatus: 'self-employed',
        taxCode: 'INVALID99',
      }).success,
    ).toBe(true);

    expect(
      ratePerHourToSalarySchema.safeParse({
        hourlyRate: '',
        hoursPerWeek: 37.5,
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

describe('Salary to Hourly Rate On-Page SEO & Strict 3-Question FAQ Compliance', () => {
  const spec = KEYWORD_MAP['salary-to-hourly-rate'];
  const content = getCalculatorContent('salary-to-hourly-rate');
  const pageSource = fs.readFileSync(
    path.join(process.cwd(), 'app/salary-to-hourly-rate-calculator/page.tsx'),
    'utf8',
  );

  it('meets SEO title, meta description, and H1 standards', () => {
    expect(spec.seoTitle.length).toBeGreaterThanOrEqual(50);
    expect(spec.seoTitle.length).toBeLessThanOrEqual(60);
    expect(spec.seoTitle.toLowerCase()).toContain('salary to hourly rate calculator uk');
    expect(spec.seoTitle).toContain('2026/27');

    expect(spec.metaDescription.length).toBeGreaterThanOrEqual(150);
    expect(spec.metaDescription.length).toBeLessThanOrEqual(160);
    expect(spec.metaDescription.toLowerCase()).toContain('salary to hourly rate calculator uk');
    expect(spec.metaDescription.toLowerCase()).toContain('rate per hour to salary calculator');

    expect(spec.h1.toLowerCase()).toContain('salary to hourly rate calculator uk');
    expect(spec.h1).toContain('2026/27');
  });

  it('has >= 300-word intro above the calculator, main keyword in first 100 words, H2/H3 structure, GOV.UK links and Not tax advice disclosure', () => {
    expect(content).toBeDefined();
    if (!content) return;

    const fullIntro = [content.intro, ...(content.introExtended ?? [])].join(' ');
    const wordCount = fullIntro.trim().split(/\s+/).filter(Boolean).length;
    expect(wordCount).toBeGreaterThanOrEqual(300);

    const first100Words = fullIntro.trim().split(/\s+/).slice(0, 100).join(' ').toLowerCase();
    expect(first100Words).toContain('salary to hourly rate calculator uk');
    expect(fullIntro.toLowerCase()).toContain('rate per hour to salary calculator');

    expect(content.extraSections.some((s) => (s.subSections?.length ?? 0) > 0)).toBe(true);
    expect(
      content.officialSources.some((s) =>
        s.url.includes('calculating-the-minimum-wage'),
      ),
    ).toBe(true);
    expect(pageSource).toContain('Not tax advice:');
  });

  it('restricts FAQ items strictly to the 3 supplied question keywords', () => {
    expect(content).toBeDefined();
    if (!content) return;
    expect(content.faqs.map((f) => f.question)).toEqual(REQUIRED_THREE_QUESTIONS);
  });
});
