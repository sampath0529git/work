'use client';

import { Check, Link2, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { z } from 'zod';
import {
  calculateIr35Comparison,
  type Ir35ContractArrangement,
  type Ir35RateMode,
} from '@/lib/calculations/ir35Engine';
import type { UndergraduatePlan } from '@/lib/calculations/studentLoan';
import { formatPenceAsGbp, poundsToPence } from '@/lib/formatting/money';
import type { UkTaxRegion } from '@/lib/tax/types';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  SelectField,
} from './FormFields';
import { Ir35Results } from './Ir35Results';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';

const ir35Schema = z.object({
  rateMode: z.enum(['day-rate', 'hourly-rate', 'annual']),
  dayRate: z.coerce
    .number({ message: 'Enter a valid day rate' })
    .min(0, 'Day rate cannot be negative')
    .max(100_000, 'Day rate must be £100,000 or less'),
  daysPerWeek: z.coerce
    .number({ message: 'Enter working days per week' })
    .min(0.5, 'Enter at least 0.5 days per week')
    .max(7, 'Days per week cannot exceed 7'),
  hourlyRate: z.coerce
    .number({ message: 'Enter a valid hourly rate' })
    .min(0, 'Hourly rate cannot be negative')
    .max(20_000, 'Hourly rate must be £20,000 or less'),
  hoursPerWeek: z.coerce
    .number({ message: 'Enter hours per week' })
    .min(1, 'Enter at least 1 hour per week')
    .max(168, 'Hours per week cannot exceed 168'),
  weeksPerYear: z.coerce
    .number({ message: 'Enter billable weeks per year' })
    .min(1, 'Enter at least 1 week per year')
    .max(52, 'Weeks per year cannot exceed 52'),
  annualContract: z.coerce
    .number({ message: 'Enter a valid annual contract amount' })
    .min(0, 'Amount cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  umbrellaMarginWeekly: z.coerce
    .number({ message: 'Enter a valid weekly umbrella margin' })
    .min(0, 'Margin cannot be negative')
    .max(1_000, 'Weekly margin must be £1,000 or less'),
  insidePensionPercent: z.coerce
    .number({ message: 'Enter a valid pension percentage' })
    .min(0, 'Pension % cannot be negative')
    .max(80, 'Pension % cannot exceed 80%'),
  outsideExpenses: z.coerce
    .number({ message: 'Enter valid Ltd business expenses' })
    .min(0, 'Expenses cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  outsidePension: z.coerce
    .number({ message: 'Enter valid Ltd employer pension' })
    .min(0, 'Pension cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  directorSalary: z.coerce
    .number({ message: 'Enter a valid director salary' })
    .min(0, 'Salary cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
});

interface Ir35Preset {
  label: string;
  rateMode: Ir35RateMode;
  dayRate: string;
  daysPerWeek: string;
  hourlyRate: string;
  hoursPerWeek: string;
  weeksPerYear: string;
  annualContract: string;
  region: UkTaxRegion;
  arrangement: Ir35ContractArrangement;
  umbrellaMarginWeekly: string;
  includeApprenticeshipLevy: boolean;
  insidePensionPercent: string;
  outsideExpenses: string;
  outsidePension: string;
  directorSalary: string;
  applyEmploymentAllowance: boolean;
  undergradPlan: UndergraduatePlan;
  hasPostgradLoan: boolean;
}

const PRESETS: Ir35Preset[] = [
  {
    label: '£500/day (Default)',
    rateMode: 'day-rate',
    dayRate: '500',
    daysPerWeek: '5',
    hourlyRate: '65',
    hoursPerWeek: '37.5',
    weeksPerYear: '46',
    annualContract: '115000',
    region: 'rUK',
    arrangement: 'umbrella-off-payroll',
    umbrellaMarginWeekly: '25',
    includeApprenticeshipLevy: false,
    insidePensionPercent: '0',
    outsideExpenses: '2500',
    outsidePension: '0',
    directorSalary: '12570',
    applyEmploymentAllowance: false,
    undergradPlan: 'none',
    hasPostgradLoan: false,
  },
  {
    label: '£400/day',
    rateMode: 'day-rate',
    dayRate: '400',
    daysPerWeek: '5',
    hourlyRate: '50',
    hoursPerWeek: '37.5',
    weeksPerYear: '46',
    annualContract: '92000',
    region: 'rUK',
    arrangement: 'umbrella-off-payroll',
    umbrellaMarginWeekly: '25',
    includeApprenticeshipLevy: false,
    insidePensionPercent: '0',
    outsideExpenses: '2000',
    outsidePension: '0',
    directorSalary: '12570',
    applyEmploymentAllowance: false,
    undergradPlan: 'none',
    hasPostgradLoan: false,
  },
  {
    label: '£650/day + Pension',
    rateMode: 'day-rate',
    dayRate: '650',
    daysPerWeek: '5',
    hourlyRate: '85',
    hoursPerWeek: '37.5',
    weeksPerYear: '46',
    annualContract: '149500',
    region: 'rUK',
    arrangement: 'umbrella-off-payroll',
    umbrellaMarginWeekly: '25',
    includeApprenticeshipLevy: true,
    insidePensionPercent: '15',
    outsideExpenses: '3000',
    outsidePension: '20000',
    directorSalary: '12570',
    applyEmploymentAllowance: false,
    undergradPlan: 'none',
    hasPostgradLoan: false,
  },
  {
    label: '£800/day (Senior)',
    rateMode: 'day-rate',
    dayRate: '800',
    daysPerWeek: '5',
    hourlyRate: '105',
    hoursPerWeek: '37.5',
    weeksPerYear: '46',
    annualContract: '184000',
    region: 'rUK',
    arrangement: 'umbrella-off-payroll',
    umbrellaMarginWeekly: '25',
    includeApprenticeshipLevy: false,
    insidePensionPercent: '0',
    outsideExpenses: '3500',
    outsidePension: '0',
    directorSalary: '12570',
    applyEmploymentAllowance: false,
    undergradPlan: 'none',
    hasPostgradLoan: false,
  },
  {
    label: '£60/hr (46 wks)',
    rateMode: 'hourly-rate',
    dayRate: '450',
    daysPerWeek: '5',
    hourlyRate: '60',
    hoursPerWeek: '37.5',
    weeksPerYear: '46',
    annualContract: '103500',
    region: 'rUK',
    arrangement: 'umbrella-off-payroll',
    umbrellaMarginWeekly: '25',
    includeApprenticeshipLevy: false,
    insidePensionPercent: '0',
    outsideExpenses: '2500',
    outsidePension: '0',
    directorSalary: '12570',
    applyEmploymentAllowance: false,
    undergradPlan: 'none',
    hasPostgradLoan: false,
  },
];

function sanitizeParam(val: string | null, fallback: string, min = 0, max = 10_000_000): string {
  if (!val) return fallback;
  const num = Number(val);
  if (!Number.isFinite(num) || num < min || num > max) return fallback;
  return String(num);
}

export function Ir35Calculator() {
  const searchParams = useSearchParams();

  const initialMode = searchParams.get('mode');
  const initialRegion = searchParams.get('region');
  const initialArrangement = searchParams.get('arr');
  const initialSl = searchParams.get('sl');
  const initialPg = searchParams.get('pg');
  const initialLevy = searchParams.get('levy');
  const initialEa = searchParams.get('ea');

  const [rateMode, setRateMode] = useState<Ir35RateMode>(
    initialMode === 'day-rate' || initialMode === 'hourly-rate' || initialMode === 'annual'
      ? initialMode
      : 'day-rate',
  );
  const [dayRate, setDayRate] = useState(() =>
    sanitizeParam(searchParams.get('dayRate'), '500', 0, 100_000),
  );
  const [daysPerWeek, setDaysPerWeek] = useState(() =>
    sanitizeParam(searchParams.get('days'), '5', 0.5, 7),
  );
  const [hourlyRate, setHourlyRate] = useState(() =>
    sanitizeParam(searchParams.get('hourlyRate'), '65', 0, 20_000),
  );
  const [hoursPerWeek, setHoursPerWeek] = useState(() =>
    sanitizeParam(searchParams.get('hours'), '37.5', 1, 168),
  );
  const [weeksPerYear, setWeeksPerYear] = useState(() =>
    sanitizeParam(searchParams.get('weeks'), '46', 1, 52),
  );
  const [annualContract, setAnnualContract] = useState(() =>
    sanitizeParam(searchParams.get('annual'), '115000'),
  );
  const [region, setRegion] = useState<UkTaxRegion>(
    initialRegion === 'rUK' || initialRegion === 'scotland' ? initialRegion : 'rUK',
  );
  const [arrangement, setArrangement] = useState<Ir35ContractArrangement>(
    initialArrangement === 'umbrella-off-payroll' || initialArrangement === 'small-client-5pct'
      ? initialArrangement
      : 'umbrella-off-payroll',
  );
  const [umbrellaMarginWeekly, setUmbrellaMarginWeekly] = useState(() =>
    sanitizeParam(searchParams.get('margin'), '25', 0, 1_000),
  );
  const [includeApprenticeshipLevy, setIncludeApprenticeshipLevy] = useState(
    initialLevy === '1' || initialLevy === 'true',
  );
  const [insidePensionPercent, setInsidePensionPercent] = useState(() =>
    sanitizeParam(searchParams.get('inPension'), '0', 0, 80),
  );
  const [outsideExpenses, setOutsideExpenses] = useState(() =>
    sanitizeParam(searchParams.get('outExp'), '2500'),
  );
  const [outsidePension, setOutsidePension] = useState(() =>
    sanitizeParam(searchParams.get('outPension'), '0'),
  );
  const [directorSalary, setDirectorSalary] = useState(() =>
    sanitizeParam(searchParams.get('dsalary'), '12570'),
  );
  const [applyEmploymentAllowance, setApplyEmploymentAllowance] = useState(
    initialEa === '1' || initialEa === 'true',
  );
  const [undergradPlan, setUndergradPlan] = useState<UndergraduatePlan>(
    initialSl === 'none' ||
      initialSl === 'plan1' ||
      initialSl === 'plan2' ||
      initialSl === 'plan4' ||
      initialSl === 'plan5'
      ? initialSl
      : 'none',
  );
  const [hasPostgradLoan, setHasPostgradLoan] = useState(
    initialPg === '1' || initialPg === 'true',
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const parsed = useMemo(
    () =>
      ir35Schema.safeParse({
        rateMode,
        dayRate: dayRate.trim() === '' ? '0' : dayRate,
        daysPerWeek: daysPerWeek.trim() === '' ? '5' : daysPerWeek,
        hourlyRate: hourlyRate.trim() === '' ? '0' : hourlyRate,
        hoursPerWeek: hoursPerWeek.trim() === '' ? '37.5' : hoursPerWeek,
        weeksPerYear: weeksPerYear.trim() === '' ? '46' : weeksPerYear,
        annualContract: annualContract.trim() === '' ? '0' : annualContract,
        umbrellaMarginWeekly: umbrellaMarginWeekly.trim() === '' ? '0' : umbrellaMarginWeekly,
        insidePensionPercent: insidePensionPercent.trim() === '' ? '0' : insidePensionPercent,
        outsideExpenses: outsideExpenses.trim() === '' ? '0' : outsideExpenses,
        outsidePension: outsidePension.trim() === '' ? '0' : outsidePension,
        directorSalary: directorSalary.trim() === '' ? '12570' : directorSalary,
      }),
    [
      rateMode,
      dayRate,
      daysPerWeek,
      hourlyRate,
      hoursPerWeek,
      weeksPerYear,
      annualContract,
      umbrellaMarginWeekly,
      insidePensionPercent,
      outsideExpenses,
      outsidePension,
      directorSalary,
    ],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateIr35Comparison({
      taxYearId: '2026-27',
      rateMode: d.rateMode,
      dayRatePence: poundsToPence(d.dayRate),
      daysPerWeek: d.daysPerWeek,
      hourlyRatePence: poundsToPence(d.hourlyRate),
      hoursPerWeek: d.hoursPerWeek,
      weeksPerYear: d.weeksPerYear,
      annualContractPence: poundsToPence(d.annualContract),
      region,
      arrangement,
      umbrellaMarginWeeklyPence: poundsToPence(d.umbrellaMarginWeekly),
      includeApprenticeshipLevy,
      insidePensionPercent: d.insidePensionPercent,
      outsideExpensesAnnualPence: poundsToPence(d.outsideExpenses),
      outsidePensionAnnualPence: poundsToPence(d.outsidePension),
      desiredDirectorSalaryPence: poundsToPence(d.directorSalary),
      applyEmploymentAllowance,
      undergradPlan,
      hasPostgradLoan,
    });
  }, [
    parsed,
    region,
    arrangement,
    includeApprenticeshipLevy,
    applyEmploymentAllowance,
    undergradPlan,
    hasPostgradLoan,
  ]);

  function applyPreset(p: Ir35Preset) {
    setRateMode(p.rateMode);
    setDayRate(p.dayRate);
    setDaysPerWeek(p.daysPerWeek);
    setHourlyRate(p.hourlyRate);
    setHoursPerWeek(p.hoursPerWeek);
    setWeeksPerYear(p.weeksPerYear);
    setAnnualContract(p.annualContract);
    setRegion(p.region);
    setArrangement(p.arrangement);
    setUmbrellaMarginWeekly(p.umbrellaMarginWeekly);
    setIncludeApprenticeshipLevy(p.includeApprenticeshipLevy);
    setInsidePensionPercent(p.insidePensionPercent);
    setOutsideExpenses(p.outsideExpenses);
    setOutsidePension(p.outsidePension);
    setDirectorSalary(p.directorSalary);
    setApplyEmploymentAllowance(p.applyEmploymentAllowance);
    setUndergradPlan(p.undergradPlan);
    setHasPostgradLoan(p.hasPostgradLoan);
  }

  function handleReset() {
    applyPreset(PRESETS[0]);
  }

  async function handleCopyShareLink() {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    params.set('mode', rateMode);
    if (rateMode === 'day-rate') {
      params.set('dayRate', dayRate || '0');
      params.set('days', daysPerWeek || '5');
      params.set('weeks', weeksPerYear || '46');
    } else if (rateMode === 'hourly-rate') {
      params.set('hourlyRate', hourlyRate || '0');
      params.set('hours', hoursPerWeek || '37.5');
      params.set('weeks', weeksPerYear || '46');
    } else {
      params.set('annual', annualContract || '0');
    }

    if (region !== 'rUK') params.set('region', region);
    if (arrangement !== 'umbrella-off-payroll') params.set('arr', arrangement);
    if (umbrellaMarginWeekly !== '25') params.set('margin', umbrellaMarginWeekly);
    if (includeApprenticeshipLevy) params.set('levy', '1');
    if (Number(insidePensionPercent) > 0) params.set('inPension', insidePensionPercent);
    if (outsideExpenses !== '2500') params.set('outExp', outsideExpenses);
    if (Number(outsidePension) > 0) params.set('outPension', outsidePension);
    if (directorSalary !== '12570') params.set('dsalary', directorSalary);
    if (applyEmploymentAllowance) params.set('ea', '1');
    if (undergradPlan !== 'none') params.set('sl', undergradPlan);
    if (hasPostgradLoan) params.set('pg', '1');

    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      window.history.replaceState(null, '', `?${params.toString()}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  }

  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;

  return (
    <div className="space-y-4">
      {/* Quick Presets & Browser Privacy Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0]/90 bg-white/80 px-3.5 py-2.5 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569]">Quick rates:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="min-h-[44px] rounded-md border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-medium text-[#172033] transition-colors hover:border-[#007958] hover:bg-[#ECFDF5] hover:text-[#006B4E] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#007958]" />
            <span>Calculations run locally in your browser</span>
          </span>
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white/85 px-3 py-1.5 text-xs font-semibold text-[#005EB8] backdrop-blur-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-[#005EB8]"
          >
            {copiedLink ? (
              <>
                <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#007958]" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Copy shareable link</span>
              </>
            )}
          </button>
        </div>
      </div>

      <TwoColumnCalculatorGrid
        form={
          <form
            onSubmit={(e) => e.preventDefault()}
            className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
          >
            <FormHeaderBar onReset={handleReset} />

            {/* Rate Mode Switcher */}
            <SegmentedToggle
              label="Contract rate basis"
              value={rateMode}
              onChange={setRateMode}
              options={[
                { value: 'day-rate', label: 'Day rate' },
                { value: 'hourly-rate', label: 'Hourly rate' },
                { value: 'annual', label: 'Annual contract' },
              ]}
            />

            {rateMode === 'day-rate' && (
              <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4">
                <NumberInputField
                  id="ir35-day-rate"
                  label="Contract day rate"
                  prefix="£"
                  suffix="/day"
                  value={dayRate}
                  onChange={setDayRate}
                  error={fieldErrors.dayRate?.[0]}
                />
                <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                  <NumberInputField
                    id="ir35-days-week"
                    label="Days / week"
                    step="0.5"
                    min={0.5}
                    max={7}
                    value={daysPerWeek}
                    onChange={setDaysPerWeek}
                    error={fieldErrors.daysPerWeek?.[0]}
                  />
                  <NumberInputField
                    id="ir35-weeks-year-day"
                    label="Working wks / yr"
                    step="1"
                    min={1}
                    max={52}
                    value={weeksPerYear}
                    onChange={setWeeksPerYear}
                    error={fieldErrors.weeksPerYear?.[0]}
                  />
                </div>
                {result && (
                  <p className="text-xs font-medium text-[#006B4E]">
                    Annual gross contract value:{' '}
                    <span className="font-mono font-bold tabular-nums">
                      {formatPenceAsGbp(result.grossContractIncomePence)}
                    </span>{' '}
                    ({result.billableDaysPerYear} working days)
                  </p>
                )}
              </div>
            )}

            {rateMode === 'hourly-rate' && (
              <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4">
                <NumberInputField
                  id="ir35-hourly-rate"
                  label="Contract hourly rate"
                  prefix="£"
                  suffix="/hr"
                  value={hourlyRate}
                  onChange={setHourlyRate}
                  error={fieldErrors.hourlyRate?.[0]}
                />
                <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                  <NumberInputField
                    id="ir35-hours-week"
                    label="Hours / week"
                    step="0.5"
                    min={1}
                    max={168}
                    value={hoursPerWeek}
                    onChange={setHoursPerWeek}
                    error={fieldErrors.hoursPerWeek?.[0]}
                  />
                  <NumberInputField
                    id="ir35-weeks-year-hr"
                    label="Working wks / yr"
                    step="1"
                    min={1}
                    max={52}
                    value={weeksPerYear}
                    onChange={setWeeksPerYear}
                    error={fieldErrors.weeksPerYear?.[0]}
                  />
                </div>
                {result && (
                  <p className="text-xs font-medium text-[#006B4E]">
                    Annual gross contract value:{' '}
                    <span className="font-mono font-bold tabular-nums">
                      {formatPenceAsGbp(result.grossContractIncomePence)}
                    </span>{' '}
                    ({result.billableHoursPerYear} working hours)
                  </p>
                )}
              </div>
            )}

            {rateMode === 'annual' && (
              <NumberInputField
                id="ir35-annual-contract"
                label="Annual contract revenue (excl. VAT)"
                prefix="£"
                value={annualContract}
                onChange={setAnnualContract}
                hint="Total annual assignment value billed over the tax year."
                error={fieldErrors.annualContract?.[0]}
              />
            )}

            <SegmentedToggle
              label="UK tax region"
              value={region}
              onChange={setRegion}
              options={[
                { value: 'rUK', label: 'England, Wales & NI' },
                { value: 'scotland', label: 'Scotland' },
              ]}
            />

            {/* Inside IR35 Settings */}
            <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#172033]">
                Inside IR35 Assumptions
              </p>

              <SelectField
                id="ir35-arrangement"
                label="Inside IR35 contract arrangement"
                value={arrangement}
                onChange={(val) => setArrangement(val as Ir35ContractArrangement)}
                options={[
                  {
                    value: 'umbrella-off-payroll',
                    label: 'Off-Payroll / Umbrella PAYE (medium/large & public sector)',
                  },
                  {
                    value: 'small-client-5pct',
                    label: 'Small Private Client Chapter 8 (5% expenses allowance)',
                  },
                ]}
                hint={
                  arrangement === 'umbrella-off-payroll'
                    ? 'Medium/large private & public clients deduct PAYE/NI via umbrella or agency (no 5% allowance).'
                    : 'Small private clients allow a flat 5% deduction before calculating deemed PAYE salary.'
                }
              />

              {arrangement === 'umbrella-off-payroll' && (
                <>
                  <NumberInputField
                    id="ir35-umbrella-margin"
                    label="Umbrella company margin"
                    prefix="£"
                    suffix="/wk"
                    value={umbrellaMarginWeekly}
                    onChange={setUmbrellaMarginWeekly}
                    hint="Typical UK umbrella margin is £15–£30 per paid week (enter £0 for agency PAYE)."
                    error={fieldErrors.umbrellaMarginWeekly?.[0]}
                  />
                  <CheckboxField
                    id="ir35-apprenticeship-levy"
                    label="Include 0.5% Apprenticeship Levy (umbrella >£3m payroll)"
                    checked={includeApprenticeshipLevy}
                    onChange={setIncludeApprenticeshipLevy}
                    hint="Most large UK umbrella employers pass on the 0.5% Apprenticeship Levy inside the assignment rate."
                  />
                </>
              )}

              <NumberInputField
                id="ir35-inside-pension"
                label="Inside IR35 salary-sacrifice pension"
                suffix="%"
                min={0}
                max={80}
                value={insidePensionPercent}
                onChange={setInsidePensionPercent}
                hint="Reduces assignment pot before 15% Employer NI, Income Tax, and 8%/2% Employee NI."
                error={fieldErrors.insidePensionPercent?.[0]}
              />
            </div>

            {/* Outside IR35 Ltd Settings */}
            <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#172033]">
                Outside IR35 (Limited Company) Assumptions
              </p>

              <NumberInputField
                id="ir35-outside-expenses"
                label="Annual Ltd business & accountancy expenses"
                prefix="£"
                value={outsideExpenses}
                onChange={setOutsideExpenses}
                hint="Deducted before Corporation Tax (e.g. accountancy, insurance, travel, software)."
                error={fieldErrors.outsideExpenses?.[0]}
              />

              <NumberInputField
                id="ir35-outside-pension"
                label="Annual Ltd employer pension contribution"
                prefix="£"
                value={outsidePension}
                onChange={setOutsidePension}
                hint="Paid directly by your Ltd company before Corporation Tax (up to £60,000 allowance)."
                error={fieldErrors.outsidePension?.[0]}
              />

              <NumberInputField
                id="ir35-director-salary"
                label="Director salary"
                prefix="£"
                value={directorSalary}
                onChange={setDirectorSalary}
                hint="£12,570 uses full Personal Allowance with £0 Employee Class 1 NI (15% ER NI > £5k)."
                error={fieldErrors.directorSalary?.[0]}
              />

              <CheckboxField
                id="ir35-employment-allowance"
                label="Company qualifies for Employment Allowance (£0 Employer NI)"
                checked={applyEmploymentAllowance}
                onChange={setApplyEmploymentAllowance}
                hint="Single-director companies without additional staff paid over £5,000 are normally ineligible."
              />
            </div>

            {/* Student Loans */}
            <div className="space-y-3">
              <SelectField
                id="ir35-student-loan"
                label="Student loan plan"
                value={undergradPlan}
                onChange={(val) => setUndergradPlan(val as UndergraduatePlan)}
                options={[
                  { value: 'none', label: 'None' },
                  { value: 'plan1', label: 'Plan 1 (£26,900 threshold, 9%)' },
                  { value: 'plan2', label: 'Plan 2 (£29,385 threshold, 9%)' },
                  { value: 'plan4', label: 'Plan 4 Scotland (£33,795 threshold, 9%)' },
                  { value: 'plan5', label: 'Plan 5 (£25,000 threshold, 9%)' },
                ]}
              />

              <CheckboxField
                id="ir35-postgrad-loan"
                label="Include Postgraduate Loan (£21,000 threshold, 6%)"
                checked={hasPostgradLoan}
                onChange={setHasPostgradLoan}
              />
            </div>
          </form>
        }
        results={<Ir35Results result={result} />}
      />
    </div>
  );
}
