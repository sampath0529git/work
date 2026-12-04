import { describe, expect, it } from 'vitest';
import { calcIncomeTax, calcNI, calcStudentLoan, calcTakeHome, roundPence } from './calc';

describe('2026/27 UK Take Home Pay Calculator Engine', () => {
  it('calculates £0 Income Tax and £0 NI on £12,570 salary', () => {
    const res = calcTakeHome({ grossPay: 12570 });
    expect(roundPence(res.personalAllowance)).toBe(12570);
    expect(roundPence(res.incomeTax)).toBe(0);
    expect(roundPence(res.nationalInsurance)).toBe(0);
    expect(roundPence(res.takeHomePay)).toBe(12570);
  });

  it('calculates exact £3,486 Income Tax and £1,394.40 NI on £30,000 salary (rUK)', () => {
    const res = calcTakeHome({ grossPay: 30000, region: 'rUK' });
    expect(roundPence(res.incomeTax)).toBe(3486);
    expect(roundPence(res.nationalInsurance)).toBe(1394.4);
    expect(roundPence(res.takeHomePay)).toBe(25119.6);
    expect(roundPence(res.periods.takeHome.monthly)).toBe(2093.3);
  });

  it('calculates exact £7,540 Income Tax at higher-rate threshold £50,270', () => {
    const res = calcTakeHome({ grossPay: 50270, region: 'rUK' });
    expect(roundPence(res.incomeTax)).toBe(7540);
    expect(roundPence(res.nationalInsurance)).toBe(3016);
    expect(roundPence(res.takeHomePay)).toBe(39714);
  });

  it('calculates exact £27,432 Income Tax at £100,000 before Personal Allowance taper', () => {
    const res = calcTakeHome({ grossPay: 100000, region: 'rUK' });
    expect(roundPence(res.personalAllowance)).toBe(12570);
    expect(roundPence(res.incomeTax)).toBe(27432);
    expect(res.inPersonalAllowanceTaperZone).toBe(false);
  });

  it('reduces Personal Allowance to £0 at £125,140 and hits 60% income tax trap inside £100k–£125,140', () => {
    const atTopOfTaper = calcTakeHome({ grossPay: 125140, region: 'rUK' });
    expect(roundPence(atTopOfTaper.personalAllowance)).toBe(0);
    expect(roundPence(atTopOfTaper.incomeTax)).toBe(42516);
    expect(atTopOfTaper.inPersonalAllowanceTaperZone).toBe(false);

    const insideTaper = calcTakeHome({ grossPay: 110000, region: 'rUK' });
    expect(roundPence(insideTaper.personalAllowance)).toBe(7570);
    expect(insideTaper.inPersonalAllowanceTaperZone).toBe(true);
    expect(roundPence(insideTaper.marginalIncomeTaxRate)).toBe(0.6);
    expect(roundPence(insideTaper.marginalRate)).toBe(0.62); // 60% Income Tax + 2% NI
  });

  it('calculates Student Loan Plans 1, 2, 4, 5 and Postgraduate Loan accurately', () => {
    expect(roundPence(calcStudentLoan(35000, 'plan1', false).planRepayment)).toBe(729);
    expect(roundPence(calcStudentLoan(35000, 'plan2', false).planRepayment)).toBe(505.35);
    expect(roundPence(calcStudentLoan(35000, 'plan4', false).planRepayment)).toBe(108.45);
    expect(roundPence(calcStudentLoan(35000, 'plan5', false).planRepayment)).toBe(900);

    const combined = calcStudentLoan(35000, 'plan2', true);
    expect(roundPence(combined.planRepayment)).toBe(505.35);
    expect(roundPence(combined.postgradRepayment)).toBe(840);
    expect(roundPence(combined.totalRepayment)).toBe(1345.35);
  });

  it('handles Net Pay, Relief at Source, and Salary Sacrifice pensions accurately', () => {
    // Compare 5% pension (£3,000 gross contribution) on a £60,000 higher-rate salary
    const netPay = calcTakeHome({
      grossPay: 60000,
      pension: { type: 'net-pay', mode: 'percent', value: 5 },
    });
    const reliefAtSource = calcTakeHome({
      grossPay: 60000,
      pension: { type: 'relief-at-source', mode: 'percent', value: 5 },
    });
    const salarySacrifice = calcTakeHome({
      grossPay: 60000,
      pension: { type: 'salary-sacrifice', mode: 'percent', value: 5 },
    });

    // Net Pay & Relief at Source give the exact same gross pension pot (£3,000) and same effective total tax burden for higher-rate taxpayer
    expect(roundPence(netPay.pension.grossContribution)).toBe(3000);
    expect(roundPence(reliefAtSource.pension.grossContribution)).toBe(3000);
    expect(roundPence(reliefAtSource.pension.employeeCashDeduction)).toBe(2400);
    expect(roundPence(reliefAtSource.pension.reliefAtSourceTopUp)).toBe(600);
    expect(roundPence(netPay.takeHomePay)).toBe(roundPence(reliefAtSource.takeHomePay));

    // Salary sacrifice reduces NI as well (£3,000 * 2% NI saving = £60/yr extra take-home at £60k)
    expect(roundPence(salarySacrifice.nationalInsurance)).toBe(
      roundPence(netPay.nationalInsurance - 60),
    );
    expect(roundPence(salarySacrifice.takeHomePay)).toBe(roundPence(netPay.takeHomePay + 60));

    // Relief at Source also restores Personal Allowance inside the £100k–£125,140 taper zone
    const rasTaper = calcTakeHome({
      grossPay: 110000,
      pension: { type: 'relief-at-source', mode: 'amount', value: 10000 },
    });
    expect(roundPence(rasTaper.adjustedNetIncome)).toBe(100000);
    expect(roundPence(rasTaper.personalAllowance)).toBe(12570);
  });

  it('calculates Scottish 2026/27 Income Tax bands accurately', () => {
    const scot = calcTakeHome({ grossPay: 50000, region: 'scotland' });
    // Taxable = £37,430:
    // Starter 19%: 3,967 * 0.19 = 753.73
    // Basic 20%: 12,989 * 0.20 = 2,597.80
    // Intermediate 21%: 14,136 * 0.21 = 2,968.56
    // Higher 42%: 6,338 * 0.42 = 2,661.96
    // Total = £8,982.05
    expect(roundPence(scot.incomeTax)).toBe(8982.05);
    expect(roundPence(scot.nationalInsurance)).toBe(2994.4);
  });

  it('supports BR, D0, D1, 0T, NT tax codes and warns cleanly on unsupported codes', () => {
    expect(roundPence(calcIncomeTax({ taxableGrossBeforeAllowance: 30000, taxCode: 'NT' }).totalTax)).toBe(0);
    expect(roundPence(calcIncomeTax({ taxableGrossBeforeAllowance: 30000, taxCode: 'BR' }).totalTax)).toBe(6000);
    expect(roundPence(calcIncomeTax({ taxableGrossBeforeAllowance: 30000, taxCode: 'D0' }).totalTax)).toBe(12000);
    expect(roundPence(calcIncomeTax({ taxableGrossBeforeAllowance: 30000, taxCode: 'D1' }).totalTax)).toBe(13500);
    expect(roundPence(calcIncomeTax({ taxableGrossBeforeAllowance: 30000, taxCode: '0T' }).totalTax)).toBe(6000);

    const unsupported = calcIncomeTax({ taxableGrossBeforeAllowance: 30000, taxCode: 'K450' });
    expect(unsupported.effectiveTaxCode).toBe('1257L');
    expect(unsupported.warning).toBeTruthy();
    expect(roundPence(unsupported.totalTax)).toBe(3486);
  });

  it('supports weekly, monthly, daily, and hourly gross conversion consistently', () => {
    const fromMonthly = calcTakeHome({ grossPay: 2500, payPeriod: 'monthly' });
    expect(roundPence(fromMonthly.totalGrossPay)).toBe(30000);
    expect(roundPence(fromMonthly.incomeTax)).toBe(3486);

    const fromHourly = calcTakeHome({
      grossPay: 20,
      payPeriod: 'hourly',
      hoursPerWeek: 37.5,
    });
    expect(roundPence(fromHourly.totalGrossPay)).toBe(39000);
    expect(roundPence(calcNI(30000).totalNi)).toBe(1394.4);
  });
});
