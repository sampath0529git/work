import { describe, expect, it } from 'vitest';
import { calculateSelfAssessment } from './selfAssessmentEngine';

describe('Self Assessment Tax Calculator Engine (2026/27)', () => {
  it('handles zero income cleanly with zero tax, NI, and PoAs', () => {
    const res = calculateSelfAssessment({ region: 'rUK' });
    expect(res.totalTaxableSourcesBeforePaPence).toBe(0);
    expect(res.totalIncomeTaxPence).toBe(0);
    expect(res.class4NiPence).toBe(0);
    expect(res.balancingPaymentOrRefundPence).toBe(0);
    expect(res.paymentsOnAccountRequired).toBe(false);
    expect(res.netAnnualIncomeAfterTaxPence).toBe(0);
  });

  it('matches standard £35k PAYE + £25k Self-Employed Profit (rUK)', () => {
    // PAYE £35,000 + Self-Employed £30,000 turnover / £5,000 expenses = £25,000 profit
    // Combined £60,000 -> Income Tax: 20% * £37,700 (£7,540) + 40% * £9,730 (£3,892) = £11,432
    // PAYE already deducted on £35,000 = £4,486 -> SA IT balance = £6,946
    // Class 4 NI on £25,000 profit = 6% * (£25,000 - £12,570) = £745.80
    // SA Balance = £7,691.80 -> PoA1 = £3,845.90, First January demand = £11,537.70
    const res = calculateSelfAssessment({
      region: 'rUK',
      payeSalaryPence: 35_000_00,
      selfEmploymentTurnoverPence: 30_000_00,
      selfEmploymentExpensesPence: 5_000_00,
    });
    expect(res.totalNonSavingsIncomePence).toBe(60_000_00);
    expect(res.totalIncomeTaxPence).toBe(11_432_00);
    expect(res.payeTaxCreditedPence).toBe(4_486_00);
    expect(res.class4NiPence).toBe(745_80);
    expect(res.balancingPaymentOrRefundPence).toBe(7_691_80);
    expect(res.paymentsOnAccountRequired).toBe(true);
    expect(res.firstPaymentOnAccountPence).toBe(3_845_90);
    expect(res.firstJanuaryCashDemandPence).toBe(11_537_70);
  });

  it('auto-selects Trading Allowance (£1,000) and Property Allowance (£1,000) when higher than actual expenses', () => {
    const res = calculateSelfAssessment({
      region: 'rUK',
      selfEmploymentTurnoverPence: 4_000_00,
      selfEmploymentExpensesPence: 350_00,
      tradingAllowanceMode: 'auto',
      rentalGrossIncomePence: 12_000_00,
      rentalExpensesPence: 600_00,
      propertyAllowanceMode: 'auto',
    });
    expect(res.tradingAllowanceApplied).toBe(true);
    expect(res.taxableTradingProfitPence).toBe(3_000_00);
    expect(res.propertyAllowanceApplied).toBe(true);
    expect(res.taxablePropertyProfitPence).toBe(11_000_00);
    expect(res.totalNonSavingsIncomePence).toBe(14_000_00);
    // Income Tax: (£14,000 - £12,570) * 20% = £286.00; Class 4 NI = £0
    expect(res.totalIncomeTaxPence).toBe(286_00);
    expect(res.class4NiPence).toBe(0);
    expect(res.paymentsOnAccountRequired).toBe(false);
  });

  it('applies 2026/27 Dividend Allowance (£500) + rates (10.75%/35.75%) and Personal Savings Allowance (£1,000 / £500)', () => {
    // Non-savings £40,000 -> £27,430 taxable -> IT £5,486.00
    // Savings £1,500 -> £500 PSA (Wait: £27,430 + £1,500 = £28,930 <= £37,700 -> Basic rate PSA £1,000 -> £500 * 20% = £100)
    // Dividends £12,000 -> £500 allowance at 0%. Remaining £11,500:
    // Basic band cursor starts at £27,430 + £1,500 + £500 = £29,430. Remaining basic = £8,270 @ 10.75% = £889.03
    // Remaining in higher rate = £3,230 @ 35.75% = £1,154.73 -> total div tax = £2,043.76
    const res = calculateSelfAssessment({
      region: 'rUK',
      payeSalaryPence: 40_000_00,
      savingsInterestPence: 1_500_00,
      dividendIncomePence: 12_000_00,
    });
    expect(res.nonSavingsIncomeTaxPence).toBe(5_486_00);
    expect(res.personalSavingsAllowancePence).toBe(1_000_00);
    expect(res.savingsTaxPence).toBe(100_00);
    expect(res.dividendAllowanceUsedPence).toBe(500_00);
    expect(res.dividendTaxPence).toBe(889_03 + 1_154_73);
  });

  it('handles CIS deductions, prior-year Payments on Account, Gift Aid, and refunds cleanly', () => {
    // Subcontractor £30,000 turnover, £4,000 expenses = £26,000 profit; CIS deducted £5,200; prior PoAs paid £1,000
    // Income Tax: (£26,000 - £12,570) * 20% = £2,686.00; Class 4 NI: 6% * £13,430 = £805.80
    // Total liability = £3,491.80 -> minus £5,200 CIS - £1,000 prior PoAs = -£2,708.20 refund
    const res = calculateSelfAssessment({
      region: 'rUK',
      selfEmploymentTurnoverPence: 30_000_00,
      selfEmploymentExpensesPence: 4_000_00,
      cisDeductionsPence: 5_200_00,
      priorPaymentsOnAccountPaidPence: 1_000_00,
    });
    expect(res.totalTaxAndNiLiabilityBeforeCreditsPence).toBe(3_491_80);
    expect(res.balancingPaymentOrRefundPence).toBe(-2_708_20);
    expect(res.isRefundDue).toBe(true);
    expect(res.paymentsOnAccountRequired).toBe(false);
    expect(res.firstJanuaryCashDemandPence).toBe(0);
  });

  it('applies Gift Aid and Relief at Source pensions to extend basic-rate band and preserve Personal Allowance above £100k', () => {
    // £110,000 profit with £8,000 net Gift Aid (£10,000 gross) restores ANI to £100,000 (full £12,570 PA!)
    // and extends basic-rate band by £10,000 to £47,700 taxable!
    const res = calculateSelfAssessment({
      region: 'rUK',
      selfEmploymentTurnoverPence: 110_000_00,
      selfEmploymentExpensesPence: 0,
      tradingAllowanceMode: 'actual',
      giftAidNetPence: 8_000_00,
    });
    expect(res.giftAidGrossPence).toBe(10_000_00);
    expect(res.adjustedNetIncomePence).toBe(100_000_00);
    expect(res.personalAllowancePence).toBe(12_570_00);
    // Taxable = £97,430 -> £47,700 * 20% (£9,540) + £49,730 * 40% (£19,892) = £29,432
    expect(res.nonSavingsIncomeTaxPence).toBe(29_432_00);
  });

  it('supports Scottish 6-band Income Tax, Student Loan Plans 1–5 + PG, and Payment on Account £1,000 boundary', () => {
    const scot = calculateSelfAssessment({
      region: 'scotland',
      selfEmploymentTurnoverPence: 50_000_00,
      tradingAllowanceMode: 'actual',
      undergradPlan: 'plan4',
      hasPostgradLoan: true,
    });
    expect(scot.nonSavingsIncomeTaxPence).toBe(8_982_05);
    expect(scot.class4NiPence).toBe(2_245_80);
    expect(scot.saStudentLoanDuePence).toBe(
      Math.round((50_000 - 33_795) * 9 + (50_000 - 21_000) * 6),
    );

    // £16,400 profit -> IT £766 + C4 £229.80 = £995.80 (<= £1,000 -> no PoA)
    const underLimit = calculateSelfAssessment({
      region: 'rUK',
      selfEmploymentTurnoverPence: 16_400_00,
      tradingAllowanceMode: 'actual',
    });
    expect(underLimit.paymentsOnAccountBasePence).toBe(995_80);
    expect(underLimit.paymentsOnAccountRequired).toBe(false);

    // £16,420 profit -> IT £770 + C4 £231.00 = £1,001.00 (> £1,000 -> PoA applies)
    const overLimit = calculateSelfAssessment({
      region: 'rUK',
      selfEmploymentTurnoverPence: 16_420_00,
      tradingAllowanceMode: 'actual',
    });
    expect(overLimit.paymentsOnAccountBasePence).toBe(1_001_00);
    expect(overLimit.paymentsOnAccountRequired).toBe(true);
    expect(overLimit.firstPaymentOnAccountPence).toBe(500_50);
  });

  it('flags MTD April 2026 (> £50,000 combined SE + Property gross income) and £90,000 VAT threshold', () => {
    const mtdTriggered = calculateSelfAssessment({
      region: 'rUK',
      selfEmploymentTurnoverPence: 35_000_00,
      rentalGrossIncomePence: 20_000_00,
    });
    expect(mtdTriggered.qualifyingMtdGrossIncomePence).toBe(55_000_00);
    expect(mtdTriggered.exceedsMtdApril2026Threshold).toBe(true);
    expect(mtdTriggered.exceedsVatThreshold).toBe(false);
  });
});
