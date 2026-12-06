import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getCalculatorContent } from '@/data/calculators/content';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calcIncomeTax,
  calcNI,
  calcPension,
  calcStudentLoan,
  calcTakeHome,
  getTaxCodeValidationError,
} from '@/lib/tax/calc';
import { takeHomePaySchema } from '@/lib/validation/calculators';

describe('Take Home Pay Calculator Engine (2026/27 UK & Scotland Rules)', () => {
  it('calculates normal £30,000, £35,000 and £50,000 rUK salaries accurately', () => {
    const res30k = calcTakeHome({
      grossPay: 30_000,
      payPeriod: 'annual',
      region: 'rUK',
      taxCode: '1257L',
    });
    expect(res30k.personalAllowance).toBe(12_570);
    expect(res30k.taxableIncome).toBe(17_430);
    expect(res30k.incomeTax).toBe(3_486); // 17,430 * 20%
    expect(res30k.nationalInsurance).toBe(1_394.4); // 17,430 * 8%
    expect(res30k.takeHomePay).toBe(25_119.6);
    expect(res30k.periods.takeHome.monthly).toBeCloseTo(25_119.6 / 12, 6);
    expect(res30k.periods.takeHome.fourWeekly).toBeCloseTo(25_119.6 / 13, 6);
    expect(res30k.periods.takeHome.weekly).toBeCloseTo(25_119.6 / 52, 6);

    const res35k = calcTakeHome({ grossPay: 35_000, region: 'rUK' });
    expect(res35k.incomeTax).toBe(4_486); // (35,000 - 12,570) * 20%
    expect(res35k.nationalInsurance).toBe(1_794.4); // (35,000 - 12,570) * 8%
    expect(res35k.takeHomePay).toBe(28_719.6);

    const res50k = calcTakeHome({ grossPay: 50_000, region: 'rUK' });
    expect(res50k.incomeTax).toBe(7_486); // (50,000 - 12,570) * 20%
    expect(res50k.nationalInsurance).toBe(2_994.4); // (50,000 - 12,570) * 8%
    expect(res50k.takeHomePay).toBe(39_519.6);
  });

  it('handles £0 zero salary and high £999,999 salary cleanly', () => {
    const zero = calcTakeHome({ grossPay: 0, region: 'rUK' });
    expect(zero.takeHomePay).toBe(0);
    expect(zero.incomeTax).toBe(0);
    expect(zero.nationalInsurance).toBe(0);
    expect(zero.totalStudentLoan).toBe(0);
    expect(zero.warnings).toEqual([]);

    const high = calcTakeHome({ grossPay: 999_999, region: 'rUK' });
    expect(high.personalAllowance).toBe(0);
    expect(high.taxableIncome).toBe(999_999);
    expect(high.takeHomePay).toBeGreaterThan(500_000);
    expect(Number.isFinite(high.takeHomePay)).toBe(true);
  });

  it('enforces exact 2026/27 Personal Allowance, Higher-rate, NI UEL and £100k taper boundaries', () => {
    // £12,570 vs £12,571
    const at12570 = calcTakeHome({ grossPay: 12_570, region: 'rUK' });
    expect(at12570.incomeTax).toBe(0);
    expect(at12570.nationalInsurance).toBe(0);
    expect(at12570.takeHomePay).toBe(12_570);

    const at12571 = calcTakeHome({ grossPay: 12_571, region: 'rUK' });
    expect(at12571.incomeTax).toBe(0.2);
    expect(at12571.nationalInsurance).toBe(0.08);

    // £50,270 vs £50,271 (Higher rate 40% & NI 2% upper band)
    const at50270 = calcTakeHome({ grossPay: 50_270, region: 'rUK' });
    expect(at50270.incomeTax).toBe(7_540); // 37,700 * 20%
    expect(at50270.nationalInsurance).toBe(3_016); // 37,700 * 8%
    expect(at50270.niDetails.upperBandEarnings).toBe(0);

    const at50271 = calcTakeHome({ grossPay: 50_271, region: 'rUK' });
    expect(at50271.incomeTax).toBe(7_540.4); // + 1 * 40%
    expect(at50271.nationalInsurance).toBe(3_016.02); // + 1 * 2%

    // £100,000 taper boundary -> £125,140 zero allowance
    const at100k = calcTakeHome({ grossPay: 100_000, region: 'rUK' });
    expect(at100k.personalAllowance).toBe(12_570);
    expect(at100k.inPersonalAllowanceTaperZone).toBe(false);

    const at100002 = calcTakeHome({ grossPay: 100_002, region: 'rUK' });
    expect(at100002.personalAllowance).toBe(12_569);
    expect(at100002.inPersonalAllowanceTaperZone).toBe(true);
    expect(at100002.marginalIncomeTaxRate).toBeCloseTo(0.6, 2);
    expect(at100002.marginalRate).toBeCloseTo(0.62, 2);

    const at125139 = calcTakeHome({ grossPay: 125_139, region: 'rUK' });
    expect(at125139.personalAllowance).toBe(0.5);
    expect(at125139.inPersonalAllowanceTaperZone).toBe(true);

    const at125140 = calcTakeHome({ grossPay: 125_140, region: 'rUK' });
    expect(at125140.personalAllowance).toBe(0);
    expect(at125140.inPersonalAllowanceTaperZone).toBe(false);
    expect(at125140.marginalIncomeTaxRate).toBeCloseTo(0.45, 2);
  });

  it('uses verified 2026/27 Student Loan thresholds across Plan 1, 2, 4, 5 and Postgraduate', () => {
    expect(calcStudentLoan(26_900, 'plan1', false).planRepayment).toBe(0);
    expect(calcStudentLoan(27_900, 'plan1', false).planRepayment).toBe(90); // 1,000 * 9%

    expect(calcStudentLoan(29_385, 'plan2', false).planRepayment).toBe(0);
    expect(calcStudentLoan(30_385, 'plan2', false).planRepayment).toBe(90); // 1,000 * 9%

    expect(calcStudentLoan(33_795, 'plan4', false).planRepayment).toBe(0);
    expect(calcStudentLoan(34_795, 'plan4', false).planRepayment).toBe(90); // 1,000 * 9%

    expect(calcStudentLoan(25_000, 'plan5', false).planRepayment).toBe(0);
    expect(calcStudentLoan(26_000, 'plan5', false).planRepayment).toBe(90); // 1,000 * 9%

    expect(calcStudentLoan(21_000, 'none', true).postgradRepayment).toBe(0);
    expect(calcStudentLoan(22_000, 'none', true).postgradRepayment).toBe(60); // 1,000 * 6%

    // Concurrent Plan 2 + Postgraduate at £40,000
    const concurrent = calcStudentLoan(40_000, 'plan2', true);
    expect(concurrent.planRepayment).toBe(955.35); // (40,000 - 29,385) * 9%
    expect(concurrent.postgradRepayment).toBe(1_140); // (40,000 - 21,000) * 6%
    expect(concurrent.totalRepayment).toBe(2_095.35);
  });

  it('models Scottish 6-band Income Tax (19%–48%) separately from rUK', () => {
    const scot50k = calcTakeHome({ grossPay: 50_000, region: 'scotland', taxCode: 'S1257L' });
    const ruk50k = calcTakeHome({ grossPay: 50_000, region: 'rUK', taxCode: '1257L' });
    expect(scot50k.incomeTaxBands).toHaveLength(6);
    expect(scot50k.incomeTaxBands.map((b) => b.rate)).toEqual([0.19, 0.2, 0.21, 0.42, 0.45, 0.48]);
    expect(scot50k.incomeTax).toBeGreaterThan(ruk50k.incomeTax);
    expect(scot50k.nationalInsurance).toBe(ruk50k.nationalInsurance);
  });

  it('models Salary Sacrifice, Net Pay, Relief at Source, NLW check and £60k Annual Allowance', () => {
    // Auto-enrolment 5% employee + 3% employer
    const salSac = calcTakeHome({
      grossPay: 40_000,
      pension: { type: 'salary-sacrifice', mode: 'percent', value: 5, employerPercent: 3 },
    });
    const netPay = calcTakeHome({
      grossPay: 40_000,
      pension: { type: 'net-pay', mode: 'percent', value: 5, employerPercent: 3 },
    });
    const ras = calcTakeHome({
      grossPay: 40_000,
      pension: { type: 'relief-at-source', mode: 'percent', value: 5, employerPercent: 3 },
    });

    // Employer contribution (3% of 40,000 = £1,200) boosts pot without lowering take-home
    expect(salSac.pension.employerContribution).toBe(1_200);
    expect(salSac.pension.totalPotContribution).toBe(3_200);
    expect(salSac.incomeTax).toBe(netPay.incomeTax);
    expect(salSac.nationalInsurance).toBeLessThan(netPay.nationalInsurance);
    expect(salSac.takeHomePay).toBeGreaterThan(netPay.takeHomePay);
    // Relief at Source collects 80% (£1,600) from net pay and HMRC tops up £400
    expect(ras.pension.employeeCashDeduction).toBe(1_600);
    expect(ras.pension.reliefAtSourceTopUp).toBe(400);
    expect(ras.takeHomePay).toBeCloseTo(netPay.takeHomePay, 2);

    // NLW warning triggered when salary sacrifice reduces pay below £12.71/hr
    const lowSalSac = calcTakeHome({
      grossPay: 26_000, // above 37.5 * 52 * 12.71 = £24,784.50
      hoursPerWeek: 37.5,
      pension: { type: 'salary-sacrifice', mode: 'percent', value: 10 }, // drops NIable to £23,400
    });
    expect(lowSalSac.warnings.some((w) => w.includes('National Living Wage check'))).toBe(true);

    // £60,000 Annual Allowance warning triggered
    const highPension = calcTakeHome({
      grossPay: 200_000,
      pension: { type: 'salary-sacrifice', mode: 'percent', value: 25, employerPercent: 10 }, // £70,000 total pot
    });
    expect(highPension.warnings.some((w) => w.includes('£60,000 Annual Allowance'))).toBe(true);
  });

  it('supports HMRC M, N, T suffix tax codes alongside L, BR, D0, D1, 0T, NT and flags K450', () => {
    expect(calcIncomeTax({ taxableGrossBeforeAllowance: 30_000, taxCode: '1383M' }).personalAllowance).toBe(13_830);
    expect(calcIncomeTax({ taxableGrossBeforeAllowance: 30_000, taxCode: '1131N' }).personalAllowance).toBe(11_310);
    expect(calcIncomeTax({ taxableGrossBeforeAllowance: 30_000, taxCode: '1257T' }).personalAllowance).toBe(12_570);
    expect(calcIncomeTax({ taxableGrossBeforeAllowance: 30_000, taxCode: 'NT' }).totalTax).toBe(0);
    expect(calcIncomeTax({ taxableGrossBeforeAllowance: 30_000, taxCode: 'BR' }).totalTax).toBe(6_000);
    expect(getTaxCodeValidationError('1383M')).toBeNull();
    expect(getTaxCodeValidationError('K450')).toBeTruthy();

    // Rounding check on calcPension Relief at Source
    const oddPension = calcPension(33_333, { type: 'relief-at-source', mode: 'percent', value: 3.5 });
    expect(oddPension.grossContribution).toBe(1_166.66);
    expect(oddPension.employeeCashDeduction).toBe(933.33);
    expect(oddPension.reliefAtSourceTopUp).toBe(233.33);
  });
});

describe('Take Home Pay Validation Schema', () => {
  it('accepts valid payloads and strictly rejects empty, non-numeric, negative, oversized, or invalid tax code inputs', () => {
    expect(
      takeHomePaySchema.safeParse({
        annualSalary: '35000',
        annualBonus: '2000',
        region: 'rUK',
        taxCode: '1257L',
        pensionMethod: 'salary-sacrifice',
        employeePensionPercent: '5',
        undergradPlan: 'plan2',
        hasPostgradLoan: false,
      }).success,
    ).toBe(true);

    expect(
      takeHomePaySchema.safeParse({
        annualSalary: 0,
        annualBonus: '',
        region: 'scotland',
        taxCode: 'S1257L',
        pensionMethod: 'none',
        employeePensionPercent: 0,
        undergradPlan: 'none',
        hasPostgradLoan: false,
      }).success,
    ).toBe(true);

    expect(
      takeHomePaySchema.safeParse({
        annualSalary: '',
      }).success,
    ).toBe(false);

    expect(
      takeHomePaySchema.safeParse({
        annualSalary: 'abc',
      }).success,
    ).toBe(false);

    expect(
      takeHomePaySchema.safeParse({
        annualSalary: -100,
      }).success,
    ).toBe(false);

    expect(
      takeHomePaySchema.safeParse({
        annualSalary: 10_000_001,
      }).success,
    ).toBe(false);

    expect(
      takeHomePaySchema.safeParse({
        annualSalary: 40_000,
        employeePensionPercent: 105,
      }).success,
    ).toBe(false);

    expect(
      takeHomePaySchema.safeParse({
        annualSalary: 40_000,
        taxCode: 'INVALID',
      }).success,
    ).toBe(false);
  });
});

describe('Take Home Pay Page On-Page SEO & Strict FAQ Compliance', () => {
  const pageSource = fs.readFileSync(
    path.join(import.meta.dirname, '..', 'app', 'take-home-pay-calculator', 'page.tsx'),
    'utf8',
  );
  const examplesSource = fs.readFileSync(
    path.join(import.meta.dirname, '..', 'components', 'ExamplesTable.tsx'),
    'utf8',
  );
  const fullRenderedSource = `${pageSource}\n${examplesSource}`.toLowerCase();

  it('meets SEO metadata, keyword placement, single H1, >=300-word intro, and technical SEO standards', () => {
    const spec = KEYWORD_MAP['take-home-pay'];
    expect(spec.primaryKeyword).toBe('take home pay calculator uk');
    expect(spec.seoTitle.toLowerCase()).toContain('take home pay calculator uk');
    expect(spec.seoTitle).toContain('2026/27');
    expect(spec.seoTitle.length).toBeGreaterThanOrEqual(50);
    expect(spec.seoTitle.length).toBeLessThanOrEqual(60);
    expect(spec.metaDescription.length).toBeGreaterThanOrEqual(150);
    expect(spec.metaDescription.length).toBeLessThanOrEqual(160);
    expect(spec.metaDescription.toLowerCase()).toContain('take home pay calculator uk');
    expect(spec.metaDescription.toLowerCase()).toContain('pay after tax calculator');

    expect((pageSource.match(/<h1\b/g) ?? []).length).toBe(1);

    const headerStart = pageSource.indexOf('<header');
    const headerEnd = pageSource.indexOf('</header>');
    expect(headerStart).toBeGreaterThan(-1);
    expect(headerEnd).toBeGreaterThan(headerStart);
    const headerText = pageSource
      .slice(headerStart, headerEnd)
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const words = headerText.split(' ').filter(Boolean);
    expect(words.length).toBeGreaterThanOrEqual(300);

    const lowerHeader = headerText.toLowerCase();
    expect(lowerHeader).toContain('take home pay calculator uk');
    expect(lowerHeader).toContain('pay after tax calculator');
    expect(lowerHeader).toContain('uk pay after tax calculator');
    expect(lowerHeader).toContain('uk take home pay calculator');
    expect(lowerHeader).toContain('calculate take home pay');

    for (const kw of spec.supportingKeywords) {
      expect(fullRenderedSource).toContain(kw.toLowerCase());
    }

    expect(pageSource).toContain('<JsonLd');
    expect(pageSource).toContain('<noscript>');
    expect(pageSource).toContain('<Suspense');
    expect(pageSource).toContain('Not tax advice:');
  });

  it('renders strictly ONLY the 4 supplied question keywords in TAKE_HOME_FAQS and content registry', () => {
    const expectedQuestions = [
      'how to calculate take home pay',
      'how do i calculate take home pay',
      'how to calculate pay after taxes',
      'how can i calculate my take home pay after taxes',
    ];

    const faqSectionSource = fs.readFileSync(
      path.join(import.meta.dirname, '..', 'components', 'FaqSection.tsx'),
      'utf8',
    );
    const faqArrayMatch = faqSectionSource.match(
      /export const TAKE_HOME_FAQS: readonly FaqEntry\[\] = \[([\s\S]*?)\];/,
    );
    expect(faqArrayMatch).not.toBeNull();
    const faqQuestions = [...(faqArrayMatch?.[1] ?? '').matchAll(/question:\s*'([^']+)'/g)].map(
      (m) => m[1].replace(/[?]/g, '').trim().toLowerCase(),
    );
    expect(faqQuestions).toEqual(expectedQuestions);

    const content = getCalculatorContent('take-home-pay');
    expect(content?.faqs.length).toBe(4);
    const contentQuestions = (content?.faqs ?? []).map((f) =>
      f.question.replace(/[?]/g, '').trim().toLowerCase(),
    );
    expect(contentQuestions).toEqual(expectedQuestions);
  });
});
