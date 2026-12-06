import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  calculateCappedDrawdownBasis,
  calculatePensionDrawdown,
} from '@/lib/calculations/pensionDrawdown';
import { getTaxYearConfig } from '@/lib/tax/registry';
import { cappedDrawdownSchema, pensionDrawdownSchema } from '@/lib/validation/calculators';
import { KEYWORD_MAP } from '@/data/seo/keywords';

describe('Pension Drawdown Calculator 2026/27 Engine & Validation', () => {
  it('enforces the £268,275 Lump Sum Allowance (LSA) cap on 25% tax-free cash', () => {
    const config = getTaxYearConfig('2026-27');
    expect(config.pension.lumpSumAllowancePence).toBe(268_275_00);
    expect(config.pension.newStatePensionAnnualPence).toBe(12_547_60);

    const underCap = calculatePensionDrawdown({
      startingPotPence: 1_000_000_00,
      takeTaxFreeLumpSum25Percent: true,
      annualWithdrawalGrossPence: 30_000_00,
      annualGrowthPercent: 4,
      annualFeePercent: 0.5,
      annualInflationPercent: 2,
      projectionYears: 10,
      region: 'rUK',
    });
    expect(underCap.taxFreeLumpSumPence).toBe(250_000_00);
    expect(underCap.taxFreeLumpSumCapped).toBe(false);
    expect(underCap.initialDrawdownPotPence).toBe(750_000_00);

    const overCap = calculatePensionDrawdown({
      startingPotPence: 1_500_000_00,
      takeTaxFreeLumpSum25Percent: true,
      annualWithdrawalGrossPence: 45_000_00,
      annualGrowthPercent: 4.5,
      annualFeePercent: 0.5,
      annualInflationPercent: 2,
      projectionYears: 25,
      region: 'rUK',
    });
    expect(overCap.uncapped25PercentPence).toBe(375_000_00);
    expect(overCap.taxFreeLumpSumCapped).toBe(true);
    expect(overCap.taxFreeLumpSumPence).toBe(268_275_00);
    expect(overCap.initialDrawdownPotPence).toBe(1_231_725_00);
  });

  it('models standard Flexi-Access projections with inflation-linked, fixed, and 4%-rule percentage modes', () => {
    const inflationLinked = calculatePensionDrawdown({
      startingPotPence: 250_000_00,
      takeTaxFreeLumpSum25Percent: true,
      withdrawalMode: 'inflation-adjusted',
      annualWithdrawalGrossPence: 15_000_00,
      annualGrowthPercent: 4.5,
      annualFeePercent: 0.5,
      annualInflationPercent: 2.0,
      startAge: 65,
      projectionYears: 25,
      region: 'rUK',
    });

    expect(inflationLinked.taxFreeLumpSumPence).toBe(62_500_00);
    expect(inflationLinked.initialDrawdownPotPence).toBe(187_500_00);
    expect(inflationLinked.yearOneGrossWithdrawalPence).toBe(15_000_00);
    // Above £12,570 Personal Allowance: £2,430 × 20% = £486.00
    expect(inflationLinked.yearOneEstimatedTaxPence).toBe(486_00);
    expect(inflationLinked.yearOneNetWithdrawalPence).toBe(14_514_00);
    // £187,500 drawdown pot with £15,000/yr inflation-adjusted (8% initial draw) depletes in Year 15
    expect(inflationLinked.yearsBeforeDepletion).toBe(15);
    expect(inflationLinked.depletionAge).toBe(79);
    expect(inflationLinked.realTotalNetWithdrawnPence).toBeLessThan(
      inflationLinked.totalNetWithdrawnPence,
    );
    expect(inflationLinked.schedule[1].grossWithdrawalPence).toBe(15_300_00);

    const fixed = calculatePensionDrawdown({
      startingPotPence: 100_000_00,
      takeTaxFreeLumpSum25Percent: false,
      withdrawalMode: 'fixed',
      annualWithdrawalGrossPence: 5_000_00,
      annualGrowthPercent: 3.0,
      annualFeePercent: 0,
      annualInflationPercent: 2.0,
      projectionYears: 10,
      region: 'rUK',
    });
    expect(fixed.schedule[0].grossWithdrawalPence).toBe(5_000_00);
    expect(fixed.schedule[9].grossWithdrawalPence).toBe(5_000_00);
    expect(fixed.yearOneEstimatedTaxPence).toBe(0);

    const fourPercent = calculatePensionDrawdown({
      startingPotPence: 100_000_00,
      takeTaxFreeLumpSum25Percent: false,
      withdrawalMode: 'percentage',
      annualWithdrawalGrossPence: 0,
      withdrawalPercentOfPot: 4,
      annualGrowthPercent: 4.5,
      annualFeePercent: 0.5,
      annualInflationPercent: 2.0,
      projectionYears: 30,
      region: 'rUK',
    });
    expect(fourPercent.yearOneGrossWithdrawalPence).toBe(4_000_00);
    expect(fourPercent.initialWithdrawalRatePercent).toBe(4);
    expect(fourPercent.yearsBeforeDepletion).toBeNull();
    expect(fourPercent.finalRemainingBalancePence).toBeGreaterThan(0);
  });

  it('calculates marginal Income Tax accurately with State Pension and Scottish tax bands', () => {
    const withStatePensionRuk = calculatePensionDrawdown({
      startingPotPence: 500_000_00,
      takeTaxFreeLumpSum25Percent: true,
      annualWithdrawalGrossPence: 20_000_00,
      annualGrowthPercent: 4.5,
      annualFeePercent: 0.5,
      annualInflationPercent: 2,
      otherAnnualTaxableIncomePence: 12_547_60, // 2026/27 New State Pension
      projectionYears: 5,
      region: 'rUK',
    });
    // State pension leaves only £22.40 of £12,570 PA -> (£20,000 - £22.40) * 20% = £3,995.52
    expect(withStatePensionRuk.yearOneEstimatedTaxPence).toBe(3_995_52);

    const scottish = calculatePensionDrawdown({
      startingPotPence: 500_000_00,
      takeTaxFreeLumpSum25Percent: true,
      annualWithdrawalGrossPence: 50_000_00,
      annualGrowthPercent: 4,
      annualFeePercent: 0.5,
      annualInflationPercent: 2,
      projectionYears: 1,
      region: 'scotland',
    });
    const rukSame = calculatePensionDrawdown({
      startingPotPence: 500_000_00,
      takeTaxFreeLumpSum25Percent: true,
      annualWithdrawalGrossPence: 50_000_00,
      annualGrowthPercent: 4,
      annualFeePercent: 0.5,
      annualInflationPercent: 2,
      projectionYears: 1,
      region: 'rUK',
    });
    expect(scottish.yearOneEstimatedTaxPence).toBeGreaterThan(rukSame.yearOneEstimatedTaxPence);
  });

  it('handles zero pot, zero withdrawal, and negative growth safely', () => {
    const zeroPot = calculatePensionDrawdown({
      startingPotPence: 0,
      takeTaxFreeLumpSum25Percent: true,
      annualWithdrawalGrossPence: 12_000_00,
      annualGrowthPercent: 5,
      annualFeePercent: 0.5,
      annualInflationPercent: 2,
      projectionYears: 10,
      region: 'rUK',
    });
    expect(zeroPot.sustainabilityStatus).toBe('zero-pot');
    expect(zeroPot.schedule).toHaveLength(0);
    expect(zeroPot.totalGrossWithdrawnPence).toBe(0);

    const zeroDraw = calculatePensionDrawdown({
      startingPotPence: 100_000_00,
      takeTaxFreeLumpSum25Percent: false,
      annualWithdrawalGrossPence: 0,
      annualGrowthPercent: 5,
      annualFeePercent: 0,
      annualInflationPercent: 2,
      projectionYears: 1,
      region: 'rUK',
    });
    expect(zeroDraw.finalRemainingBalancePence).toBe(105_000_00);
    expect(zeroDraw.totalEstimatedTaxPence).toBe(0);

    const totalCrash = calculatePensionDrawdown({
      startingPotPence: 100_000_00,
      takeTaxFreeLumpSum25Percent: false,
      annualWithdrawalGrossPence: 10_000_00,
      annualGrowthPercent: -100,
      annualFeePercent: 0,
      annualInflationPercent: 2,
      projectionYears: 10,
      region: 'rUK',
    });
    expect(totalCrash.yearsBeforeDepletion).toBe(1);
    expect(totalCrash.finalRemainingBalancePence).toBe(0);
  });

  it('computes Capped Drawdown GAD Basis Amount and 150% statutory limit accurately', () => {
    const gad = calculateCappedDrawdownBasis({
      totalFundPence: 100_000_00,
      takeTaxFreeLumpSum25Percent: true,
      gadRatePerThousandPounds: 55,
      drawdownPercentage: 150,
      otherAnnualTaxableIncomePence: 0,
      region: 'rUK',
    });
    expect(gad.taxFreeLumpSumPence).toBe(25_000_00);
    expect(gad.designatedDrawdownFundPence).toBe(75_000_00);
    // 75 * £55 = £4,125/yr basis; 150% = £6,187.50/yr
    expect(gad.basisAmountAnnualPence).toBe(4_125_00);
    expect(gad.maximumAnnualDrawdownPence).toBe(6_187_50);
    expect(gad.maximumMonthlyDrawdownPence).toBe(515_63);
    expect(gad.estimatedTaxAtMaxAnnualPence).toBe(0);
  });

  it('strictly rejects invalid or empty Zod inputs', () => {
    expect(
      pensionDrawdownSchema.safeParse({
        startingPot: '',
        takeTaxFreeLumpSum25Percent: true,
        withdrawalMode: 'inflation-adjusted',
        annualWithdrawalGross: '15000',
        withdrawalPercentOfPot: '4',
        annualGrowthPercent: '4.5',
        annualFeePercent: '0.5',
        annualInflationPercent: '2',
        otherAnnualTaxableIncome: '0',
        startAge: '65',
        projectionYears: '25',
        region: 'rUK',
      }).success,
    ).toBe(false);

    expect(
      pensionDrawdownSchema.safeParse({
        startingPot: '-100',
        takeTaxFreeLumpSum25Percent: true,
        withdrawalMode: 'inflation-adjusted',
        annualWithdrawalGross: '15000',
        withdrawalPercentOfPot: '4',
        annualGrowthPercent: '-105',
        annualFeePercent: '0.5',
        annualInflationPercent: '120',
        otherAnnualTaxableIncome: '0',
        startAge: '50',
        projectionYears: '55',
        region: 'rUK',
      }).success,
    ).toBe(false);

    expect(
      cappedDrawdownSchema.safeParse({
        totalFund: '100000',
        takeTaxFreeLumpSum25Percent: true,
        gadRatePerThousandPounds: '55',
        drawdownPercentage: '160',
        otherAnnualTaxableIncome: '0',
        region: 'rUK',
      }).success,
    ).toBe(false);
  });

  it('maintains SEO spec, single-question FAQ, and GOV.UK 2026/27 & Sep 2025 references on page', () => {
    const spec = KEYWORD_MAP['pension-drawdown'];
    expect(spec.seoTitle.length).toBeLessThanOrEqual(60);
    expect(spec.metaDescription.length).toBeLessThanOrEqual(160);
    expect(spec.questionKeywords).toEqual(['which pension drawdown calculator']);

    const pageSource = fs.readFileSync(
      path.join(import.meta.dirname, '..', 'app', 'pension-drawdown-calculator', 'page.tsx'),
      'utf8',
    );
    expect(pageSource).toContain('includeSchema={false}');
    expect(pageSource).toContain('Which pension drawdown calculator?');
    expect(pageSource).toContain('£268,275');
    expect(pageSource).toContain('1 September 2025');
    expect(pageSource).toContain('£12,547.60');
  });
});
