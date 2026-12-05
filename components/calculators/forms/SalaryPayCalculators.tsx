'use client';

import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  calculateHourlyWage,
  calculateOvertimePay,
  calculatePartTimeSalary,
  calculateRatePerHourToSalary,
  calculateSalaryToHourly,
  type HourlyAgeBand,
  type HourlyEmploymentStatus,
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
  ratePerHourToSalarySchema,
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

type SalaryHourlyMode = 'salary-to-hourly' | 'hourly-to-salary';
type HoursBasisPreset = '52' | '52.143' | '46.4' | 'custom';

const AGE_BAND_OPTIONS: Array<{ value: HourlyAgeBand; label: string }> = [
  { value: '21plus', label: 'Age 21+ (NLW £12.71/hr)' },
  { value: '18to20', label: 'Age 18–20 (£10.85/hr)' },
  { value: 'under18', label: 'Under 18 (£8.00/hr)' },
  { value: 'apprentice', label: 'Apprentice (£8.00/hr)' },
];

export function SalaryToHourlyCalculatorForm() {
  const [taxYearId, setTaxYearId] = useState<TaxYearId>('2026-27');
  const [mode, setMode] = useState<SalaryHourlyMode>('salary-to-hourly');
  const [annualSalary, setAnnualSalary] = useState('39000');
  const [hourlyRate, setHourlyRate] = useState('20.00');
  const [annualBonus, setAnnualBonus] = useState('0');
  const [hoursPerWeek, setHoursPerWeek] = useState('37.5');
  const [daysPerWeek, setDaysPerWeek] = useState('5');
  const [hoursBasis, setHoursBasis] = useState<HoursBasisPreset>('52');
  const [paidWeeksPerYear, setPaidWeeksPerYear] = useState('52');
  const [unpaidHolidayWeeks, setUnpaidHolidayWeeks] = useState('0');
  const [employmentStatus, setEmploymentStatus] = useState<HourlyEmploymentStatus>('employed');
  const [region, setRegion] = useState<UkTaxRegion>('rUK');
  const [ageBand, setAgeBand] = useState<HourlyAgeBand>('21plus');
  const [taxCode, setTaxCode] = useState('1257L');
  const [pensionMethod, setPensionMethod] = useState<PensionContributionMethod>('none');
  const [pensionPercent, setPensionPercent] = useState('5');
  const [undergradPlan, setUndergradPlan] = useState<UndergraduatePlan>('none');
  const [hasPostgradLoan, setHasPostgradLoan] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const effectiveWeeksInput = useMemo(() => {
    if (hoursBasis === '52') return { paidWeeksPerYear: '52', unpaidHolidayWeeks: '0' };
    if (hoursBasis === '52.143') return { paidWeeksPerYear: '52.143', unpaidHolidayWeeks: '0' };
    if (hoursBasis === '46.4') return { paidWeeksPerYear: '52', unpaidHolidayWeeks: '5.6' };
    return { paidWeeksPerYear, unpaidHolidayWeeks };
  }, [hoursBasis, paidWeeksPerYear, unpaidHolidayWeeks]);

  const parsedSalary = useMemo(() => {
    if (mode !== 'salary-to-hourly') return null;
    return salaryToHourlySchema.safeParse({
      annualSalary,
      annualBonus,
      hoursPerWeek,
      daysPerWeek,
      paidWeeksPerYear: effectiveWeeksInput.paidWeeksPerYear,
      unpaidHolidayWeeks: effectiveWeeksInput.unpaidHolidayWeeks,
      employmentStatus,
      region,
      taxCode,
      pensionMethod,
      employeePensionPercent: pensionPercent,
      undergradPlan,
      hasPostgradLoan,
      ageBand,
    });
  }, [
    mode,
    annualSalary,
    annualBonus,
    hoursPerWeek,
    daysPerWeek,
    effectiveWeeksInput.paidWeeksPerYear,
    effectiveWeeksInput.unpaidHolidayWeeks,
    employmentStatus,
    region,
    taxCode,
    pensionMethod,
    pensionPercent,
    undergradPlan,
    hasPostgradLoan,
    ageBand,
  ]);

  const parsedHourly = useMemo(() => {
    if (mode !== 'hourly-to-salary') return null;
    return ratePerHourToSalarySchema.safeParse({
      hourlyRate,
      annualBonus,
      hoursPerWeek,
      daysPerWeek,
      paidWeeksPerYear: effectiveWeeksInput.paidWeeksPerYear,
      unpaidHolidayWeeks: effectiveWeeksInput.unpaidHolidayWeeks,
      employmentStatus,
      region,
      taxCode,
      pensionMethod,
      employeePensionPercent: pensionPercent,
      undergradPlan,
      hasPostgradLoan,
      ageBand,
    });
  }, [
    mode,
    hourlyRate,
    annualBonus,
    hoursPerWeek,
    daysPerWeek,
    effectiveWeeksInput.paidWeeksPerYear,
    effectiveWeeksInput.unpaidHolidayWeeks,
    employmentStatus,
    region,
    taxCode,
    pensionMethod,
    pensionPercent,
    undergradPlan,
    hasPostgradLoan,
    ageBand,
  ]);

  const customWeeksError =
    hoursBasis === 'custom' &&
    Number(paidWeeksPerYear) - Number(unpaidHolidayWeeks) < 1
      ? 'Effective worked weeks (paid minus unpaid) must be at least 1 week.'
      : undefined;

  const result = useMemo(() => {
    if (customWeeksError) return null;
    if (mode === 'salary-to-hourly') {
      if (!parsedSalary?.success) return null;
      const d = parsedSalary.data;
      return calculateSalaryToHourly({
        taxYearId,
        annualSalaryPence: poundsToPence(d.annualSalary),
        annualBonusPence: poundsToPence(d.annualBonus),
        hoursPerWeek: d.hoursPerWeek,
        daysPerWeek: d.daysPerWeek,
        paidWeeksPerYear: d.paidWeeksPerYear,
        unpaidHolidayWeeks: d.unpaidHolidayWeeks,
        employmentStatus: d.employmentStatus,
        region: d.region,
        taxCode: d.taxCode,
        pensionMethod: d.pensionMethod,
        employeePensionPercent: d.employeePensionPercent,
        undergradPlan: d.undergradPlan,
        hasPostgradLoan: d.hasPostgradLoan,
        ageBand: d.ageBand,
      });
    }

    if (!parsedHourly?.success) return null;
    const d = parsedHourly.data;
    return calculateRatePerHourToSalary({
      taxYearId,
      hourlyRatePence: poundsToPence(d.hourlyRate),
      annualBonusPence: poundsToPence(d.annualBonus),
      hoursPerWeek: d.hoursPerWeek,
      daysPerWeek: d.daysPerWeek,
      paidWeeksPerYear: d.paidWeeksPerYear,
      unpaidHolidayWeeks: d.unpaidHolidayWeeks,
      employmentStatus: d.employmentStatus,
      region: d.region,
      taxCode: d.taxCode,
      pensionMethod: d.pensionMethod,
      employeePensionPercent: d.employeePensionPercent,
      undergradPlan: d.undergradPlan,
      hasPostgradLoan: d.hasPostgradLoan,
      ageBand: d.ageBand,
    });
  }, [mode, parsedSalary, parsedHourly, taxYearId, customWeeksError]);

  function handleReset() {
    setMode('salary-to-hourly');
    setAnnualSalary('39000');
    setHourlyRate('20.00');
    setAnnualBonus('0');
    setHoursPerWeek('37.5');
    setDaysPerWeek('5');
    setHoursBasis('52');
    setPaidWeeksPerYear('52');
    setUnpaidHolidayWeeks('0');
    setEmploymentStatus('employed');
    setRegion('rUK');
    setAgeBand('21plus');
    setTaxCode('1257L');
    setPensionMethod('none');
    setPensionPercent('5');
    setUndergradPlan('none');
    setHasPostgradLoan(false);
  }

  function applyPreset(preset: '25k' | '35k' | '39k' | '15hr') {
    if (preset === '15hr') {
      setMode('hourly-to-salary');
      setHourlyRate('15.00');
    } else {
      setMode('salary-to-hourly');
      setAnnualSalary(preset === '25k' ? '25000' : preset === '35k' ? '35000' : '39000');
    }
    setHoursPerWeek('37.5');
    setDaysPerWeek('5');
    setHoursBasis('52');
  }

  const salaryErrors: Record<string, string[] | undefined> =
    parsedSalary && !parsedSalary.success ? parsedSalary.error.flatten().fieldErrors : {};
  const hourlyErrors: Record<string, string[] | undefined> =
    parsedHourly && !parsedHourly.success ? parsedHourly.error.flatten().fieldErrors : {};
  const fieldErrors = mode === 'salary-to-hourly' ? salaryErrors : hourlyErrors;

  const activeWarnings = useMemo(() => {
    if (!result) return [];
    const list = [...result.warnings];
    if (result.belowStatutoryMinimumForAge) {
      list.push(
        `Calculated hourly equivalent (${formatPenceAsGbp(result.hourlyRatePence)}/hr) falls below the 2026/27 UK statutory minimum of ${formatPenceAsGbp(result.statutoryMinimumRatePence)}/hr for the selected age band.`,
      );
    }
    return list;
  }, [result]);

  return (
    <TwoColumnCalculatorGrid
      form={
        <form
          onSubmit={(e) => e.preventDefault()}
          className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]"
        >
          <FormHeaderBar
            onReset={handleReset}
            taxYearId={taxYearId}
            onTaxYearChange={setTaxYearId}
          />

          <SegmentedToggle
            label="Calculation direction"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'salary-to-hourly', label: 'Salary → Hourly' },
              { value: 'hourly-to-salary', label: 'Hourly → Salary' },
            ]}
          />

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#475569]">Quick presets (37.5h/wk)</span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: '25k', label: '£25,000/yr' },
                  { id: '35k', label: '£35,000/yr' },
                  { id: '39k', label: '£39,000/yr' },
                  { id: '15hr', label: '£15.00/hr' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className="min-h-[36px] rounded-md border border-[#E2E8F0] bg-[#F4F7FA] px-2.5 py-1 text-xs font-semibold text-[#172033] transition-colors hover:border-[#007958] hover:text-[#006B4E] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {mode === 'salary-to-hourly' ? (
            <NumberInputField
              id="s2h-salary"
              label="Annual gross salary"
              prefix="£"
              value={annualSalary}
              onChange={setAnnualSalary}
              error={fieldErrors.annualSalary?.[0]}
            />
          ) : (
            <NumberInputField
              id="s2h-hourly-rate"
              label="Hourly pay rate"
              prefix="£"
              value={hourlyRate}
              onChange={setHourlyRate}
              error={fieldErrors.hourlyRate?.[0]}
            />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <NumberInputField
              id="s2h-hours"
              label="Hours per week"
              value={hoursPerWeek}
              onChange={setHoursPerWeek}
              error={fieldErrors.hoursPerWeek?.[0]}
            />
            <NumberInputField
              id="s2h-days"
              label="Days per week"
              value={daysPerWeek}
              onChange={setDaysPerWeek}
              error={fieldErrors.daysPerWeek?.[0]}
            />
          </div>

          <SelectField
            id="s2h-hours-basis"
            label="Paid vs worked weeks basis"
            value={hoursBasis}
            onChange={(val) => {
              const next = val as HoursBasisPreset;
              setHoursBasis(next);
              if (next === '52') {
                setPaidWeeksPerYear('52');
                setUnpaidHolidayWeeks('0');
              } else if (next === '52.143') {
                setPaidWeeksPerYear('52.143');
                setUnpaidHolidayWeeks('0');
              } else if (next === '46.4') {
                setPaidWeeksPerYear('52');
                setUnpaidHolidayWeeks('5.6');
              }
            }}
            options={[
              { value: '52', label: 'Standard 52 weeks (incl. paid leave)' },
              { value: '52.143', label: 'Exact calendar 52.14 weeks (365 ÷ 7)' },
              { value: '46.4', label: 'Physically worked 46.4 weeks (excl. 5.6 wks leave)' },
              { value: 'custom', label: 'Custom paid & unpaid weeks' },
            ]}
          />

          {hoursBasis === 'custom' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <NumberInputField
                id="s2h-weeks"
                label="Contracted weeks / year"
                value={paidWeeksPerYear}
                onChange={setPaidWeeksPerYear}
                error={fieldErrors.paidWeeksPerYear?.[0]}
              />
              <NumberInputField
                id="s2h-unpaid"
                label="Unpaid weeks excluded"
                value={unpaidHolidayWeeks}
                onChange={setUnpaidHolidayWeeks}
                error={fieldErrors.unpaidHolidayWeeks?.[0] ?? customWeeksError}
              />
            </div>
          )}

          <NumberInputField
            id="s2h-bonus"
            label="Annual bonus or commission (optional)"
            prefix="£"
            value={annualBonus}
            onChange={setAnnualBonus}
            error={fieldErrors.annualBonus?.[0]}
          />

          <SegmentedToggle
            label="Employment status"
            value={employmentStatus}
            onChange={setEmploymentStatus}
            options={[
              { value: 'employed', label: 'Employed (PAYE)' },
              { value: 'self-employed', label: 'Self-employed' },
            ]}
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

          <SelectField
            id="s2h-age-band"
            label="Age band (2026/27 Minimum Wage check)"
            value={ageBand}
            onChange={(val) => setAgeBand(val as HourlyAgeBand)}
            options={AGE_BAND_OPTIONS}
          />

          <div className="border-t border-[#E2E8F0] pt-3">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              aria-expanded={showAdvanced}
              className="flex min-h-[44px] w-full items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F4F7FA]/80 px-3.5 py-2 text-left text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F4F7FA] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              <span>Tax code, pension &amp; student loan options</span>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 text-[#475569] transition-transform ${
                  showAdvanced ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3.5">
                {employmentStatus === 'employed' && (
                  <TextInputField
                    id="s2h-tax-code"
                    label="PAYE tax code"
                    value={taxCode}
                    onChange={setTaxCode}
                    hint="Standard 2026/27 code is 1257L (or S1257L in Scotland)."
                  />
                )}

                <SelectField
                  id="s2h-pension-method"
                  label="Pension contribution method"
                  value={pensionMethod}
                  onChange={(val) => setPensionMethod(val as PensionContributionMethod)}
                  options={
                    employmentStatus === 'self-employed'
                      ? [
                          { value: 'none', label: 'No pension deduction' },
                          { value: 'relief-at-source', label: 'Personal Pension (Relief at Source)' },
                        ]
                      : [
                          { value: 'none', label: 'No pension deduction' },
                          { value: 'net-pay', label: 'Net Pay (deducted before Income Tax)' },
                          { value: 'salary-sacrifice', label: 'Salary Sacrifice (saves Tax & NI)' },
                          { value: 'relief-at-source', label: 'Relief at Source (20% added by provider)' },
                        ]
                  }
                />

                {pensionMethod !== 'none' && (
                  <NumberInputField
                    id="s2h-pension-pct"
                    label="Employee pension contribution"
                    suffix="%"
                    value={pensionPercent}
                    onChange={setPensionPercent}
                    max={100}
                    error={fieldErrors.employeePensionPercent?.[0]}
                  />
                )}

                <SelectField
                  id="s2h-student-loan"
                  label="Student loan plan"
                  value={undergradPlan}
                  onChange={(val) => setUndergradPlan(val as UndergraduatePlan)}
                  options={UNDERGRAD_OPTIONS}
                />

                <CheckboxField
                  id="s2h-postgrad"
                  label="Include Postgraduate Loan (6% over £21,000)"
                  checked={hasPostgradLoan}
                  onChange={setHasPostgradLoan}
                />
              </div>
            )}
          </div>
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title={
              mode === 'hourly-to-salary'
                ? '2026/27 Salary from Hourly Rate'
                : '2026/27 Equivalent Hourly Rate'
            }
            subtitle={`${result.effectiveWorkedWeeks} wks/yr (${result.totalAnnualPaidHours.toFixed(1)} hrs) · ${result.taxCodeUsed}`}
            warnings={activeWarnings}
            headlines={
              mode === 'hourly-to-salary'
                ? [
                    {
                      label: 'Annual Gross Salary',
                      value: formatPenceAsGbp(result.totalAnnualGrossPence),
                      sublabel: `Annual net: ${formatPenceAsGbp(result.annualNetPence)}`,
                      highlight: true,
                    },
                    {
                      label: 'Net Hourly Rate (Take-Home)',
                      value: formatPenceAsGbp(result.hourlyNetPence),
                      sublabel: `Monthly net: ${formatPenceAsGbp(result.monthlyNetPence)}`,
                    },
                  ]
                : [
                    {
                      label: 'Gross Hourly Rate',
                      value: formatPenceAsGbp(result.hourlyRatePence),
                      sublabel: `52-wk paid: ${formatPenceAsGbp(result.paidBasisHourlyRatePence)}/hr · 46.4-wk worked: ${formatPenceAsGbp(result.workedBasisHourlyRatePence)}/hr`,
                      highlight: true,
                    },
                    {
                      label: 'Net Hourly Rate (Take-Home)',
                      value: formatPenceAsGbp(result.hourlyNetPence),
                      sublabel: `Annual net: ${formatPenceAsGbp(result.annualNetPence)} (${formatPercent(result.effectiveDeductionRate)} deductions)`,
                    },
                  ]
            }
            rows={[
              ...(result.annualBonusPence > 0
                ? [
                    {
                      label: 'Base annual salary',
                      value: formatPenceAsGbp(result.annualSalaryPence),
                    },
                    {
                      label: 'Annual bonus / commission',
                      value: formatPenceAsGbp(result.annualBonusPence),
                    },
                  ]
                : []),
              {
                label: 'Annual gross pay',
                value: formatPenceAsGbp(result.totalAnnualGrossPence),
              },
              {
                label: 'Monthly gross / net',
                value: `${formatPenceAsGbp(result.monthlyGrossPence)} / ${formatPenceAsGbp(result.monthlyNetPence)}`,
              },
              {
                label: 'Weekly gross / net',
                value: `${formatPenceAsGbp(result.weeklyGrossPence)} / ${formatPenceAsGbp(result.weeklyNetPence)}`,
              },
              {
                label: 'Daily rate (your days/wk) gross / net',
                value: `${formatPenceAsGbp(result.dailyRateAssumingFiveDaysPence)} / ${formatPenceAsGbp(result.dailyNetPence)}`,
              },
              {
                label: 'Daily rate (253 UK working days) gross / net',
                value: `${formatPenceAsGbp(result.daily253GrossPence)} / ${formatPenceAsGbp(result.daily253NetPence)}`,
              },
              {
                label: 'Hourly rate (52-wk paid vs 46.4-wk worked)',
                value: `${formatPenceAsGbp(result.paidBasisHourlyRatePence)} vs ${formatPenceAsGbp(result.workedBasisHourlyRatePence)}`,
              },
              {
                label: 'Income Tax (2026/27)',
                value: `-${formatPenceAsGbp(result.incomeTaxAnnualPence)}/yr`,
                emphasis: 'deduction',
              },
              {
                label: result.niLabel,
                value: `-${formatPenceAsGbp(result.niAnnualPence)}/yr`,
                emphasis: 'deduction',
              },
              ...(result.studentLoanAnnualPence > 0
                ? [
                    {
                      label: 'Student Loan repayments',
                      value: `-${formatPenceAsGbp(result.studentLoanAnnualPence)}/yr`,
                      emphasis: 'deduction' as const,
                    },
                  ]
                : []),
              ...(result.pensionGrossIntoPotAnnualPence > 0
                ? [
                    {
                      label:
                        result.pensionSacrificeAnnualPence > 0
                          ? 'Pension (salary sacrifice into pot)'
                          : 'Pension contribution (out-of-pocket)',
                      value: `-${formatPenceAsGbp(
                        result.pensionSacrificeAnnualPence > 0
                          ? result.pensionSacrificeAnnualPence
                          : result.pensionEmployeeCashAnnualPence,
                      )}/yr`,
                      emphasis: 'deduction' as const,
                    },
                  ]
                : []),
              {
                label: 'Annual net take-home pay',
                value: formatPenceAsGbp(result.annualNetPence),
              },
              {
                label: 'Net hourly take-home rate',
                value: formatPenceAsGbp(result.hourlyNetPence),
                emphasis: 'total',
              },
            ]}
            notes={[
              result.hourlyRatePence === 0
                ? `2026/27 statutory minimum for selected age band is ${formatPenceAsGbp(result.statutoryMinimumRatePence)}/hr.`
                : result.nmwDifferencePence >= 0
                  ? `${formatPenceAsGbp(result.nmwDifferencePence)}/hr above the 2026/27 statutory minimum (${formatPenceAsGbp(result.statutoryMinimumRatePence)}/hr) for your selected age band.`
                  : `${formatPenceAsGbp(Math.abs(result.nmwDifferencePence))}/hr below the 2026/27 statutory minimum (${formatPenceAsGbp(result.statutoryMinimumRatePence)}/hr) for your selected age band.`,
              ...(result.pensionTaxAndNiSavedAnnualPence > 0
                ? [
                    `Estimated annual Income Tax, NI & student loan saved from pension relief: ${formatPenceAsGbp(result.pensionTaxAndNiSavedAnnualPence)}/yr.`,
                  ]
                : []),
              'Estimate only for the 2026/27 UK tax year — not tax or financial advice.',
            ]}
          />
        ) : (
          <ResultPanel
            title="Equivalent Hourly Rate"
            headlines={[]}
            emptyMessage="Enter valid salary, hourly rate, and hours inputs to calculate."
          />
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
