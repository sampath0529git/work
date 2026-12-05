'use client';

import { useMemo, useState } from 'react';
import {
  calculateHourlyWage,
  calculateOvertimePay,
  calculatePartTimeSalary,
  calculateSalaryToHourly,
} from '@/lib/calculations/hourly';
import {
  calculateEmployeePayroll,
  type PensionContributionMethod,
} from '@/lib/calculations/payrollEngine';
import {
  calculateStudentLoanRepayments,
  type UndergraduatePlan,
} from '@/lib/calculations/studentLoan';
import { formatPenceAsGbp, formatPercent, poundsToPence } from '@/lib/formatting/money';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import {
  hourlyWageSchema,
  overtimePaySchema,
  partTimeSalarySchema,
  salaryToHourlySchema,
  takeHomePaySchema,
} from '@/lib/validation/calculators';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  SelectField,
  TextInputField,
} from '../FormFields';
import { ResultPanel, TwoColumnCalculatorGrid } from '../ResultBreakdown';

const UNDERGRAD_OPTIONS = [
  { value: 'none', label: 'No undergraduate loan' },
  { value: 'plan1', label: 'Plan 1 (£26,900 threshold)' },
  { value: 'plan2', label: 'Plan 2 (£29,385 threshold)' },
  { value: 'plan4', label: 'Plan 4 — Scotland (£33,795 threshold)' },
  { value: 'plan5', label: 'Plan 5 (£25,000 threshold)' },
];

export function TakeHomePayCalculatorForm() {
  const [taxYearId, setTaxYearId] = useState<TaxYearId>('2026-27');
  const [annualSalary, setAnnualSalary] = useState('40000');
  const [annualBonus, setAnnualBonus] = useState('0');
  const [region, setRegion] = useState<UkTaxRegion>('rUK');
  const [taxCode, setTaxCode] = useState('1257L');
  const [pensionMethod, setPensionMethod] = useState<PensionContributionMethod>('net-pay');
  const [pensionPercent, setPensionPercent] = useState('5');
  const [undergradPlan, setUndergradPlan] = useState<UndergraduatePlan>('none');
  const [hasPostgradLoan, setHasPostgradLoan] = useState(false);

  const parsed = useMemo(
    () =>
      takeHomePaySchema.safeParse({
        annualSalary,
        annualBonus,
        region,
        taxCode,
        pensionMethod,
        employeePensionPercent: pensionPercent,
        undergradPlan,
        hasPostgradLoan,
      }),
    [annualSalary, annualBonus, region, taxCode, pensionMethod, pensionPercent, undergradPlan, hasPostgradLoan],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateEmployeePayroll({
      taxYearId,
      annualGrossSalaryPence: poundsToPence(d.annualSalary),
      annualBonusOrOvertimePence: poundsToPence(d.annualBonus),
      region: d.region,
      taxCode: d.taxCode,
      pensionMethod: d.pensionMethod,
      employeePensionPercent: d.employeePensionPercent,
      undergradPlan: d.undergradPlan,
      hasPostgradLoan: d.hasPostgradLoan,
    });
  }, [parsed, taxYearId]);

  function handleReset() {
    setAnnualSalary('40000');
    setAnnualBonus('0');
    setRegion('rUK');
    setTaxCode('1257L');
    setPensionMethod('net-pay');
    setPensionPercent('5');
    setUndergradPlan('none');
    setHasPostgradLoan(false);
  }

  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;

  const formNode = (
    <form
      onSubmit={(e) => e.preventDefault()}
      className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]"
    >
      <FormHeaderBar onReset={handleReset} taxYearId={taxYearId} onTaxYearChange={setTaxYearId} />

      <NumberInputField
        id="thp-salary"
        label="Annual gross salary"
        prefix="£"
        value={annualSalary}
        onChange={setAnnualSalary}
        error={fieldErrors.annualSalary?.[0]}
      />

      <NumberInputField
        id="thp-bonus"
        label="Annual bonus or taxable extra pay"
        prefix="£"
        value={annualBonus}
        onChange={setAnnualBonus}
        error={fieldErrors.annualBonus?.[0]}
      />

      <SegmentedToggle
        label="Tax region"
        value={region}
        onChange={(next) => {
          setRegion(next);
          if (next === 'scotland' && taxCode === '1257L') setTaxCode('S1257L');
          if (next === 'rUK' && taxCode === 'S1257L') setTaxCode('1257L');
        }}
        options={[
          { value: 'rUK', label: 'England, Wales & NI' },
          { value: 'scotland', label: 'Scotland' },
        ]}
      />

      <TextInputField
        id="thp-tax-code"
        label="PAYE tax code"
        value={taxCode}
        onChange={setTaxCode}
        hint="Standard 2026/27 code is 1257L (or S1257L in Scotland)."
      />

      <SelectField
        id="thp-pension-method"
        label="Pension contribution method"
        value={pensionMethod}
        onChange={(val) => setPensionMethod(val as PensionContributionMethod)}
        options={[
          { value: 'none', label: 'No pension deduction' },
          { value: 'net-pay', label: 'Net Pay (deducted before Income Tax)' },
          { value: 'salary-sacrifice', label: 'Salary Sacrifice (saves Tax & NI)' },
          { value: 'relief-at-source', label: 'Relief at Source (20% added by provider)' },
        ]}
      />

      {pensionMethod !== 'none' && (
        <NumberInputField
          id="thp-pension-pct"
          label="Employee pension contribution"
          suffix="%"
          value={pensionPercent}
          onChange={setPensionPercent}
          max={100}
          error={fieldErrors.employeePensionPercent?.[0]}
        />
      )}

      <SelectField
        id="thp-student-loan"
        label="Student loan plan"
        value={undergradPlan}
        onChange={(val) => setUndergradPlan(val as UndergraduatePlan)}
        options={UNDERGRAD_OPTIONS}
      />

      <CheckboxField
        id="thp-postgrad"
        label="Include Postgraduate Loan (6% over £21,000)"
        checked={hasPostgradLoan}
        onChange={setHasPostgradLoan}
      />
    </form>
  );

  const resultsNode = result ? (
    <ResultPanel
      title="2026/27 Take-Home Pay Breakdown"
      subtitle={`Region: ${result.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'} · Tax code: ${result.taxCodeUsed}`}
      multiPeriod
      warnings={result.warnings}
      headlines={[
        {
          label: 'Monthly Take-Home Pay',
          value: formatPenceAsGbp(result.monthly.netTakeHomePence),
          sublabel: `Annual net: ${formatPenceAsGbp(result.netTakeHomeAnnualPence)}`,
          highlight: true,
        },
        {
          label: 'Effective Tax & NI Rate',
          value: formatPercent(result.effectiveTaxAndNiRate),
          sublabel: `Marginal tax rate: ${formatPercent(result.marginalRate, 0)}`,
        },
      ]}
      rows={[
        {
          label: 'Gross salary (after any sacrifice)',
          annual: formatPenceAsGbp(result.annual.grossPence),
          monthly: formatPenceAsGbp(result.monthly.grossPence),
          weekly: formatPenceAsGbp(result.weekly.grossPence),
        },
        {
          label: 'Personal Allowance',
          annual: formatPenceAsGbp(result.personalAllowancePence),
          monthly: formatPenceAsGbp(Math.round(result.personalAllowancePence / 12)),
          weekly: formatPenceAsGbp(Math.round(result.personalAllowancePence / 52)),
        },
        {
          label: 'Income Tax',
          annual: `-${formatPenceAsGbp(result.annual.incomeTaxPence)}`,
          monthly: `-${formatPenceAsGbp(result.monthly.incomeTaxPence)}`,
          weekly: `-${formatPenceAsGbp(result.weekly.incomeTaxPence)}`,
        },
        {
          label: 'Employee National Insurance (Class 1)',
          annual: `-${formatPenceAsGbp(result.annual.employeeNiPence)}`,
          monthly: `-${formatPenceAsGbp(result.monthly.employeeNiPence)}`,
          weekly: `-${formatPenceAsGbp(result.weekly.employeeNiPence)}`,
        },
        {
          label: 'Pension (employee out-of-pocket)',
          annual: `-${formatPenceAsGbp(result.annual.employeePensionOutOfPocketPence)}`,
          monthly: `-${formatPenceAsGbp(result.monthly.employeePensionOutOfPocketPence)}`,
          weekly: `-${formatPenceAsGbp(result.weekly.employeePensionOutOfPocketPence)}`,
        },
        {
          label: 'Student Loan repayments',
          annual: `-${formatPenceAsGbp(result.annual.studentLoanPence)}`,
          monthly: `-${formatPenceAsGbp(result.monthly.studentLoanPence)}`,
          weekly: `-${formatPenceAsGbp(result.weekly.studentLoanPence)}`,
        },
        {
          label: 'Net Take-Home Pay',
          annual: formatPenceAsGbp(result.annual.netTakeHomePence),
          monthly: formatPenceAsGbp(result.monthly.netTakeHomePence),
          weekly: formatPenceAsGbp(result.weekly.netTakeHomePence),
          emphasis: 'total',
        },
      ]}
      notes={[
        result.employeePensionGrossIntoPotPence > 0
          ? `Gross pension added to your pot: ${formatPenceAsGbp(result.employeePensionGrossIntoPotPence)}/year${
              result.employeePensionTaxReliefAtSourcePence > 0
                ? ` (includes ${formatPenceAsGbp(result.employeePensionTaxReliefAtSourcePence)} basic-rate tax relief at source)`
                : ''
            }.`
          : 'No employee pension deduction applied.',
      ]}
    />
  ) : (
    <ResultPanel
      title="Take-Home Pay Breakdown"
      headlines={[]}
      emptyMessage="Please correct the highlighted input values to view your take-home pay estimate."
    />
  );

  return <TwoColumnCalculatorGrid form={formNode} results={resultsNode} />;
}

export function HourlyWageCalculatorForm() {
  const [hourlyRate, setHourlyRate] = useState('15.50');
  const [hoursPerDay, setHoursPerDay] = useState('7.5');
  const [daysPerWeek, setDaysPerWeek] = useState('5');
  const [weeksPerYear, setWeeksPerYear] = useState('52');

  const parsed = useMemo(
    () =>
      hourlyWageSchema.safeParse({
        hourlyRate,
        hoursPerDay,
        daysPerWeek,
        weeksPerYear,
      }),
    [hourlyRate, hoursPerDay, daysPerWeek, weeksPerYear],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateHourlyWage({
      hourlyRatePence: poundsToPence(d.hourlyRate),
      hoursPerDay: d.hoursPerDay,
      daysPerWeek: d.daysPerWeek,
      weeksPerYear: d.weeksPerYear,
    });
  }, [parsed]);

  function handleReset() {
    setHourlyRate('15.50');
    setHoursPerDay('7.5');
    setDaysPerWeek('5');
    setWeeksPerYear('52');
  }

  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField
            id="hw-rate"
            label="Hourly pay rate"
            prefix="£"
            value={hourlyRate}
            onChange={setHourlyRate}
            error={fieldErrors.hourlyRate?.[0]}
          />
          <NumberInputField
            id="hw-hours"
            label="Paid hours per day"
            value={hoursPerDay}
            onChange={setHoursPerDay}
            error={fieldErrors.hoursPerDay?.[0]}
          />
          <NumberInputField
            id="hw-days"
            label="Working days per week"
            value={daysPerWeek}
            onChange={setDaysPerWeek}
            error={fieldErrors.daysPerWeek?.[0]}
          />
          <NumberInputField
            id="hw-weeks"
            label="Paid weeks per year"
            value={weeksPerYear}
            onChange={setWeeksPerYear}
            hint="Use 52 for salaried/paid-holiday contracts, or actual working weeks for zero-hours/casual shifts."
            error={fieldErrors.weeksPerYear?.[0]}
          />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="Gross Earnings from Hourly Wage"
            subtitle={`${result.hoursPerWeek} hours/week`}
            warnings={
              result.belowNationalLivingWage
                ? [
                    `Entered hourly rate is below the 2026/27 National Living Wage of ${formatPenceAsGbp(result.nationalLivingWagePence)}/hr for workers aged 21 and over.`,
                  ]
                : []
            }
            headlines={[
              {
                label: 'Annual Gross Earnings',
                value: formatPenceAsGbp(result.annualGrossPence),
                sublabel: `Monthly average: ${formatPenceAsGbp(result.monthlyGrossPence)}`,
                highlight: true,
              },
              {
                label: 'Weekly Gross Pay',
                value: formatPenceAsGbp(result.weeklyGrossPence),
                sublabel: `Daily gross: ${formatPenceAsGbp(result.dailyGrossPence)}`,
              },
            ]}
            rows={[
              { label: 'Hourly rate', value: formatPenceAsGbp(result.hourlyRatePence) },
              { label: 'Daily gross earnings', value: formatPenceAsGbp(result.dailyGrossPence) },
              { label: 'Weekly gross earnings', value: formatPenceAsGbp(result.weeklyGrossPence) },
              { label: 'Monthly gross earnings (annual ÷ 12)', value: formatPenceAsGbp(result.monthlyGrossPence) },
              {
                label: 'Annual gross earnings',
                value: formatPenceAsGbp(result.annualGrossPence),
                emphasis: 'total',
              },
            ]}
          />
        ) : (
          <ResultPanel title="Gross Earnings" headlines={[]} emptyMessage="Check your inputs to calculate hourly earnings." />
        )
      }
    />
  );
}

export function SalaryToHourlyCalculatorForm() {
  const [annualSalary, setAnnualSalary] = useState('39000');
  const [hoursPerWeek, setHoursPerWeek] = useState('37.5');
  const [paidWeeksPerYear, setPaidWeeksPerYear] = useState('52');
  const [unpaidHolidayWeeks, setUnpaidHolidayWeeks] = useState('0');

  const parsed = useMemo(
    () =>
      salaryToHourlySchema.safeParse({
        annualSalary,
        hoursPerWeek,
        paidWeeksPerYear,
        unpaidHolidayWeeks,
      }),
    [annualSalary, hoursPerWeek, paidWeeksPerYear, unpaidHolidayWeeks],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateSalaryToHourly({
      annualSalaryPence: poundsToPence(d.annualSalary),
      hoursPerWeek: d.hoursPerWeek,
      paidWeeksPerYear: d.paidWeeksPerYear,
      unpaidHolidayWeeks: d.unpaidHolidayWeeks,
    });
  }, [parsed]);

  function handleReset() {
    setAnnualSalary('39000');
    setHoursPerWeek('37.5');
    setPaidWeeksPerYear('52');
    setUnpaidHolidayWeeks('0');
  }

  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField
            id="s2h-salary"
            label="Annual gross salary"
            prefix="£"
            value={annualSalary}
            onChange={setAnnualSalary}
            error={fieldErrors.annualSalary?.[0]}
          />
          <NumberInputField
            id="s2h-hours"
            label="Contracted hours per week"
            value={hoursPerWeek}
            onChange={setHoursPerWeek}
            error={fieldErrors.hoursPerWeek?.[0]}
          />
          <NumberInputField
            id="s2h-weeks"
            label="Contracted weeks per year"
            value={paidWeeksPerYear}
            onChange={setPaidWeeksPerYear}
            hint="Standard salaried UK contracts span 52 weeks (including statutory paid holiday)."
            error={fieldErrors.paidWeeksPerYear?.[0]}
          />
          <NumberInputField
            id="s2h-unpaid"
            label="Unpaid holiday / non-working weeks excluded"
            value={unpaidHolidayWeeks}
            onChange={setUnpaidHolidayWeeks}
            hint="Set to 5.6 to inspect rate per physically worked hour excluding paid leave."
            error={fieldErrors.unpaidHolidayWeeks?.[0]}
          />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="Equivalent Hourly Rate"
            subtitle={`Based on ${result.effectiveWorkedWeeks} weeks (${result.totalAnnualPaidHours.toFixed(1)} hours/year)`}
            warnings={
              result.belowNationalLivingWage
                ? ['Calculated hourly equivalent falls below the 2026/27 National Living Wage (£12.71/hr for age 21+).']
                : []
            }
            headlines={[
              {
                label: 'Equivalent Hourly Rate',
                value: formatPenceAsGbp(result.hourlyRatePence),
                sublabel: `Per hour across ${result.effectiveWorkedWeeks} weeks`,
                highlight: true,
              },
              {
                label: 'Daily Rate (5-day basis)',
                value: formatPenceAsGbp(result.dailyRateAssumingFiveDaysPence),
                sublabel: `Weekly: ${formatPenceAsGbp(result.weeklyGrossPence)}`,
              },
            ]}
            rows={[
              { label: 'Annual gross salary', value: formatPenceAsGbp(result.annualSalaryPence) },
              { label: 'Total annual hours denominator', value: `${result.totalAnnualPaidHours.toFixed(1)} hrs` },
              { label: 'Monthly equivalent (÷ 12)', value: formatPenceAsGbp(result.monthlyGrossPence) },
              { label: 'Weekly equivalent', value: formatPenceAsGbp(result.weeklyGrossPence) },
              { label: 'Equivalent hourly rate', value: formatPenceAsGbp(result.hourlyRatePence), emphasis: 'total' },
            ]}
          />
        ) : (
          <ResultPanel title="Equivalent Hourly Rate" headlines={[]} emptyMessage="Enter valid salary and hours inputs." />
        )
      }
    />
  );
}

export function PartTimeSalaryCalculatorForm() {
  const [fullTimeSalary, setFullTimeSalary] = useState('45000');
  const [fullTimeHours, setFullTimeHours] = useState('37.5');
  const [partTimeHours, setPartTimeHours] = useState('22.5');
  const [region, setRegion] = useState<UkTaxRegion>('rUK');

  const parsed = useMemo(
    () =>
      partTimeSalarySchema.safeParse({
        fullTimeSalary,
        fullTimeHours,
        partTimeHours,
        region,
      }),
    [fullTimeSalary, fullTimeHours, partTimeHours, region],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculatePartTimeSalary({
      fullTimeAnnualSalaryPence: poundsToPence(d.fullTimeSalary),
      fullTimeHoursPerWeek: d.fullTimeHours,
      partTimeHoursPerWeek: d.partTimeHours,
      region: d.region,
    });
  }, [parsed]);

  function handleReset() {
    setFullTimeSalary('45000');
    setFullTimeHours('37.5');
    setPartTimeHours('22.5');
    setRegion('rUK');
  }

  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField
            id="pt-fte-salary"
            label="Full-time equivalent (FTE) annual salary"
            prefix="£"
            value={fullTimeSalary}
            onChange={setFullTimeSalary}
            error={fieldErrors.fullTimeSalary?.[0]}
          />
          <NumberInputField
            id="pt-ft-hours"
            label="Full-time contracted hours per week"
            value={fullTimeHours}
            onChange={setFullTimeHours}
            error={fieldErrors.fullTimeHours?.[0]}
          />
          <NumberInputField
            id="pt-hours"
            label="Your part-time hours per week"
            value={partTimeHours}
            onChange={setPartTimeHours}
            error={fieldErrors.partTimeHours?.[0]}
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
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="Pro-Rata Part-Time Salary"
            subtitle={`Full-time equivalent ratio: ${formatPercent(result.fteRatio)}`}
            headlines={[
              {
                label: 'Pro-Rata Annual Gross Salary',
                value: formatPenceAsGbp(result.proRataAnnualGrossPence),
                sublabel: `Monthly gross: ${formatPenceAsGbp(result.proRataMonthlyGrossPence)}`,
                highlight: true,
              },
              {
                label: 'Estimated Monthly Take-Home',
                value: formatPenceAsGbp(result.estimatedMonthlyNetPence),
                sublabel: `Annual net: ${formatPenceAsGbp(result.estimatedAnnualNetPence)}`,
              },
            ]}
            rows={[
              { label: 'FTE proportion', value: formatPercent(result.fteRatio) },
              { label: 'Pro-rata annual gross', value: formatPenceAsGbp(result.proRataAnnualGrossPence) },
              { label: 'Pro-rata weekly gross', value: formatPenceAsGbp(result.proRataWeeklyGrossPence) },
              { label: 'Estimated Income Tax (2026/27)', value: `-${formatPenceAsGbp(result.estimatedIncomeTaxPence)}` },
              { label: 'Estimated Employee NI (Class 1)', value: `-${formatPenceAsGbp(result.estimatedEmployeeNiPence)}` },
              { label: 'Estimated annual net pay', value: formatPenceAsGbp(result.estimatedAnnualNetPence), emphasis: 'total' },
            ]}
          />
        ) : (
          <ResultPanel title="Pro-Rata Part-Time Salary" headlines={[]} emptyMessage="Check your hours and FTE salary values." />
        )
      }
    />
  );
}

export function OvertimePayCalculatorForm() {
  const [baseHourlyRate, setBaseHourlyRate] = useState('18.00');
  const [overtimeHours, setOvertimeHours] = useState('12');
  const [multiplier, setMultiplier] = useState('1.5');
  const [regularSalary, setRegularSalary] = useState('32000');
  const [includeTaxImpact, setIncludeTaxImpact] = useState(true);
  const [region, setRegion] = useState<UkTaxRegion>('rUK');

  const parsed = useMemo(
    () =>
      overtimePaySchema.safeParse({
        baseHourlyRate,
        overtimeHours,
        multiplier,
        regularAnnualSalary: regularSalary,
        includeTaxImpact,
        region,
      }),
    [baseHourlyRate, overtimeHours, multiplier, regularSalary, includeTaxImpact, region],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateOvertimePay({
      baseHourlyRatePence: poundsToPence(d.baseHourlyRate),
      overtimeHours: d.overtimeHours,
      multiplier: d.multiplier,
      regularAnnualSalaryPence: poundsToPence(d.regularAnnualSalary),
      includeEstimatedTaxImpact: d.includeTaxImpact,
      region: d.region,
    });
  }, [parsed]);

  function handleReset() {
    setBaseHourlyRate('18.00');
    setOvertimeHours('12');
    setMultiplier('1.5');
    setRegularSalary('32000');
    setIncludeTaxImpact(true);
    setRegion('rUK');
  }

  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField
            id="ot-rate"
            label="Standard hourly pay rate"
            prefix="£"
            value={baseHourlyRate}
            onChange={setBaseHourlyRate}
            error={fieldErrors.baseHourlyRate?.[0]}
          />
          <NumberInputField
            id="ot-hours"
            label="Overtime hours worked"
            value={overtimeHours}
            onChange={setOvertimeHours}
            error={fieldErrors.overtimeHours?.[0]}
          />
          <SelectField
            id="ot-mult"
            label="Overtime multiplier"
            value={multiplier}
            onChange={setMultiplier}
            options={[
              { value: '1', label: '1.0x (Flat time)' },
              { value: '1.25', label: '1.25x (Time and a quarter)' },
              { value: '1.5', label: '1.5x (Time and a half)' },
              { value: '2', label: '2.0x (Double time)' },
            ]}
          />
          <CheckboxField
            id="ot-tax-toggle"
            label="Estimate marginal Income Tax & NI on overtime"
            checked={includeTaxImpact}
            onChange={setIncludeTaxImpact}
          />
          {includeTaxImpact && (
            <>
              <NumberInputField
                id="ot-base-salary"
                label="Regular annual salary (for marginal band)"
                prefix="£"
                value={regularSalary}
                onChange={setRegularSalary}
                error={fieldErrors.regularAnnualSalary?.[0]}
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
            </>
          )}
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="Overtime Pay Estimate"
            subtitle={`Overtime hourly rate: ${formatPenceAsGbp(result.overtimeHourlyRatePence)}/hr`}
            headlines={[
              {
                label: 'Gross Overtime Pay',
                value: formatPenceAsGbp(result.grossOvertimePayPence),
                sublabel: `${overtimeHours} hrs at ${multiplier}x`,
                highlight: true,
              },
              {
                label: includeTaxImpact ? 'Estimated Net Overtime' : 'Overtime Hourly Rate',
                value: includeTaxImpact
                  ? formatPenceAsGbp(result.estimatedNetOvertimePayPence)
                  : formatPenceAsGbp(result.overtimeHourlyRatePence),
                sublabel: includeTaxImpact
                  ? 'After marginal Income Tax & NI'
                  : 'Per overtime hour',
              },
            ]}
            rows={[
              { label: 'Overtime hourly rate', value: formatPenceAsGbp(result.overtimeHourlyRatePence) },
              { label: 'Gross overtime pay', value: formatPenceAsGbp(result.grossOvertimePayPence) },
              ...(includeTaxImpact
                ? [
                    { label: 'Estimated extra Income Tax', value: `-${formatPenceAsGbp(result.estimatedExtraTaxPence)}` },
                    { label: 'Estimated extra Employee NI', value: `-${formatPenceAsGbp(result.estimatedExtraNiPence)}` },
                    {
                      label: 'Estimated net overtime pay',
                      value: formatPenceAsGbp(result.estimatedNetOvertimePayPence),
                      emphasis: 'total' as const,
                    },
                  ]
                : []),
            ]}
          />
        ) : (
          <ResultPanel title="Overtime Pay" headlines={[]} emptyMessage="Check your overtime inputs." />
        )
      }
    />
  );
}

export function StudentLoanCalculatorForm() {
  const [annualIncome, setAnnualIncome] = useState('38000');
  const [undergradPlan, setUndergradPlan] = useState<UndergraduatePlan>('plan2');
  const [hasPostgradLoan, setHasPostgradLoan] = useState(false);

  const config = getTaxYearConfig('2026-27');
  const numericIncome = Number(annualIncome);
  const isValid = Number.isFinite(numericIncome) && numericIncome >= 0 && numericIncome <= 10_000_000;

  const result = useMemo(() => {
    if (!isValid) return null;
    return calculateStudentLoanRepayments(
      poundsToPence(numericIncome),
      undergradPlan,
      hasPostgradLoan,
      config,
    );
  }, [isValid, numericIncome, undergradPlan, hasPostgradLoan, config]);

  function handleReset() {
    setAnnualIncome('38000');
    setUndergradPlan('plan2');
    setHasPostgradLoan(false);
  }

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField
            id="sl-income"
            label="Annual gross income"
            prefix="£"
            value={annualIncome}
            onChange={setAnnualIncome}
            error={!isValid ? 'Enter a valid annual income between £0 and £10,000,000' : undefined}
          />
          <SelectField
            id="sl-plan"
            label="Undergraduate loan plan"
            value={undergradPlan}
            onChange={(val) => setUndergradPlan(val as UndergraduatePlan)}
            options={UNDERGRAD_OPTIONS}
          />
          <CheckboxField
            id="sl-pg"
            label="Also repaying a Postgraduate Loan (6% over £21,000)"
            checked={hasPostgradLoan}
            onChange={setHasPostgradLoan}
          />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="2026/27 Student Loan Repayments"
            subtitle="Deductions round down to the nearest whole pound in UK payroll"
            headlines={[
              {
                label: 'Monthly Repayment',
                value: formatPenceAsGbp(result.totalMonthlyPence),
                sublabel: `Annual total: ${formatPenceAsGbp(result.totalAnnualPence)}`,
                highlight: true,
              },
              {
                label: 'Weekly Equivalent',
                value: formatPenceAsGbp(result.totalWeeklyPence),
                sublabel: hasPostgradLoan ? 'Combined UG + PG deduction' : 'Single plan deduction',
              },
            ]}
            rows={[
              {
                label: 'Undergraduate loan (9% above plan threshold)',
                value: formatPenceAsGbp(result.undergradAnnualPence),
              },
              {
                label: 'Postgraduate loan (6% above £21,000)',
                value: formatPenceAsGbp(result.postgradAnnualPence),
              },
              {
                label: 'Total annual repayment',
                value: formatPenceAsGbp(result.totalAnnualPence),
                emphasis: 'total',
              },
            ]}
          />
        ) : (
          <ResultPanel title="Student Loan Repayments" headlines={[]} emptyMessage="Enter a valid gross income." />
        )
      }
    />
  );
}
