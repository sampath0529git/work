'use client';

import { useMemo, useState } from 'react';
import { calculateEmployeePayroll } from '@/lib/calculations/payrollEngine';
import type { UndergraduatePlan } from '@/lib/calculations/studentLoan';
import { formatPenceAsGbp, penceToPounds, poundsToPence } from '@/lib/formatting/money';
import { getTaxYearConfig } from '@/lib/tax/registry';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SelectField,
} from '../FormFields';
import { ResultPanel, TwoColumnCalculatorGrid } from '../ResultBreakdown';

function getNhsPensionTierPercent(annualSalaryPence: number): number {
  const tiers = getTaxYearConfig('2026-27').pension.nhsPensionTiersEngland;
  for (const tier of tiers) {
    if (tier.maxAnnualSalaryPence === null || annualSalaryPence <= tier.maxAnnualSalaryPence) {
      return tier.rate * 100;
    }
  }
  return 12.5;
}

export function NhsSalaryCalculatorForm() {
  const config = getTaxYearConfig('2026-27');
  const [selectedPreset, setSelectedPreset] = useState('Band 5|Entry');
  const [customSalary, setCustomSalary] = useState('32073');
  const [usePension, setUsePension] = useState(true);
  const [undergradPlan, setUndergradPlan] = useState<UndergraduatePlan>('none');
  const [hasPostgradLoan, setHasPostgradLoan] = useState(false);

  const presetOptions = useMemo(() => {
    const mapped = config.nhsPayPointsEngland.map((p) => ({
      value: `${p.band}|${p.step}`,
      label: `${p.band} (${p.step}) — ${formatPenceAsGbp(p.annualSalaryPence, { showZeroDecimals: false })}`,
    }));
    mapped.push({ value: 'custom', label: 'Custom annual salary' });
    return mapped;
  }, [config.nhsPayPointsEngland]);

  function handlePresetChange(nextVal: string) {
    setSelectedPreset(nextVal);
    if (nextVal !== 'custom') {
      const [band, step] = nextVal.split('|');
      const found = config.nhsPayPointsEngland.find((p) => p.band === band && p.step === step);
      if (found) {
        setCustomSalary(String(penceToPounds(found.annualSalaryPence)));
      }
    }
  }

  const numericSalary = Number(customSalary);
  const valid = Number.isFinite(numericSalary) && numericSalary >= 0 && numericSalary <= 500_000;

  const nhsPensionPct = useMemo(() => {
    if (!valid || !usePension) return 0;
    return getNhsPensionTierPercent(poundsToPence(numericSalary));
  }, [valid, usePension, numericSalary]);

  const result = useMemo(() => {
    if (!valid) return null;
    return calculateEmployeePayroll({
      annualGrossSalaryPence: poundsToPence(numericSalary),
      region: 'rUK',
      pensionMethod: usePension ? 'net-pay' : 'none',
      employeePensionPercent: nhsPensionPct,
      undergradPlan,
      hasPostgradLoan,
    });
  }, [valid, numericSalary, usePension, nhsPensionPct, undergradPlan, hasPostgradLoan]);

  function handleReset() {
    setSelectedPreset('Band 5|Entry');
    setCustomSalary('32073');
    setUsePension(true);
    setUndergradPlan('none');
    setHasPostgradLoan(false);
  }

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <SelectField
            id="nhs-band"
            label="NHS Agenda for Change pay point (England 2026/27)"
            value={selectedPreset}
            onChange={handlePresetChange}
            options={presetOptions}
            hint="Only verified 2026/27 England AfC entry, Band 5–7 intermediate, and top points are listed."
          />
          <NumberInputField
            id="nhs-salary"
            label="Annual pensionable salary"
            prefix="£"
            value={customSalary}
            onChange={(val) => {
              setSelectedPreset('custom');
              setCustomSalary(val);
            }}
            error={!valid ? 'Enter a valid NHS annual salary' : undefined}
          />
          <CheckboxField
            id="nhs-pension"
            label={`Include NHS Pension Scheme (England tier: ${nhsPensionPct.toFixed(1)}%)`}
            checked={usePension}
            onChange={setUsePension}
            hint="Automatically applies verified 1 April 2026 NHSBSA actual-pay tier (5.2%–12.5%) under Net Pay."
          />
          <SelectField
            id="nhs-sl"
            label="Student loan plan"
            value={undergradPlan}
            onChange={(v) => setUndergradPlan(v as UndergraduatePlan)}
            options={[
              { value: 'none', label: 'No undergraduate loan' },
              { value: 'plan1', label: 'Plan 1' },
              { value: 'plan2', label: 'Plan 2' },
              { value: 'plan4', label: 'Plan 4' },
              { value: 'plan5', label: 'Plan 5' },
            ]}
          />
          <CheckboxField
            id="nhs-pg"
            label="Include Postgraduate Loan (6%)"
            checked={hasPostgradLoan}
            onChange={setHasPostgradLoan}
          />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="NHS Agenda for Change Take-Home Pay (England 2026/27)"
            subtitle={`NHS Pension tier: ${nhsPensionPct.toFixed(1)}% (Net Pay) · Tax code: 1257L`}
            multiPeriod
            warnings={[
              'High-Cost Area Supplements (HCAS / London weighting), unsocial hours enhancements, and Scottish/Welsh/NI AfC scales are excluded as unverified for automatic calculation—use the custom salary box to include known allowances.',
            ]}
            headlines={[
              {
                label: 'Monthly NHS Take-Home Pay',
                value: formatPenceAsGbp(result.monthly.netTakeHomePence),
                sublabel: `Annual net: ${formatPenceAsGbp(result.netTakeHomeAnnualPence)}`,
                highlight: true,
              },
              {
                label: 'NHS Pension Contribution',
                value: formatPenceAsGbp(result.employeePensionNetOutOfPocketPence),
                sublabel: `${nhsPensionPct.toFixed(1)}% actual-pay tier`,
              },
            ]}
            rows={[
              {
                label: 'Gross NHS salary',
                annual: formatPenceAsGbp(result.annual.grossPence),
                monthly: formatPenceAsGbp(result.monthly.grossPence),
                weekly: formatPenceAsGbp(result.weekly.grossPence),
              },
              {
                label: 'NHS Pension (Net Pay)',
                annual: `-${formatPenceAsGbp(result.annual.employeePensionOutOfPocketPence)}`,
                monthly: `-${formatPenceAsGbp(result.monthly.employeePensionOutOfPocketPence)}`,
                weekly: `-${formatPenceAsGbp(result.weekly.employeePensionOutOfPocketPence)}`,
              },
              {
                label: 'Income Tax',
                annual: `-${formatPenceAsGbp(result.annual.incomeTaxPence)}`,
                monthly: `-${formatPenceAsGbp(result.monthly.incomeTaxPence)}`,
                weekly: `-${formatPenceAsGbp(result.weekly.incomeTaxPence)}`,
              },
              {
                label: 'Employee National Insurance',
                annual: `-${formatPenceAsGbp(result.annual.employeeNiPence)}`,
                monthly: `-${formatPenceAsGbp(result.monthly.employeeNiPence)}`,
                weekly: `-${formatPenceAsGbp(result.weekly.employeeNiPence)}`,
              },
              {
                label: 'Student Loan',
                annual: `-${formatPenceAsGbp(result.annual.studentLoanPence)}`,
                monthly: `-${formatPenceAsGbp(result.monthly.studentLoanPence)}`,
                weekly: `-${formatPenceAsGbp(result.weekly.studentLoanPence)}`,
              },
              {
                label: 'Net NHS Take-Home Pay',
                annual: formatPenceAsGbp(result.annual.netTakeHomePence),
                monthly: formatPenceAsGbp(result.monthly.netTakeHomePence),
                weekly: formatPenceAsGbp(result.weekly.netTakeHomePence),
                emphasis: 'total',
              },
            ]}
          />
        ) : (
          <ResultPanel title="NHS Salary" headlines={[]} emptyMessage="Enter a valid NHS annual salary." />
        )
      }
    />
  );
}
