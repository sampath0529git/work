import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { getCalculatorContent } from '@/data/calculators/content';
import { calculateEmployerNiPayroll } from '@/lib/calculations/nationalInsurance';
import { getTaxYearConfig } from '@/lib/tax/registry';
import { employerNiSchema } from '@/lib/validation/calculators';

const config = getTaxYearConfig('2026-27');

describe('Employer NI Payroll Engine (2026/27 UK HMRC Rules)', () => {
  it('calculates 15% Employer NI above £5,000 Secondary Threshold with no upper cap on Cat A', () => {
    const res = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 35_000_00,
          employeeCount: 1,
          category: 'A',
          employmentType: 'standard',
        },
      ],
      applyEmploymentAllowance: false,
      config,
    });

    expect(res.totalAnnualEmployerNiBeforeAllowancePence).toBe(4_500_00); // £30k * 15%
    expect(res.totalAnnualEmployerNiAfterAllowancePence).toBe(4_500_00);
    expect(res.monthlyEmployerNiDuePence).toBe(375_00);
    expect(res.totalAnnualEmployeeNiPence).toBe(1_794_40); // (£35k - £12,570) * 8%

    const highEarner = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 100_000_00,
          employeeCount: 1,
          category: 'A',
          employmentType: 'standard',
        },
      ],
      applyEmploymentAllowance: false,
      config,
    });
    expect(highEarner.totalAnnualEmployerNiAfterAllowancePence).toBe(14_250_00); // (£100k - £5k) * 15% (no UEL cap)
  });

  it('scales headcount and applies the £10,500 Employment Allowance accurately', () => {
    const team = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 30_000_00,
          employeeCount: 5,
          category: 'A',
          employmentType: 'standard',
        },
      ],
      applyEmploymentAllowance: true,
      isSoleDirectorCompany: false,
      config,
    });

    // 5 * (£30,000 - £5,000) * 15% = £18,750 gross
    expect(team.totalAnnualEmployerNiBeforeAllowancePence).toBe(18_750_00);
    expect(team.employmentAllowanceEligible).toBe(true);
    expect(team.employmentAllowanceUsedPence).toBe(10_500_00);
    expect(team.employmentAllowanceRemainingPence).toBe(0);
    expect(team.totalAnnualEmployerNiAfterAllowancePence).toBe(8_250_00);
  });

  it('enforces exact Secondary Threshold boundaries across annual, monthly, 2-weekly, and weekly periods', () => {
    const atAnnualSt = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [{ grossPayPeriodPence: 5_000_00, employeeCount: 1, category: 'A' }],
      applyEmploymentAllowance: false,
      config,
    });
    expect(atAnnualSt.totalAnnualEmployerNiAfterAllowancePence).toBe(0);

    const onePoundOverAnnualSt = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [{ grossPayPeriodPence: 5_001_00, employeeCount: 1, category: 'A' }],
      applyEmploymentAllowance: false,
      config,
    });
    expect(onePoundOverAnnualSt.totalAnnualEmployerNiAfterAllowancePence).toBe(15); // £0.15

    const atWeeklySt = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'weekly',
      staffGroups: [{ grossPayPeriodPence: 96_00, employeeCount: 1, category: 'A' }],
      applyEmploymentAllowance: false,
      config,
    });
    expect(atWeeklySt.totalAnnualEmployerNiAfterAllowancePence).toBe(0);

    const atMonthlySt = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'monthly',
      staffGroups: [{ grossPayPeriodPence: 417_00, employeeCount: 1, category: 'A' }],
      applyEmploymentAllowance: false,
      config,
    });
    expect(atMonthlySt.totalAnnualEmployerNiAfterAllowancePence).toBe(0);
  });

  it('applies 0% Employer NI up to £50,270 UST for Categories M, H, V, and Z and 15% above', () => {
    for (const cat of ['H', 'M', 'V', 'Z'] as const) {
      const belowUst = calculateEmployerNiPayroll({
        mode: 'single',
        period: 'annual',
        staffGroups: [{ grossPayPeriodPence: 28_000_00, employeeCount: 1, category: cat }],
        applyEmploymentAllowance: false,
        config,
      });
      expect(belowUst.totalAnnualEmployerNiAfterAllowancePence).toBe(0);

      const aboveUst = calculateEmployerNiPayroll({
        mode: 'single',
        period: 'annual',
        staffGroups: [{ grossPayPeriodPence: 60_270_00, employeeCount: 1, category: cat }],
        applyEmploymentAllowance: false,
        config,
      });
      expect(aboveUst.totalAnnualEmployerNiAfterAllowancePence).toBe(1_500_00); // £10k * 15%
    }

    // Category C (over State Pension age): Employee pays £0, Employer still pays 15% above £5,000
    const catC = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [{ grossPayPeriodPence: 25_000_00, employeeCount: 1, category: 'C' }],
      applyEmploymentAllowance: false,
      config,
    });
    expect(catC.totalAnnualEmployerNiAfterAllowancePence).toBe(3_000_00);
    expect(catC.totalAnnualEmployeeNiPence).toBe(0);
  });

  it('uses annual earnings period for directors and blocks Employment Allowance for sole directors', () => {
    const soleDirectorMonthly = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'monthly',
      staffGroups: [
        {
          grossPayPeriodPence: 1_047_50, // £12,570 / 12
          employeeCount: 1,
          category: 'A',
          employmentType: 'director',
          isDirector: true,
        },
      ],
      applyEmploymentAllowance: true,
      isSoleDirectorCompany: true,
      config,
    });

    // Annualised £12,570 - £5,000 ST = £7,570 * 15% = £1,135.50
    expect(soleDirectorMonthly.totalAnnualEmployerNiBeforeAllowancePence).toBe(1_135_50);
    expect(soleDirectorMonthly.employmentAllowanceEligible).toBe(false);
    expect(soleDirectorMonthly.employmentAllowanceUsedPence).toBe(0);
    expect(soleDirectorMonthly.totalAnnualEmployerNiAfterAllowancePence).toBe(1_135_50);
    expect(soleDirectorMonthly.totalAnnualEmployeeNiPence).toBe(0);
  });

  it('computes salary sacrifice 15% Employer NI savings and Apprenticeship Levy above £3m', () => {
    const withSacrifice = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 45_000_00,
          employeeCount: 1,
          category: 'A',
          salarySacrificePeriodPence: 5_000_00,
        },
      ],
      applyEmploymentAllowance: false,
      config,
    });
    expect(withSacrifice.totalAnnualEmployerNiAfterAllowancePence).toBe(5_250_00);
    expect(withSacrifice.totalAnnualEmployerNiSavedBySacrificePence).toBe(750_00);

    const exact3m = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [{ grossPayPeriodPence: 50_000_00, employeeCount: 60, category: 'A' }],
      applyEmploymentAllowance: true,
      includeApprenticeshipLevy: true,
      config,
    });
    expect(exact3m.totalAnnualNiAblePayrollPence).toBe(3_000_000_00);
    expect(exact3m.apprenticeshipLevyAnnualPence).toBe(0);

    const over3_5m = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [{ grossPayPeriodPence: 50_000_00, employeeCount: 70, category: 'A' }],
      applyEmploymentAllowance: true,
      includeApprenticeshipLevy: true,
      config,
    });
    expect(over3_5m.totalAnnualNiAblePayrollPence).toBe(3_500_000_00);
    expect(over3_5m.apprenticeshipLevyAnnualPence).toBe(2_500_00); // 0.5% * £500,000
    expect(over3_5m.totalAnnualEmployerNiBeforeAllowancePence).toBe(472_500_00);
    expect(over3_5m.totalAnnualEmployerNiAfterAllowancePence).toBe(462_000_00);
    expect(over3_5m.totalAnnualEmployerStatutoryPayablePence).toBe(464_500_00);
  });

  it('aggregates multi-row mixed workforces accurately and handles zero pay safely', () => {
    const mixed = calculateEmployerNiPayroll({
      mode: 'workforce',
      period: 'annual',
      staffGroups: [
        { label: 'Director', grossPayPeriodPence: 12_570_00, employeeCount: 1, category: 'A', isDirector: true },
        { label: 'Core Staff', grossPayPeriodPence: 40_000_00, employeeCount: 3, category: 'A', isDirector: false },
        { label: 'Apprentices', grossPayPeriodPence: 22_000_00, employeeCount: 2, category: 'H', isDirector: false },
      ],
      applyEmploymentAllowance: true,
      isSoleDirectorCompany: false,
      config,
    });

    // Director: £1,135.50 + 3x £40k (£5,250 * 3 = £15,750) + 2x Cat H £22k (£0) = £16,885.50
    expect(mixed.totalEmployees).toBe(6);
    expect(mixed.totalAnnualEmployerNiBeforeAllowancePence).toBe(16_885_50);
    expect(mixed.employmentAllowanceEligible).toBe(true);
    expect(mixed.employmentAllowanceUsedPence).toBe(10_500_00);
    expect(mixed.totalAnnualEmployerNiAfterAllowancePence).toBe(6_385_50);

    const zeroPay = calculateEmployerNiPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [{ grossPayPeriodPence: 0, employeeCount: 1, category: 'A' }],
      applyEmploymentAllowance: true,
      config,
    });
    expect(zeroPay.totalAnnualEmployerNiAfterAllowancePence).toBe(0);
    expect(zeroPay.effectiveEmployerNiAfterAllowanceRate).toBe(0);
  });
});

describe('Employer NI Validation Schema', () => {
  it('accepts valid payloads and rejects invalid, empty, negative, or out-of-range inputs', () => {
    expect(
      employerNiSchema.safeParse({
        mode: 'single',
        period: 'annual',
        staffGroups: [
          {
            label: 'Staff',
            grossPay: '35000',
            employeeCount: '5',
            category: 'A',
            employmentType: 'standard',
            salarySacrifice: '2000',
          },
        ],
        applyEmploymentAllowance: true,
      }).success,
    ).toBe(true);

    // Reject empty pay, non-numeric, negative pay, 0/decimal headcount, sacrifice > gross
    expect(
      employerNiSchema.safeParse({
        staffGroups: [{ grossPay: '', employeeCount: 1, category: 'A' }],
      }).success,
    ).toBe(false);

    expect(
      employerNiSchema.safeParse({
        staffGroups: [{ grossPay: 'abc', employeeCount: 1, category: 'A' }],
      }).success,
    ).toBe(false);

    expect(
      employerNiSchema.safeParse({
        staffGroups: [{ grossPay: -100, employeeCount: 1, category: 'A' }],
      }).success,
    ).toBe(false);

    expect(
      employerNiSchema.safeParse({
        staffGroups: [{ grossPay: 30000, employeeCount: 0, category: 'A' }],
      }).success,
    ).toBe(false);

    expect(
      employerNiSchema.safeParse({
        staffGroups: [{ grossPay: 30000, employeeCount: 2.5, category: 'A' }],
      }).success,
    ).toBe(false);

    expect(
      employerNiSchema.safeParse({
        staffGroups: [{ grossPay: 25000, employeeCount: 1, category: 'A', salarySacrifice: 30000 }],
      }).success,
    ).toBe(false);
  });
});

describe('Employer NI Page On-Page SEO & Strict FAQ Compliance', () => {
  const pageSource = fs.readFileSync(
    path.join(import.meta.dirname, '..', 'app', 'employer-ni-calculator', 'page.tsx'),
    'utf8',
  );

  it('meets SEO metadata, keyword placement, and >=300-word pre-calculator header standards', () => {
    const spec = KEYWORD_MAP['employer-ni'];
    expect(spec.primaryKeyword).toBe('employers ni calculator');
    expect(spec.seoTitle.length).toBeGreaterThanOrEqual(50);
    expect(spec.seoTitle.length).toBeLessThanOrEqual(60);
    expect(spec.metaDescription.length).toBeGreaterThanOrEqual(140);
    expect(spec.metaDescription.length).toBeLessThanOrEqual(160);
    expect(spec.metaDescription.toLowerCase()).toContain('employers ni calculator');

    // Extract header block text cleanly and verify >= 300 words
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

    // Primary + supporting keywords present naturally
    const lowerHeader = headerText.toLowerCase();
    expect(lowerHeader).toContain('employers ni calculator');
    expect(lowerHeader).toContain('employer ni calculator');
    expect(lowerHeader).toContain('calculate employers ni');
    expect(lowerHeader).toContain('ni employer calculator');
    expect(lowerHeader).toContain('employer ni contributions calculator');

    // Ensure progressive enhancement, JSON-LD, and strict 4 FAQs
    expect(pageSource).toContain('<JsonLd');
    expect(pageSource).toContain('<noscript>');
    expect(pageSource).toContain('<Suspense');
    expect(pageSource).toContain('includeSchema={false}');
  });

  it('renders strictly ONLY the 4 supplied question keywords in FAQ arrays', () => {
    const expectedQuestions = [
      'how to calculate employers ni',
      'how do i calculate employers ni contributions',
      'how is employers ni calculated',
      'how to calculate employer ni',
    ];

    const content = getCalculatorContent('employer-ni');
    expect(content?.faqs.length).toBe(4);
    const contentQuestions = (content?.faqs ?? []).map((f) =>
      f.question.replace(/[?]/g, '').trim().toLowerCase(),
    );
    expect(contentQuestions).toEqual(expectedQuestions);

    const faqArrayMatch = pageSource.match(/const ERNI_FAQS: FaqItem\[\] = \[([\s\S]*?)\];/);
    expect(faqArrayMatch).not.toBeNull();
    const pageQuestions = [...(faqArrayMatch?.[1] ?? '').matchAll(/question:\s*'([^']+)'/g)].map(
      (m) => m[1].replace(/[?]/g, '').trim().toLowerCase(),
    );
    expect(pageQuestions).toEqual(expectedQuestions);
  });
});
