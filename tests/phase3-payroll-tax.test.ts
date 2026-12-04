import { describe, expect, it } from 'vitest';
import { getTaxYearConfig } from '@/lib/tax/registry';
import { calculateIncomeTax } from '@/lib/calculations/incomeTax';
import {
  calculateClass1EmployeeNi,
  calculateClass1EmployerNi,
  calculateSelfEmployedNi,
} from '@/lib/calculations/nationalInsurance';
import { calculateEmployeePayroll } from '@/lib/calculations/payrollEngine';
import { calculateSelfEmployedTax } from '@/lib/calculations/selfEmployedEngine';
import { calculateStudentLoanRepayments } from '@/lib/calculations/studentLoan';

const config = getTaxYearConfig('2026-27');

describe('Phase 3 Income Tax (rUK & Scotland 2026/27)', () => {
  it('calculates rUK Income Tax accurately across zero, PA boundary, higher rate, £100k taper, and additional rate', () => {
    // £0
    expect(
      calculateIncomeTax({ grossTaxableSourcePence: 0, region: 'rUK', config }).totalIncomeTaxPence,
    ).toBe(0);

    // £12,570 exact PA
    expect(
      calculateIncomeTax({ grossTaxableSourcePence: 12_570_00, region: 'rUK', config })
        .totalIncomeTaxPence,
    ).toBe(0);

    // £12,570.05 (5p over PA -> 20% = 1p)
    expect(
      calculateIncomeTax({ grossTaxableSourcePence: 12_570_05, region: 'rUK', config })
        .totalIncomeTaxPence,
    ).toBe(1);

    // £50,270 exact basic rate ceiling -> £37,700 * 20% = £7,540.00
    expect(
      calculateIncomeTax({ grossTaxableSourcePence: 50_270_00, region: 'rUK', config })
        .totalIncomeTaxPence,
    ).toBe(7_540_00);

    // £50,271 -> £7,540.00 + £0.40 = £7,540.40
    expect(
      calculateIncomeTax({ grossTaxableSourcePence: 50_271_00, region: 'rUK', config })
        .totalIncomeTaxPence,
    ).toBe(7_540_40);

    // £100,000 exact taper start -> £7,540 + (£49,730 * 40% = £19,892) = £27,432.00
    const at100k = calculateIncomeTax({
      grossTaxableSourcePence: 100_000_00,
      region: 'rUK',
      config,
    });
    expect(at100k.personalAllowancePence).toBe(12_570_00);
    expect(at100k.totalIncomeTaxPence).toBe(27_432_00);

    // £110,000 -> PA reduced by £5,000 to £7,570; tax = £7,540 + (£64,730 * 40% = £25,892) = £33,432.00
    const at110k = calculateIncomeTax({
      grossTaxableSourcePence: 110_000_00,
      region: 'rUK',
      config,
    });
    expect(at110k.personalAllowancePence).toBe(7_570_00);
    expect(at110k.totalIncomeTaxPence).toBe(33_432_00);

    // £125,140 -> PA = £0; tax = £7,540 + (£87,440 * 40% = £34,976) = £42,516.00
    const at125140 = calculateIncomeTax({
      grossTaxableSourcePence: 125_140_00,
      region: 'rUK',
      config,
    });
    expect(at125140.personalAllowancePence).toBe(0);
    expect(at125140.totalIncomeTaxPence).toBe(42_516_00);

    // £135,140 -> £42,516 + (£10,000 * 45% = £4,500) = £47,016.00
    expect(
      calculateIncomeTax({ grossTaxableSourcePence: 135_140_00, region: 'rUK', config })
        .totalIncomeTaxPence,
    ).toBe(47_016_00);
  });

  it('calculates Scottish Income Tax 2026/27 bands accurately and handles S/BR/NT/K tax codes', () => {
    // £16,537 -> £3,967 * 19% = £753.73
    expect(
      calculateIncomeTax({ grossTaxableSourcePence: 16_537_00, region: 'scotland', config })
        .totalIncomeTaxPence,
    ).toBe(753_73);

    // £29,526 -> £753.73 + (£12,989 * 20% = £2,597.80) = £3,351.53
    expect(
      calculateIncomeTax({ grossTaxableSourcePence: 29_526_00, region: 'scotland', config })
        .totalIncomeTaxPence,
    ).toBe(3_351_53);

    // £43,662 -> £3,351.53 + (£14,136 * 21% = £2,968.56) = £6,320.09
    expect(
      calculateIncomeTax({ grossTaxableSourcePence: 43_662_00, region: 'scotland', config })
        .totalIncomeTaxPence,
    ).toBe(6_320_09);

    // £60,000 -> £6,320.09 + (£16,338 * 42% = £6,861.96) = £13,182.05
    expect(
      calculateIncomeTax({ grossTaxableSourcePence: 60_000_00, region: 'scotland', config })
        .totalIncomeTaxPence,
    ).toBe(13_182_05);

    // £125,140 -> £753.73 + £2,597.80 + £2,968.56 + £13,161.96 + (£62,710 * 45% = £28,219.50) = £47,701.55
    expect(
      calculateIncomeTax({ grossTaxableSourcePence: 125_140_00, region: 'scotland', config })
        .totalIncomeTaxPence,
    ).toBe(47_701_55);

    // Special tax codes: BR (20% flat), NT (0%), K500 (+£5,000 taxable)
    expect(
      calculateIncomeTax({
        grossTaxableSourcePence: 20_000_00,
        region: 'rUK',
        taxCode: 'BR',
        config,
      }).totalIncomeTaxPence,
    ).toBe(4_000_00);

    expect(
      calculateIncomeTax({
        grossTaxableSourcePence: 20_000_00,
        region: 'rUK',
        taxCode: 'NT',
        config,
      }).totalIncomeTaxPence,
    ).toBe(0);

    expect(
      calculateIncomeTax({
        grossTaxableSourcePence: 20_000_00,
        region: 'rUK',
        taxCode: 'K500',
        config,
      }).totalIncomeTaxPence,
    ).toBe(5_000_00); // (£20,000 + £5,000) * 20% = £5,000
  });
});

describe('Phase 3 National Insurance & Student Loans (2026/27)', () => {
  it('separates Class 1 Employee, Class 1 Employer (15% / £5,000 ST / £10,500 EA), and Class 4/2 Self-Employed NI', () => {
    // Class 1 Employee: £50,270 -> (£50,270 - £12,570) * 8% = £3,016.00
    expect(calculateClass1EmployeeNi(50_270_00, 'annual', config).periodNiPence).toBe(3_016_00);
    // £60,270 -> £3,016 + (£10,000 * 2%) = £3,216.00
    expect(calculateClass1EmployeeNi(60_270_00, 'annual', config).periodNiPence).toBe(3_216_00);
    // Monthly £3,000 -> (£3,000 - £1,048) * 8% = £156.16
    expect(calculateClass1EmployeeNi(3_000_00, 'monthly', config).periodNiPence).toBe(156_16);
    // Weekly £500 -> (£500 - £242) * 8% = £20.64
    expect(calculateClass1EmployeeNi(500_00, 'weekly', config).periodNiPence).toBe(20_64);

    // Class 1 Employer: £35,000 Cat A -> (£35,000 - £5,000) * 15% = £4,500.00
    expect(
      calculateClass1EmployerNi(35_000_00, 'annual', 'A', false, config).annualEmployerNiDuePence,
    ).toBe(4_500_00);

    // Under-21 Cat M on £35,000 -> £0
    expect(
      calculateClass1EmployerNi(35_000_00, 'annual', 'M', false, config).annualEmployerNiDuePence,
    ).toBe(0);

    // Apprentice <25 Cat H on £60,270 -> (£10,000 * 15%) = £1,500.00
    expect(
      calculateClass1EmployerNi(60_270_00, 'annual', 'H', false, config).annualEmployerNiDuePence,
    ).toBe(1_500_00);

    // £100,000 Cat A with £10,500 Employment Allowance -> £14,250 - £10,500 = £3,750.00
    expect(
      calculateClass1EmployerNi(100_000_00, 'annual', 'A', true, config).annualEmployerNiDuePence,
    ).toBe(3_750_00);

    // Self-Employed Class 4 & Class 2:
    const lowProfit = calculateSelfEmployedNi(6_000_00, true, config);
    expect(lowProfit.class4NiPence).toBe(0);
    expect(lowProfit.class2CreditProtected).toBe(false);
    expect(lowProfit.class2VoluntaryAnnualPence).toBe(189_80); // 52 * £3.65

    const atSpt = calculateSelfEmployedNi(7_105_00, true, config);
    expect(atSpt.class2CreditProtected).toBe(true);
    expect(atSpt.class2VoluntaryAnnualPence).toBe(0);

    const at60270 = calculateSelfEmployedNi(60_270_00, false, config);
    expect(at60270.class4NiPence).toBe(2_462_00); // £37,700 * 6% (£2,262) + £10,000 * 2% (£200)
  });

  it('calculates Student Loan Plans 1, 2, 4, 5 and Postgraduate simultaneous repayments for 2026/27', () => {
    expect(calculateStudentLoanRepayments(30_000_00, 'plan1', false, config).totalAnnualPence).toBe(
      279_00,
    );
    expect(calculateStudentLoanRepayments(30_000_00, 'plan5', false, config).totalAnnualPence).toBe(
      450_00,
    );
    // Plan 2 (£29,385) + Postgrad (£21,000) on £40,000 -> £955 + £1,140 = £2,095
    const dual = calculateStudentLoanRepayments(40_000_00, 'plan2', true, config);
    expect(dual.undergradAnnualPence).toBe(955_00);
    expect(dual.postgradAnnualPence).toBe(1_140_00);
    expect(dual.totalAnnualPence).toBe(2_095_00);
  });
});

describe('Phase 3 Shared Payroll & Self-Employed Engines', () => {
  it('matches Net Pay and Relief at Source net pay to the penny and shows NI savings under Salary Sacrifice', () => {
    const netPay = calculateEmployeePayroll({
      annualGrossSalaryPence: 60_000_00,
      region: 'rUK',
      pensionMethod: 'net-pay',
      employeePensionPercent: 5,
    });

    const reliefAtSource = calculateEmployeePayroll({
      annualGrossSalaryPence: 60_000_00,
      region: 'rUK',
      pensionMethod: 'relief-at-source',
      employeePensionPercent: 5,
    });

    const salarySacrifice = calculateEmployeePayroll({
      annualGrossSalaryPence: 60_000_00,
      region: 'rUK',
      pensionMethod: 'salary-sacrifice',
      employeePensionPercent: 5,
    });

    expect(netPay.netTakeHomeAnnualPence).toBe(43_557_40);
    expect(reliefAtSource.netTakeHomeAnnualPence).toBe(43_557_40);
    expect(salarySacrifice.netTakeHomeAnnualPence).toBe(43_617_40); // £60.00 NI saved
  });

  it('models EV salary sacrifice with 4% 2026/27 BIK rate', () => {
    const ev = calculateEmployeePayroll({
      annualGrossSalaryPence: 50_000_00,
      region: 'rUK',
      evSalarySacrificeAnnualPence: 5_000_00,
      evListPricePence: 40_000_00,
    });

    expect(ev.contractualGrossAfterSacrificePence).toBe(45_000_00);
    expect(ev.evBikTaxableBenefitPence).toBe(1_600_00); // 4% of £40,000
    // Taxable income: £45,000 + £1,600 - £12,570 = £34,030 -> 20% = £6,806.00
    expect(ev.incomeTaxAnnualPence).toBe(6_806_00);
  });

  it('calculates sole trader turnover -> taxable profit -> tax, Class 4 NI, and Payments on Account', () => {
    const soleTrader = calculateSelfEmployedTax({
      annualTurnoverPence: 65_000_00,
      allowableExpensesPence: 15_000_00,
      region: 'rUK',
    });

    expect(soleTrader.taxableSelfEmployedProfitPence).toBe(50_000_00);
    // Income Tax on £50,000: (£50,000 - £12,570) * 20% = £7,486.00
    expect(soleTrader.totalIncomeTaxPence).toBe(7_486_00);
    // Class 4 NI on £50,000: (£50,000 - £12,570) * 6% = £2,245.80
    expect(soleTrader.class4NiPence).toBe(2_245_80);
    expect(soleTrader.estimatedSelfAssessmentDuePence).toBe(9_731_80);
    expect(soleTrader.paymentsOnAccountRequired).toBe(true);
    expect(soleTrader.suggestedFirstPaymentOnAccountPence).toBe(4_865_90);
  });
});
