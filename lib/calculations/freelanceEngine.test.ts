import { describe, expect, it } from 'vitest';
import { calculateFreelanceTax } from './freelanceEngine';

describe('Freelance Tax Calculation Engine (2026/27 Verified UK Rules)', () => {
  it('Test 1: Normal £45,000 freelance profit scenario matches manual UK calculation', () => {
    const res = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 45_000_00,
      region: 'rUK',
    });

    // Taxable above £12,570 = £32,430
    // Income Tax 20% * 32,430 = £6,486.00 (648600)
    // Class 4 NI 6% * 32,430 = £1,945.80 (194580)
    // Total = £8,431.80 (843180), Net = £36,568.20 (3656820)
    expect(res.tax.taxableSelfEmployedProfitPence).toBe(4_500_000);
    expect(res.tax.saIncomeTaxDuePence).toBe(648_600);
    expect(res.tax.class4NiPence).toBe(194_580);
    expect(res.tax.estimatedSelfAssessmentDuePence).toBe(843_180);
    expect(res.tax.netSelfEmployedProfitAfterTaxPence).toBe(3_656_820);
    expect(res.tax.quarterlySetAsidePence).toBe(Math.round(843_180 / 4));
    expect(res.tax.monthlySetAsidePence).toBe(Math.round(843_180 / 12));
    expect(res.tax.weeklySetAsidePence).toBe(Math.round(843_180 / 52));
    expect(res.tax.paymentsOnAccountRequired).toBe(true);
    expect(res.tax.suggestedFirstPaymentOnAccountPence).toBe(421_590);
    expect(res.tax.effectiveRateOnProfit).toBeCloseTo(843_180 / 4_500_000, 6);
  });

  it('Test 2: Day-rate conversion (£450/day × 5 days × 46 weeks = £103,500) triggers PA taper & VAT/MTD', () => {
    const res = calculateFreelanceTax({
      incomeMode: 'day-rate',
      dayRatePence: 450_00,
      daysPerWeek: 5,
      weeksPerYear: 46,
      allowableExpensesPence: 3_500_00,
      expenseMode: 'actual',
      region: 'rUK',
    });

    expect(res.derivedGrossTurnoverPence).toBe(10_350_000);
    expect(res.billableDaysPerYear).toBe(230);
    expect(res.tax.taxableSelfEmployedProfitPence).toBe(10_000_000); // £100,000 exact
    expect(res.tax.personalAllowancePence).toBe(1_257_000); // Not yet tapered at £100k exact
    expect(res.tax.exceedsVatThreshold).toBe(true); // £103,500 > £90,000
    expect(res.tax.exceedsMtdApril2026Threshold).toBe(true); // £103,500 > £50,000
  });

  it('Test 3: Hourly-rate conversion (£35/hr × 37.5 hrs × 46 weeks = £60,375)', () => {
    const res = calculateFreelanceTax({
      incomeMode: 'hourly-rate',
      hourlyRatePence: 35_00,
      hoursPerWeek: 37.5,
      weeksPerYear: 46,
      allowableExpensesPence: 500_00,
      expenseMode: 'auto',
      region: 'rUK',
    });

    expect(res.derivedGrossTurnoverPence).toBe(6_037_500); // £60,375
    expect(res.tax.tradingAllowanceApplied).toBe(true); // £1,000 > £500
    expect(res.tax.taxableSelfEmployedProfitPence).toBe(5_937_500);
    expect(res.tax.exceedsMtdApril2026Threshold).toBe(true);
    expect(res.tax.exceedsVatThreshold).toBe(false);
  });

  it('Test 4: Zero income & negative profit edge cases yield £0 tax and £0 NI', () => {
    const zero = calculateFreelanceTax({
      incomeMode: 'turnover',
      annualTurnoverPence: 0,
      allowableExpensesPence: 0,
      region: 'rUK',
    });
    expect(zero.tax.taxableSelfEmployedProfitPence).toBe(0);
    expect(zero.tax.estimatedSelfAssessmentDuePence).toBe(0);
    expect(zero.tax.netSelfEmployedProfitAfterTaxPence).toBe(0);
    expect(zero.tax.paymentsOnAccountRequired).toBe(false);

    const loss = calculateFreelanceTax({
      incomeMode: 'turnover',
      annualTurnoverPence: 4_000_00,
      allowableExpensesPence: 6_500_00,
      expenseMode: 'actual',
      region: 'rUK',
    });
    expect(loss.tax.hasTradingLoss).toBe(true);
    expect(loss.tax.taxableSelfEmployedProfitPence).toBe(0);
    expect(loss.tax.estimatedSelfAssessmentDuePence).toBe(0);
  });

  it('Test 5: Exact £1,000 Trading Allowance & £12,570 / £50,270 / £125,140 boundaries', () => {
    const taExact = calculateFreelanceTax({
      incomeMode: 'turnover',
      annualTurnoverPence: 1_000_00,
      allowableExpensesPence: 0,
      expenseMode: 'auto',
      region: 'rUK',
    });
    expect(taExact.tax.tradingAllowanceApplied).toBe(true);
    expect(taExact.tax.taxableSelfEmployedProfitPence).toBe(0);

    const paEdge = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 12_570_00,
      region: 'rUK',
    });
    expect(paEdge.tax.saIncomeTaxDuePence).toBe(0);
    expect(paEdge.tax.class4NiPence).toBe(0);
    expect(paEdge.tax.class2CreditProtected).toBe(true);

    const upperEdge = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 50_270_00,
      region: 'rUK',
    });
    // Income Tax 20% * 37,700 = £7,540.00; Class 4 6% * 37,700 = £2,262.00
    expect(upperEdge.tax.saIncomeTaxDuePence).toBe(754_000);
    expect(upperEdge.tax.class4NiPence).toBe(226_200);

    const taper125139 = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 125_139_00,
      region: 'rUK',
    });
    expect(taper125139.tax.personalAllowancePence).toBe(50); // £0.50 left

    const taper125140 = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 125_140_00,
      region: 'rUK',
    });
    expect(taper125140.tax.personalAllowancePence).toBe(0);
  });

  it('Test 6: Student Loan thresholds (Plans 1, 2, 4, 5 & Postgrad) verified for 2026/27', () => {
    const p1 = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 36_900_00, // £10,000 above Plan 1 £26,900
      undergradPlan: 'plan1',
      region: 'rUK',
    });
    expect(p1.tax.saStudentLoanDuePence).toBe(90_000); // £900

    const p2 = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 39_385_00, // £10,000 above Plan 2 £29,385
      undergradPlan: 'plan2',
      region: 'rUK',
    });
    expect(p2.tax.saStudentLoanDuePence).toBe(90_000);

    const p4 = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 43_795_00, // £10,000 above Plan 4 £33,795
      undergradPlan: 'plan4',
      region: 'scotland',
    });
    expect(p4.tax.saStudentLoanDuePence).toBe(90_000);

    const p5 = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 35_000_00, // £10,000 above Plan 5 £25,000
      undergradPlan: 'plan5',
      hasPostgradLoan: true, // + £14,000 above £21,000 @ 6% = £840
      region: 'rUK',
    });
    expect(p5.tax.saStudentLoanDuePence).toBe(174_000); // £900 + £840 = £1,740
  });

  it('Test 7: Voluntary Class 2 NI (£3.65/week) & PoA £1,000 trigger', () => {
    const lowProfitVoluntary = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 6_500_00,
      includeVoluntaryClass2: true,
      region: 'rUK',
    });
    expect(lowProfitVoluntary.tax.class2CreditProtected).toBe(false);
    expect(lowProfitVoluntary.tax.class2VoluntaryPence).toBe(18_980); // £189.80

    // Just below PoA trigger: £16,416 profit => £3,846 above £12,570 => 26% = £999.96 (<= £1,000)
    const belowPoa = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 16_416_00,
      region: 'rUK',
    });
    expect(belowPoa.tax.paymentsOnAccountBasePence).toBe(99_996);
    expect(belowPoa.tax.paymentsOnAccountRequired).toBe(false);

    // Above PoA trigger: £16,420 profit => £3,850 above £12,570 => 26% = £1,001.00 (> £1,000)
    const abovePoa = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 16_420_00,
      region: 'rUK',
    });
    expect(abovePoa.tax.paymentsOnAccountBasePence).toBe(100_100);
    expect(abovePoa.tax.paymentsOnAccountRequired).toBe(true);
    expect(abovePoa.tax.suggestedFirstPaymentOnAccountPence).toBe(50_050);
  });

  it('Test 8: Ltd Company & Inside IR35 comparisons + Side-Hustle PAYE stacking', () => {
    const compared = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 70_000_00,
      region: 'rUK',
      compareLtd: true,
      compareInsideIr35: true,
    });

    expect(compared.ltdComparison).not.toBeNull();
    expect(compared.ltdComparison?.directorSalaryPence).toBe(1_257_000);
    expect(compared.ltdComparison?.employerNiPence).toBe(113_550); // 15% of (£12,570 - £5,000)
    expect(compared.insideIr35Estimate).not.toBeNull();
    expect(
      (compared.insideIr35Estimate?.deemedGrossPayeSalaryPence ?? 0) +
        (compared.insideIr35Estimate?.employerNiPence ?? 0),
    ).toBeLessThanOrEqual(7_000_000);

    const sideHustle = calculateFreelanceTax({
      incomeMode: 'profit',
      directProfitPence: 15_000_00,
      payeSalaryPence: 40_000_00,
      region: 'rUK',
    });
    // Combined = £55,000; PAYE uses full PA + part of basic rate; Class 4 NI strictly on £15,000 (6% * £2,430 = £145.80)
    expect(sideHustle.tax.class4NiPence).toBe(14_580);
    expect(sideHustle.tax.saIncomeTaxDuePence).toBeGreaterThan(300_000); // Includes 40% slice over £50,270
  });
});
