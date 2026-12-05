import { describe, expect, it } from 'vitest';
import {
  calcIncomeTax,
  calcNI,
  calcStudentLoan,
  calcTakeHome,
  getTaxCodeValidationError,
  getTeacherPensionRate,
  roundPence,
} from './calc';

describe('2026/27 UK Take Home Pay Calculator Engine', () => {
  it('calculates £0 Income Tax and £0 NI on £12,570 salary', () => {
    const res = calcTakeHome({ grossPay: 12570 });
    expect(roundPence(res.personalAllowance)).toBe(12570);
    expect(roundPence(res.incomeTax)).toBe(0);
    expect(roundPence(res.nationalInsurance)).toBe(0);
    expect(roundPence(res.takeHomePay)).toBe(12570);
  });

  it('handles zero, negative, NaN and Infinity inputs safely without NaN outputs', () => {
    for (const grossPay of [0, -5000, Number.NaN, Number.POSITIVE_INFINITY]) {
      const res = calcTakeHome({
        grossPay,
        bonusAnnual: -100,
        otherPreTaxDeductionsAnnual: Number.NaN,
        taxableBenefitsAnnual: -50,
        pension: { type: 'salary-sacrifice', mode: 'percent', value: -10, employerPercent: -5 },
        studentLoanPlan: 'plan2',
        postgradLoan: true,
      });
      expect(res.totalGrossPay).toBe(0);
      expect(res.incomeTax).toBe(0);
      expect(res.nationalInsurance).toBe(0);
      expect(res.totalStudentLoan).toBe(0);
      expect(res.takeHomePay).toBe(0);
      expect(Number.isFinite(res.effectiveTaxAndNiRate)).toBe(true);
      expect(Number.isFinite(res.marginalRate)).toBe(true);
    }
  });

  it('calculates exact £3,486 Income Tax and £1,394.40 NI on £30,000 salary (rUK)', () => {
    const res = calcTakeHome({ grossPay: 30000, region: 'rUK' });
    expect(roundPence(res.incomeTax)).toBe(3486);
    expect(roundPence(res.nationalInsurance)).toBe(1394.4);
    expect(roundPence(res.takeHomePay)).toBe(25119.6);
    expect(roundPence(res.periods.takeHome.monthly)).toBe(2093.3);
  });

  it('applies exact threshold steps across £12,571 and £50,270/£50,271 boundaries', () => {
    const justOverPa = calcTakeHome({ grossPay: 12571, region: 'rUK' });
    expect(roundPence(justOverPa.incomeTax)).toBe(0.2);
    expect(roundPence(justOverPa.nationalInsurance)).toBe(0.08);
    expect(roundPence(justOverPa.takeHomePay)).toBe(12570.72);

    const atHigherThreshold = calcTakeHome({ grossPay: 50270, region: 'rUK' });
    expect(roundPence(atHigherThreshold.incomeTax)).toBe(7540);
    expect(roundPence(atHigherThreshold.nationalInsurance)).toBe(3016);
    expect(roundPence(atHigherThreshold.takeHomePay)).toBe(39714);

    const justOverHigher = calcTakeHome({ grossPay: 50271, region: 'rUK' });
    expect(roundPence(justOverHigher.incomeTax - atHigherThreshold.incomeTax)).toBe(0.4);
    expect(roundPence(justOverHigher.nationalInsurance - atHigherThreshold.nationalInsurance)).toBe(
      0.02,
    );
  });

  it('calculates exact £27,432 Income Tax at £100,000 before Personal Allowance taper', () => {
    const res = calcTakeHome({ grossPay: 100000, region: 'rUK' });
    expect(roundPence(res.personalAllowance)).toBe(12570);
    expect(roundPence(res.incomeTax)).toBe(27432);
    expect(res.inPersonalAllowanceTaperZone).toBe(false);
  });

  it('reduces Personal Allowance to £0 at £125,140 and hits 60% income tax trap inside £100k–£125,140', () => {
    const justBeforeZero = calcTakeHome({ grossPay: 125139, region: 'rUK' });
    expect(roundPence(justBeforeZero.personalAllowance)).toBe(0.5);
    expect(justBeforeZero.inPersonalAllowanceTaperZone).toBe(true);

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

  it('calculates Student Loan Plans 1, 2, 4, 5 and Postgraduate Loan accurately including threshold edges', () => {
    expect(calcStudentLoan(25000, 'plan5', false).planRepayment).toBe(0);
    expect(calcStudentLoan(26900, 'plan1', false).planRepayment).toBe(0);
    expect(calcStudentLoan(29385, 'plan2', false).planRepayment).toBe(0);
    expect(calcStudentLoan(33795, 'plan4', false).planRepayment).toBe(0);
    expect(calcStudentLoan(21000, 'none', true).postgradRepayment).toBe(0);

    expect(roundPence(calcStudentLoan(35000, 'plan1', false).planRepayment)).toBe(729);
    expect(roundPence(calcStudentLoan(35000, 'plan2', false).planRepayment)).toBe(505.35);
    expect(roundPence(calcStudentLoan(35000, 'plan4', false).planRepayment)).toBe(108.45);
    expect(roundPence(calcStudentLoan(35000, 'plan5', false).planRepayment)).toBe(900);

    const combined = calcStudentLoan(35000, 'plan2', true);
    expect(roundPence(combined.planRepayment)).toBe(505.35);
    expect(roundPence(combined.postgradRepayment)).toBe(840);
    expect(roundPence(combined.totalRepayment)).toBe(1345.35);
  });

  it('handles Net Pay, Relief at Source, Salary Sacrifice, and Employer Auto-Enrolment pensions accurately', () => {
    // Compare 5% pension (£3,000 gross contribution) on a £60,000 higher-rate salary
    const netPay = calcTakeHome({
      grossPay: 60000,
      pension: { type: 'net-pay', mode: 'percent', value: 5 },
    });
    const reliefAtSource = calcTakeHome({
      grossPay: 60000,
      pension: { type: 'relief-at-source', mode: 'percent', value: 5, employerPercent: 3 },
    });
    const salarySacrifice = calcTakeHome({
      grossPay: 60000,
      pension: { type: 'salary-sacrifice', mode: 'percent', value: 5 },
    });

    // Net Pay & Relief at Source give the exact same gross pension pot (£3,000) and same take-home pay
    expect(roundPence(netPay.pension.grossContribution)).toBe(3000);
    expect(roundPence(reliefAtSource.pension.grossContribution)).toBe(3000);
    expect(roundPence(reliefAtSource.pension.employeeCashDeduction)).toBe(2400);
    expect(roundPence(reliefAtSource.pension.reliefAtSourceTopUp)).toBe(600);
    expect(roundPence(reliefAtSource.pension.employerContribution)).toBe(1800);
    expect(roundPence(reliefAtSource.pension.totalPotContribution)).toBe(4800);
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

  it('calculates Scottish 2026/27 Income Tax bands accurately including Top rate 48%', () => {
    const scot = calcTakeHome({ grossPay: 50000, region: 'scotland' });
    // Taxable = £37,430:
    // Starter 19%: 3,967 * 0.19 = 753.73
    // Basic 20%: 12,989 * 0.20 = 2,597.80
    // Intermediate 21%: 14,136 * 0.21 = 2,968.56
    // Higher 42%: 6,338 * 0.42 = 2,661.96
    // Total = £8,982.05
    expect(roundPence(scot.incomeTax)).toBe(8982.05);
    expect(roundPence(scot.nationalInsurance)).toBe(2994.4);

    const scotHigh = calcTakeHome({ grossPay: 140000, region: 'scotland' });
    expect(scotHigh.personalAllowance).toBe(0);
    const topBand = scotHigh.incomeTaxBands.find((b) => b.id === 'top');
    expect(topBand?.rate).toBe(0.48);
    expect(roundPence(topBand?.taxableAmount ?? 0)).toBe(14860);
  });

  it('supports BR, D0, D1, 0T, NT tax codes, NI exemption, and tax code validation', () => {
    expect(roundPence(calcIncomeTax({ taxableGrossBeforeAllowance: 30000, taxCode: 'NT' }).totalTax)).toBe(0);
    expect(roundPence(calcIncomeTax({ taxableGrossBeforeAllowance: 30000, taxCode: 'BR' }).totalTax)).toBe(6000);
    expect(roundPence(calcIncomeTax({ taxableGrossBeforeAllowance: 30000, taxCode: 'D0' }).totalTax)).toBe(12000);
    expect(roundPence(calcIncomeTax({ taxableGrossBeforeAllowance: 30000, taxCode: 'D1' }).totalTax)).toBe(13500);
    expect(roundPence(calcIncomeTax({ taxableGrossBeforeAllowance: 30000, taxCode: '0T' }).totalTax)).toBe(6000);

    const unsupported = calcIncomeTax({ taxableGrossBeforeAllowance: 30000, taxCode: 'K450' });
    expect(unsupported.effectiveTaxCode).toBe('1257L');
    expect(unsupported.warning).toBeTruthy();
    expect(roundPence(unsupported.totalTax)).toBe(3486);

    expect(getTaxCodeValidationError('1257L')).toBeNull();
    expect(getTaxCodeValidationError('S1257L', 'scotland')).toBeNull();
    expect(getTaxCodeValidationError('')).toBeTruthy();
    expect(getTaxCodeValidationError('K450')).toBeTruthy();

    const niExempt = calcTakeHome({ grossPay: 45000, noNationalInsurance: true });
    expect(niExempt.nationalInsurance).toBe(0);
    expect(roundPence(niExempt.takeHomePay)).toBe(roundPence(45000 - niExempt.incomeTax));
  });

  it('maintains mathematical reconciliation and period breakdown consistency', () => {
    const scenarios = [
      calcTakeHome({ grossPay: 22500 }),
      calcTakeHome({
        grossPay: 45000,
        bonusAnnual: 5000,
        pension: { type: 'salary-sacrifice', mode: 'percent', value: 6, employerPercent: 4 },
        studentLoanPlan: 'plan2',
        postgradLoan: true,
      }),
      calcTakeHome({
        grossPay: 112000,
        region: 'scotland',
        pension: { type: 'relief-at-source', mode: 'percent', value: 5 },
        otherPreTaxDeductionsAnnual: 1200,
        studentLoanPlan: 'plan4',
      }),
    ];

    for (const res of scenarios) {
      const reconciledTotal =
        res.takeHomePay +
        res.incomeTax +
        res.nationalInsurance +
        res.totalStudentLoan +
        res.pension.employeeCashDeduction +
        res.otherPreTaxDeductionsAnnual;
      expect(roundPence(reconciledTotal)).toBe(roundPence(res.totalGrossPay));
      expect(roundPence(res.periods.takeHome.monthly * 12)).toBe(roundPence(res.takeHomePay));
      expect(roundPence(res.periods.takeHome.weekly * 52)).toBe(roundPence(res.takeHomePay));
      expect(roundPence(res.periods.takeHome.fourWeekly * 13)).toBe(roundPence(res.takeHomePay));
    }
  });

  it('supports weekly, monthly, daily, and hourly gross conversion and Teacher TPS tier lookup', () => {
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

    expect(getTeacherPensionRate(32000)).toBe(7.4);
    expect(getTeacherPensionRate(42000)).toBe(8.9);
    expect(getTeacherPensionRate(110000)).toBe(12);
  });
});
