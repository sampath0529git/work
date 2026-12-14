'use client';

import { useMemo, useState } from 'react';
import {
  calculateClass1EmployeeNi,
  calculateClass1EmployerNi,
  calculateSelfEmployedNi,
  type EmployerNiCategory,
  type NiPayPeriod,
} from '@/lib/calculations/nationalInsurance';
import { calculateEmployeePayroll } from '@/lib/calculations/payrollEngine';
import { calculateSelfEmployedTax } from '@/lib/calculations/selfEmployedEngine';
import type { UndergraduatePlan } from '@/lib/calculations/studentLoan';
import { calculateVat, type VatOperation } from '@/lib/calculations/vat';
import { formatPenceAsGbp, formatPercent, poundsToPence } from '@/lib/formatting/money';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { UkTaxRegion } from '@/lib/tax/types';
import { selfEmployedSchema, vatSchema } from '@/lib/validation/calculators';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  SelectField,
} from '../FormFields';
import { ResultPanel, TwoColumnCalculatorGrid } from '../ResultBreakdown';

export function SelfEmployedFormVariant({
  variant,
}: {
  variant: 'self-employed' | 'sole-trader' | 'self-assessment';
}) {
  const [turnover, setTurnover] = useState(variant === 'sole-trader' ? '65000' : '55000');
  const [expenses, setExpenses] = useState(variant === 'sole-trader' ? '15000' : '8000');
  const [useTradingAllowance, setUseTradingAllowance] = useState(false);
  const [payeSalary, setPayeSalary] = useState(variant === 'self-assessment' ? '25000' : '0');
  const [dividends, setDividends] = useState('0');
  const [savings, setSavings] = useState('0');
  const [pensionGross, setPensionGross] = useState('0');
  const [region, setRegion] = useState<UkTaxRegion>('rUK');
  const [includeVoluntaryClass2, setIncludeVoluntaryClass2] = useState(false);
  const [undergradPlan, setUndergradPlan] = useState<UndergraduatePlan>('none');
  const [hasPostgradLoan, setHasPostgradLoan] = useState(false);

  const parsed = useMemo(
    () =>
      selfEmployedSchema.safeParse({
        annualTurnover: turnover,
        allowableExpenses: expenses,
        useTradingAllowance,
        payeSalary,
        dividendIncome: dividends,
        savingsInterest: savings,
        pensionGrossContribution: pensionGross,
        region,
        includeVoluntaryClass2,
        undergradPlan,
        hasPostgradLoan,
      }),
    [
      turnover,
      expenses,
      useTradingAllowance,
      payeSalary,
      dividends,
      savings,
      pensionGross,
      region,
      includeVoluntaryClass2,
      undergradPlan,
      hasPostgradLoan,
    ],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateSelfEmployedTax({
      annualTurnoverPence: poundsToPence(d.annualTurnover),
      allowableExpensesPence: poundsToPence(d.allowableExpenses),
      useTradingAllowance: d.useTradingAllowance,
      payeSalaryPence: poundsToPence(d.payeSalary),
      dividendIncomePence: poundsToPence(d.dividendIncome),
      savingsInterestPence: poundsToPence(d.savingsInterest),
      pensionReliefAtSourceGrossPence: poundsToPence(d.pensionGrossContribution),
      region: d.region,
      includeVoluntaryClass2: d.includeVoluntaryClass2,
      undergradPlan: d.undergradPlan,
      hasPostgradLoan: d.hasPostgradLoan,
    });
  }, [parsed]);

  function handleReset() {
    setTurnover(variant === 'sole-trader' ? '65000' : '55000');
    setExpenses(variant === 'sole-trader' ? '15000' : '8000');
    setUseTradingAllowance(false);
    setPayeSalary(variant === 'self-assessment' ? '25000' : '0');
    setDividends('0');
    setSavings('0');
    setPensionGross('0');
    setRegion('rUK');
    setIncludeVoluntaryClass2(false);
    setUndergradPlan('none');
    setHasPostgradLoan(false);
  }

  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField
            id="se-turnover"
            label={variant === 'sole-trader' ? 'Annual business turnover' : 'Annual self-employed turnover / freelance income'}
            prefix="£"
            value={turnover}
            onChange={setTurnover}
            error={fieldErrors.annualTurnover?.[0]}
          />
          <NumberInputField
            id="se-expenses"
            label="Allowable business expenses"
            prefix="£"
            value={expenses}
            onChange={setExpenses}
            error={fieldErrors.allowableExpenses?.[0]}
          />
          <CheckboxField
            id="se-trading-allowance"
            label="Use £1,000 Trading Allowance if higher than expenses"
            checked={useTradingAllowance}
            onChange={setUseTradingAllowance}
          />
          <NumberInputField
            id="se-paye"
            label="PAYE employed salary (if also employed)"
            prefix="£"
            value={payeSalary}
            onChange={setPayeSalary}
            hint="Used to place self-employed profits in the correct marginal tax band; Class 1 NI applies only to PAYE."
            error={fieldErrors.payeSalary?.[0]}
          />
          {variant === 'self-assessment' && (
            <>
              <NumberInputField
                id="se-dividends"
                label="Dividend income (above ISA)"
                prefix="£"
                value={dividends}
                onChange={setDividends}
                hint="2026/27 dividend allowance is £500 (10.75% / 35.75% / 39.35% above)."
                error={fieldErrors.dividendIncome?.[0]}
              />
              <NumberInputField
                id="se-savings"
                label="Taxable savings interest"
                prefix="£"
                value={savings}
                onChange={setSavings}
                error={fieldErrors.savingsInterest?.[0]}
              />
            </>
          )}
          <NumberInputField
            id="se-pension"
            label="Gross personal pension contributions (Relief at Source)"
            prefix="£"
            value={pensionGross}
            onChange={setPensionGross}
            error={fieldErrors.pensionGrossContribution?.[0]}
          />
          <SegmentedToggle
            label="Tax region"
            value={region}
            onChange={setRegion}
            options={[
              { value: 'rUK', label: 'England, Wales & NI' },
              { value: 'scotland', label: 'Scotland' },
            ]}
          />
          <SelectField
            id="se-sl"
            label="Student loan plan"
            value={undergradPlan}
            onChange={(v) => setUndergradPlan(v as UndergraduatePlan)}
            options={[
              { value: 'none', label: 'None' },
              { value: 'plan1', label: 'Plan 1' },
              { value: 'plan2', label: 'Plan 2' },
              { value: 'plan4', label: 'Plan 4 (Scotland)' },
              { value: 'plan5', label: 'Plan 5' },
            ]}
          />
          <CheckboxField
            id="se-pg"
            label="Include Postgraduate Loan (6%)"
            checked={hasPostgradLoan}
            onChange={setHasPostgradLoan}
          />
          <CheckboxField
            id="se-class2"
            label="Pay voluntary Class 2 NI (£3.65/wk) if profits are below £7,105"
            checked={includeVoluntaryClass2}
            onChange={setIncludeVoluntaryClass2}
          />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="Estimated 2026/27 Self-Employed Tax"
            subtitle={`Taxable profit: ${formatPenceAsGbp(result.taxableSelfEmployedProfitPence)} · Effective rate: ${formatPercent(result.effectiveRateOnTotalIncome)}`}
            headlines={[
              {
                label: 'Estimated Self Assessment Bill',
                value: formatPenceAsGbp(result.estimatedSelfAssessmentDuePence),
                sublabel: 'Estimate only — not a substitute for HMRC assessment',
                highlight: true,
              },
              {
                label: 'Net Profit After Tax & Class 4 NI',
                value: formatPenceAsGbp(result.netSelfEmployedProfitAfterTaxPence),
                sublabel: `Monthly equivalent: ${formatPenceAsGbp(Math.round(result.netSelfEmployedProfitAfterTaxPence / 12))}`,
              },
            ]}
            rows={[
              { label: 'Annual turnover', value: formatPenceAsGbp(result.turnoverPence) },
              {
                label: result.tradingAllowanceApplied ? 'Trading Allowance applied' : 'Allowable expenses deducted',
                value: `-${formatPenceAsGbp(result.deductionAppliedPence)}`,
              },
              { label: 'Taxable self-employed profit', value: formatPenceAsGbp(result.taxableSelfEmployedProfitPence) },
              { label: 'Total Income Tax (non-savings)', value: formatPenceAsGbp(result.nonSavingsIncomeTaxPence) },
              ...(result.dividendTaxPence > 0
                ? [{ label: 'Dividend Tax (2026/27 rates)', value: formatPenceAsGbp(result.dividendTaxPence) }]
                : []),
              ...(result.savingsTaxPence > 0
                ? [{ label: 'Savings Interest Tax', value: formatPenceAsGbp(result.savingsTaxPence) }]
                : []),
              { label: 'Class 4 National Insurance (6% / 2%)', value: formatPenceAsGbp(result.class4NiPence) },
              {
                label: 'Class 2 NI status',
                value: result.class2CreditProtected
                  ? 'Automatic NI credit (£0)'
                  : result.class2VoluntaryPence > 0
                    ? `${formatPenceAsGbp(result.class2VoluntaryPence)} (voluntary)`
                    : 'Below £7,105 SPT (£0)',
              },
              {
                label: 'Estimated Self Assessment due',
                value: formatPenceAsGbp(result.estimatedSelfAssessmentDuePence),
                emphasis: 'total',
              },
            ]}
            notes={[
              result.paymentsOnAccountRequired
                ? `Payments on Account likely apply (bill > £1,000 and <80% paid via PAYE): estimated first Payment on Account of ${formatPenceAsGbp(result.suggestedFirstPaymentOnAccountPence)} due 31 January and 31 July.`
                : 'Payments on Account are not expected under the £1,000 / 80% PAYE thresholds.',
            ]}
          />
        ) : (
          <ResultPanel title="Self-Employed Tax" headlines={[]} emptyMessage="Check your turnover and expense values." />
        )
      }
    />
  );
}

export function VatCalculatorForm() {
  const [amount, setAmount] = useState('1000');
  const [operation, setOperation] = useState<VatOperation>('add');
  const [vatRate, setVatRate] = useState('20');

  const parsed = useMemo(
    () => vatSchema.safeParse({ amount, operation, vatRatePercent: vatRate }),
    [amount, operation, vatRate],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    return calculateVat({
      amountPence: poundsToPence(parsed.data.amount),
      operation: parsed.data.operation,
      vatRatePercent: parsed.data.vatRatePercent,
    });
  }, [parsed]);

  function handleReset() {
    setAmount('1000');
    setOperation('add');
    setVatRate('20');
  }

  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <SegmentedToggle
            label="Calculation mode"
            value={operation}
            onChange={setOperation}
            options={[
              { value: 'add', label: 'Add VAT (Net → Gross)' },
              { value: 'remove', label: 'Remove VAT (Gross → Net)' },
            ]}
          />
          <NumberInputField
            id="vat-amount"
            label={operation === 'add' ? 'Net amount (excluding VAT)' : 'Gross amount (including VAT)'}
            prefix="£"
            value={amount}
            onChange={setAmount}
            error={fieldErrors.amount?.[0]}
          />
          <SelectField
            id="vat-rate"
            label="UK VAT rate"
            value={vatRate}
            onChange={setVatRate}
            options={[
              { value: '20', label: '20% — Standard UK rate' },
              { value: '5', label: '5% — Reduced UK rate (e.g. domestic fuel)' },
              { value: '0', label: '0% — Zero-rated' },
            ]}
          />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="UK VAT Calculation"
            subtitle={`VAT rate: ${result.vatRatePercent}%`}
            warnings={
              result.exceedsRegistrationThreshold
                ? [
                    `Amount equals or exceeds the ${formatPenceAsGbp(result.registrationThresholdPence, { showZeroDecimals: false })} annual VAT registration threshold.`,
                  ]
                : []
            }
            headlines={[
              {
                label: operation === 'add' ? 'Gross Total (Inc. VAT)' : 'Net Amount (Ex. VAT)',
                value: formatPenceAsGbp(
                  operation === 'add' ? result.grossAmountPence : result.netAmountPence,
                ),
                sublabel: `VAT element: ${formatPenceAsGbp(result.vatAmountPence)}`,
                highlight: true,
              },
              {
                label: 'VAT Amount',
                value: formatPenceAsGbp(result.vatAmountPence),
                sublabel: `Rate: ${result.vatRatePercent}%`,
              },
            ]}
            rows={[
              { label: 'Net amount (excluding VAT)', value: formatPenceAsGbp(result.netAmountPence) },
              { label: `VAT (${result.vatRatePercent}%)`, value: formatPenceAsGbp(result.vatAmountPence) },
              { label: 'Gross total (including VAT)', value: formatPenceAsGbp(result.grossAmountPence), emphasis: 'total' },
            ]}
            notes={[
              `2026/27 UK VAT thresholds: registration at ${formatPenceAsGbp(result.registrationThresholdPence, { showZeroDecimals: false })} rolling 12-month taxable turnover; deregistration at ${formatPenceAsGbp(result.deregistrationThresholdPence, { showZeroDecimals: false })}.`,
            ]}
          />
        ) : (
          <ResultPanel title="UK VAT" headlines={[]} emptyMessage="Enter a valid positive amount." />
        )
      }
    />
  );
}

export function NationalInsuranceCalculatorForm() {
  const [niType, setNiType] = useState<'employee-class1' | 'self-employed-class4'>('employee-class1');
  const [period, setPeriod] = useState<NiPayPeriod>('annual');
  const [amount, setAmount] = useState('42000');
  const [includeVoluntaryClass2, setIncludeVoluntaryClass2] = useState(false);

  const config = getTaxYearConfig('2026-27');
  const numericAmount = Number(amount);
  const valid = Number.isFinite(numericAmount) && numericAmount >= 0 && numericAmount <= 10_000_000;

  const empResult = useMemo(() => {
    if (!valid || niType !== 'employee-class1') return null;
    return calculateClass1EmployeeNi(poundsToPence(numericAmount), period, config);
  }, [valid, niType, numericAmount, period, config]);

  const seResult = useMemo(() => {
    if (!valid || niType !== 'self-employed-class4') return null;
    return calculateSelfEmployedNi(poundsToPence(numericAmount), includeVoluntaryClass2, config);
  }, [valid, niType, numericAmount, includeVoluntaryClass2, config]);

  function handleReset() {
    setNiType('employee-class1');
    setPeriod('annual');
    setAmount('42000');
    setIncludeVoluntaryClass2(false);
  }

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <SegmentedToggle
            label="National Insurance class"
            value={niType}
            onChange={setNiType}
            options={[
              { value: 'employee-class1', label: 'Class 1 (Employee PAYE)' },
              { value: 'self-employed-class4', label: 'Class 4 & 2 (Self-Employed)' },
            ]}
          />
          {niType === 'employee-class1' && (
            <SelectField
              id="ni-period"
              label="Pay period basis"
              value={period}
              onChange={(v) => setPeriod(v as NiPayPeriod)}
              options={[
                { value: 'annual', label: 'Annual' },
                { value: 'monthly', label: 'Monthly' },
                { value: 'weekly', label: 'Weekly' },
              ]}
            />
          )}
          <NumberInputField
            id="ni-amount"
            label={
              niType === 'employee-class1'
                ? `Gross ${period} earnings`
                : 'Annual taxable self-employed profit'
            }
            prefix="£"
            value={amount}
            onChange={setAmount}
            error={!valid ? 'Enter a valid non-negative amount' : undefined}
          />
          {niType === 'self-employed-class4' && (
            <CheckboxField
              id="ni-class2"
              label="Include voluntary Class 2 (£3.65/week) if profit is under £7,105"
              checked={includeVoluntaryClass2}
              onChange={setIncludeVoluntaryClass2}
            />
          )}
        </form>
      }
      results={
        empResult ? (
          <ResultPanel
            title="Class 1 Employee National Insurance (Category A)"
            subtitle={`Period basis: ${empResult.period}`}
            headlines={[
              {
                label: `Class 1 NI (${empResult.period})`,
                value: formatPenceAsGbp(empResult.periodNiPence),
                sublabel: `Annualised equivalent: ${formatPenceAsGbp(empResult.annualEquivalentNiPence)}`,
                highlight: true,
              },
              {
                label: 'Earnings in 8% Main Band',
                value: formatPenceAsGbp(empResult.mainBandPence),
                sublabel: `Above UEL (2%): ${formatPenceAsGbp(empResult.upperBandPence)}`,
              },
            ]}
            rows={[
              { label: `Gross ${empResult.period} earnings`, value: formatPenceAsGbp(empResult.periodEarningsPence) },
              { label: 'Main band (8% between PT & UEL)', value: formatPenceAsGbp(empResult.mainBandPence) },
              { label: 'Upper band (2% above UEL)', value: formatPenceAsGbp(empResult.upperBandPence) },
              { label: 'Class 1 Employee NI due', value: formatPenceAsGbp(empResult.periodNiPence), emphasis: 'total' },
            ]}
          />
        ) : seResult ? (
          <ResultPanel
            title="Self-Employed Class 4 & Class 2 National Insurance"
            subtitle="Applies to annual taxable profits, never PAYE employment salary"
            headlines={[
              {
                label: 'Total Self-Employed NI',
                value: formatPenceAsGbp(seResult.totalSelfEmployedNiPence),
                sublabel: seResult.class2CreditProtected ? 'Class 2 NI credit protected automatically' : 'Below £7,105 SPT',
                highlight: true,
              },
              {
                label: 'Class 4 NI (6% / 2%)',
                value: formatPenceAsGbp(seResult.class4NiPence),
                sublabel: `Profit band £12,570–£50,270 at 6%`,
              },
            ]}
            rows={[
              { label: 'Annual taxable profit', value: formatPenceAsGbp(seResult.annualProfitPence) },
              { label: 'Class 4 main band (6%)', value: formatPenceAsGbp(seResult.class4MainBandPence) },
              { label: 'Class 4 upper band (2%)', value: formatPenceAsGbp(seResult.class4UpperBandPence) },
              { label: 'Voluntary Class 2 NI', value: formatPenceAsGbp(seResult.class2VoluntaryAnnualPence) },
              { label: 'Total Self-Employed NI', value: formatPenceAsGbp(seResult.totalSelfEmployedNiPence), emphasis: 'total' },
            ]}
          />
        ) : (
          <ResultPanel title="National Insurance" headlines={[]} emptyMessage="Enter a valid earnings or profit figure." />
        )
      }
    />
  );
}

export function EmployerNiCalculatorForm() {
  const [salary, setSalary] = useState('35000');
  const [period, setPeriod] = useState<NiPayPeriod>('annual');
  const [category, setCategory] = useState<EmployerNiCategory>('A');
  const [applyAllowance, setApplyAllowance] = useState(false);

  const config = getTaxYearConfig('2026-27');
  const numericSalary = Number(salary);
  const valid = Number.isFinite(numericSalary) && numericSalary >= 0 && numericSalary <= 10_000_000;

  const result = useMemo(() => {
    if (!valid) return null;
    return calculateClass1EmployerNi(
      poundsToPence(numericSalary),
      period,
      category,
      applyAllowance,
      config,
    );
  }, [valid, numericSalary, period, category, applyAllowance, config]);

  function handleReset() {
    setSalary('35000');
    setPeriod('annual');
    setCategory('A');
    setApplyAllowance(false);
  }

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <SelectField
            id="erni-period"
            label="Pay period basis"
            value={period}
            onChange={(v) => setPeriod(v as NiPayPeriod)}
            options={[
              { value: 'annual', label: 'Annual' },
              { value: 'monthly', label: 'Monthly' },
              { value: 'weekly', label: 'Weekly' },
            ]}
          />
          <NumberInputField
            id="erni-salary"
            label={`Employee gross ${period} pay`}
            prefix="£"
            value={salary}
            onChange={setSalary}
            error={!valid ? 'Enter a valid pay amount' : undefined}
          />
          <SelectField
            id="erni-cat"
            label="NI category letter"
            value={category}
            onChange={(v) => setCategory(v as EmployerNiCategory)}
            options={[
              { value: 'A', label: 'Category A — Standard (15% above £5,000/yr)' },
              { value: 'M', label: 'Category M — Under 21 (0% up to £50,270/yr)' },
              { value: 'H', label: 'Category H — Apprentice under 25 (0% up to £50,270/yr)' },
              { value: 'V', label: 'Category V — Veteran year 1 (0% up to £50,270/yr)' },
            ]}
          />
          <CheckboxField
            id="erni-ea"
            label="Apply 2026/27 Employment Allowance (up to £10,500/yr)"
            hint="Only eligible employers can claim Employment Allowance once across total payroll."
            checked={applyAllowance}
            onChange={setApplyAllowance}
          />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="2026/27 Employer Class 1 NI"
            subtitle={`Category ${result.category} · 15% secondary rate above threshold`}
            headlines={[
              {
                label: 'Annual Employer NI Due',
                value: formatPenceAsGbp(result.annualEmployerNiDuePence),
                sublabel: `Before allowance: ${formatPenceAsGbp(result.annualEmployerNiBeforeAllowancePence)}`,
                highlight: true,
              },
              {
                label: `${result.period === 'annual' ? 'Monthly Equivalent' : `Per ${result.period}`}`,
                value: formatPenceAsGbp(
                  result.period === 'annual'
                    ? Math.round(result.annualEmployerNiDuePence / 12)
                    : result.periodEmployerNiBeforeAllowancePence,
                ),
                sublabel: applyAllowance ? `Allowance used: ${formatPenceAsGbp(result.employmentAllowanceUsedPence)}` : 'No Employment Allowance applied',
              },
            ]}
            rows={[
              { label: 'Annual Employer NI before allowance', value: formatPenceAsGbp(result.annualEmployerNiBeforeAllowancePence) },
              { label: 'Employment Allowance offset', value: `-${formatPenceAsGbp(result.employmentAllowanceUsedPence)}` },
              { label: 'Net annual Employer NI payable', value: formatPenceAsGbp(result.annualEmployerNiDuePence), emphasis: 'total' },
            ]}
          />
        ) : (
          <ResultPanel title="Employer NI" headlines={[]} emptyMessage="Enter a valid employee pay figure." />
        )
      }
    />
  );
}

export function EmploymentCostCalculatorForm() {
  const [salary, setSalary] = useState('40000');
  const [employerPensionPct, setEmployerPensionPct] = useState('3');
  const [pensionBasis, setPensionBasis] = useState<'qualifying-earnings' | 'total-salary'>('qualifying-earnings');
  const [category, setCategory] = useState<EmployerNiCategory>('A');
  const [extraOverheads, setExtraOverheads] = useState('0');

  const numSalary = Number(salary);
  const numPct = Number(employerPensionPct);
  const numExtra = Number(extraOverheads);
  const valid =
    Number.isFinite(numSalary) && numSalary >= 0 &&
    Number.isFinite(numPct) && numPct >= 0 && numPct <= 100 &&
    Number.isFinite(numExtra) && numExtra >= 0;

  const result = useMemo(() => {
    if (!valid) return null;
    return calculateEmployeePayroll({
      annualGrossSalaryPence: poundsToPence(numSalary),
      region: 'rUK',
      pensionMethod: 'none',
      pensionBasis,
      employerPensionPercent: numPct,
      employerNiCategory: category,
    });
  }, [valid, numSalary, pensionBasis, numPct, category]);

  function handleReset() {
    setSalary('40000');
    setEmployerPensionPct('3');
    setPensionBasis('qualifying-earnings');
    setCategory('A');
    setExtraOverheads('0');
  }

  const overheadPence = valid ? poundsToPence(numExtra) : 0;
  const totalWithOverheadPence = result ? result.totalEmployerCostAnnualPence + overheadPence : 0;

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField
            id="ec-salary"
            label="Employee annual gross salary"
            prefix="£"
            value={salary}
            onChange={setSalary}
          />
          <NumberInputField
            id="ec-pension"
            label="Employer pension contribution"
            suffix="%"
            value={employerPensionPct}
            onChange={setEmployerPensionPct}
          />
          <SegmentedToggle
            label="Pensionable pay basis"
            value={pensionBasis}
            onChange={setPensionBasis}
            options={[
              { value: 'qualifying-earnings', label: 'Qualifying Earnings' },
              { value: 'total-salary', label: 'Total Salary' },
            ]}
          />
          <SelectField
            id="ec-cat"
            label="Employer NI category"
            value={category}
            onChange={(v) => setCategory(v as EmployerNiCategory)}
            options={[
              { value: 'A', label: 'Category A — Standard (15% over £5,000)' },
              { value: 'M', label: 'Category M — Under 21' },
              { value: 'H', label: 'Category H — Apprentice under 25' },
              { value: 'V', label: 'Category V — Veteran year 1' },
            ]}
          />
          <NumberInputField
            id="ec-overheads"
            label="Optional annual benefits / equipment overhead"
            prefix="£"
            value={extraOverheads}
            onChange={setExtraOverheads}
          />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="Total Cost to Employer (2026/27)"
            subtitle="Gross pay + Secondary Class 1 Employer NI + Employer Pension (no double counting)"
            headlines={[
              {
                label: 'Total Annual Cost to Employer',
                value: formatPenceAsGbp(totalWithOverheadPence),
                sublabel: `Monthly cost: ${formatPenceAsGbp(Math.round(totalWithOverheadPence / 12))}`,
                highlight: true,
              },
              {
                label: 'Employer On-Costs Over Salary',
                value: formatPenceAsGbp(totalWithOverheadPence - result.contractualGrossAfterSacrificePence),
                sublabel: `${formatPercent(
                  result.contractualGrossAfterSacrificePence > 0
                    ? (totalWithOverheadPence - result.contractualGrossAfterSacrificePence) /
                        result.contractualGrossAfterSacrificePence
                    : 0,
                )} above base salary`,
              },
            ]}
            rows={[
              { label: 'Gross annual salary', value: formatPenceAsGbp(result.contractualGrossAfterSacrificePence) },
              { label: 'Employer Class 1 NI (15% over £5,000)', value: formatPenceAsGbp(result.employerNiAnnualPence) },
              { label: 'Employer pension contribution', value: formatPenceAsGbp(result.employerPensionContributionPence) },
              ...(overheadPence > 0 ? [{ label: 'Optional overheads / benefits', value: formatPenceAsGbp(overheadPence) }] : []),
              { label: 'Total annual employment cost', value: formatPenceAsGbp(totalWithOverheadPence), emphasis: 'total' },
            ]}
          />
        ) : (
          <ResultPanel title="Employment Cost" headlines={[]} emptyMessage="Enter valid employment cost figures." />
        )
      }
    />
  );
}
