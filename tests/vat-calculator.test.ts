import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  calculateBulkVat,
  calculateFlatRateVat,
  calculateVat,
  calculateVatMarginScheme,
  VAT_FLAT_RATE_SECTORS,
} from '@/lib/calculations/vat';
import { getTaxYearConfig } from '@/lib/tax/registry';
import {
  vatBulkLineSchema,
  vatFlatRateSchema,
  vatMarginSchema,
  vatSchema,
} from '@/lib/validation/calculators';

describe('VAT Calculator 2026/27 — Engine, Schemes, Edge Cases & Validation', () => {
  const config = getTaxYearConfig('2026-27');

  it('uses verified 2026/27 UK VAT thresholds in registry config', () => {
    expect(config.vat.standardRate).toBe(0.2);
    expect(config.vat.reducedRate).toBe(0.05);
    expect(config.vat.zeroRate).toBe(0);
    expect(config.vat.registrationThresholdPence).toBe(90_000_00);
    expect(config.vat.deregistrationThresholdPence).toBe(88_000_00);
    expect(config.vat.flatRateJoinLimitExVatPence).toBe(150_000_00);
    expect(config.vat.flatRateLeaveLimitIncVatPence).toBe(230_000_00);
    expect(config.vat.flatRateLimitedCostPercent).toBe(16.5);
  });

  it('adds standard 20% and reduced 5% VAT accurately (net to gross)', () => {
    const res100 = calculateVat({ amountPence: 100_00, operation: 'add', vatRatePercent: 20 });
    expect(res100.netAmountPence).toBe(100_00);
    expect(res100.vatAmountPence).toBe(20_00);
    expect(res100.grossAmountPence).toBe(120_00);
    expect(res100.vatFractionGrossLabel).toContain('1/6');

    const res500 = calculateVat({ amountPence: 500_00, operation: 'add', vatRatePercent: 5 });
    expect(res500.netAmountPence).toBe(500_00);
    expect(res500.vatAmountPence).toBe(25_00);
    expect(res500.grossAmountPence).toBe(525_00);
    expect(res500.vatFractionGrossLabel).toContain('1/21');
  });

  it('removes 20% (1/6 gross) and 5% (1/21 gross) VAT accurately (gross to net)', () => {
    const rem20 = calculateVat({ amountPence: 1_200_00, operation: 'remove', vatRatePercent: 20 });
    expect(rem20.grossAmountPence).toBe(1_200_00);
    expect(rem20.netAmountPence).toBe(1_000_00);
    expect(rem20.vatAmountPence).toBe(200_00);

    // 5% gross extraction uses 1/21 of gross (£1,050 ÷ 21 = £50 VAT), NOT 1/20
    const rem5 = calculateVat({ amountPence: 1_050_00, operation: 'remove', vatRatePercent: 5 });
    expect(rem5.grossAmountPence).toBe(1_050_00);
    expect(rem5.netAmountPence).toBe(1_000_00);
    expect(rem5.vatAmountPence).toBe(50_00);
  });

  it('handles zero-rated (0%) and custom VAT rates cleanly without rounding drift', () => {
    const zeroAdd = calculateVat({ amountPence: 450_50, operation: 'add', vatRatePercent: 0 });
    expect(zeroAdd.netAmountPence).toBe(450_50);
    expect(zeroAdd.vatAmountPence).toBe(0);
    expect(zeroAdd.grossAmountPence).toBe(450_50);

    const zeroRemove = calculateVat({ amountPence: 450_50, operation: 'remove', vatRatePercent: 0 });
    expect(zeroRemove.netAmountPence).toBe(450_50);
    expect(zeroRemove.vatAmountPence).toBe(0);
    expect(zeroRemove.grossAmountPence).toBe(450_50);

    const custom = calculateVat({ amountPence: 100_00, operation: 'add', vatRatePercent: 12.5 });
    expect(custom.vatAmountPence).toBe(12_50);
    expect(custom.grossAmountPence).toBe(112_50);
  });

  it('handles minimum (£0, £0.01), maximum (£999,999,999.99), and half-up penny rounding', () => {
    const zero = calculateVat({ amountPence: 0, operation: 'add', vatRatePercent: 20 });
    expect(zero.netAmountPence).toBe(0);
    expect(zero.vatAmountPence).toBe(0);
    expect(zero.grossAmountPence).toBe(0);

    const penny = calculateVat({ amountPence: 1, operation: 'add', vatRatePercent: 20 });
    expect(penny.netAmountPence).toBe(1);
    expect(penny.vatAmountPence).toBe(0);
    expect(penny.grossAmountPence).toBe(1);

    // £9.99 + 20% = £1.998 VAT -> rounds half-up to £2.00 VAT, £11.99 gross
    const oddAdd = calculateVat({ amountPence: 9_99, operation: 'add', vatRatePercent: 20 });
    expect(oddAdd.vatAmountPence).toBe(2_00);
    expect(oddAdd.grossAmountPence).toBe(11_99);
    expect(oddAdd.netAmountPence + oddAdd.vatAmountPence).toBe(oddAdd.grossAmountPence);

    // £999,999,999.99 = 99_999_999_999 pence
    const maxRes = calculateVat({
      amountPence: 99_999_999_999,
      operation: 'add',
      vatRatePercent: 20,
    });
    expect(maxRes.vatAmountPence).toBe(20_000_000_000);
    expect(maxRes.grossAmountPence).toBe(119_999_999_999);
  });

  it('evaluates exact £90,000 VAT registration and FRS £150,000 / £230,000 boundaries', () => {
    const justBelowReg = calculateVat({
      amountPence: 89_999_99,
      operation: 'add',
      vatRatePercent: 20,
    });
    expect(justBelowReg.exceedsRegistrationThreshold).toBe(false);

    const atReg = calculateVat({ amountPence: 90_000_00, operation: 'add', vatRatePercent: 20 });
    expect(atReg.exceedsRegistrationThreshold).toBe(true);

    const frsAtJoin = calculateFlatRateVat({
      turnoverPence: 150_000_00,
      turnoverIsInclusive: false,
      customerVatRatePercent: 20,
      flatRatePercent: 14.5,
      applyFirstYearDiscount: false,
    });
    expect(frsAtJoin.exceedsJoinLimit).toBe(false);

    const frsOverJoin = calculateFlatRateVat({
      turnoverPence: 150_000_01,
      turnoverIsInclusive: false,
      customerVatRatePercent: 20,
      flatRatePercent: 14.5,
      applyFirstYearDiscount: false,
    });
    expect(frsOverJoin.exceedsJoinLimit).toBe(true);

    const frsOverLeave = calculateFlatRateVat({
      turnoverPence: 230_000_01,
      turnoverIsInclusive: true,
      customerVatRatePercent: 20,
      flatRatePercent: 14.5,
      applyFirstYearDiscount: false,
    });
    expect(frsOverLeave.exceedsLeaveLimit).toBe(true);
  });

  it('calculates Flat Rate Scheme payable VAT, retained margin, and 1% first-year discount', () => {
    expect(VAT_FLAT_RATE_SECTORS.some((s) => s.ratePercent === 16.5)).toBe(true);
    expect(VAT_FLAT_RATE_SECTORS.some((s) => s.ratePercent === 14.5)).toBe(true);

    const frsIt = calculateFlatRateVat({
      turnoverPence: 60_000_00,
      turnoverIsInclusive: false,
      customerVatRatePercent: 20,
      flatRatePercent: 14.5,
      applyFirstYearDiscount: false,
    });
    expect(frsIt.grossTurnoverIncVatPence).toBe(72_000_00);
    expect(frsIt.customerVatChargedPence).toBe(12_000_00);
    expect(frsIt.hmrcFlatRateVatPayablePence).toBe(10_440_00);
    expect(frsIt.vatMarginRetainedPence).toBe(1_560_00);
    expect(frsIt.quarterlyHmrcPayablePence).toBe(2_610_00);

    const frsYear1 = calculateFlatRateVat({
      turnoverPence: 60_000_00,
      turnoverIsInclusive: false,
      customerVatRatePercent: 20,
      flatRatePercent: 14.5,
      applyFirstYearDiscount: true,
    });
    expect(frsYear1.effectiveFlatRatePercent).toBe(13.5);
    expect(frsYear1.hmrcFlatRateVatPayablePence).toBe(9_720_00);
  });

  it('calculates VAT Margin Scheme on positive profit margins and £0 on loss/zero margin', () => {
    const profit = calculateVatMarginScheme({
      sellingPricePence: 1_000_00,
      purchasePricePence: 600_00,
      vatRatePercent: 20,
    });
    expect(profit.grossMarginPence).toBe(400_00);
    expect(profit.hasLossOrZeroMargin).toBe(false);
    expect(profit.vatDuePence).toBe(66_67); // £400 ÷ 6 = £66.666... -> £66.67
    expect(profit.netMarginExVatPence).toBe(333_33);

    const loss = calculateVatMarginScheme({
      sellingPricePence: 500_00,
      purchasePricePence: 600_00,
      vatRatePercent: 20,
    });
    expect(loss.grossMarginPence).toBe(0);
    expect(loss.hasLossOrZeroMargin).toBe(true);
    expect(loss.vatDuePence).toBe(0);
  });

  it('totals multi-item bulk VAT lines accurately across mixed rates', () => {
    const bulk = calculateBulkVat([
      { label: 'Consulting', amountPence: 1_500_00, operation: 'add', vatRatePercent: 20 },
      { label: 'Energy', amountPence: 210_00, operation: 'remove', vatRatePercent: 5 },
      { label: 'Books', amountPence: 80_00, operation: 'add', vatRatePercent: 0 },
    ]);
    expect(bulk.totalNetPence).toBe(1_780_00); // 1500 + 200 + 80
    expect(bulk.totalVatPence).toBe(310_00); // 300 + 10 + 0
    expect(bulk.totalGrossPence).toBe(2_090_00); // 1800 + 210 + 80
  });

  it('rejects negative, empty, non-numeric, out-of-range amounts and rates via Zod', () => {
    expect(vatSchema.safeParse({ amount: -1, operation: 'add', vatRatePercent: 20 }).success).toBe(
      false,
    );
    expect(vatSchema.safeParse({ amount: '', operation: 'add', vatRatePercent: 20 }).success).toBe(
      false,
    );
    expect(
      vatSchema.safeParse({ amount: 'abc', operation: 'add', vatRatePercent: 20 }).success,
    ).toBe(false);
    expect(
      vatSchema.safeParse({ amount: 1_000_000_000, operation: 'add', vatRatePercent: 20 }).success,
    ).toBe(false);
    expect(vatSchema.safeParse({ amount: 100, operation: 'add', vatRatePercent: 105 }).success).toBe(
      false,
    );
    expect(vatSchema.safeParse({ amount: 100, operation: 'add', vatRatePercent: -5 }).success).toBe(
      false,
    );

    expect(
      vatSchema.safeParse({ amount: '999999999.99', operation: 'add', vatRatePercent: '20' })
        .success,
    ).toBe(true);
    expect(
      vatFlatRateSchema.safeParse({
        turnover: '',
        turnoverIsInclusive: true,
        customerVatRatePercent: 20,
        flatRatePercent: 14.5,
      }).success,
    ).toBe(false);
    expect(
      vatMarginSchema.safeParse({
        sellingPrice: -50,
        purchasePrice: 100,
        vatRatePercent: 20,
      }).success,
    ).toBe(false);
    expect(
      vatBulkLineSchema.safeParse({
        label: 'Test',
        amount: 'bad',
        operation: 'add',
        vatRatePercent: 20,
      }).success,
    ).toBe(false);
  });

  it('VAT calculator page preserves required SEO, exact 5 FAQ questions, and 2026/27 threshold accuracy', () => {
    const pageSrc = fs.readFileSync(
      path.join(import.meta.dirname, '..', 'app', 'vat-calculator', 'page.tsx'),
      'utf8',
    );
    expect(pageSrc).toContain('£90,000');
    expect(pageSrc).toContain('£88,000');
    expect(pageSrc).toContain('How to calculate VAT?');
    expect(pageSrc).toContain('How to calculate VAT from gross?');
    expect(pageSrc).toContain('How do I calculate VAT?');
    expect(pageSrc).toContain('How do I calculate VAT from gross?');
    expect(pageSrc).toContain('How to calculate VAT on gross amount?');
    expect(pageSrc).toContain('includeSchema={false}');
    expect(pageSrc).not.toContain('text-[#0F9D8A]');
  });
});
