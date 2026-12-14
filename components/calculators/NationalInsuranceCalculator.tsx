'use client';

import { Check, Link2, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  calculateNationalInsuranceSummary,
  NI_CATEGORY_METADATA,
  type NiCalculationMode,
  type NiCategoryLetter,
  type NiPayPeriod,
  type SelfEmployedNiInputBasis,
} from '@/lib/calculations/nationalInsurance';
import { poundsToPence } from '@/lib/formatting/money';
import { getTaxYearConfig } from '@/lib/tax/registry';
import { nationalInsuranceSchema } from '@/lib/validation/calculators';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  SelectField,
} from './FormFields';
import { NationalInsuranceResults } from './NationalInsuranceResults';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';

interface NiPreset {
  label: string;
  mode: NiCalculationMode;
  period: NiPayPeriod;
  grossAmount: string;
  category: NiCategoryLetter;
  salarySacrifice: string;
  applyEmploymentAllowance: boolean;
  selfEmployedInputBasis: SelfEmployedNiInputBasis;
  allowableExpenses: string;
  useTradingAllowance: boolean;
  includeVoluntaryClass2: boolean;
  voluntaryClass3Weeks: string;
}

const NI_PRESETS: NiPreset[] = [
  {
    label: '£35k Employee',
    mode: 'employee',
    period: 'annual',
    grossAmount: '35000',
    category: 'A',
    salarySacrifice: '0',
    applyEmploymentAllowance: false,
    selfEmployedInputBasis: 'profit',
    allowableExpenses: '0',
    useTradingAllowance: true,
    includeVoluntaryClass2: false,
    voluntaryClass3Weeks: '52',
  },
  {
    label: '£60k Employee',
    mode: 'employee',
    period: 'annual',
    grossAmount: '60000',
    category: 'A',
    salarySacrifice: '0',
    applyEmploymentAllowance: false,
    selfEmployedInputBasis: 'profit',
    allowableExpenses: '0',
    useTradingAllowance: true,
    includeVoluntaryClass2: false,
    voluntaryClass3Weeks: '52',
  },
  {
    label: '£35k Employer',
    mode: 'employer',
    period: 'annual',
    grossAmount: '35000',
    category: 'A',
    salarySacrifice: '0',
    applyEmploymentAllowance: false,
    selfEmployedInputBasis: 'profit',
    allowableExpenses: '0',
    useTradingAllowance: true,
    includeVoluntaryClass2: false,
    voluntaryClass3Weeks: '52',
  },
  {
    label: '£50k Self-Employed',
    mode: 'self-employed',
    period: 'annual',
    grossAmount: '50000',
    category: 'A',
    salarySacrifice: '0',
    applyEmploymentAllowance: false,
    selfEmployedInputBasis: 'profit',
    allowableExpenses: '0',
    useTradingAllowance: true,
    includeVoluntaryClass2: false,
    voluntaryClass3Weeks: '52',
  },
  {
    label: '£6.5k Class 2',
    mode: 'self-employed',
    period: 'annual',
    grossAmount: '6500',
    category: 'A',
    salarySacrifice: '0',
    applyEmploymentAllowance: false,
    selfEmployedInputBasis: 'profit',
    allowableExpenses: '0',
    useTradingAllowance: true,
    includeVoluntaryClass2: true,
    voluntaryClass3Weeks: '52',
  },
  {
    label: 'Class 3 (52 wks)',
    mode: 'voluntary',
    period: 'annual',
    grossAmount: '0',
    category: 'A',
    salarySacrifice: '0',
    applyEmploymentAllowance: false,
    selfEmployedInputBasis: 'profit',
    allowableExpenses: '0',
    useTradingAllowance: true,
    includeVoluntaryClass2: false,
    voluntaryClass3Weeks: '52',
  },
];

const VALID_CATEGORIES: NiCategoryLetter[] = ['A', 'B', 'C', 'H', 'J', 'M', 'V', 'Z'];
const VALID_PERIODS: NiPayPeriod[] = ['annual', 'monthly', 'fortnightly', 'weekly'];
const VALID_MODES: NiCalculationMode[] = ['employee', 'employer', 'self-employed', 'voluntary'];

function sanitizeNiParam(val: string | null, fallback: string, max = 999_999): string {
  if (!val) return fallback;
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0 || n > max) return fallback;
  return String(n);
}

export function NationalInsuranceCalculator() {
  const searchParams = useSearchParams();
  const config = getTaxYearConfig('2026-27');

  const qpMode = searchParams.get('mode') as NiCalculationMode | null;
  const qpPeriod = searchParams.get('period') as NiPayPeriod | null;
  const qpCat = searchParams.get('cat') as NiCategoryLetter | null;
  const qpBasis = searchParams.get('basis') as SelfEmployedNiInputBasis | null;

  const [mode, setMode] = useState<NiCalculationMode>(
    qpMode && VALID_MODES.includes(qpMode) ? qpMode : 'employee',
  );
  const [period, setPeriod] = useState<NiPayPeriod>(
    qpPeriod && VALID_PERIODS.includes(qpPeriod) ? qpPeriod : 'annual',
  );
  const [grossAmount, setGrossAmount] = useState(() =>
    sanitizeNiParam(searchParams.get('pay'), '35000'),
  );
  const [category, setCategory] = useState<NiCategoryLetter>(
    qpCat && VALID_CATEGORIES.includes(qpCat) ? qpCat : 'A',
  );
  const [salarySacrifice, setSalarySacrifice] = useState(() =>
    sanitizeNiParam(searchParams.get('sacrifice'), '0'),
  );
  const [showEmployerComparison, setShowEmployerComparison] = useState(true);
  const [applyEmploymentAllowance, setApplyEmploymentAllowance] = useState(
    searchParams.get('ea') === '1',
  );
  const [selfEmployedInputBasis, setSelfEmployedInputBasis] = useState<SelfEmployedNiInputBasis>(
    qpBasis === 'turnover' || qpBasis === 'profit' ? qpBasis : 'profit',
  );
  const [allowableExpenses, setAllowableExpenses] = useState(() =>
    sanitizeNiParam(searchParams.get('expenses'), '0'),
  );
  const [useTradingAllowance, setUseTradingAllowance] = useState(true);
  const [includeVoluntaryClass2, setIncludeVoluntaryClass2] = useState(
    searchParams.get('class2') === '1',
  );
  const [voluntaryClass3Weeks, setVoluntaryClass3Weeks] = useState(() =>
    sanitizeNiParam(searchParams.get('weeks'), '52', 52),
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const parsed = useMemo(
    () =>
      nationalInsuranceSchema.safeParse({
        mode,
        period,
        grossAmount: mode === 'voluntary' ? '0' : grossAmount,
        category,
        salarySacrifice,
        applyEmploymentAllowance,
        selfEmployedInputBasis,
        allowableExpenses,
        useTradingAllowance,
        includeVoluntaryClass2,
        voluntaryClass3Weeks,
      }),
    [
      mode,
      period,
      grossAmount,
      category,
      salarySacrifice,
      applyEmploymentAllowance,
      selfEmployedInputBasis,
      allowableExpenses,
      useTradingAllowance,
      includeVoluntaryClass2,
      voluntaryClass3Weeks,
    ],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateNationalInsuranceSummary({
      mode: d.mode,
      period: d.period,
      grossAmountPence: poundsToPence(d.grossAmount),
      category: d.category,
      salarySacrificePeriodPence: poundsToPence(d.salarySacrifice),
      applyEmploymentAllowance: d.applyEmploymentAllowance,
      selfEmployedInputBasis: d.selfEmployedInputBasis,
      allowableExpensesPence: poundsToPence(d.allowableExpenses),
      useTradingAllowance: d.useTradingAllowance,
      includeVoluntaryClass2: d.includeVoluntaryClass2,
      voluntaryClass3Weeks: d.voluntaryClass3Weeks,
      config,
    });
  }, [parsed, config]);

  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;

  function applyPreset(preset: NiPreset) {
    setMode(preset.mode);
    setPeriod(preset.period);
    setGrossAmount(preset.grossAmount);
    setCategory(preset.category);
    setSalarySacrifice(preset.salarySacrifice);
    setApplyEmploymentAllowance(preset.applyEmploymentAllowance);
    setSelfEmployedInputBasis(preset.selfEmployedInputBasis);
    setAllowableExpenses(preset.allowableExpenses);
    setUseTradingAllowance(preset.useTradingAllowance);
    setIncludeVoluntaryClass2(preset.includeVoluntaryClass2);
    setVoluntaryClass3Weeks(preset.voluntaryClass3Weeks);
  }

  function handleReset() {
    applyPreset(NI_PRESETS[0]);
    setShowEmployerComparison(true);
  }

  function handleModeChange(nextMode: NiCalculationMode) {
    setMode(nextMode);
    if (nextMode === 'self-employed' && (grossAmount === '0' || grossAmount.trim() === '')) {
      setGrossAmount('50000');
    } else if (
      (nextMode === 'employee' || nextMode === 'employer') &&
      (grossAmount === '0' || grossAmount.trim() === '')
    ) {
      setGrossAmount('35000');
    }
  }

  async function handleCopyShareLink() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    const params = new URLSearchParams();
    params.set('mode', mode);
    if (mode === 'employee' || mode === 'employer') {
      params.set('period', period);
      params.set('pay', grossAmount);
      params.set('cat', category);
      if (Number(salarySacrifice) > 0) params.set('sacrifice', salarySacrifice);
      if (mode === 'employer' && applyEmploymentAllowance) params.set('ea', '1');
    } else if (mode === 'self-employed') {
      params.set('basis', selfEmployedInputBasis);
      params.set('pay', grossAmount);
      if (selfEmployedInputBasis === 'turnover' && Number(allowableExpenses) > 0) {
        params.set('expenses', allowableExpenses);
      }
      if (includeVoluntaryClass2) params.set('class2', '1');
    } else {
      params.set('weeks', voluntaryClass3Weeks);
    }

    const shareUrl = `${window.location.origin}/national-insurance-calculator/?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked
    }
  }

  const periodNoun =
    period === 'monthly'
      ? 'monthly'
      : period === 'fortnightly'
        ? '2-weekly'
        : period === 'weekly'
          ? 'weekly'
          : 'annual';

  return (
    <div className="space-y-4">
      {/* Quick Presets & Local Privacy Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0]/90 bg-white/80 px-3.5 py-2.5 backdrop-blur-md shadow-[0_4px_18px_-10px_rgba(23,32,51,0.08)] sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569]">Quick scenarios:</span>
          {NI_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="min-h-[44px] rounded-md border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#007958] hover:text-[#006B4E] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#006B4E]">
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>Calculated locally — zero data stored</span>
          </span>

          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#005EB8] hover:text-[#005EB8] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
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

            {/* NI Class / Employment Status Selector */}
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[#172033]">
                Employment status / NI class
              </span>
              <div
                role="group"
                aria-label="Employment status and National Insurance class"
                className="grid grid-cols-1 gap-1 rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-1 min-[420px]:grid-cols-2"
              >
                {[
                  { value: 'employee' as const, label: 'Employee (Class 1)' },
                  { value: 'employer' as const, label: 'Employer (Class 1)' },
                  { value: 'self-employed' as const, label: 'Self-Employed (Class 4 & 2)' },
                  { value: 'voluntary' as const, label: 'Voluntary (Class 3)' },
                ].map((opt) => {
                  const active = mode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleModeChange(opt.value)}
                      aria-pressed={active}
                      className={`min-h-[44px] rounded-md px-3 py-2 text-center text-xs font-semibold leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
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

            {(mode === 'employee' || mode === 'employer') && (
              <>
                <div className="space-y-1.5">
                  <span className="block text-sm font-medium text-[#172033]">Pay frequency</span>
                  <div
                    role="group"
                    aria-label="Pay frequency"
                    className="grid grid-cols-2 gap-1 rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-1 sm:grid-cols-4"
                  >
                    {[
                      { value: 'annual' as const, label: 'Annual' },
                      { value: 'monthly' as const, label: 'Monthly' },
                      { value: 'fortnightly' as const, label: '2-Weekly' },
                      { value: 'weekly' as const, label: 'Weekly' },
                    ].map((opt) => {
                      const active = period === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setPeriod(opt.value)}
                          aria-pressed={active}
                          className={`min-h-[44px] rounded-md px-2 py-2 text-center text-xs font-semibold leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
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

                <NumberInputField
                  id="ni-gross-pay"
                  label={
                    mode === 'employee'
                      ? `Gross ${periodNoun} pay`
                      : `Employee gross ${periodNoun} pay`
                  }
                  prefix="£"
                  max={999_999}
                  value={grossAmount}
                  onChange={setGrossAmount}
                  hint="Enter gross earnings from £0 to £999,999 before tax or NI."
                  error={fieldErrors.grossAmount?.[0]}
                />

                <SelectField
                  id="ni-category-letter"
                  label="National Insurance category letter"
                  value={category}
                  onChange={(v) => setCategory(v as NiCategoryLetter)}
                  hint={NI_CATEGORY_METADATA[category].description}
                  options={VALID_CATEGORIES.map((letter) => ({
                    value: letter,
                    label: NI_CATEGORY_METADATA[letter].label,
                  }))}
                />

                <NumberInputField
                  id="ni-salary-sacrifice"
                  label={`Optional salary sacrifice pension / benefit (${periodNoun})`}
                  prefix="£"
                  max={999_999}
                  value={salarySacrifice}
                  onChange={setSalarySacrifice}
                  hint="Contractual salary sacrifice lowers NI-able gross pay for both employee and employer."
                  error={fieldErrors.salarySacrifice?.[0]}
                />

                {mode === 'employee' && (
                  <CheckboxField
                    id="ni-show-employer"
                    label="Also show Employer Class 1 NI (15% over £5,000)"
                    checked={showEmployerComparison}
                    onChange={setShowEmployerComparison}
                  />
                )}

                {mode === 'employer' && (
                  <CheckboxField
                    id="ni-employment-allowance"
                    label="Apply 2026/27 Employment Allowance (up to £10,500/yr)"
                    hint="Available once per eligible business across total Class 1 Employer NI payroll."
                    checked={applyEmploymentAllowance}
                    onChange={setApplyEmploymentAllowance}
                  />
                )}
              </>
            )}

            {mode === 'self-employed' && (
              <>
                <SegmentedToggle
                  label="Self-employed income input"
                  value={selfEmployedInputBasis}
                  onChange={setSelfEmployedInputBasis}
                  options={[
                    { value: 'profit', label: 'Annual taxable profit' },
                    { value: 'turnover', label: 'Turnover minus expenses' },
                  ]}
                />

                <NumberInputField
                  id="ni-se-amount"
                  label={
                    selfEmployedInputBasis === 'profit'
                      ? 'Annual taxable self-employed profit'
                      : 'Annual gross self-employed turnover'
                  }
                  prefix="£"
                  max={999_999}
                  value={grossAmount}
                  onChange={setGrossAmount}
                  hint="Class 4 NI applies at 6% (£12,570–£50,270) and 2% above £50,270."
                  error={fieldErrors.grossAmount?.[0]}
                />

                {selfEmployedInputBasis === 'turnover' && (
                  <>
                    <NumberInputField
                      id="ni-se-expenses"
                      label="Allowable annual business expenses"
                      prefix="£"
                      max={999_999}
                      value={allowableExpenses}
                      onChange={setAllowableExpenses}
                      error={fieldErrors.allowableExpenses?.[0]}
                    />
                    <CheckboxField
                      id="ni-se-trading-allowance"
                      label="Use £1,000 Trading Allowance if higher than actual expenses"
                      checked={useTradingAllowance}
                      onChange={setUseTradingAllowance}
                    />
                  </>
                )}

                <CheckboxField
                  id="ni-se-class2"
                  label="Pay voluntary Class 2 NI (£3.65/week) if profit is under £7,105"
                  hint="Compulsory Class 2 is abolished; profits of £7,105+ earn automatic State Pension credits at £0."
                  checked={includeVoluntaryClass2}
                  onChange={setIncludeVoluntaryClass2}
                />
              </>
            )}

            {mode === 'voluntary' && (
              <NumberInputField
                id="ni-class3-weeks"
                label="Qualifying weeks to buy via Class 3 NI (0–52)"
                step="1"
                min={0}
                max={52}
                value={voluntaryClass3Weeks}
                onChange={setVoluntaryClass3Weeks}
                hint="2026/27 Class 3 voluntary rate is £18.40/week (£956.80 for a full 52-week year)."
                error={fieldErrors.voluntaryClass3Weeks?.[0]}
              />
            )}
          </form>
        }
        results={
          <NationalInsuranceResults
            result={result}
            showEmployerComparison={showEmployerComparison}
            applyEmploymentAllowance={applyEmploymentAllowance}
            includeVoluntaryClass2={includeVoluntaryClass2}
          />
        }
      />
    </div>
  );
}
