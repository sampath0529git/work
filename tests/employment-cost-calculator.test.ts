import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getCalculatorContent } from '@/data/calculators/content';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { calculateEmploymentCostPayroll } from '@/lib/calculations/employmentCost';
import { getTaxYearConfig } from '@/lib/tax/registry';
import { employmentCostSchema } from '@/lib/validation/calculators';

const config = getTaxYearConfig('2026-27');

describe('Employer Cost Payroll Engine (2026/27 UK HMRC & TPR Rules)', () => {
  it('calculates £30,000 Category A full-time hire with min 3%/5% qualifying earnings pension', () => {
    const res = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 30_000_00,
          employeeCount: 1,
          employmentType: 'full-time',
          category: 'A',
          pensionBasis: 'qualifying-earnings',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
          usePensionSalarySacrifice: false,
        },
      ],
      applyEmploymentAllowance: false,
      includeApprenticeshipLevy: false,
      config,
    });

    // ER NI = (£30,000 - £5,000) * 15% = £3,750.00
    // Qualifying earnings = £30,000 - £6,240 = £23,760
    // ER Pension = 3% * £23,760 = £712.80
    // EE Pension = 5% * £23,760 = £1,188.00
    // Total Employer Cost = £30,000 + £3,750 + £712.80 = £34,462.80
    expect(res.totalAnnualGrossPayBeforeSacrificePence).toBe(30_000_00);
    expect(res.totalAnnualNetEmployerClass1NiPence).toBe(3_750_00);
    expect(res.totalAnnualEmployerPensionPence).toBe(712_80);
    expect(res.totalAnnualEmployeePensionPence).toBe(1_188_00);
    expect(res.totalAnnualCombinedPensionPotPence).toBe(1_900_80);
    expect(res.totalAnnualCostToEmployerPence).toBe(34_462_80);
    expect(res.totalEmployerOnCostsAnnualPence).toBe(4_462_80);
    expect(res.monthlyTotalCostPence).toBe(2_871_90);
  });

  it('scales headcount and applies the £10,500 Employment Allowance for 5 × £30k staff', () => {
    const team = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 30_000_00,
          employeeCount: 5,
          employmentType: 'full-time',
          category: 'A',
          pensionBasis: 'qualifying-earnings',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
        },
      ],
      applyEmploymentAllowance: true,
      isSoleDirectorCompany: false,
      config,
    });

    // Gross: £150,000; ER NI pre-EA: £18,750; EA: £10,500; Net ER NI: £8,250; ER Pension: £3,564
    // Total cost = £150,000 + £8,250 + £3,564 = £161,814.00
    expect(team.totalEmployees).toBe(5);
    expect(team.totalAnnualGrossPayBeforeSacrificePence).toBe(150_000_00);
    expect(team.totalAnnualEmployerClass1NiBeforeAllowancePence).toBe(18_750_00);
    expect(team.employmentAllowanceEligible).toBe(true);
    expect(team.employmentAllowanceUsedPence).toBe(10_500_00);
    expect(team.totalAnnualNetEmployerClass1NiPence).toBe(8_250_00);
    expect(team.totalAnnualEmployerPensionPence).toBe(3_564_00);
    expect(team.totalAnnualCostToEmployerPence).toBe(161_814_00);
    expect(team.costPerEmployeeAnnualPence).toBe(32_362_80);
  });

  it('enforces exact £5,000 ST, £6,240 qualifying lower limit, £10,000 AE trigger, and £50,270 upper band limits', () => {
    const atSt = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 5_000_00,
          employeeCount: 1,
          category: 'A',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
        },
      ],
      applyEmploymentAllowance: false,
      config,
    });
    expect(atSt.totalAnnualNetEmployerClass1NiPence).toBe(0);
    expect(atSt.totalAnnualEmployerPensionPence).toBe(0);
    expect(atSt.anyBelowQualifyingLowerLimit).toBe(true);
    expect(atSt.anyBelowAutoEnrolmentTrigger).toBe(true);
    expect(atSt.totalAnnualCostToEmployerPence).toBe(5_000_00);

    const atQualLower = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 6_240_00,
          employeeCount: 1,
          category: 'A',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
        },
      ],
      applyEmploymentAllowance: false,
      config,
    });
    // NI = (£6,240 - £5,000) * 15% = £186; Qualifying pension = £0
    expect(atQualLower.totalAnnualNetEmployerClass1NiPence).toBe(186_00);
    expect(atQualLower.totalAnnualEmployerPensionPence).toBe(0);
    expect(atQualLower.anyBelowQualifyingLowerLimit).toBe(true);
    expect(atQualLower.anyBelowAutoEnrolmentTrigger).toBe(true);

    const atAeTrigger = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 10_000_00,
          employeeCount: 1,
          category: 'A',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
        },
      ],
      applyEmploymentAllowance: false,
      config,
    });
    expect(atAeTrigger.anyBelowAutoEnrolmentTrigger).toBe(false);
    expect(atAeTrigger.anyBelowQualifyingLowerLimit).toBe(false);
    // 3% * (£10,000 - £6,240) = £112.80
    expect(atAeTrigger.totalAnnualEmployerPensionPence).toBe(112_80);

    // High earner £70,000: qualifying pension capped at £50,270 - £6,240 = £44,030 -> 3% = £1,320.90; no NI cap
    const cappedQualifying = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 70_000_00,
          employeeCount: 1,
          category: 'A',
          pensionBasis: 'qualifying-earnings',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
        },
      ],
      applyEmploymentAllowance: false,
      config,
    });
    expect(cappedQualifying.totalAnnualEmployerPensionPence).toBe(1_320_90);
    expect(cappedQualifying.totalAnnualNetEmployerClass1NiPence).toBe(9_750_00); // (£70k - £5k) * 15%
  });

  it('applies 0% Employer NI up to £50,270 UST for Categories H/M/V/Z and handles sole-director EA exclusion', () => {
    const apprentice = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 24_000_00,
          employeeCount: 1,
          category: 'H',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
        },
      ],
      applyEmploymentAllowance: false,
      config,
    });
    expect(apprentice.totalAnnualNetEmployerClass1NiPence).toBe(0);
    // 3% * (£24,000 - £6,240) = £532.80
    expect(apprentice.totalAnnualEmployerPensionPence).toBe(532_80);
    expect(apprentice.totalAnnualCostToEmployerPence).toBe(24_532_80);

    const soleDirector = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'monthly',
      staffGroups: [
        {
          grossPayPeriodPence: 1_047_50, // £12,570/yr
          employeeCount: 1,
          employmentType: 'director',
          isDirector: true,
          category: 'A',
          employerPensionPercent: 0,
          employeePensionPercent: 0,
        },
      ],
      applyEmploymentAllowance: true,
      isSoleDirectorCompany: true,
      config,
    });
    expect(soleDirector.employmentAllowanceEligible).toBe(false);
    expect(soleDirector.employmentAllowanceUsedPence).toBe(0);
    expect(soleDirector.totalAnnualNetEmployerClass1NiPence).toBe(1_135_50);
    expect(soleDirector.totalAnnualCostToEmployerPence).toBe(13_705_50);
  });

  it('applies pension salary sacrifice 15% Employer NI saving without double-counting sacrificed pay', () => {
    const res = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 45_000_00,
          employeeCount: 1,
          category: 'A',
          pensionBasis: 'total-salary',
          employerPensionPercent: 5,
          employeePensionPercent: 5,
          usePensionSalarySacrifice: true,
          nonTaxableOverheadsAnnualPence: 1_200_00,
        },
      ],
      applyEmploymentAllowance: false,
      config,
    });

    // Sacrificed EE pension = 5% * £45,000 = £2,250
    // NI-able pay = £42,750 -> ER NI = (£42,750 - £5,000) * 15% = £5,662.50 (saved £337.50)
    // ER Pension = 5% * £45,000 = £2,250
    // Overheads = £1,200 (0% NI)
    // Total Cost MUST NOT double count £2,250 EE sacrifice: £45,000 + £5,662.50 + £2,250 + £1,200 = £54,112.50
    expect(res.totalAnnualEmployeePensionSacrificePence).toBe(2_250_00);
    expect(res.totalAnnualNiAblePayrollPence).toBe(42_750_00);
    expect(res.totalAnnualNetEmployerClass1NiPence).toBe(5_662_50);
    expect(res.totalAnnualEmployerNiSavedBySacrificePence).toBe(337_50);
    expect(res.totalAnnualEmployerPensionPence).toBe(2_250_00);
    expect(res.totalAnnualCostToEmployerPence).toBe(54_112_50);
  });

  it('calculates 15% Class 1A NI on taxable benefits (not offset by EA), non-NI overheads, and 0.5% Apprenticeship Levy > £3m', () => {
    const withBik = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 60_000_00,
          annualBonusPence: 5_000_00,
          employeeCount: 1,
          category: 'A',
          pensionBasis: 'total-salary',
          employerPensionPercent: 5,
          employeePensionPercent: 5,
          usePensionSalarySacrifice: true,
          taxableBenefitsAnnualPence: 3_000_00,
          nonTaxableOverheadsAnnualPence: 1_500_00,
        },
      ],
      applyEmploymentAllowance: true, // Note: EA applies to Class 1 NI only, NOT Class 1A NI
      isSoleDirectorCompany: false,
      config,
    });

    // Gross = £65,000; EE sacrifice 5% = £3,250; NI-able = £61,750
    // Pre-EA Class 1 NI = (£61,750 - £5,000) * 15% = £8,512.50; EA absorbs full £8,512.50 -> Net Class 1 NI = £0
    // Class 1A NI on £3,000 BIK = 15% * £3,000 = £450.00 (still payable!)
    // Total Cost = £65,000 + £0 + £450 + £3,250 + £3,000 + £1,500 = £73,200.00
    expect(withBik.totalAnnualNetEmployerClass1NiPence).toBe(0);
    expect(withBik.totalAnnualClass1ANiOnBenefitsPence).toBe(450_00);
    expect(withBik.totalAnnualEmployerNiCombinedPence).toBe(450_00);
    expect(withBik.totalAnnualCostToEmployerPence).toBe(73_200_00);

    const exact3m = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 50_000_00,
          employeeCount: 60,
          category: 'A',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
        },
      ],
      applyEmploymentAllowance: true,
      includeApprenticeshipLevy: true,
      config,
    });
    expect(exact3m.exceedsApprenticeshipLevyThreshold).toBe(false);
    expect(exact3m.apprenticeshipLevyAnnualPence).toBe(0);

    const over3_5m = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'annual',
      staffGroups: [
        {
          grossPayPeriodPence: 50_000_00,
          employeeCount: 70,
          category: 'A',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
        },
      ],
      applyEmploymentAllowance: true,
      includeApprenticeshipLevy: true,
      config,
    });
    expect(over3_5m.exceedsApprenticeshipLevyThreshold).toBe(true);
    expect(over3_5m.apprenticeshipLevyAnnualPence).toBe(2_500_00); // 0.5% * £500,000
  });

  it('aggregates mixed multi-group workforces, maintains period consistency, and handles £0 pay safely', () => {
    const mixed = calculateEmploymentCostPayroll({
      mode: 'workforce',
      period: 'annual',
      staffGroups: [
        {
          label: 'Managing Director',
          grossPayPeriodPence: 12_570_00,
          employeeCount: 1,
          employmentType: 'director',
          isDirector: true,
          category: 'A',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
        },
        {
          label: 'Engineers',
          grossPayPeriodPence: 40_000_00,
          employeeCount: 2,
          employmentType: 'full-time',
          category: 'A',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
        },
        {
          label: 'Apprentice',
          grossPayPeriodPence: 22_000_00,
          employeeCount: 1,
          employmentType: 'full-time',
          category: 'H',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
        },
      ],
      applyEmploymentAllowance: true,
      isSoleDirectorCompany: false,
      config,
    });

    expect(mixed.totalEmployees).toBe(4);
    expect(mixed.employmentAllowanceEligible).toBe(true);
    // Director pre-EA NI: £1,135.50; 2x Engineers: £10,500; Apprentice: £0 => £11,635.50 - £10,500 EA = £1,135.50
    expect(mixed.totalAnnualNetEmployerClass1NiPence).toBe(1_135_50);

    const zero = calculateEmploymentCostPayroll({
      mode: 'single',
      period: 'weekly',
      staffGroups: [
        {
          grossPayPeriodPence: 0,
          employeeCount: 1,
          category: 'A',
          employerPensionPercent: 3,
          employeePensionPercent: 5,
        },
      ],
      applyEmploymentAllowance: true,
      config,
    });
    expect(zero.totalAnnualCostToEmployerPence).toBe(0);
    expect(zero.onCostPercentageOverGross).toBe(0);
  });
});

describe('Employer Cost Validation Schema', () => {
  it('accepts valid single/workforce inputs and rejects invalid, empty, negative, or out-of-range fields', () => {
    expect(
      employmentCostSchema.safeParse({
        mode: 'single',
        period: 'annual',
        staffGroups: [
          {
            label: 'Software Engineer',
            grossPay: '45000',
            annualBonus: '2500',
            employeeCount: '2',
            employmentType: 'full-time',
            isDirector: false,
            category: 'A',
            pensionBasis: 'qualifying-earnings',
            employerPensionPercent: '5',
            employeePensionPercent: '5',
            usePensionSalarySacrifice: true,
            taxableBenefitsAnnual: '1500',
            nonTaxableOverheadsAnnual: '1000',
          },
        ],
        applyEmploymentAllowance: true,
        isSoleDirectorCompany: false,
        includeApprenticeshipLevy: false,
      }).success,
    ).toBe(true);

    // Reject empty pay, non-numeric pay, negative pay/overheads/benefits, 0 or >500 or fractional employees, pension % out of bounds
    expect(
      employmentCostSchema.safeParse({
        staffGroups: [{ grossPay: '', employeeCount: 1 }],
      }).success,
    ).toBe(false);

    expect(
      employmentCostSchema.safeParse({
        staffGroups: [{ grossPay: 'abc', employeeCount: 1 }],
      }).success,
    ).toBe(false);

    expect(
      employmentCostSchema.safeParse({
        staffGroups: [{ grossPay: -500, employeeCount: 1 }],
      }).success,
    ).toBe(false);

    expect(
      employmentCostSchema.safeParse({
        staffGroups: [{ grossPay: 30000, employeeCount: 0 }],
      }).success,
    ).toBe(false);

    expect(
      employmentCostSchema.safeParse({
        staffGroups: [{ grossPay: 30000, employeeCount: 501 }],
      }).success,
    ).toBe(false);

    expect(
      employmentCostSchema.safeParse({
        staffGroups: [{ grossPay: 30000, employeeCount: 1.5 }],
      }).success,
    ).toBe(false);

    expect(
      employmentCostSchema.safeParse({
        staffGroups: [{ grossPay: 30000, employeeCount: 1, employerPensionPercent: 105 }],
      }).success,
    ).toBe(false);

    expect(
      employmentCostSchema.safeParse({
        staffGroups: [{ grossPay: 30000, employeeCount: 1, taxableBenefitsAnnual: -50 }],
      }).success,
    ).toBe(false);

    expect(
      employmentCostSchema.safeParse({
        staffGroups: [{ grossPay: 30000, employeeCount: 1, nonTaxableOverheadsAnnual: -10 }],
      }).success,
    ).toBe(false);
  });
});

describe('Employment Cost Page On-Page SEO & Strict FAQ Compliance', () => {
  const pageSource = fs.readFileSync(
    path.join(import.meta.dirname, '..', 'app', 'employment-cost-calculator', 'page.tsx'),
    'utf8',
  );

  it('meets SEO metadata, all supporting keywords in >=300-word header, and progressive enhancement checks', () => {
    const spec = KEYWORD_MAP['employment-cost'];
    expect(spec.primaryKeyword).toBe('employer cost calculator');
    expect(spec.seoTitle.length).toBeGreaterThanOrEqual(50);
    expect(spec.seoTitle.length).toBeLessThanOrEqual(60);
    expect(spec.metaDescription.length).toBeGreaterThanOrEqual(140);
    expect(spec.metaDescription.length).toBeLessThanOrEqual(160);
    expect(spec.metaDescription.toLowerCase()).toContain('employer cost calculator');

    // Verify single H1 in page source
    expect((pageSource.match(/<h1\b/g) ?? []).length).toBe(1);

    // Extract header block text and verify >= 300 words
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
    expect(lowerHeader).toContain('employer cost calculator');
    expect(lowerHeader).toContain('cost of employment calculator');
    expect(lowerHeader).toContain('cost to employer calculator');
    expect(lowerHeader).toContain('employment cost calculator');
    expect(lowerHeader).toContain('cost to employer calculator uk');
    expect(lowerHeader).toContain('employer cost calculator uk');
    expect(lowerHeader).toContain('employment cost calculator uk');

    expect(pageSource).toContain('<JsonLd');
    expect(pageSource).toContain('<noscript>');
    expect(pageSource).toContain('<Suspense');
    expect(pageSource).toContain('includeSchema={false}');
  });

  it('renders strictly ONLY the 2 supplied question keywords in FAQ arrays', () => {
    const expectedQuestions = [
      'how much do i cost my employer calculator',
      'how much does it cost to employ someone calculator',
    ];

    const content = getCalculatorContent('employment-cost');
    expect(content?.faqs.length).toBe(2);
    const contentQuestions = (content?.faqs ?? []).map((f) =>
      f.question.replace(/[?]/g, '').trim().toLowerCase(),
    );
    expect(contentQuestions).toEqual(expectedQuestions);

    const faqArrayMatch = pageSource.match(/const EC_FAQS: FaqItem\[\] = \[([\s\S]*?)\];/);
    expect(faqArrayMatch).not.toBeNull();
    const pageQuestions = [...(faqArrayMatch?.[1] ?? '').matchAll(/question:\s*'([^']+)'/g)].map(
      (m) => m[1].replace(/[?]/g, '').trim().toLowerCase(),
    );
    expect(pageQuestions).toEqual(expectedQuestions);
  });
});
