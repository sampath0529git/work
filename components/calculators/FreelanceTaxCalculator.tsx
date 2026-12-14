'use client';

import { Check, Link2, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { z } from 'zod';
import {
  calculateFreelanceTax,
  type FreelanceIncomeMode,
} from '@/lib/calculations/freelanceEngine';
import type { SelfEmployedExpenseMode } from '@/lib/calculations/selfEmployedEngine';
import { SELF_EMPLOYED_TAX_YEAR_2026_27 } from '@/lib/calculations/selfEmployedRates2026_27';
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
import { FreelanceResults } from './FreelanceResults';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';

const freelanceSchema = z.object({
  incomeMode: z.enum(['turnover', 'day-rate', 'hourly-rate', 'profit']),
  turnover: z.coerce
    .number({ message: 'Enter a valid turnover amount' })
    .min(0, 'Turnover cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  dayRate: z.coerce
    .number({ message: 'Enter a valid day rate' })
    .min(0, 'Day rate cannot be negative')
    .max(100_000, 'Day rate must be £100,000 or less'),
  daysPerWeek: z.coerce
    .number({ message: 'Enter days per week' })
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
  expenses: z.coerce
    .number({ message: 'Enter a valid expense amount' })
    .min(0, 'Expenses cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  directProfit: z.coerce
    .number({ message: 'Enter a valid profit amount' })
    .min(0, 'Profit cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  payeSalary: z.coerce
    .number({ message: 'Enter a valid PAYE salary' })
    .min(0, 'PAYE salary cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  pensionNet: z.coerce
    .number({ message: 'Enter a valid pension amount' })
    .min(0, 'Pension contribution cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
  directorSalary: z.coerce
    .number({ message: 'Enter a valid director salary' })
    .min(0, 'Director salary cannot be negative')
    .max(10_000_000, 'Amount must be £10,000,000 or less'),
});

interface FreelancePreset {
  label: string;
  incomeMode: FreelanceIncomeMode;
  turnover: string;
  dayRate: string;
  daysPerWeek: string;
  hourlyRate: string;
  hoursPerWeek: string;
  weeksPerYear: string;
  expenses: string;
  expenseMode: SelfEmployedExpenseMode;
  directProfit: string;
  payeSalary: string;
  region: UkTaxRegion;
  undergradPlan: UndergraduatePlan;
  hasPostgradLoan: boolean;
  includeVoluntaryClass2: boolean;
  isVatRegistered: boolean;
  pensionNet: string;
  compareLtd: boolean;
  compareInsideIr35: boolean;
  directorSalary: string;
  applyEmploymentAllowance: boolean;
}

const PRESETS: FreelancePreset[] = [
  {
    label: '£45k profit',
    incomeMode: 'turnover',
    turnover: '50000',
    dayRate: '450',
    daysPerWeek: '5',
    hourlyRate: '40',
    hoursPerWeek: '37.5',
    weeksPerYear: '46',
    expenses: '5000',
    expenseMode: 'auto',
    directProfit: '45000',
    payeSalary: '0',
    region: 'rUK',
    undergradPlan: 'none',
    hasPostgradLoan: false,
    includeVoluntaryClass2: false,
    isVatRegistered: false,
    pensionNet: '0',
    compareLtd: true,
    compareInsideIr35: false,
    directorSalary: '12570',
    applyEmploymentAllowance: false,
  },
  {
    label: '£30k freelance',
    incomeMode: 'turnover',
    turnover: '30000',
    dayRate: '300',
    daysPerWeek: '5',
    hourlyRate: '30',
    hoursPerWeek: '37.5',
    weeksPerYear: '46',
    expenses: '0',
    expenseMode: 'auto',
    directProfit: '29000',
    payeSalary: '0',
    region: 'rUK',
    undergradPlan: 'none',
    hasPostgradLoan: false,
    includeVoluntaryClass2: false,
    isVatRegistered: false,
    pensionNet: '0',
    compareLtd: false,
    compareInsideIr35: false,
    directorSalary: '12570',
    applyEmploymentAllowance: false,
  },
  {
    label: '£450/day (IR35 & Ltd)',
    incomeMode: 'day-rate',
    turnover: '103500',
    dayRate: '450',
    daysPerWeek: '5',
    hourlyRate: '60',
    hoursPerWeek: '37.5',
    weeksPerYear: '46',
    expenses: '3500',
    expenseMode: 'auto',
    directProfit: '100000',
    payeSalary: '0',
    region: 'rUK',
    undergradPlan: 'none',
    hasPostgradLoan: false,
    includeVoluntaryClass2: false,
    isVatRegistered: true,
    pensionNet: '0',
    compareLtd: true,
    compareInsideIr35: true,
    directorSalary: '12570',
    applyEmploymentAllowance: false,
  },
  {
    label: '£40/hr (46 wks)',
    incomeMode: 'hourly-rate',
    turnover: '69000',
    dayRate: '300',
    daysPerWeek: '5',
    hourlyRate: '40',
    hoursPerWeek: '37.5',
    weeksPerYear: '46',
    expenses: '2000',
    expenseMode: 'auto',
    directProfit: '67000',
    payeSalary: '0',
    region: 'rUK',
    undergradPlan: 'plan2',
    hasPostgradLoan: false,
    includeVoluntaryClass2: false,
    isVatRegistered: false,
    pensionNet: '0',
    compareLtd: true,
    compareInsideIr35: false,
    directorSalary: '12570',
    applyEmploymentAllowance: false,
  },
  {
    label: 'Side hustle + PAYE',
    incomeMode: 'turnover',
    turnover: '15000',
    dayRate: '250',
    daysPerWeek: '2',
    hourlyRate: '35',
    hoursPerWeek: '10',
    weeksPerYear: '46',
    expenses: '0',
    expenseMode: 'auto',
    directProfit: '14000',
    payeSalary: '35000',
    region: 'rUK',
    undergradPlan: 'none',
    hasPostgradLoan: false,
    includeVoluntaryClass2: false,
    isVatRegistered: false,
    pensionNet: '0',
    compareLtd: false,
    compareInsideIr35: false,
    directorSalary: '12570',
    applyEmploymentAllowance: false,
  },
];

const FREELANCE_EXPENSE_CATEGORIES = [
  'Software subscriptions, cloud hosting, design/dev tools & accounting software',
  'Work laptop, camera, desk equipment & mobile/broadband business share',
  'Home office costs (HMRC simplified £10–£26/month or fair room proportion)',
  'Client travel, train fares, hotel stays & 45p/mile business mileage',
  'Professional indemnity insurance, portfolio website, ads & accountant fees',
];

function sanitizeParam(val: string | null, fallback: string, min = 0, max = 10_000_000): string {
  if (!val) return fallback;
  const num = Number(val);
  if (!Number.isFinite(num) || num < min || num > max) return fallback;
  return String(num);
}

export function FreelanceTaxCalculator() {
  const searchParams = useSearchParams();

  const initialMode = searchParams.get('mode');
  const initialBasis = searchParams.get('basis');
  const initialRegion = searchParams.get('region');
  const initialSl = searchParams.get('sl');
  const initialPg = searchParams.get('pg');
  const initialClass2 = searchParams.get('class2');
  const initialVat = searchParams.get('vat');
  const initialLtd = searchParams.get('ltd');
  const initialIr35 = searchParams.get('ir35');
  const initialEa = searchParams.get('ea');

  const [incomeMode, setIncomeMode] = useState<FreelanceIncomeMode>(
    initialMode === 'turnover' ||
      initialMode === 'day-rate' ||
      initialMode === 'hourly-rate' ||
      initialMode === 'profit'
      ? initialMode
      : 'turnover',
  );
  const [turnover, setTurnover] = useState(() =>
    sanitizeParam(searchParams.get('turnover'), '50000'),
  );
  const [dayRate, setDayRate] = useState(() =>
    sanitizeParam(searchParams.get('dayRate'), '450', 0, 100_000),
  );
  const [daysPerWeek, setDaysPerWeek] = useState(() =>
    sanitizeParam(searchParams.get('days'), '5', 0.5, 7),
  );
  const [hourlyRate, setHourlyRate] = useState(() =>
    sanitizeParam(searchParams.get('hourlyRate'), '40', 0, 20_000),
  );
  const [hoursPerWeek, setHoursPerWeek] = useState(() =>
    sanitizeParam(searchParams.get('hours'), '37.5', 1, 168),
  );
  const [weeksPerYear, setWeeksPerYear] = useState(() =>
    sanitizeParam(searchParams.get('weeks'), '46', 1, 52),
  );
  const [expenses, setExpenses] = useState(() =>
    sanitizeParam(searchParams.get('expenses'), '5000'),
  );
  const [expenseMode, setExpenseMode] = useState<SelfEmployedExpenseMode>(
    initialBasis === 'auto' || initialBasis === 'actual' || initialBasis === 'trading-allowance'
      ? initialBasis
      : 'auto',
  );
  const [directProfit, setDirectProfit] = useState(() =>
    sanitizeParam(searchParams.get('profit'), '45000'),
  );
  const [payeSalary, setPayeSalary] = useState(() =>
    sanitizeParam(searchParams.get('salary'), '0'),
  );
  const [region, setRegion] = useState<UkTaxRegion>(
    initialRegion === 'rUK' || initialRegion === 'scotland' ? initialRegion : 'rUK',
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
  const [includeVoluntaryClass2, setIncludeVoluntaryClass2] = useState(
    initialClass2 === '1' || initialClass2 === 'true',
  );
  const [isVatRegistered, setIsVatRegistered] = useState(
    initialVat === '1' || initialVat === 'true',
  );
  const [pensionNet, setPensionNet] = useState(() =>
    sanitizeParam(searchParams.get('pension'), '0'),
  );
  const [compareLtd, setCompareLtd] = useState(
    initialLtd === null ? true : initialLtd === '1' || initialLtd === 'true',
  );
  const [compareInsideIr35, setCompareInsideIr35] = useState(
    initialIr35 === '1' || initialIr35 === 'true',
  );
  const [directorSalary, setDirectorSalary] = useState(() =>
    sanitizeParam(searchParams.get('dsalary'), '12570'),
  );
  const [applyEmploymentAllowance, setApplyEmploymentAllowance] = useState(
    initialEa === '1' || initialEa === 'true',
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const parsed = useMemo(
    () =>
      freelanceSchema.safeParse({
        incomeMode,
        turnover: turnover.trim() === '' ? '0' : turnover,
        dayRate: dayRate.trim() === '' ? '0' : dayRate,
        daysPerWeek: daysPerWeek.trim() === '' ? '5' : daysPerWeek,
        hourlyRate: hourlyRate.trim() === '' ? '0' : hourlyRate,
        hoursPerWeek: hoursPerWeek.trim() === '' ? '37.5' : hoursPerWeek,
        weeksPerYear: weeksPerYear.trim() === '' ? '46' : weeksPerYear,
        expenses: expenses.trim() === '' ? '0' : expenses,
        directProfit: directProfit.trim() === '' ? '0' : directProfit,
        payeSalary: payeSalary.trim() === '' ? '0' : payeSalary,
        pensionNet: pensionNet.trim() === '' ? '0' : pensionNet,
        directorSalary: directorSalary.trim() === '' ? '12570' : directorSalary,
      }),
    [
      incomeMode,
      turnover,
      dayRate,
      daysPerWeek,
      hourlyRate,
      hoursPerWeek,
      weeksPerYear,
      expenses,
      directProfit,
      payeSalary,
      pensionNet,
      directorSalary,
    ],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateFreelanceTax({
      taxYearId: '2026-27',
      incomeMode: d.incomeMode,
      annualTurnoverPence: poundsToPence(d.turnover),
      dayRatePence: poundsToPence(d.dayRate),
      daysPerWeek: d.daysPerWeek,
      hourlyRatePence: poundsToPence(d.hourlyRate),
      hoursPerWeek: d.hoursPerWeek,
      weeksPerYear: d.weeksPerYear,
      directProfitPence: poundsToPence(d.directProfit),
      allowableExpensesPence: poundsToPence(d.expenses),
      expenseMode,
      payeSalaryPence: poundsToPence(d.payeSalary),
      pensionReliefAtSourceNetPence: poundsToPence(d.pensionNet),
      region,
      includeVoluntaryClass2,
      undergradPlan,
      hasPostgradLoan,
      compareLtd,
      desiredDirectorSalaryPence: poundsToPence(d.directorSalary),
      applyEmploymentAllowance,
      compareInsideIr35,
    });
  }, [
    parsed,
    expenseMode,
    region,
    includeVoluntaryClass2,
    undergradPlan,
    hasPostgradLoan,
    compareLtd,
    applyEmploymentAllowance,
    compareInsideIr35,
  ]);

  function applyPreset(p: FreelancePreset) {
    setIncomeMode(p.incomeMode);
    setTurnover(p.turnover);
    setDayRate(p.dayRate);
    setDaysPerWeek(p.daysPerWeek);
    setHourlyRate(p.hourlyRate);
    setHoursPerWeek(p.hoursPerWeek);
    setWeeksPerYear(p.weeksPerYear);
    setExpenses(p.expenses);
    setExpenseMode(p.expenseMode);
    setDirectProfit(p.directProfit);
    setPayeSalary(p.payeSalary);
    setRegion(p.region);
    setUndergradPlan(p.undergradPlan);
    setHasPostgradLoan(p.hasPostgradLoan);
    setIncludeVoluntaryClass2(p.includeVoluntaryClass2);
    setIsVatRegistered(p.isVatRegistered);
    setPensionNet(p.pensionNet);
    setCompareLtd(p.compareLtd);
    setCompareInsideIr35(p.compareInsideIr35);
    setDirectorSalary(p.directorSalary);
    setApplyEmploymentAllowance(p.applyEmploymentAllowance);
  }

  function handleReset() {
    applyPreset(PRESETS[0]);
  }

  async function handleCopyShareLink() {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    params.set('mode', incomeMode);
    if (incomeMode === 'turnover') {
      params.set('turnover', turnover || '0');
    } else if (incomeMode === 'day-rate') {
      params.set('dayRate', dayRate || '0');
      params.set('days', daysPerWeek || '5');
      params.set('weeks', weeksPerYear || '46');
    } else if (incomeMode === 'hourly-rate') {
      params.set('hourlyRate', hourlyRate || '0');
      params.set('hours', hoursPerWeek || '37.5');
      params.set('weeks', weeksPerYear || '46');
    } else {
      params.set('profit', directProfit || '0');
    }

    if (incomeMode !== 'profit') {
      params.set('expenses', expenses || '0');
      params.set('basis', expenseMode);
    }
    if (Number(payeSalary) > 0) params.set('salary', payeSalary);
    if (region !== 'rUK') params.set('region', region);
    if (undergradPlan !== 'none') params.set('sl', undergradPlan);
    if (hasPostgradLoan) params.set('pg', '1');
    if (includeVoluntaryClass2) params.set('class2', '1');
    if (isVatRegistered) params.set('vat', '1');
    if (Number(pensionNet) > 0) params.set('pension', pensionNet);
    if (!compareLtd) params.set('ltd', '0');
    if (compareInsideIr35) params.set('ir35', '1');
    if (directorSalary !== '12570') params.set('dsalary', directorSalary);
    if (applyEmploymentAllowance) params.set('ea', '1');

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
  const rules = SELF_EMPLOYED_TAX_YEAR_2026_27;
  const numericExpenses = Number(expenses || 0);
  const showTradingAllowanceHint =
    incomeMode !== 'profit' &&
    expenseMode === 'auto' &&
    Number.isFinite(numericExpenses) &&
    numericExpenses < rules.tradingAllowance.amountPounds;
  const derivedTurnoverPounds = result ? result.derivedGrossTurnoverPence / 100 : Number(turnover || 0);
  const expensesExceedTurnover =
    incomeMode !== 'profit' &&
    expenseMode !== 'trading-allowance' &&
    Number.isFinite(numericExpenses) &&
    numericExpenses > derivedTurnoverPounds;

  return (
    <div className="space-y-4">
      {/* Quick Presets & Browser Privacy Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0]/90 bg-white/80 px-3.5 py-2.5 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569]">Quick examples:</span>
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

            {/* 4-mode freelance income switcher */}
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[#172033]">
                How do you want to enter freelance income?
              </span>
              <div
                role="group"
                aria-label="Freelance income entry mode"
                className="grid grid-cols-2 gap-1 rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-1 sm:grid-cols-4"
              >
                {(
                  [
                    { value: 'turnover', label: 'Turnover' },
                    { value: 'day-rate', label: 'Day rate' },
                    { value: 'hourly-rate', label: 'Hourly rate' },
                    { value: 'profit', label: 'Net profit' },
                  ] as const
                ).map((opt) => {
                  const active = incomeMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setIncomeMode(opt.value)}
                      aria-pressed={active}
                      className={`min-h-[44px] rounded-md px-2 py-2 text-center text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
                        active
                          ? 'bg-[#007958] text-white'
                          : 'text-[#475569] hover:text-[#172033]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {incomeMode === 'turnover' && (
              <NumberInputField
                id="fl-turnover"
                label="Annual freelance turnover"
                prefix="£"
                value={turnover}
                onChange={setTurnover}
                hint={
                  isVatRegistered
                    ? 'Enter annual freelance invoices excluding VAT (VAT-registered).'
                    : 'Total annual freelance revenue / project fees before deducting expenses.'
                }
                error={fieldErrors.turnover?.[0]}
              />
            )}

            {incomeMode === 'day-rate' && (
              <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4">
                <NumberInputField
                  id="fl-day-rate"
                  label="Freelance day rate"
                  prefix="£"
                  suffix="/day"
                  value={dayRate}
                  onChange={setDayRate}
                  error={fieldErrors.dayRate?.[0]}
                />
                <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                  <NumberInputField
                    id="fl-days-week"
                    label="Days / week"
                    step="0.5"
                    min={0.5}
                    max={7}
                    value={daysPerWeek}
                    onChange={setDaysPerWeek}
                    error={fieldErrors.daysPerWeek?.[0]}
                  />
                  <NumberInputField
                    id="fl-weeks-year-day"
                    label="Billable wks / yr"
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
                    Annual gross freelance income:{' '}
                    <span className="font-mono font-bold tabular-nums">
                      {formatPenceAsGbp(result.derivedGrossTurnoverPence)}
                    </span>{' '}
                    ({result.billableDaysPerYear} billable days)
                  </p>
                )}
              </div>
            )}

            {incomeMode === 'hourly-rate' && (
              <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4">
                <NumberInputField
                  id="fl-hourly-rate"
                  label="Freelance hourly rate"
                  prefix="£"
                  suffix="/hr"
                  value={hourlyRate}
                  onChange={setHourlyRate}
                  error={fieldErrors.hourlyRate?.[0]}
                />
                <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                  <NumberInputField
                    id="fl-hours-week"
                    label="Hours / week"
                    step="0.5"
                    min={1}
                    max={168}
                    value={hoursPerWeek}
                    onChange={setHoursPerWeek}
                    error={fieldErrors.hoursPerWeek?.[0]}
                  />
                  <NumberInputField
                    id="fl-weeks-year-hr"
                    label="Billable wks / yr"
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
                    Annual gross freelance income:{' '}
                    <span className="font-mono font-bold tabular-nums">
                      {formatPenceAsGbp(result.derivedGrossTurnoverPence)}
                    </span>{' '}
                    ({result.billableHoursPerYear} billable hours)
                  </p>
                )}
              </div>
            )}

            {incomeMode !== 'profit' ? (
              <>
                <NumberInputField
                  id="fl-expenses"
                  label="Allowable freelance business expenses"
                  prefix="£"
                  value={expenses}
                  onChange={setExpenses}
                  hint={
                    expenseMode === 'trading-allowance'
                      ? 'Ignored while £1,000 Trading Allowance is selected.'
                      : expensesExceedTurnover
                        ? 'Expenses exceed gross income: taxable profit is floored at £0.00.'
                        : 'Software, equipment, travel, insurance, and home-office costs.'
                  }
                  error={fieldErrors.expenses?.[0]}
                />

                <details className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-2 text-xs text-[#475569]">
                  <summary className="cursor-pointer font-semibold text-[#172033] focus-visible:outline-2 focus-visible:outline-[#005EB8]">
                    Common allowable freelance expenses
                  </summary>
                  <ul className="mt-2 list-disc space-y-1 pl-4">
                    {FREELANCE_EXPENSE_CATEGORIES.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </details>

                <SelectField
                  id="fl-expense-mode"
                  label="Expenses vs £1,000 Trading Allowance"
                  value={expenseMode}
                  onChange={(val) => setExpenseMode(val as SelfEmployedExpenseMode)}
                  options={[
                    { value: 'auto', label: 'Automatic (pick whichever saves more tax)' },
                    { value: 'actual', label: 'Use actual allowable expenses' },
                    { value: 'trading-allowance', label: 'Claim £1,000 Trading Allowance instead' },
                  ]}
                  hint={
                    showTradingAllowanceHint
                      ? 'Expenses are under £1,000, so Auto applies the £1,000 Trading Allowance.'
                      : 'HMRC lets you deduct either actual expenses or the £1,000 Trading Allowance.'
                  }
                />
              </>
            ) : (
              <NumberInputField
                id="fl-direct-profit"
                label="Annual freelance taxable profit"
                prefix="£"
                value={directProfit}
                onChange={setDirectProfit}
                hint="Net freelance profit after allowable expenses or the £1,000 Trading Allowance."
                error={fieldErrors.directProfit?.[0]}
              />
            )}

            <NumberInputField
              id="fl-paye-salary"
              label="Optional PAYE day-job salary"
              prefix="£"
              value={payeSalary}
              onChange={setPayeSalary}
              hint="If freelancing alongside employment, PAYE uses Personal Allowance first (1257L / S1257L)."
              error={fieldErrors.payeSalary?.[0]}
            />

            <SegmentedToggle
              label="UK tax region"
              value={region}
              onChange={setRegion}
              options={[
                { value: 'rUK', label: 'England, Wales & NI' },
                { value: 'scotland', label: 'Scotland' },
              ]}
            />

            <SelectField
              id="fl-student-loan"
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
              id="fl-postgrad-loan"
              label="Include Postgraduate Loan (£21,000 threshold, 6%)"
              checked={hasPostgradLoan}
              onChange={setHasPostgradLoan}
            />

            <CheckboxField
              id="fl-voluntary-class2"
              label="Include voluntary Class 2 NI if profit < £7,105 (£3.65/week)"
              checked={includeVoluntaryClass2}
              onChange={setIncludeVoluntaryClass2}
              hint={
                result?.tax.class2CreditProtected
                  ? 'Profit is £7,105 or above: State Pension NI credit is automatic at £0.'
                  : 'Adds £189.80/year (52 × £3.65) below £7,105 to protect your State Pension record.'
              }
            />

            <CheckboxField
              id="fl-vat-registered"
              label="VAT registered freelancer (£90,000 threshold)"
              checked={isVatRegistered}
              onChange={setIsVatRegistered}
              hint="Mandatory UK VAT registration applies once rolling 12-month taxable turnover exceeds £90,000."
            />

            <NumberInputField
              id="fl-pension-net"
              label="Optional personal pension paid (net Relief at Source)"
              prefix="£"
              value={pensionNet}
              onChange={setPensionNet}
              hint={
                result && result.tax.pensionGrossPence > 0
                  ? `Grossed up ÷ 0.8 to ${formatPenceAsGbp(result.tax.pensionGrossPence)} (extends basic-rate band; does not reduce Class 4 NI).`
                  : 'Provider adds 20% basic-rate relief (gross = net ÷ 0.8). Annual allowance £60,000.'
              }
              error={fieldErrors.pensionNet?.[0]}
            />

            <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4">
              <CheckboxField
                id="fl-compare-ltd"
                label="Compare Ltd Company vs Freelance Sole Trader"
                checked={compareLtd}
                onChange={setCompareLtd}
                hint="Models 19%/25% Corporation Tax, 15% Employer NI (>£5k), and 10.75%/35.75%/39.35% dividend tax above £500."
              />
              {compareLtd && (
                <>
                  <NumberInputField
                    id="fl-director-salary"
                    label="Assumed Ltd director salary"
                    prefix="£"
                    value={directorSalary}
                    onChange={setDirectorSalary}
                    hint="£12,570 uses full Personal Allowance with £0 Employee Class 1 NI."
                    error={fieldErrors.directorSalary?.[0]}
                  />
                  <CheckboxField
                    id="fl-employment-allowance"
                    label="Company qualifies for Employment Allowance (£0 Employer NI)"
                    checked={applyEmploymentAllowance}
                    onChange={setApplyEmploymentAllowance}
                    hint="Single-director companies without additional staff above £5,000 are normally ineligible."
                  />
                </>
              )}
              <CheckboxField
                id="fl-compare-ir35"
                label="Also compare Inside IR35 (deemed PAYE umbrella)"
                checked={compareInsideIr35}
                onChange={setCompareInsideIr35}
                hint="Estimates net take-home if the same net fee funds 15% Employer NI plus PAYE Income Tax and Class 1 NI."
              />
            </div>
          </form>
        }
        results={
          <FreelanceResults
            result={result}
            isVatRegistered={isVatRegistered}
          />
        }
      />
    </div>
  );
}
