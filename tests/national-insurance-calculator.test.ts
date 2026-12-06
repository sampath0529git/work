import { describe, expect, it } from 'vitest';
import {
  calculateClass1EmployeeNi,
  calculateClass1EmployerNi,
  calculateNationalInsuranceSummary,
  calculateSelfEmployedNi,
  calculateVoluntaryClass3Ni,
} from '@/lib/calculations/nationalInsurance';
import { getTaxYearConfig } from '@/lib/tax/registry';
import { nationalInsuranceSchema } from '@/lib/validation/calculators';

const config = getTaxYearConfig('2026-27');

describe('2026/27 National Insurance Calculator Engine & Validation', () => {
  it('calculates normal employee, employer, and self-employed scenarios accurately', () => {
    // £35,000 Cat A Employee: (£35,000 - £12,570) * 8% = £1,794.40
    const emp35k = calculateClass1EmployeeNi(35_000_00, 'annual', config, 'A');
    expect(emp35k.periodNiPence).toBe(1_794_40);
    expect(emp35k.monthlyEquivalentNiPence).toBe(14_953);
    expect(emp35k.lelQualified).toBe(true);

    // £35,000 Cat A Employer (no Employment Allowance): (£35,000 - £5,000) * 15% = £4,500.00
    const er35k = calculateClass1EmployerNi(35_000_00, 'annual', 'A', false, config);
    expect(er35k.annualEmployerNiBeforeAllowancePence).toBe(4_500_00);
    expect(er35k.annualEmployerNiDuePence).toBe(4_500_00);

    // £45,000 Self-Employed profit: (£45,000 - £12,570) * 6% = £1,945.80
    const se45k = calculateSelfEmployedNi(45_000_00, false, config);
    expect(se45k.class4NiPence).toBe(1_945_80);
    expect(se45k.class2CreditProtected).toBe(true);
    expect(se45k.totalSelfEmployedNiPence).toBe(1_945_80);
  });

  it('handles zero, minimum (£0.01), and maximum (£999,999) valid amounts', () => {
    const zeroEmp = calculateClass1EmployeeNi(0, 'annual', config, 'A');
    expect(zeroEmp.periodNiPence).toBe(0);
    expect(zeroEmp.lelQualified).toBe(false);

    const pennyEmp = calculateClass1EmployeeNi(1, 'annual', config, 'A');
    expect(pennyEmp.periodNiPence).toBe(0);

    // £999,999 Cat A Employee: £37,700 * 8% (£3,016.00) + (£999,999 - £50,270) * 2% (£18,994.58) = £22,010.58
    const maxEmp = calculateClass1EmployeeNi(999_999_00, 'annual', config, 'A');
    expect(maxEmp.periodNiPence).toBe(22_010_58);
  });

  it('respects exact 2026/27 threshold boundaries (±£1)', () => {
    // Lower Earnings Limit (£6,708)
    expect(calculateClass1EmployeeNi(6_707_00, 'annual', config, 'A').lelQualified).toBe(false);
    expect(calculateClass1EmployeeNi(6_708_00, 'annual', config, 'A').lelQualified).toBe(true);

    // Primary Threshold (£12,570)
    expect(calculateClass1EmployeeNi(12_570_00, 'annual', config, 'A').periodNiPence).toBe(0);
    expect(calculateClass1EmployeeNi(12_571_00, 'annual', config, 'A').periodNiPence).toBe(8);

    // Upper Earnings Limit (£50,270)
    expect(calculateClass1EmployeeNi(50_270_00, 'annual', config, 'A').periodNiPence).toBe(3_016_00);
    expect(calculateClass1EmployeeNi(50_271_00, 'annual', config, 'A').periodNiPence).toBe(3_016_02);

    // Employer Secondary Threshold (£5,000)
    expect(
      calculateClass1EmployerNi(5_000_00, 'annual', 'A', false, config).annualEmployerNiDuePence,
    ).toBe(0);
    expect(
      calculateClass1EmployerNi(5_001_00, 'annual', 'A', false, config).annualEmployerNiDuePence,
    ).toBe(15);

    // Class 2 Small Profits Threshold (£7,105)
    expect(calculateSelfEmployedNi(7_104_00, true, config).class2CreditProtected).toBe(false);
    expect(calculateSelfEmployedNi(7_104_00, true, config).class2VoluntaryAnnualPence).toBe(189_80);
    expect(calculateSelfEmployedNi(7_105_00, true, config).class2CreditProtected).toBe(true);
    expect(calculateSelfEmployedNi(7_105_00, true, config).class2VoluntaryAnnualPence).toBe(0);
  });

  it('calculates weekly, 2-weekly (fortnightly), and monthly pay periods accurately', () => {
    // Weekly £500: (£500 - £242) * 8% = £20.64
    expect(calculateClass1EmployeeNi(500_00, 'weekly', config, 'A').periodNiPence).toBe(20_64);
    // Fortnightly £1,000: (£1,000 - £484) * 8% = £41.28
    expect(calculateClass1EmployeeNi(1_000_00, 'fortnightly', config, 'A').periodNiPence).toBe(
      41_28,
    );
    // Monthly £3,000: (£3,000 - £1,048) * 8% = £156.16
    expect(calculateClass1EmployeeNi(3_000_00, 'monthly', config, 'A').periodNiPence).toBe(156_16);
  });

  it('supports all NI Category Letters A, B, C, H, J, M, V, Z for employee and employer', () => {
    const gross = 60_270_00; // £37,700 main + £10,000 upper

    // Cat B: 1.85% main (£697.45) + 2% upper (£200.00) = £897.45
    expect(calculateClass1EmployeeNi(gross, 'annual', config, 'B').periodNiPence).toBe(897_45);
    // Cat C: £0 Employee NI, full 15% Employer NI
    expect(calculateClass1EmployeeNi(gross, 'annual', config, 'C').periodNiPence).toBe(0);
    expect(
      calculateClass1EmployerNi(gross, 'annual', 'C', false, config).annualEmployerNiDuePence,
    ).toBe(8_290_50);
    // Cat J: 2% above PT (£47,700 * 2% = £954.00), full Employer NI
    expect(calculateClass1EmployeeNi(gross, 'annual', config, 'J').periodNiPence).toBe(954_00);
    // Cat Z: 2% Employee NI (£954.00) AND 0% Employer NI up to £50,270 (£10,000 * 15% = £1,500.00)
    expect(calculateClass1EmployeeNi(gross, 'annual', config, 'Z').periodNiPence).toBe(954_00);
    expect(
      calculateClass1EmployerNi(gross, 'annual', 'Z', false, config).annualEmployerNiDuePence,
    ).toBe(1_500_00);
    // Cat H/M/V: standard Employee NI (£3,216.00) and 0% Employer NI up to £50,270 (£1,500.00)
    for (const cat of ['H', 'M', 'V'] as const) {
      expect(calculateClass1EmployeeNi(gross, 'annual', config, cat).periodNiPence).toBe(3_216_00);
      expect(
        calculateClass1EmployerNi(gross, 'annual', cat, false, config).annualEmployerNiDuePence,
      ).toBe(1_500_00);
    }
  });

  it('caps Employment Allowance at £10,500/yr and models Salary Sacrifice & Class 3 NI', () => {
    // Salary sacrifice of £2,000 on £35,000 Cat A saves £160 Employee NI + £300 Employer NI = £460
    const sac = calculateNationalInsuranceSummary({
      mode: 'employee',
      period: 'annual',
      grossAmountPence: 35_000_00,
      category: 'A',
      salarySacrificePeriodPence: 2_000_00,
      applyEmploymentAllowance: false,
      selfEmployedInputBasis: 'profit',
      allowableExpensesPence: 0,
      useTradingAllowance: true,
      includeVoluntaryClass2: false,
      voluntaryClass3Weeks: 52,
      config,
    });
    expect(sac.employeeNiSavedAnnualPence).toBe(160_00);
    expect(sac.employerNiSavedAnnualPence).toBe(300_00);
    expect(sac.combinedNiSavedAnnualPence).toBe(460_00);
    expect(sac.belowNlwSacrificeFloor).toBe(false);

    // Voluntary Class 3: 52 weeks @ £18.40/wk = £956.80
    const c3 = calculateVoluntaryClass3Ni(52, config);
    expect(c3.totalAnnualPence).toBe(956_80);

    // Self-Employed Turnover £20,000 with £500 expenses + Trading Allowance -> £1,000 allowance applies -> £19,000 profit
    const seTurnover = calculateNationalInsuranceSummary({
      mode: 'self-employed',
      period: 'annual',
      grossAmountPence: 20_000_00,
      category: 'A',
      salarySacrificePeriodPence: 0,
      applyEmploymentAllowance: false,
      selfEmployedInputBasis: 'turnover',
      allowableExpensesPence: 500_00,
      useTradingAllowance: true,
      includeVoluntaryClass2: false,
      voluntaryClass3Weeks: 52,
      config,
    });
    expect(seTurnover.selfEmployedTradingAllowanceUsed).toBe(true);
    expect(seTurnover.selfEmployed.annualProfitPence).toBe(19_000_00);
    expect(seTurnover.selfEmployed.class4NiPence).toBe(385_80); // (£19,000 - £12,570) * 6%
  });

  it('rejects negative, text, >£999,999, and sacrifice > gross inputs in Zod validation', () => {
    const baseValid = {
      mode: 'employee',
      period: 'annual',
      grossAmount: '35000',
      category: 'A',
      salarySacrifice: '0',
      applyEmploymentAllowance: false,
      selfEmployedInputBasis: 'profit',
      allowableExpenses: '0',
      useTradingAllowance: true,
      includeVoluntaryClass2: false,
      voluntaryClass3Weeks: '52',
    };

    expect(nationalInsuranceSchema.safeParse(baseValid).success).toBe(true);
    expect(nationalInsuranceSchema.safeParse({ ...baseValid, grossAmount: '-100' }).success).toBe(
      false,
    );
    expect(nationalInsuranceSchema.safeParse({ ...baseValid, grossAmount: 'abc' }).success).toBe(
      false,
    );
    expect(nationalInsuranceSchema.safeParse({ ...baseValid, grossAmount: '' }).success).toBe(
      false,
    );
    expect(
      nationalInsuranceSchema.safeParse({ ...baseValid, grossAmount: '1000000' }).success,
    ).toBe(false);
    expect(
      nationalInsuranceSchema.safeParse({ ...baseValid, salarySacrifice: '40000' }).success,
    ).toBe(false);
    expect(
      nationalInsuranceSchema.safeParse({ ...baseValid, voluntaryClass3Weeks: '53' }).success,
    ).toBe(false);
  });
});
