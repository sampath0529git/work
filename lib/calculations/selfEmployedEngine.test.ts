import { describe, expect, it } from 'vitest';
import { calculateSelfEmployedTax } from './selfEmployedEngine';

function calcProfit(
  profitPounds: number,
  overrides: Partial<Parameters<typeof calculateSelfEmployedTax>[0]> = {},
) {
  return calculateSelfEmployedTax({
    taxYearId: '2026-27',
    inputMode: 'profit',
    directProfitPence: Math.round(profitPounds * 100),
    annualTurnoverPence: Math.round(profitPounds * 100),
    allowableExpensesPence: 0,
    region: 'rUK',
    undergradPlan: 'none',
    hasPostgradLoan: false,
    studentLoanRoundToWholePounds: false,
    ...overrides,
  });
}

describe('Self-Employed Tax Calculator Engine (2026/27)', () => {
  it('Test 1: Profit £30,000 (England/Wales/NI)', () => {
    const res = calcProfit(30_000);
    expect(res.saIncomeTaxDuePence).toBe(3_486_00);
    expect(res.class4NiPence).toBe(1_045_80);
    expect(res.estimatedSelfAssessmentDuePence).toBe(4_531_80);
    expect(res.netSelfEmployedProfitAfterTaxPence).toBe(25_468_20);
  });

  it('Test 2: Profit £45,000 (England/Wales/NI)', () => {
    const res = calcProfit(45_000);
    expect(res.saIncomeTaxDuePence).toBe(6_486_00);
    expect(res.class4NiPence).toBe(1_945_80);
    expect(res.estimatedSelfAssessmentDuePence).toBe(8_431_80);
  });

  it('Test 3: Profit £56,000 (England/Wales/NI)', () => {
    const res = calcProfit(56_000);
    expect(res.saIncomeTaxDuePence).toBe(9_832_00);
    expect(res.class4NiPence).toBe(2_376_60);
    expect(res.estimatedSelfAssessmentDuePence).toBe(12_208_60);
  });

  it('Test 4: Profit £60,000 (England/Wales/NI)', () => {
    const res = calcProfit(60_000);
    expect(res.saIncomeTaxDuePence).toBe(11_432_00);
    expect(res.class4NiPence).toBe(2_456_60);
    expect(res.estimatedSelfAssessmentDuePence).toBe(13_888_60);
    expect(res.netSelfEmployedProfitAfterTaxPence).toBe(46_111_40);
  });

  it('Test 5: Profit £110,000 with tapered Personal Allowance (£7,570)', () => {
    const res = calcProfit(110_000);
    expect(res.personalAllowancePence).toBe(7_570_00);
    expect(res.nonSavingsTaxablePence).toBe(102_430_00);
    expect(res.saIncomeTaxDuePence).toBe(33_432_00);
    expect(res.class4NiPence).toBe(3_456_60);
    expect(res.estimatedSelfAssessmentDuePence).toBe(36_888_60);
  });

  it('Test 6: Profit £130,000 with nil Personal Allowance', () => {
    const res = calcProfit(130_000);
    expect(res.personalAllowancePence).toBe(0);
    expect(res.saIncomeTaxDuePence).toBe(44_703_00);
    expect(res.class4NiPence).toBe(3_856_60);
    expect(res.estimatedSelfAssessmentDuePence).toBe(48_559_60);
  });

  it('Test 7: Scotland, profit £50,000', () => {
    const res = calcProfit(50_000, { region: 'scotland' });
    expect(res.saIncomeTaxDuePence).toBe(8_982_05);
    expect(res.class4NiPence).toBe(2_245_80);
    expect(res.estimatedSelfAssessmentDuePence).toBe(11_227_85);
  });

  it('Test 8: Profit £35,000 with Plan 2 Student Loan', () => {
    const res = calcProfit(35_000, { undergradPlan: 'plan2' });
    expect(res.saIncomeTaxDuePence).toBe(4_486_00);
    expect(res.class4NiPence).toBe(1_345_80);
    expect(res.saStudentLoanDuePence).toBe(505_35);
    expect(res.estimatedSelfAssessmentDuePence).toBe(6_337_15);
  });

  it('Test 9: Salary £30,000 plus profit £20,000 (England)', () => {
    const res = calcProfit(20_000, { payeSalaryPence: 30_000_00 });
    expect(res.totalIncomeTaxPence).toBe(7_486_00);
    expect(res.payeIncomeTaxEstimatePence).toBe(3_486_00);
    expect(res.saIncomeTaxDuePence).toBe(4_000_00);
    expect(res.class4NiPence).toBe(445_80);
  });

  it('Test 10: Salary £45,000 plus profit £20,000 (England)', () => {
    const res = calcProfit(20_000, { payeSalaryPence: 45_000_00 });
    expect(res.totalIncomeTaxPence).toBe(13_432_00);
    expect(res.payeIncomeTaxEstimatePence).toBe(6_486_00);
    expect(res.saIncomeTaxDuePence).toBe(6_946_00);
    expect(res.class4NiPence).toBe(445_80);
  });

  it('Test 11: Exact threshold boundaries (£0, £7,000, £7,105, £12,570, £12,571, £50,270, £50,271, £100,000, £125,140)', () => {
    const r0 = calcProfit(0);
    expect(r0.estimatedSelfAssessmentDuePence).toBe(0);
    expect(r0.class2CreditProtected).toBe(false);

    const r7000 = calcProfit(7_000);
    expect(r7000.class4NiPence).toBe(0);
    expect(r7000.saIncomeTaxDuePence).toBe(0);
    expect(r7000.class2CreditProtected).toBe(false);

    const r7105 = calcProfit(7_105);
    expect(r7105.class4NiPence).toBe(0);
    expect(r7105.class2CreditProtected).toBe(true);

    const r12570 = calcProfit(12_570);
    expect(r12570.saIncomeTaxDuePence).toBe(0);
    expect(r12570.class4NiPence).toBe(0);

    const r12571 = calcProfit(12_571);
    expect(r12571.saIncomeTaxDuePence).toBe(20);
    expect(r12571.class4NiPence).toBe(6);

    const r50270 = calcProfit(50_270);
    expect(r50270.saIncomeTaxDuePence).toBe(7_540_00);
    expect(r50270.class4NiPence).toBe(2_262_00);
    expect(r50270.marginalRateOnNextPound).toBeCloseTo(0.42, 4);

    const r50271 = calcProfit(50_271);
    expect(r50271.saIncomeTaxDuePence).toBe(7_540_40);
    expect(r50271.class4NiPence).toBe(2_262_02);

    const r100000 = calcProfit(100_000);
    expect(r100000.personalAllowancePence).toBe(12_570_00);
    expect(r100000.saIncomeTaxDuePence).toBe(27_432_00);

    const r125140 = calcProfit(125_140);
    expect(r125140.personalAllowancePence).toBe(0);
    expect(r125140.saIncomeTaxDuePence).toBe(42_516_00);
  });

  it('Test 12: Trading allowance (£1,000 turnover full relief; £2,500 turnover with £500 expenses auto-picks £1,000)', () => {
    const fullRelief = calculateSelfEmployedTax({
      taxYearId: '2026-27',
      inputMode: 'turnover',
      annualTurnoverPence: 1_000_00,
      allowableExpensesPence: 0,
      expenseMode: 'auto',
      region: 'rUK',
    });
    expect(fullRelief.tradingAllowanceApplied).toBe(true);
    expect(fullRelief.taxableSelfEmployedProfitPence).toBe(0);
    expect(fullRelief.estimatedSelfAssessmentDuePence).toBe(0);

    const autoPick = calculateSelfEmployedTax({
      taxYearId: '2026-27',
      inputMode: 'turnover',
      annualTurnoverPence: 2_500_00,
      allowableExpensesPence: 500_00,
      expenseMode: 'auto',
      region: 'rUK',
    });
    expect(autoPick.tradingAllowanceApplied).toBe(true);
    expect(autoPick.taxableSelfEmployedProfitPence).toBe(1_500_00);
  });

  it('Test 13: Payments on Account for Test 1 (£2,265.90 / £6,797.70) and exempt when SA bill <= £1,000', () => {
    const test1 = calcProfit(30_000);
    expect(test1.paymentsOnAccountRequired).toBe(true);
    expect(test1.suggestedFirstPaymentOnAccountPence).toBe(2_265_90);
    expect(test1.firstJanuaryCashDemandPence).toBe(6_797_70);

    // Profit £16,400 -> Taxable £3,830 -> IT £766.00 + Class 4 £229.80 = £995.80 (<= £1,000)
    const underThreshold = calcProfit(16_400);
    expect(underThreshold.paymentsOnAccountBasePence).toBe(995_80);
    expect(underThreshold.paymentsOnAccountRequired).toBe(false);
    expect(underThreshold.suggestedFirstPaymentOnAccountPence).toBe(0);

    // Student loan does not push Income Tax + Class 4 <= £1,000 into Payments on Account
    const withStudentLoanOnlyPush = calcProfit(16_400, {
      hasPostgradLoan: false,
      undergradPlan: 'plan5',
    });
    expect(withStudentLoanOnlyPush.paymentsOnAccountRequired).toBe(false);
  });

  it('Trading loss (expenses > turnover) floors taxable profit at £0 and pension Relief at Source grosses up ÷ 0.8', () => {
    const lossRes = calculateSelfEmployedTax({
      taxYearId: '2026-27',
      inputMode: 'turnover',
      annualTurnoverPence: 10_000_00,
      allowableExpensesPence: 14_000_00,
      expenseMode: 'actual',
      region: 'rUK',
    });
    expect(lossRes.hasTradingLoss).toBe(true);
    expect(lossRes.taxableSelfEmployedProfitPence).toBe(0);
    expect(lossRes.estimatedSelfAssessmentDuePence).toBe(0);

    // Profit £60,000 with £8,000 net pension (£10,000 gross):
    // Basic-rate band extends by £10,000 to £47,700 taxable (£60,270 total), eliminating all 40% tax:
    // Income Tax = £47,430 * 20% = £9,486.00 (saves £1,946 higher-rate tax); Class 4 stays £2,456.60.
    const pensionRes = calcProfit(60_000, { pensionReliefAtSourceNetPence: 8_000_00 });
    expect(pensionRes.pensionGrossPence).toBe(10_000_00);
    expect(pensionRes.saIncomeTaxDuePence).toBe(9_486_00);
    expect(pensionRes.class4NiPence).toBe(2_456_60);
  });

  it('Test 14: Handles negative/zero inputs safely and maintains consistency across region and student loan switches', () => {
    const negDirect = calcProfit(-5_000);
    expect(negDirect.hasTradingLoss).toBe(true);
    expect(negDirect.taxableSelfEmployedProfitPence).toBe(0);
    expect(negDirect.estimatedSelfAssessmentDuePence).toBe(0);

    const scotThenRuk = [
      calcProfit(40_000, { region: 'scotland', undergradPlan: 'plan4', hasPostgradLoan: true }),
      calcProfit(40_000, { region: 'rUK', undergradPlan: 'plan2', hasPostgradLoan: false }),
      calcProfit(40_000, { region: 'scotland', undergradPlan: 'plan4', hasPostgradLoan: true }),
    ];
    expect(scotThenRuk[0]).toEqual(scotThenRuk[2]);
    expect(scotThenRuk[0].saStudentLoanDuePence).toBe(
      Math.round((40_000 - 33_795) * 9 + (40_000 - 21_000) * 6),
    );
    expect(scotThenRuk[1].saStudentLoanDuePence).toBe(Math.round((40_000 - 29_385) * 9));
  });
});
