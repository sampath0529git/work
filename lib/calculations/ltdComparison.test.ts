import { describe, expect, it } from 'vitest';
import { calculateCorporationTaxPence, calculateLtdComparison } from './ltdComparison';
import { calculateSelfEmployedTax } from './selfEmployedEngine';

describe('Limited Company vs Sole Trader Comparison Engine (2026/27)', () => {
  it('computes 2026/27 Corporation Tax boundaries (19% <= £50k, Marginal Relief £50k–£250k, 25% >= £250k)', () => {
    expect(calculateCorporationTaxPence(0).corpTaxPence).toBe(0);
    expect(calculateCorporationTaxPence(50_000_00).corpTaxPence).toBe(9_500_00);
    // At £100,000: 25% * 100k - (250k - 100k) * 3/200 = 25,000 - 2,250 = £22,750
    expect(calculateCorporationTaxPence(100_000_00).corpTaxPence).toBe(22_750_00);
    expect(calculateCorporationTaxPence(250_000_00).corpTaxPence).toBe(62_500_00);
    expect(calculateCorporationTaxPence(300_000_00).corpTaxPence).toBe(75_000_00);
  });

  it('maintains conservation of total cash (totalTaxAndNi + netTakeHome === tradingProfit) across profit levels', () => {
    for (const profitPounds of [0, 8_000, 30_000, 50_000, 80_000, 120_000, 280_000]) {
      const res = calculateLtdComparison({
        tradingProfitPence: profitPounds * 100,
        region: 'rUK',
      });
      expect(res.totalLtdTaxAndNiPence + res.netLtdTakeHomePence).toBe(res.tradingProfitPence);
    }
  });

  it('compares Sole Trader vs Ltd Company accurately at £60,000 profit (2026/27 rates)', () => {
    const tradingProfitPence = 60_000_00;
    const soleTrader = calculateSelfEmployedTax({
      taxYearId: '2026-27',
      inputMode: 'profit',
      directProfitPence: tradingProfitPence,
      annualTurnoverPence: tradingProfitPence,
      allowableExpensesPence: 0,
      region: 'rUK',
    });
    const ltd = calculateLtdComparison({
      tradingProfitPence,
      region: 'rUK',
    });

    // Salary £12,570 + Employer NI (15% * £7,570 = £1,135.50) = £13,705.50
    expect(ltd.directorSalaryPence).toBe(12_570_00);
    expect(ltd.employerNiPence).toBe(1_135_50);
    // Remaining profit £46,294.50 <= £50k -> 19% Corp Tax = £8,795.96
    expect(ltd.companyProfitBeforeCorpTaxPence).toBe(46_294_50);
    expect(ltd.corporationTaxPence).toBe(8_795_96);
    // Distributable dividends = £37,498.54, £500 allowance, £36,998.54 @ 10.75% = £3,977.34
    expect(ltd.distributableDividendsPence).toBe(37_498_54);
    expect(ltd.dividendTaxPence).toBe(3_977_34);
    expect(ltd.totalLtdTaxAndNiPence).toBe(13_908_80);
    expect(soleTrader.estimatedSelfAssessmentDuePence).toBe(13_888_60);
  });

  it('supports Employment Allowance offset and high-profit Personal Allowance taper', () => {
    const withEa = calculateLtdComparison({
      tradingProfitPence: 80_000_00,
      applyEmploymentAllowance: true,
      region: 'rUK',
    });
    expect(withEa.employerNiPence).toBe(0);

    const highProfit = calculateLtdComparison({
      tradingProfitPence: 180_000_00,
      region: 'rUK',
    });
    expect(highProfit.dividendTaxPence).toBeGreaterThan(20_000_00);
    expect(highProfit.totalLtdTaxAndNiPence + highProfit.netLtdTakeHomePence).toBe(180_000_00);
  });
});
