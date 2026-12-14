'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Calculator as CalculatorIcon,
  Check,
  ChevronDown,
  Copy,
  Info,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  calculateOvertimePay,
  type HourlyAgeBand,
  type OvertimeBasePayMode,
  type OvertimePeriod,
} from '@/lib/calculations/hourly';
import type { PensionContributionMethod } from '@/lib/calculations/payrollEngine';
import type { UndergraduatePlan } from '@/lib/calculations/studentLoan';
import { formatPenceAsGbp, formatPercent, poundsToPence } from '@/lib/formatting/money';
import type { UkTaxRegion } from '@/lib/tax/types';
import {
  CheckboxField,
  NumberInputField,
  SegmentedToggle,
  SelectField,
  TextInputField,
} from './calculators/FormFields';

interface OvertimeRowState {
  id: string;
  label: string;
  hours: string;
  multiplierPreset: string; // '1' | '1.25' | '1.33' | '1.5' | '2' | 'custom'
  customMultiplier: string;
}

const MULTIPLIER_PRESET_OPTIONS = [
  { value: '1', label: '1.0x (Flat time)' },
  { value: '1.25', label: '1.25x (Time & a quarter)' },
  { value: '1.33', label: '1.33x (Time & a third)' },
  { value: '1.5', label: '1.5x (Time & a half)' },
  { value: '2', label: '2.0x (Double time)' },
  { value: 'custom', label: 'Custom multiplier' },
];

const UNDERGRAD_OPTIONS: Array<{ value: UndergraduatePlan; label: string }> = [
  { value: 'none', label: 'No undergraduate loan' },
  { value: 'plan1', label: 'Plan 1 (£26,900 threshold)' },
  { value: 'plan2', label: 'Plan 2 (£29,385 threshold)' },
  { value: 'plan4', label: 'Plan 4 — Scotland (£33,795 threshold)' },
  { value: 'plan5', label: 'Plan 5 (£25,000 threshold)' },
];

const AGE_BAND_OPTIONS: Array<{ value: HourlyAgeBand; label: string }> = [
  { value: '21plus', label: 'Age 21+ (NLW £12.71/hr)' },
  { value: '18to20', label: 'Age 18–20 (£10.85/hr)' },
  { value: 'under18', label: 'Under 18 (£8.00/hr)' },
  { value: 'apprentice', label: 'Apprentice (£8.00/hr)' },
];

const CONTRACTED_HOURS_PRESETS = ['20', '35', '37.5', '39', '40'];

function validateOvertimeTaxCode(raw: string): string | null {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!cleaned) {
    return 'Enter a PAYE tax code (for example 1257L, S1257L, BR, 0T or K450).';
  }
  const body = cleaned.replace(/^[SC]/, '').replace(/(W1|M1|X)$/, '');
  if (
    /^(NT|BR|D0|D1|D2|D3|0T)$/.test(body) ||
    /^K\d{1,4}$/.test(body) ||
    /^\d{1,4}[LMNTY]$/.test(body)
  ) {
    return null;
  }
  return 'Unrecognised tax code format. Use standard UK codes such as 1257L, S1257L, BR, D0, 0T or K450.';
}

function resolveRowMultiplier(row: OvertimeRowState): number {
  const raw = row.multiplierPreset === 'custom' ? row.customMultiplier : row.multiplierPreset;
  const n = Number(raw);
  return Number.isFinite(n) ? n : Number.NaN;
}

export function OvertimePayCalculator() {
  const [basePayMode, setBasePayMode] = useState<OvertimeBasePayMode>('hourly');
  const [baseHourlyRate, setBaseHourlyRate] = useState('18.00');
  const [annualSalaryInput, setAnnualSalaryInput] = useState('35100');
  const [normalHoursPerWeek, setNormalHoursPerWeek] = useState('37.5');
  const [daysPerWeek, setDaysPerWeek] = useState('5');
  const [period, setPeriod] = useState<OvertimePeriod>('one-off');
  const [overrideTaxSalary, setOverrideTaxSalary] = useState(false);
  const [otherAnnualSalary, setOtherAnnualSalary] = useState('35100');

  const [rows, setRows] = useState<OvertimeRowState[]>([
    {
      id: 'row-1',
      label: 'Time and a half',
      hours: '12',
      multiplierPreset: '1.5',
      customMultiplier: '1.5',
    },
  ]);

  const [includeTaxImpact, setIncludeTaxImpact] = useState(true);
  const [payView, setPayView] = useState<'net' | 'gross'>('net');
  const [region, setRegion] = useState<UkTaxRegion>('rUK');
  const [taxCode, setTaxCode] = useState('1257L');
  const [pensionMethod, setPensionMethod] = useState<PensionContributionMethod>('none');
  const [pensionPercent, setPensionPercent] = useState('5');
  const [undergradPlan, setUndergradPlan] = useState<UndergraduatePlan>('none');
  const [hasPostgradLoan, setHasPostgradLoan] = useState(false);
  const [ageBand, setAgeBand] = useState<HourlyAgeBand>('21plus');
  const [showHolidayAccrual, setShowHolidayAccrual] = useState(true);
  const [showTaxOptions, setShowTaxOptions] = useState(false);
  const [showFormula, setShowFormula] = useState(false);

  const [copyFeedback, setCopyFeedback] = useState<'idle' | 'copied'>('idle');
  const [shareFeedback, setShareFeedback] = useState<'idle' | 'copied'>('idle');

  const validation = useMemo(() => {
    const errors: Record<string, string> = {};

    const numRate = Number(baseHourlyRate);
    if (basePayMode === 'hourly') {
      if (baseHourlyRate.trim() === '' || !Number.isFinite(numRate)) {
        errors.baseHourlyRate = 'Enter a valid hourly pay rate.';
      } else if (numRate < 0) {
        errors.baseHourlyRate = 'Hourly rate cannot be negative.';
      } else if (numRate > 5000) {
        errors.baseHourlyRate = 'Hourly rate must be £5,000 or less.';
      }
    }

    const numAnnualSalary = Number(annualSalaryInput);
    if (basePayMode === 'salary') {
      if (annualSalaryInput.trim() === '' || !Number.isFinite(numAnnualSalary)) {
        errors.annualSalaryInput = 'Enter a valid annual salary.';
      } else if (numAnnualSalary < 0) {
        errors.annualSalaryInput = 'Annual salary cannot be negative.';
      } else if (numAnnualSalary > 10_000_000) {
        errors.annualSalaryInput = 'Annual salary must be £10,000,000 or less.';
      }
    }

    const numNormalHours = Number(normalHoursPerWeek);
    if (normalHoursPerWeek.trim() === '' || !Number.isFinite(numNormalHours)) {
      errors.normalHoursPerWeek = 'Enter contracted weekly hours (use 0 if overtime-only).';
    } else if (numNormalHours < 0 || numNormalHours > 168) {
      errors.normalHoursPerWeek = 'Contracted weekly hours must be between 0 and 168.';
    } else if (basePayMode === 'salary' && numNormalHours <= 0) {
      errors.normalHoursPerWeek = 'Contracted weekly hours must be above 0 when converting from annual salary.';
    }

    const numDays = Number(daysPerWeek);
    if (daysPerWeek.trim() === '' || !Number.isFinite(numDays) || numDays < 1 || numDays > 7) {
      errors.daysPerWeek = 'Working days per week must be between 1 and 7.';
    }

    if (basePayMode === 'hourly' && overrideTaxSalary) {
      const numOther = Number(otherAnnualSalary);
      if (otherAnnualSalary.trim() === '' || !Number.isFinite(numOther) || numOther < 0 || numOther > 10_000_000) {
        errors.otherAnnualSalary = 'Enter a regular annual salary between £0 and £10,000,000.';
      }
    }

    const numPension = Number(pensionPercent);
    if (
      includeTaxImpact &&
      pensionMethod !== 'none' &&
      (pensionPercent.trim() === '' || !Number.isFinite(numPension) || numPension < 0 || numPension > 100)
    ) {
      errors.pensionPercent = 'Pension percentage must be between 0% and 100%.';
    }

    const taxCodeErr = includeTaxImpact ? validateOvertimeTaxCode(taxCode) : null;
    if (taxCodeErr) {
      errors.taxCode = taxCodeErr;
    }

    const maxHoursForPeriod = period === 'weekly' ? 168 : period === 'monthly' ? 744 : 500;
    let totalOtHours = 0;

    for (const row of rows) {
      const h = Number(row.hours);
      if (row.hours.trim() === '' || !Number.isFinite(h)) {
        errors[`row-hours-${row.id}`] = 'Enter valid overtime hours.';
      } else if (h < 0) {
        errors[`row-hours-${row.id}`] = 'Hours cannot be negative.';
      } else if (h > maxHoursForPeriod) {
        errors[`row-hours-${row.id}`] = `Hours cannot exceed ${maxHoursForPeriod} for this period.`;
      } else {
        totalOtHours += h;
      }

      const mult = resolveRowMultiplier(row);
      if (!Number.isFinite(mult) || mult <= 0 || mult > 5) {
        errors[`row-mult-${row.id}`] = 'Multiplier must be between 0.1x and 5.0x.';
      }
    }

    if (period === 'weekly' && totalOtHours > 168) {
      errors.totalOvertime = 'Total weekly overtime hours cannot exceed 168 hours per week.';
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  }, [
    basePayMode,
    baseHourlyRate,
    annualSalaryInput,
    normalHoursPerWeek,
    daysPerWeek,
    overrideTaxSalary,
    otherAnnualSalary,
    includeTaxImpact,
    pensionMethod,
    pensionPercent,
    taxCode,
    period,
    rows,
  ]);

  const result = useMemo(() => {
    if (!validation.isValid) return null;

    const cleanNormalHours = Number(normalHoursPerWeek);
    const cleanDays = Number(daysPerWeek);
    const cleanRatePence = poundsToPence(Number(baseHourlyRate));
    const cleanRegularSalaryPence =
      basePayMode === 'salary'
        ? poundsToPence(Number(annualSalaryInput))
        : overrideTaxSalary
          ? poundsToPence(Number(otherAnnualSalary))
          : Math.round(cleanRatePence * cleanNormalHours * 52);

    const entries = rows.map((row) => ({
      label: row.label.trim() || 'Overtime',
      hours: Number(row.hours),
      multiplier: resolveRowMultiplier(row),
    }));

    return calculateOvertimePay({
      baseHourlyRatePence: cleanRatePence,
      basePayMode,
      regularAnnualSalaryPence: cleanRegularSalaryPence,
      normalHoursPerWeek: cleanNormalHours,
      daysPerWeek: cleanDays,
      overtimeHours: entries[0]?.hours ?? 0,
      multiplier: entries[0]?.multiplier ?? 1.5,
      entries,
      period,
      includeEstimatedTaxImpact: includeTaxImpact,
      region,
      taxCode,
      pensionMethod,
      employeePensionPercent: Number(pensionPercent),
      undergradPlan,
      hasPostgradLoan,
      ageBand,
    });
  }, [
    validation.isValid,
    basePayMode,
    baseHourlyRate,
    annualSalaryInput,
    overrideTaxSalary,
    otherAnnualSalary,
    normalHoursPerWeek,
    daysPerWeek,
    rows,
    period,
    includeTaxImpact,
    region,
    taxCode,
    pensionMethod,
    pensionPercent,
    undergradPlan,
    hasPostgradLoan,
    ageBand,
  ]);

  function addOvertimeRow() {
    if (rows.length >= 6) return;
    const nextIdx = rows.length + 1;
    setRows((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}-${nextIdx}`,
        label: nextIdx === 2 ? 'Weekend / Double time' : `Shift rate ${nextIdx}`,
        hours: '4',
        multiplierPreset: nextIdx === 2 ? '2' : '1.33',
        customMultiplier: nextIdx === 2 ? '2' : '1.33',
      },
    ]);
  }

  function updateRow(id: string, patch: Partial<OvertimeRowState>) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function removeRow(id: string) {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  function applyPreset(preset: '18-12h' | '15-10h' | 'salary-35k' | 'part-time-20h') {
    if (preset === '18-12h') {
      setBasePayMode('hourly');
      setBaseHourlyRate('18.00');
      setNormalHoursPerWeek('37.5');
      setDaysPerWeek('5');
      setPeriod('one-off');
      setOverrideTaxSalary(false);
      setRows([
        {
          id: 'row-1',
          label: 'Time and a half',
          hours: '12',
          multiplierPreset: '1.5',
          customMultiplier: '1.5',
        },
      ]);
    } else if (preset === '15-10h') {
      setBasePayMode('hourly');
      setBaseHourlyRate('15.00');
      setNormalHoursPerWeek('40');
      setDaysPerWeek('5');
      setPeriod('one-off');
      setOverrideTaxSalary(false);
      setRows([
        {
          id: 'row-1',
          label: 'Time and a half',
          hours: '10',
          multiplierPreset: '1.5',
          customMultiplier: '1.5',
        },
      ]);
    } else if (preset === 'salary-35k') {
      setBasePayMode('salary');
      setAnnualSalaryInput('35000');
      setNormalHoursPerWeek('37.5');
      setDaysPerWeek('5');
      setPeriod('monthly');
      setOverrideTaxSalary(false);
      setRows([
        {
          id: 'row-1',
          label: 'Weekday 1.5x',
          hours: '8',
          multiplierPreset: '1.5',
          customMultiplier: '1.5',
        },
        {
          id: 'row-2',
          label: 'Sunday / Bank Holiday 2.0x',
          hours: '4',
          multiplierPreset: '2',
          customMultiplier: '2',
        },
      ]);
    } else {
      setBasePayMode('hourly');
      setBaseHourlyRate('14.50');
      setNormalHoursPerWeek('20');
      setDaysPerWeek('3');
      setPeriod('weekly');
      setOverrideTaxSalary(false);
      setRows([
        {
          id: 'row-1',
          label: 'Extra hours (1.5x)',
          hours: '5',
          multiplierPreset: '1.5',
          customMultiplier: '1.5',
        },
      ]);
    }
  }

  function handleReset() {
    setBasePayMode('hourly');
    setBaseHourlyRate('18.00');
    setAnnualSalaryInput('35100');
    setNormalHoursPerWeek('37.5');
    setDaysPerWeek('5');
    setPeriod('one-off');
    setOverrideTaxSalary(false);
    setOtherAnnualSalary('35100');
    setRows([
      {
        id: 'row-1',
        label: 'Time and a half',
        hours: '12',
        multiplierPreset: '1.5',
        customMultiplier: '1.5',
      },
    ]);
    setIncludeTaxImpact(true);
    setPayView('net');
    setRegion('rUK');
    setTaxCode('1257L');
    setPensionMethod('none');
    setPensionPercent('5');
    setUndergradPlan('none');
    setHasPostgradLoan(false);
    setAgeBand('21plus');
    setShowHolidayAccrual(true);
  }

  async function handleCopySummary() {
    if (!result || typeof navigator === 'undefined' || !navigator.clipboard) return;
    const summary = [
      `UK Overtime Pay Summary (2026/27 · ${result.taxCodeUsed})`,
      `Base Hourly Rate: ${formatPenceAsGbp(result.effectiveBaseHourlyRatePence)}/hr`,
      `Overtime Hours: ${result.totalOvertimeHours} hrs`,
      `Gross Overtime Pay: ${formatPenceAsGbp(result.grossOvertimePayPence)}`,
      ...(includeTaxImpact
        ? [
            `Marginal Income Tax: -${formatPenceAsGbp(result.estimatedExtraTaxPence)}`,
            `Marginal Class 1 NI: -${formatPenceAsGbp(result.estimatedExtraNiPence)}`,
            ...(result.estimatedExtraStudentLoanPence > 0
              ? [`Marginal Student Loan: -${formatPenceAsGbp(result.estimatedExtraStudentLoanPence)}`]
              : []),
            ...(result.estimatedExtraPensionOutOfPocketPence > 0
              ? [`Marginal Pension: -${formatPenceAsGbp(result.estimatedExtraPensionOutOfPocketPence)}`]
              : []),
            `Estimated Net Overtime Kept: ${formatPenceAsGbp(result.estimatedNetOvertimePayPence)}`,
          ]
        : []),
      `Average Hourly Rate (incl. overtime): ${formatPenceAsGbp(result.averageHourlyRatePence)}/hr`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopyFeedback('copied');
      setTimeout(() => setCopyFeedback('idle'), 2000);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  }

  async function handleShareLink() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareFeedback('copied');
      setTimeout(() => setShareFeedback('idle'), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handlePrint() {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }

  const periodLabel =
    period === 'weekly'
      ? 'This Week'
      : period === 'monthly'
        ? 'This Month'
        : 'This Batch (1-Wk Ref)';

  const primaryIsNet = includeTaxImpact && payView === 'net';

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12">
      {/* Left: Form Inputs */}
      <section aria-label="Overtime pay calculator inputs" className="min-w-0 lg:col-span-5">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/82 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
        >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#ECFDF5] text-[#007958]">
                <CalculatorIcon aria-hidden="true" className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#006B4E]">2026/27 UK Tax Year</p>
                <p className="text-[11px] text-[#475569]">6 Apr 2026 – 5 Apr 2027</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F4F7FA] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Quick Scenarios */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#475569]">Quick scenarios</span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: '18-12h' as const, label: '£18/hr · 12h @ 1.5x' },
                { id: '15-10h' as const, label: '£15/hr · 10h @ 1.5x' },
                { id: 'salary-35k' as const, label: '£35k + 1.5x & 2x' },
                { id: 'part-time-20h' as const, label: 'Part-time 20h + 5h' },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className="min-h-[44px] rounded-md border border-[#E2E8F0] bg-[#F4F7FA] px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#007958] hover:text-[#006B4E] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Base Pay Mode */}
          <SegmentedToggle
            label="Base pay input mode"
            value={basePayMode}
            onChange={setBasePayMode}
            options={[
              { value: 'hourly', label: 'Hourly pay rate' },
              { value: 'salary', label: 'Annual salary' },
            ]}
          />

          {basePayMode === 'hourly' ? (
            <NumberInputField
              id="ot-base-rate"
              label="Standard hourly pay rate"
              prefix="£"
              value={baseHourlyRate}
              onChange={setBaseHourlyRate}
              error={validation.errors.baseHourlyRate}
            />
          ) : (
            <NumberInputField
              id="ot-annual-salary"
              label="Regular annual gross salary"
              prefix="£"
              value={annualSalaryInput}
              onChange={setAnnualSalaryInput}
              hint="Divided by (contracted weekly hours × 52) to derive your base hourly rate."
              error={validation.errors.annualSalaryInput}
            />
          )}

          {/* Normal Contracted Hours & Days */}
          <div className="space-y-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <NumberInputField
                id="ot-normal-hours"
                label="Normal hours / week"
                value={normalHoursPerWeek}
                onChange={setNormalHoursPerWeek}
                error={validation.errors.normalHoursPerWeek}
              />
              <NumberInputField
                id="ot-days-week"
                label="Working days / week"
                value={daysPerWeek}
                onChange={setDaysPerWeek}
                error={validation.errors.daysPerWeek}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#475569]">FT / PT presets:</span>
              {CONTRACTED_HOURS_PRESETS.map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => setNormalHoursPerWeek(hrs)}
                  className={`min-h-[44px] rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
                    normalHoursPerWeek === hrs
                      ? 'border-[#007958] bg-[#ECFDF5] text-[#006B4E]'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#172033]'
                  }`}
                >
                  {hrs}h
                </button>
              ))}
            </div>
          </div>

          {/* Overtime Frequency / Period */}
          <SegmentedToggle
            label="Overtime frequency"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'one-off', label: 'One-off batch' },
              { value: 'weekly', label: 'Every week' },
              { value: 'monthly', label: 'Every month' },
            ]}
          />

          {/* Multiple Overtime Rows */}
          <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/85 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#172033]">
                Overtime hours &amp; multipliers
              </span>
              <span className="font-mono text-xs text-[#475569]">
                {rows.length} / 6 rows
              </span>
            </div>

            {validation.errors.totalOvertime && (
              <p role="alert" className="text-xs font-medium text-[#DC2626]">
                {validation.errors.totalOvertime}
              </p>
            )}

            <div className="space-y-3">
              {rows.map((row, idx) => {
                const rowMult = resolveRowMultiplier(row);
                const rowHours = Number(row.hours);
                const cleanBase =
                  basePayMode === 'salary'
                    ? Number(normalHoursPerWeek) > 0
                      ? poundsToPence(Number(annualSalaryInput) || 0) / (Number(normalHoursPerWeek) * 52)
                      : 0
                    : poundsToPence(Number(baseHourlyRate) || 0);
                const rowGrossPreview =
                  Number.isFinite(rowMult) && rowMult > 0 && Number.isFinite(rowHours) && rowHours >= 0
                    ? Math.round(Math.round(cleanBase * rowMult) * rowHours)
                    : 0;

                return (
                  <div
                    key={row.id}
                    className="space-y-2.5 rounded-lg border border-[#E2E8F0] bg-white p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor={`ot-label-${row.id}`} className="sr-only">
                        Overtime shift {idx + 1} description
                      </label>
                      <input
                        id={`ot-label-${row.id}`}
                        type="text"
                        value={row.label}
                        onChange={(e) => updateRow(row.id, { label: e.target.value })}
                        placeholder={`Overtime rate ${idx + 1}`}
                        className="min-h-[44px] min-w-0 flex-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs font-semibold text-[#172033] focus:border-[#007958] focus:outline-none"
                      />
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#006B4E]">
                        {formatPenceAsGbp(rowGrossPreview)}
                      </span>
                      {rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeRow(row.id)}
                          aria-label={`Remove overtime row ${idx + 1}`}
                          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] text-[#475569] hover:border-[#DC2626] hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
                        >
                          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <NumberInputField
                        id={`ot-hours-${row.id}`}
                        label={`Hours (${period === 'weekly' ? 'per wk' : period === 'monthly' ? 'per mo' : 'batch'})`}
                        value={row.hours}
                        onChange={(val) => updateRow(row.id, { hours: val })}
                        error={validation.errors[`row-hours-${row.id}`]}
                      />
                      <SelectField
                        id={`ot-mult-${row.id}`}
                        label="Rate multiplier"
                        value={row.multiplierPreset}
                        onChange={(val) => updateRow(row.id, { multiplierPreset: val })}
                        options={MULTIPLIER_PRESET_OPTIONS}
                      />
                    </div>

                    {row.multiplierPreset === 'custom' && (
                      <NumberInputField
                        id={`ot-custom-mult-${row.id}`}
                        label="Custom multiplier (e.g. 1.75 for +75% or shift premium)"
                        suffix="x"
                        value={row.customMultiplier}
                        onChange={(val) => updateRow(row.id, { customMultiplier: val })}
                        error={validation.errors[`row-mult-${row.id}`]}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {rows.length < 6 && (
              <button
                type="button"
                onClick={addOvertimeRow}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#007958]/60 bg-white px-3 py-2 text-xs font-semibold text-[#006B4E] transition-colors hover:bg-[#ECFDF5] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
                <span>Add another overtime rate / shift (e.g. 2.0x double time)</span>
              </button>
            )}
          </div>

          {/* Tax & Deductions Toggle */}
          <CheckboxField
            id="ot-include-tax"
            label="Calculate 2026/27 Income Tax, NI, Student Loan & Pension"
            checked={includeTaxImpact}
            onChange={setIncludeTaxImpact}
          />

          {/* Expandable Tax / NI / Student Loan / Pension / NMW Settings */}
          <div className="border-t border-[#E2E8F0] pt-3">
            <button
              type="button"
              onClick={() => setShowTaxOptions((prev) => !prev)}
              aria-expanded={showTaxOptions}
              className="flex min-h-[44px] w-full items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F4F7FA]/80 px-3.5 py-2 text-left text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F4F7FA] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              <span>Tax code, student loan, pension &amp; minimum wage age</span>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 text-[#475569] transition-transform ${
                  showTaxOptions ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showTaxOptions && (
              <div className="mt-3 space-y-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3.5">
                {includeTaxImpact && (
                  <>
                    <SegmentedToggle
                      label="Tax region"
                      value={region}
                      onChange={(next) => {
                        setRegion(next);
                        if (next === 'scotland' && taxCode.toUpperCase() === '1257L') {
                          setTaxCode('S1257L');
                        } else if (next === 'rUK' && taxCode.toUpperCase() === 'S1257L') {
                          setTaxCode('1257L');
                        }
                      }}
                      options={[
                        { value: 'rUK', label: 'England, Wales & NI' },
                        { value: 'scotland', label: 'Scotland' },
                      ]}
                    />

                    <TextInputField
                      id="ot-tax-code"
                      label="PAYE tax code"
                      value={taxCode}
                      onChange={setTaxCode}
                      hint="Standard 2026/27 code is 1257L (or S1257L in Scotland). Supports BR, D0, 0T, K-codes."
                      error={validation.errors.taxCode}
                    />

                    {basePayMode === 'hourly' && (
                      <div className="space-y-2">
                        <CheckboxField
                          id="ot-override-salary"
                          label="Enter different regular annual salary for tax band"
                          checked={overrideTaxSalary}
                          onChange={setOverrideTaxSalary}
                          hint="By default, your regular salary is estimated from hourly rate × normal hours × 52."
                        />
                        {overrideTaxSalary && (
                          <NumberInputField
                            id="ot-other-salary"
                            label="Regular annual gross salary"
                            prefix="£"
                            value={otherAnnualSalary}
                            onChange={setOtherAnnualSalary}
                            error={validation.errors.otherAnnualSalary}
                          />
                        )}
                      </div>
                    )}

                    <SelectField
                      id="ot-student-loan"
                      label="Student loan plan"
                      value={undergradPlan}
                      onChange={(val) => setUndergradPlan(val as UndergraduatePlan)}
                      options={UNDERGRAD_OPTIONS}
                    />

                    <CheckboxField
                      id="ot-postgrad"
                      label="Include Postgraduate Loan (6% over £21,000)"
                      checked={hasPostgradLoan}
                      onChange={setHasPostgradLoan}
                    />

                    <SelectField
                      id="ot-pension-method"
                      label="Workplace pension method"
                      value={pensionMethod}
                      onChange={(val) => setPensionMethod(val as PensionContributionMethod)}
                      options={[
                        { value: 'none', label: 'No pension deduction' },
                        { value: 'net-pay', label: 'Net Pay (deducted before tax)' },
                        { value: 'salary-sacrifice', label: 'Salary Sacrifice (saves Tax & NI)' },
                        { value: 'relief-at-source', label: 'Relief at Source (20% basic relief added)' },
                      ]}
                    />

                    {pensionMethod !== 'none' && (
                      <NumberInputField
                        id="ot-pension-pct"
                        label="Employee pension contribution"
                        suffix="%"
                        value={pensionPercent}
                        onChange={setPensionPercent}
                        max={100}
                        hint="UK auto-enrolment standard minimum is 5% employee (+3% employer = 8% total)."
                        error={validation.errors.pensionPercent}
                      />
                    )}
                  </>
                )}

                <SelectField
                  id="ot-age-band"
                  label="Age band (2026/27 Minimum Wage check)"
                  value={ageBand}
                  onChange={(val) => setAgeBand(val as HourlyAgeBand)}
                  options={AGE_BAND_OPTIONS}
                />

                <CheckboxField
                  id="ot-holiday-accrual"
                  label="Show 12.07% statutory holiday accrual on overtime"
                  checked={showHolidayAccrual}
                  onChange={setShowHolidayAccrual}
                  hint="Illustrative rolled-up holiday pay equivalent (5.6 ÷ 46.4 weeks) for irregular overtime."
                />
              </div>
            )}
          </div>
        </form>
      </section>

      {/* Right: Results */}
      <section aria-label="Overtime calculation results" className="min-w-0 lg:col-span-7">
        {result ? (
          <div
            aria-live="polite"
            className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/84 p-4 backdrop-blur-md shadow-[0_8px_30px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7"
          >
            {/* Results Top Bar */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-[#172033]">
                  2026/27 Overtime Pay Breakdown
                </h2>
                <p className="mt-1 text-sm text-[#475569]">
                  Base rate {formatPenceAsGbp(result.effectiveBaseHourlyRatePence)}/hr ·{' '}
                  {result.totalOvertimeHours} overtime hrs ({periodLabel})
                  {includeTaxImpact ? ` · Code ${result.taxCodeUsed}` : ''}
                </p>
              </div>

              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center print:hidden">
                {includeTaxImpact && (
                  <div
                    role="group"
                    aria-label="Pay display mode"
                    className="grid w-full grid-cols-2 rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-1 sm:inline-flex sm:w-auto"
                  >
                    <button
                      type="button"
                      onClick={() => setPayView('net')}
                      aria-pressed={payView === 'net'}
                      className={`min-h-[44px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        payView === 'net'
                          ? 'bg-[#007958] text-white'
                          : 'text-[#475569] hover:text-[#172033]'
                      }`}
                    >
                      Net focus
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayView('gross')}
                      aria-pressed={payView === 'gross'}
                      className={`min-h-[44px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        payView === 'gross'
                          ? 'bg-[#007958] text-white'
                          : 'text-[#475569] hover:text-[#172033]'
                      }`}
                    >
                      Gross focus
                    </button>
                  </div>
                )}

                <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F4F7FA] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
                  >
                    {copyFeedback === 'copied' ? (
                      <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#007958]" />
                    ) : (
                      <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                    )}
                    <span>{copyFeedback === 'copied' ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShareLink}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F4F7FA] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
                  >
                    {shareFeedback === 'copied' ? (
                      <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#007958]" />
                    ) : (
                      <Share2 aria-hidden="true" className="h-3.5 w-3.5" />
                    )}
                    <span>{shareFeedback === 'copied' ? 'Link copied' : 'Share'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F4F7FA] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
                  >
                    <Printer aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Print</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Headline KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
                <p className="text-xs font-medium text-white/90">
                  {primaryIsNet ? 'Net Overtime Pay Kept' : 'Gross Overtime Pay'}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                  {formatPenceAsGbp(
                    primaryIsNet ? result.estimatedNetOvertimePayPence : result.grossOvertimePayPence,
                  )}
                </p>
                <p className="mt-1 text-xs text-white/90">
                  {primaryIsNet
                    ? `Gross overtime: ${formatPenceAsGbp(result.grossOvertimePayPence)}`
                    : `Blended rate: ${formatPenceAsGbp(result.overtimeHourlyRatePence)}/hr`}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA]/80 p-4 text-[#172033]">
                <p className="text-xs font-medium text-[#475569]">
                  {primaryIsNet
                    ? 'Gross Overtime Pay'
                    : includeTaxImpact
                      ? 'Net Overtime Kept'
                      : 'Overtime Rate'}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                  {primaryIsNet
                    ? formatPenceAsGbp(result.grossOvertimePayPence)
                    : includeTaxImpact
                      ? formatPenceAsGbp(result.estimatedNetOvertimePayPence)
                      : `${formatPenceAsGbp(result.overtimeHourlyRatePence)}/hr`}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  {includeTaxImpact
                    ? `Marginal deductions: ${formatPercent(result.marginalRateOnOvertime)}`
                    : `${result.totalOvertimeHours} overtime hrs`}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA]/80 p-4 text-[#172033]">
                <p className="text-xs font-medium text-[#475569]">Average Hourly Rate</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                  {formatPenceAsGbp(result.averageHourlyRatePence)}/hr
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Across {Number(result.totalHoursInPeriod.toFixed(2))} total hrs
                </p>
              </div>
            </div>

            {/* Warnings from Payroll Engine */}
            {result.warnings.length > 0 && (
              <div
                role="status"
                className="space-y-1.5 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
              >
                {result.warnings.map((w) => (
                  <p key={w} className="flex items-start gap-2">
                    <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{w}</span>
                  </p>
                ))}
              </div>
            )}

            {/* National Minimum Wage Compliance Banner */}
            {result.effectiveBaseHourlyRatePence === 0 && result.totalOvertimeHours === 0 ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#475569]">
                <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
                <span>
                  Enter an hourly rate (or annual salary) and overtime hours above to calculate gross pay, marginal PAYE deductions, and 2026/27 National Minimum Wage compliance ({formatPenceAsGbp(result.statutoryMinimumRatePence)}/hr floor for selected age band).
                </span>
              </div>
            ) : result.belowAverageMinimumWage || result.belowBaseMinimumWage ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[#DC2626]/40 bg-[#FEF2F2] p-4 text-xs text-[#991B1B]"
              >
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                <span>
                  <strong>Below 2026/27 Statutory Minimum Wage:</strong>{' '}
                  {result.belowAverageMinimumWage
                    ? `Your average hourly rate (${formatPenceAsGbp(result.averageHourlyRatePence)}/hr across normal + overtime hours) `
                    : `Your base hourly rate (${formatPenceAsGbp(result.effectiveBaseHourlyRatePence)}/hr) `}
                  falls below the 2026/27 statutory minimum of {formatPenceAsGbp(result.statutoryMinimumRatePence)}/hr for the selected age band. Under HMRC NMW rules, total pay divided by total hours in a pay reference period must at least meet the statutory minimum.
                </span>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#007958]/25 bg-[#ECFDF5]/70 p-4 text-xs text-[#006B4E]">
                <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>Meets 2026/27 National Minimum Wage:</strong> Average hourly rate of{' '}
                  {formatPenceAsGbp(result.averageHourlyRatePence)}/hr is{' '}
                  {formatPenceAsGbp(Math.max(0, result.nmwDifferencePence))}/hr above the{' '}
                  {formatPenceAsGbp(result.statutoryMinimumRatePence)}/hr statutory floor for your age band.
                </span>
              </div>
            )}

            {/* Multi-row Shift Breakdown (when >1 row or custom multiplier) */}
            {(result.entriesBreakdown.length > 1 ||
              rows.some((r) => r.multiplierPreset === 'custom')) && (
              <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
                <table className="w-full min-w-[440px] border-collapse text-left text-xs">
                  <thead className="bg-[#F8FAFC] text-[#475569]">
                    <tr className="border-b border-[#E2E8F0]">
                      <th scope="col" className="py-2.5 px-3 font-semibold">
                        Overtime Rate / Shift
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-right font-semibold">
                        Hours
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-right font-semibold">
                        Multiplier
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-right font-semibold">
                        Hourly Rate
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-right font-semibold">
                        Gross Pay
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {result.entriesBreakdown.map((entry, i) => (
                      <tr key={`${entry.label}-${i}`}>
                        <td className="py-2.5 px-3 font-medium text-[#172033]">{entry.label}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                          {entry.hours}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                          {entry.multiplier}x
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#172033]">
                          {formatPenceAsGbp(entry.overtimeHourlyRatePence)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-[#006B4E]">
                          {formatPenceAsGbp(entry.grossPayPence)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Main Period & Deduction Breakdown Table */}
            <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                    <th scope="col" className="min-w-[160px] py-2.5 pr-4">
                      Breakdown Item
                    </th>
                    <th scope="col" className="whitespace-nowrap py-2.5 px-3 text-right">
                      {periodLabel}
                    </th>
                    <th scope="col" className="whitespace-nowrap py-2.5 pl-3 text-right">
                      Annualised
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  <tr>
                    <td className="py-3 pr-4 text-[#475569]">
                      Normal base pay ({Number(result.normalHoursInPeriod.toFixed(2))} hrs)
                    </td>
                    <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums text-[#172033]">
                      {formatPenceAsGbp(result.normalGrossPayInPeriodPence)}
                    </td>
                    <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(result.annualised.totalGrossBeforePence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#172033]">
                      Gross overtime pay ({result.totalOvertimeHours} hrs)
                    </td>
                    <td className="whitespace-nowrap py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#172033]">
                      {formatPenceAsGbp(result.grossOvertimePayPence)}
                    </td>
                    <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(result.annualised.grossOvertimePence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#172033]">
                      Combined total gross pay
                    </td>
                    <td className="whitespace-nowrap py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#172033]">
                      {formatPenceAsGbp(result.totalGrossPayInPeriodPence)}
                    </td>
                    <td className="whitespace-nowrap py-3 pl-3 text-right font-mono font-semibold tabular-nums text-[#172033]">
                      {formatPenceAsGbp(result.annualised.totalGrossAfterPence)}
                    </td>
                  </tr>
                  {includeTaxImpact && (
                    <>
                      <tr>
                        <td className="py-3 pr-4 text-[#475569]">
                          Marginal Income Tax on overtime
                        </td>
                        <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums text-[#DC2626]">
                          -{formatPenceAsGbp(result.estimatedExtraTaxPence)}
                        </td>
                        <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums text-[#475569]">
                          -{formatPenceAsGbp(result.annualised.extraTaxPence)}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 pr-4 text-[#475569]">
                          Marginal Class 1 Employee NI (8% / 2%)
                        </td>
                        <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums text-[#DC2626]">
                          -{formatPenceAsGbp(result.estimatedExtraNiPence)}
                        </td>
                        <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums text-[#475569]">
                          -{formatPenceAsGbp(result.annualised.extraNiPence)}
                        </td>
                      </tr>
                      {(undergradPlan !== 'none' ||
                        hasPostgradLoan ||
                        result.estimatedExtraStudentLoanPence > 0) && (
                        <tr>
                          <td className="py-3 pr-4 text-[#475569]">
                            Marginal Student Loan repayment
                          </td>
                          <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums text-[#DC2626]">
                            -{formatPenceAsGbp(result.estimatedExtraStudentLoanPence)}
                          </td>
                          <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums text-[#475569]">
                            -{formatPenceAsGbp(result.annualised.extraStudentLoanPence)}
                          </td>
                        </tr>
                      )}
                      {(pensionMethod !== 'none' ||
                        result.estimatedExtraPensionOutOfPocketPence > 0) && (
                        <tr>
                          <td className="py-3 pr-4 text-[#475569]">
                            Marginal Pension contribution (out-of-pocket)
                          </td>
                          <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums text-[#DC2626]">
                            -{formatPenceAsGbp(result.estimatedExtraPensionOutOfPocketPence)}
                          </td>
                          <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums text-[#475569]">
                            -{formatPenceAsGbp(result.annualised.extraPensionOutOfPocketPence)}
                          </td>
                        </tr>
                      )}
                      <tr className="bg-[#ECFDF5]/60 font-bold text-[#006B4E]">
                        <td className="py-3 pr-4">Estimated net overtime pay kept</td>
                        <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                          {formatPenceAsGbp(result.estimatedNetOvertimePayPence)}
                        </td>
                        <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums">
                          {formatPenceAsGbp(result.annualised.netOvertimePence)}
                        </td>
                      </tr>
                      <tr className="bg-[#F4F7FA] font-bold text-[#172033]">
                        <td className="py-3 pr-4">Combined net take-home pay</td>
                        <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                          {formatPenceAsGbp(result.totalNetPayInPeriodPence)}
                        </td>
                        <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums">
                          {formatPenceAsGbp(result.annualised.totalNetAfterPence)}
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>

            {/* Period Equivalents Strip (Monthly, Weekly, Daily) */}
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/90 p-4 sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-medium text-[#475569]">Monthly total (gross / net)</p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(result.monthlyEquivalent.totalGrossPence)} /{' '}
                  {formatPenceAsGbp(result.monthlyEquivalent.totalNetPence)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#475569]">Weekly total (gross / net)</p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(result.weeklyEquivalent.totalGrossPence)} /{' '}
                  {formatPenceAsGbp(result.weeklyEquivalent.totalNetPence)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#475569]">Daily equiv ({daysPerWeek}d/wk)</p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(result.dailyEquivalent.totalGrossPence)} /{' '}
                  {formatPenceAsGbp(result.dailyEquivalent.totalNetPence)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#475569]">12.07% Holiday accrual</p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#006B4E]">
                  {showHolidayAccrual
                    ? `${formatPenceAsGbp(result.holidayAccrualEstimatePence)}`
                    : 'Hidden'}
                </p>
              </div>
            </div>

            {/* Expandable Calculation Formula & Assumptions */}
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/70">
              <button
                type="button"
                onClick={() => setShowFormula((prev) => !prev)}
                aria-expanded={showFormula}
                className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-[#172033] hover:bg-[#F4F7FA] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
              >
                <span>How this overtime pay was calculated (2026/27 formula &amp; assumptions)</span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 text-[#475569] transition-transform ${
                    showFormula ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showFormula && (
                <div className="space-y-2.5 border-t border-[#E2E8F0] px-4 py-3.5 text-xs leading-relaxed text-[#475569]">
                  <p>
                    <strong className="text-[#172033]">1. Overtime gross formula:</strong>{' '}
                    {result.entriesBreakdown
                      .map(
                        (e) =>
                          `${formatPenceAsGbp(result.effectiveBaseHourlyRatePence)} × ${e.multiplier}x × ${e.hours} hrs = ${formatPenceAsGbp(e.grossPayPence)}`,
                      )
                      .join(' + ')}
                    . Total gross overtime: <strong>{formatPenceAsGbp(result.grossOvertimePayPence)}</strong>.
                  </p>
                  <p>
                    <strong className="text-[#172033]">2. Average hourly rate check:</strong>{' '}
                    ({formatPenceAsGbp(result.normalGrossPayInPeriodPence)} normal +{' '}
                    {formatPenceAsGbp(result.grossOvertimePayPence)} overtime) ÷{' '}
                    {Number(result.totalHoursInPeriod.toFixed(2))} total hrs ={' '}
                    <strong>{formatPenceAsGbp(result.averageHourlyRatePence)}/hr</strong>.
                  </p>
                  {includeTaxImpact && (
                    <p>
                      <strong className="text-[#172033]">3. Marginal PAYE tax, NI &amp; loan:</strong>{' '}
                      Compared 2026/27 annual payroll before overtime (
                      {formatPenceAsGbp(result.annualised.totalGrossBeforePence)}) against annualised pay with overtime (
                      {formatPenceAsGbp(result.annualised.totalGrossAfterPence)}) using code{' '}
                      <strong>{result.taxCodeUsed}</strong> (
                      {result.effectiveRegion === 'scotland' ? 'Scotland' : 'England, Wales & NI'}).
                    </p>
                  )}
                  <p>
                    <strong className="text-[#172033]">4. Holiday pay accrual:</strong> 12.07% of{' '}
                    {formatPenceAsGbp(result.grossOvertimePayPence)} ={' '}
                    {formatPenceAsGbp(result.holidayAccrualEstimatePence)} illustrative statutory rolled-up leave accrual (for irregular/part-year shifts; salaried workers generally receive normal remuneration averaged over a 52-week reference period for the first 4 weeks of statutory annual leave).
                  </p>
                  <div className="pt-1">
                    <Link
                      href={`/take-home-pay-calculator/?salary=${Math.round(result.annualised.totalGrossAfterPence / 100)}`}
                      className="font-semibold text-[#005EB8] hover:underline"
                    >
                      Model full annual payslip in the Take-Home Pay Calculator →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Prominent Disclaimer */}
            <p className="border-t border-[#E2E8F0] pt-3 text-xs text-[#475569]">
              <strong className="text-[#172033]">Important notice:</strong> Figures use 2026/27 HMRC &amp; GOV.UK rules (Personal Allowance £12,570, Class 1 NI 8%/2%, NLW £12.71/hr from 1 April 2026) for guidance only and do not constitute tax, payroll, or legal advice.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09)] sm:p-6">
            <p className="text-sm font-semibold text-[#172033]">Check your overtime inputs</p>
            <p className="mt-1 text-sm text-[#475569]">
              Please resolve the highlighted input validation error(s) to calculate your 2026/27 overtime pay and take-home estimate.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
