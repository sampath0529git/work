'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeftRight, ChevronDown, ChevronUp } from 'lucide-react';
import {
  DEFAULT_TAX_YEAR,
  type PayPeriod,
  type PensionSchemeType,
  type StudentLoanPlan,
  type TaxRegion,
} from '@/lib/tax/config';
import {
  annualisePay,
  calcTakeHome,
  getTaxCodeValidationError,
  getTeacherPensionRate,
} from '@/lib/tax/calc';
import { formatGBP, formatPercent } from '@/lib/tax/format';
import { ResultsBreakdown } from './ResultsBreakdown';

interface CalculatorState {
  salary: string;
  period: PayPeriod;
  region: TaxRegion;
  taxCode: string;
  pensionType: PensionSchemeType;
  pensionMode: 'percent' | 'amount';
  pensionValue: string;
  employerPension: string;
  studentLoanPlan: StudentLoanPlan;
  postgradLoan: boolean;
  bonus: string;
  hoursPerWeek: string;
  daysPerWeek: string;
  otherPreTax: string;
  taxableBenefits: string;
  noNi: boolean;
}

const DEFAULT_STATE: CalculatorState = {
  salary: '30000',
  period: 'annual',
  region: 'rUK',
  taxCode: '1257L',
  pensionType: 'none',
  pensionMode: 'percent',
  pensionValue: '5',
  employerPension: '0',
  studentLoanPlan: 'none',
  postgradLoan: false,
  bonus: '0',
  hoursPerWeek: '37.5',
  daysPerWeek: '5',
  otherPreTax: '0',
  taxableBenefits: '0',
  noNi: false,
};

const VALID_PERIODS: PayPeriod[] = [
  'annual',
  'monthly',
  'fourWeekly',
  'weekly',
  'daily',
  'hourly',
];

const VALID_PENSION_TYPES: PensionSchemeType[] = [
  'none',
  'salary-sacrifice',
  'net-pay',
  'relief-at-source',
];

const VALID_LOANS: StudentLoanPlan[] = ['none', 'plan1', 'plan2', 'plan4', 'plan5'];

function parseNonNegNumber(raw: string, fallback = 0): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

function validateNonNegMoney(raw: string, label: string): string | null {
  if (raw.trim() === '') return null;
  const val = Number(raw);
  if (!Number.isFinite(val) || val < 0) return `${label} must be £0 or higher.`;
  if (val > 10_000_000) return `${label} must be £10,000,000 or less.`;
  return null;
}

export function Calculator() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [state, setState] = useState<CalculatorState>(() => {
    const pPeriod = searchParams.get('period') as PayPeriod | null;
    const pRegion = searchParams.get('region') as TaxRegion | null;
    const pPensionType = searchParams.get('pensionType') as PensionSchemeType | null;
    const pLoan = searchParams.get('loan') as StudentLoanPlan | null;
    const pPensionMode = searchParams.get('pensionMode');

    return {
      // Accepts ?salary= (canonical) or ?pay= (linked from Part-Time Salary Calculator)
      salary: searchParams.get('salary') ?? searchParams.get('pay') ?? DEFAULT_STATE.salary,
      period: pPeriod && VALID_PERIODS.includes(pPeriod) ? pPeriod : DEFAULT_STATE.period,
      region: pRegion === 'scotland' || pRegion === 'rUK' ? pRegion : DEFAULT_STATE.region,
      taxCode: searchParams.get('taxCode') ?? DEFAULT_STATE.taxCode,
      pensionType:
        pPensionType && VALID_PENSION_TYPES.includes(pPensionType)
          ? pPensionType
          : DEFAULT_STATE.pensionType,
      pensionMode:
        pPensionMode === 'amount' || pPensionMode === 'percent'
          ? pPensionMode
          : DEFAULT_STATE.pensionMode,
      pensionValue: searchParams.get('pension') ?? DEFAULT_STATE.pensionValue,
      employerPension: searchParams.get('empPension') ?? DEFAULT_STATE.employerPension,
      studentLoanPlan:
        pLoan && VALID_LOANS.includes(pLoan) ? pLoan : DEFAULT_STATE.studentLoanPlan,
      postgradLoan: searchParams.get('postgrad') === '1',
      bonus: searchParams.get('bonus') ?? DEFAULT_STATE.bonus,
      hoursPerWeek: searchParams.get('hours') ?? DEFAULT_STATE.hoursPerWeek,
      daysPerWeek: searchParams.get('days') ?? DEFAULT_STATE.daysPerWeek,
      otherPreTax: searchParams.get('preTax') ?? DEFAULT_STATE.otherPreTax,
      taxableBenefits: searchParams.get('bik') ?? DEFAULT_STATE.taxableBenefits,
      noNi: searchParams.get('noNi') === '1',
    };
  });

  const [showAdvanced, setShowAdvanced] = useState<boolean>(
    () =>
      state.bonus !== '0' ||
      state.otherPreTax !== '0' ||
      state.taxableBenefits !== '0' ||
      state.taxCode !== '1257L' ||
      state.noNi,
  );

  const [compareEnabled, setCompareEnabled] = useState(false);
  const [compareSalary, setCompareSalary] = useState('45000');
  const [comparePensionType, setComparePensionType] = useState<PensionSchemeType>('salary-sacrifice');
  const [comparePensionPercent, setComparePensionPercent] = useState('5');

  // Sync non-default inputs to URL query string so results are shareable without full navigation
  useEffect(() => {
    const params = new URLSearchParams();
    if (state.salary !== DEFAULT_STATE.salary) params.set('salary', state.salary);
    if (state.period !== DEFAULT_STATE.period) params.set('period', state.period);
    if (state.region !== DEFAULT_STATE.region) params.set('region', state.region);
    if (state.taxCode !== DEFAULT_STATE.taxCode) params.set('taxCode', state.taxCode);
    if (state.pensionType !== DEFAULT_STATE.pensionType) {
      params.set('pensionType', state.pensionType);
      params.set('pensionMode', state.pensionMode);
      params.set('pension', state.pensionValue);
      if (state.employerPension !== DEFAULT_STATE.employerPension) {
        params.set('empPension', state.employerPension);
      }
    }
    if (state.studentLoanPlan !== DEFAULT_STATE.studentLoanPlan) {
      params.set('loan', state.studentLoanPlan);
    }
    if (state.postgradLoan) params.set('postgrad', '1');
    if (state.bonus !== '0') params.set('bonus', state.bonus);
    if (state.hoursPerWeek !== DEFAULT_STATE.hoursPerWeek) params.set('hours', state.hoursPerWeek);
    if (state.daysPerWeek !== DEFAULT_STATE.daysPerWeek) params.set('days', state.daysPerWeek);
    if (state.otherPreTax !== '0') params.set('preTax', state.otherPreTax);
    if (state.taxableBenefits !== '0') params.set('bik', state.taxableBenefits);
    if (state.noNi) params.set('noNi', '1');

    const query = params.toString();
    const target = query ? `${pathname}?${query}` : pathname;
    router.replace(target, { scroll: false });
  }, [pathname, router, state]);

  const salaryError = useMemo(() => {
    if (state.salary.trim() === '') return 'Enter your gross salary or wage to calculate take-home pay.';
    const val = Number(state.salary);
    if (!Number.isFinite(val) || val < 0) return 'Salary must be £0 or higher.';
    if (val > 10_000_000) return 'Please enter a salary of £10,000,000 or less.';
    return null;
  }, [state.salary]);

  const hoursError = useMemo(() => {
    const val = Number(state.hoursPerWeek);
    if (!Number.isFinite(val) || val <= 0 || val > 168) {
      return 'Weekly hours must be between 1 and 168.';
    }
    return null;
  }, [state.hoursPerWeek]);

  const daysError = useMemo(() => {
    const val = Number(state.daysPerWeek);
    if (!Number.isFinite(val) || val <= 0 || val > 7) {
      return 'Working days per week must be between 1 and 7.';
    }
    return null;
  }, [state.daysPerWeek]);

  const pensionError = useMemo(() => {
    if (state.pensionType === 'none' || state.pensionValue.trim() === '') return null;
    const val = Number(state.pensionValue);
    if (!Number.isFinite(val) || val < 0) return 'Pension contribution must be 0 or higher.';
    if (state.pensionMode === 'percent' && val > 100) {
      return 'Percentage contribution cannot exceed 100%.';
    }
    if (state.pensionMode === 'amount' && val > 10_000_000) {
      return 'Annual pension contribution must be £10,000,000 or less.';
    }
    return null;
  }, [state.pensionType, state.pensionMode, state.pensionValue]);

  const employerPensionError = useMemo(() => {
    if (state.pensionType === 'none' || state.employerPension.trim() === '') return null;
    const val = Number(state.employerPension);
    if (!Number.isFinite(val) || val < 0 || val > 100) {
      return 'Employer pension % must be between 0 and 100.';
    }
    return null;
  }, [state.pensionType, state.employerPension]);

  const taxCodeWarning = useMemo(
    () => getTaxCodeValidationError(state.taxCode, state.region, DEFAULT_TAX_YEAR),
    [state.taxCode, state.region],
  );

  const bonusError = useMemo(
    () => validateNonNegMoney(state.bonus, 'Annual bonus / overtime'),
    [state.bonus],
  );
  const preTaxError = useMemo(
    () => validateNonNegMoney(state.otherPreTax, 'Pre-tax deductions'),
    [state.otherPreTax],
  );
  const bikError = useMemo(
    () => validateNonNegMoney(state.taxableBenefits, 'Benefits in Kind'),
    [state.taxableBenefits],
  );

  const compareSalaryError = useMemo(() => {
    if (compareSalary.trim() === '') return 'Enter a comparison annual salary (£0 or higher).';
    return validateNonNegMoney(compareSalary, 'Comparison salary');
  }, [compareSalary]);

  const comparePensionError = useMemo(() => {
    if (comparePensionType === 'none' || comparePensionPercent.trim() === '') return null;
    const val = Number(comparePensionPercent);
    if (!Number.isFinite(val) || val < 0 || val > 100) {
      return 'Offer B pension % must be between 0 and 100.';
    }
    return null;
  }, [comparePensionType, comparePensionPercent]);

  const hasBlockingError = Boolean(
    salaryError ||
      hoursError ||
      daysError ||
      pensionError ||
      employerPensionError ||
      bonusError ||
      preTaxError ||
      bikError,
  );

  const result = useMemo(
    () =>
      calcTakeHome({
        taxYear: DEFAULT_TAX_YEAR,
        grossPay: parseNonNegNumber(state.salary, 0),
        payPeriod: state.period,
        hoursPerWeek: hoursError ? 37.5 : Number(state.hoursPerWeek),
        daysPerWeek: daysError ? 5 : Number(state.daysPerWeek),
        region: state.region,
        taxCode: state.taxCode,
        pension: {
          type: state.pensionType,
          mode: state.pensionMode,
          value: parseNonNegNumber(state.pensionValue, 0),
          employerPercent: parseNonNegNumber(state.employerPension, 0),
        },
        studentLoanPlan: state.studentLoanPlan,
        postgradLoan: state.postgradLoan,
        bonusAnnual: parseNonNegNumber(state.bonus, 0),
        otherPreTaxDeductionsAnnual: parseNonNegNumber(state.otherPreTax, 0),
        taxableBenefitsAnnual: parseNonNegNumber(state.taxableBenefits, 0),
        noNationalInsurance: state.noNi,
      }),
    [state, hoursError, daysError],
  );

  const comparisonResult = useMemo(() => {
    if (!compareEnabled || compareSalaryError || comparePensionError) return null;
    return calcTakeHome({
      taxYear: DEFAULT_TAX_YEAR,
      grossPay: parseNonNegNumber(compareSalary, 0),
      payPeriod: 'annual',
      hoursPerWeek: hoursError ? 37.5 : Number(state.hoursPerWeek),
      daysPerWeek: daysError ? 5 : Number(state.daysPerWeek),
      region: state.region,
      taxCode: state.taxCode,
      pension: {
        type: comparePensionType,
        mode: 'percent',
        value: parseNonNegNumber(comparePensionPercent, 0),
      },
      studentLoanPlan: state.studentLoanPlan,
      postgradLoan: state.postgradLoan,
      noNationalInsurance: state.noNi,
    });
  }, [
    compareEnabled,
    compareSalaryError,
    comparePensionError,
    compareSalary,
    comparePensionType,
    comparePensionPercent,
    state,
    hoursError,
    daysError,
  ]);

  const handleReset = useCallback(() => {
    setState(DEFAULT_STATE);
    setShowAdvanced(false);
    setCompareEnabled(false);
  }, []);

  const applySalaryPreset = (amount: number) => {
    setState((prev) => ({
      ...prev,
      salary: String(amount),
      period: 'annual',
    }));
  };

  const applyAutoEnrolmentPreset = () => {
    setState((prev) => ({
      ...prev,
      pensionType: 'relief-at-source',
      pensionMode: 'percent',
      pensionValue: '5',
      employerPension: '3',
    }));
  };

  const applyTeacherTpsPreset = () => {
    const annualBase = annualisePay(
      parseNonNegNumber(state.salary, 30000),
      state.period,
      hoursError ? 37.5 : Number(state.hoursPerWeek),
      daysError ? 5 : Number(state.daysPerWeek),
    );
    const tpsPct = getTeacherPensionRate(annualBase);
    setState((prev) => ({
      ...prev,
      pensionType: 'net-pay',
      pensionMode: 'percent',
      pensionValue: tpsPct.toFixed(1),
      employerPension: '0',
    }));
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Input Form Panel */}
        <section
          aria-label="Salary and tax inputs"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-5 print:hidden"
        >
          <div className="space-y-4">
            {/* Quick scenario presets */}
            <div>
              <span className="block text-xs font-semibold text-[#475569]">
                Quick presets
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {[30000, 50000, 100000].map((amt) => {
                  const isActive = state.period === 'annual' && state.salary === String(amt);
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => applySalaryPreset(amt)}
                      className={`min-h-[44px] rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                        isActive
                          ? 'border-[#007958] bg-[#ECFDF5] text-[#006B4E]'
                          : 'border-[#CBD5E1] bg-white/80 text-[#172033] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      £{amt / 1000}k
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={applyAutoEnrolmentPreset}
                  className={`min-h-[44px] rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                    state.pensionType === 'relief-at-source' &&
                    state.pensionValue === '5' &&
                    state.employerPension === '3'
                      ? 'border-[#007958] bg-[#ECFDF5] text-[#006B4E]'
                      : 'border-[#CBD5E1] bg-white/80 text-[#172033] hover:bg-[#F8FAFC]'
                  }`}
                >
                  Auto-Enrolment 5%+3%
                </button>
                <button
                  type="button"
                  onClick={applyTeacherTpsPreset}
                  className={`min-h-[44px] rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                    state.pensionType === 'net-pay' && state.pensionMode === 'percent'
                      ? 'border-[#007958] bg-[#ECFDF5] text-[#006B4E]'
                      : 'border-[#CBD5E1] bg-white/80 text-[#172033] hover:bg-[#F8FAFC]'
                  }`}
                >
                  Teacher TPS
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="gross-pay-input"
                  className="block text-sm font-semibold text-[#172033]"
                >
                  Gross pay (£)
                </label>
                <div className="mt-1.5 flex rounded-lg border border-[#CBD5E1] bg-white focus-within:border-[#005EB8] focus-within:ring-2 focus-within:ring-[#005EB8]/20">
                  <span
                    aria-hidden="true"
                    className="flex items-center border-r border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm font-semibold text-[#475569]"
                  >
                    £
                  </span>
                  <input
                    id="gross-pay-input"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={10000000}
                    step="any"
                    placeholder="e.g. 30000"
                    value={state.salary}
                    onChange={(e) => setState((prev) => ({ ...prev, salary: e.target.value }))}
                    aria-invalid={Boolean(salaryError)}
                    aria-describedby={salaryError ? 'gross-pay-error' : 'gross-pay-help'}
                    className="min-h-[44px] w-full rounded-r-lg px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:outline-none"
                  />
                </div>
                {salaryError ? (
                  <p id="gross-pay-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                    {salaryError}
                  </p>
                ) : (
                  <p id="gross-pay-help" className="mt-1 text-[11px] text-[#475569]">
                    Gross pay before Income Tax, NI, pensions or student loans (£0 – £10,000,000).
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pay-period-select"
                  className="block text-sm font-semibold text-[#172033]"
                >
                  Pay frequency
                </label>
                <select
                  id="pay-period-select"
                  value={state.period}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, period: e.target.value as PayPeriod }))
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#172033] focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                >
                  <option value="annual">Yearly</option>
                  <option value="monthly">Monthly</option>
                  <option value="fourWeekly">Every 4 weeks</option>
                  <option value="weekly">Weekly</option>
                  <option value="daily">Daily</option>
                  <option value="hourly">Hourly</option>
                </select>
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#172033]">
                  Tax region
                </span>
                <div
                  role="group"
                  aria-label="UK tax region"
                  className="mt-1.5 grid grid-cols-1 gap-1 rounded-lg bg-[#F4F7FA] p-1 min-[360px]:grid-cols-2"
                >
                  <button
                    type="button"
                    aria-pressed={state.region === 'rUK'}
                    onClick={() => setState((prev) => ({ ...prev, region: 'rUK' }))}
                    className={`min-h-[44px] rounded-md px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                      state.region === 'rUK'
                        ? 'bg-[#007958] text-white shadow-xs'
                        : 'text-[#475569] hover:text-[#172033]'
                    }`}
                  >
                    Eng / Wales / NI
                  </button>
                  <button
                    type="button"
                    aria-pressed={state.region === 'scotland'}
                    onClick={() => setState((prev) => ({ ...prev, region: 'scotland' }))}
                    className={`min-h-[44px] rounded-md px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                      state.region === 'scotland'
                        ? 'bg-[#007958] text-white shadow-xs'
                        : 'text-[#475569] hover:text-[#172033]'
                    }`}
                  >
                    Scotland
                  </button>
                </div>
              </div>
            </div>

            {(state.period === 'hourly' || state.period === 'daily') && (
              <div className="grid gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="hours-per-week-input"
                    className="block text-xs font-semibold text-[#172033]"
                  >
                    Hours per week
                  </label>
                  <input
                    id="hours-per-week-input"
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min={1}
                    max={168}
                    value={state.hoursPerWeek}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, hoursPerWeek: e.target.value }))
                    }
                    aria-invalid={Boolean(hoursError)}
                    aria-describedby={hoursError ? 'hours-error' : undefined}
                    className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                  />
                  {hoursError && (
                    <p id="hours-error" role="alert" className="mt-1 text-xs text-[#DC2626]">
                      {hoursError}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="days-per-week-input"
                    className="block text-xs font-semibold text-[#172033]"
                  >
                    Days per week
                  </label>
                  <input
                    id="days-per-week-input"
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min={1}
                    max={7}
                    value={state.daysPerWeek}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, daysPerWeek: e.target.value }))
                    }
                    aria-invalid={Boolean(daysError)}
                    aria-describedby={daysError ? 'days-error' : undefined}
                    className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                  />
                  {daysError && (
                    <p id="days-error" role="alert" className="mt-1 text-xs text-[#DC2626]">
                      {daysError}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Pension section */}
            <div id="pension-options" className="border-t border-[#E2E8F0] pt-4">
              <label
                htmlFor="pension-type-select"
                className="block text-sm font-semibold text-[#172033]"
              >
                Workplace pension scheme
              </label>
              <select
                id="pension-type-select"
                value={state.pensionType}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    pensionType: e.target.value as PensionSchemeType,
                  }))
                }
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#172033] focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
              >
                <option value="none">No pension contributions</option>
                <option value="salary-sacrifice">Salary sacrifice (saves Income Tax + NI)</option>
                <option value="net-pay">Net pay (e.g. Teachers&apos; Pension / NHS)</option>
                <option value="relief-at-source">Relief at source (private / NEST)</option>
              </select>

              {state.pensionType !== 'none' && (
                <div className="mt-3 space-y-3">
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-12 min-w-0 min-[380px]:col-span-7">
                      <label
                        htmlFor="pension-value-input"
                        className="block text-xs font-semibold text-[#475569]"
                      >
                        {state.pensionMode === 'percent'
                          ? 'Your contribution (%)'
                          : 'Your annual amount (£)'}
                      </label>
                      <input
                        id="pension-value-input"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={state.pensionMode === 'percent' ? 100 : undefined}
                        step="any"
                        value={state.pensionValue}
                        onChange={(e) =>
                          setState((prev) => ({ ...prev, pensionValue: e.target.value }))
                        }
                        aria-invalid={Boolean(pensionError)}
                        aria-describedby={pensionError ? 'pension-value-error' : undefined}
                        className="mt-1 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                    </div>
                    <div className="col-span-12 min-w-0 min-[380px]:col-span-5">
                      <span className="block text-xs font-semibold text-[#475569]">Type</span>
                      <div className="mt-1 grid grid-cols-2 gap-1 rounded-lg bg-[#F4F7FA] p-1">
                        <button
                          type="button"
                          aria-pressed={state.pensionMode === 'percent'}
                          onClick={() =>
                            setState((prev) => ({ ...prev, pensionMode: 'percent' }))
                          }
                          className={`min-h-[44px] rounded-md text-xs font-semibold focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
                            state.pensionMode === 'percent'
                              ? 'bg-[#007958] text-white'
                              : 'text-[#475569]'
                          }`}
                        >
                          %
                        </button>
                        <button
                          type="button"
                          aria-pressed={state.pensionMode === 'amount'}
                          onClick={() =>
                            setState((prev) => ({ ...prev, pensionMode: 'amount' }))
                          }
                          className={`min-h-[44px] rounded-md text-xs font-semibold focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
                            state.pensionMode === 'amount'
                              ? 'bg-[#007958] text-white'
                              : 'text-[#475569]'
                          }`}
                        >
                          £/yr
                        </button>
                      </div>
                    </div>
                  </div>
                  {pensionError && (
                    <p id="pension-value-error" role="alert" className="text-xs text-[#DC2626]">
                      {pensionError}
                    </p>
                  )}

                  <div>
                    <label
                      htmlFor="employer-pension-input"
                      className="block text-xs font-semibold text-[#475569]"
                    >
                      Employer contribution (% of salary, optional)
                    </label>
                    <input
                      id="employer-pension-input"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100}
                      step="any"
                      value={state.employerPension}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, employerPension: e.target.value }))
                      }
                      aria-invalid={Boolean(employerPensionError)}
                      aria-describedby={employerPensionError ? 'employer-pension-error' : undefined}
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                    />
                    {employerPensionError && (
                      <p
                        id="employer-pension-error"
                        role="alert"
                        className="mt-1 text-xs text-[#DC2626]"
                      >
                        {employerPensionError}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Student Loans */}
            <div className="border-t border-[#E2E8F0] pt-4">
              <label
                htmlFor="student-loan-select"
                className="block text-sm font-semibold text-[#172033]"
              >
                Student loan plan
              </label>
              <select
                id="student-loan-select"
                value={state.studentLoanPlan}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    studentLoanPlan: e.target.value as StudentLoanPlan,
                  }))
                }
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#172033] focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
              >
                <option value="none">No student loan</option>
                <option value="plan1">Plan 1 (over £26,900 at 9%)</option>
                <option value="plan2">Plan 2 (over £29,385 at 9%)</option>
                <option value="plan4">Plan 4 Scotland (over £33,795 at 9%)</option>
                <option value="plan5">Plan 5 (over £25,000 at 9%)</option>
              </select>

              <label className="mt-2 flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-[#172033]">
                <input
                  id="postgrad-loan-checkbox"
                  type="checkbox"
                  checked={state.postgradLoan}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, postgradLoan: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-[#CBD5E1] accent-[#007958]"
                />
                <span>Include Postgraduate Loan (over £21,000 at 6%)</span>
              </label>
            </div>

            {/* Advanced Options Toggle */}
            <div className="border-t border-[#E2E8F0] pt-3">
              <button
                type="button"
                aria-expanded={showAdvanced}
                onClick={() => setShowAdvanced((v) => !v)}
                className="flex min-h-[44px] w-full items-center justify-between text-left text-sm font-semibold text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
              >
                <span>Bonus, tax code, Benefits in Kind &amp; NI options</span>
                {showAdvanced ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {showAdvanced && (
                <div className="mt-3 space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="tax-code-input"
                        className="block text-xs font-semibold text-[#172033]"
                      >
                        Tax code
                      </label>
                      <input
                        id="tax-code-input"
                        type="text"
                        value={state.taxCode}
                        onChange={(e) =>
                          setState((prev) => ({ ...prev, taxCode: e.target.value }))
                        }
                        placeholder="1257L"
                        aria-invalid={Boolean(taxCodeWarning)}
                        aria-describedby={taxCodeWarning ? 'tax-code-error' : 'tax-code-help'}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm uppercase text-[#172033] focus:border-[#005EB8] focus:outline-none"
                      />
                      {!taxCodeWarning && (
                        <p id="tax-code-help" className="mt-1 text-[11px] text-[#475569]">
                          2026/27 standard: 1257L (or S1257L in Scotland).
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="annual-bonus-input"
                        className="block text-xs font-semibold text-[#172033]"
                      >
                        Annual bonus / overtime (£)
                      </label>
                      <input
                        id="annual-bonus-input"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={10000000}
                        step="any"
                        placeholder="0"
                        value={state.bonus}
                        onChange={(e) =>
                          setState((prev) => ({ ...prev, bonus: e.target.value }))
                        }
                        aria-invalid={Boolean(bonusError)}
                        aria-describedby={bonusError ? 'bonus-error' : undefined}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="other-pretax-input"
                        className="block text-xs font-semibold text-[#172033]"
                      >
                        Other pre-tax deductions (£/yr)
                      </label>
                      <input
                        id="other-pretax-input"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        value={state.otherPreTax}
                        onChange={(e) =>
                          setState((prev) => ({ ...prev, otherPreTax: e.target.value }))
                        }
                        aria-invalid={Boolean(preTaxError)}
                        aria-describedby={preTaxError ? 'pretax-error' : undefined}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="taxable-bik-input"
                        className="block text-xs font-semibold text-[#172033]"
                      >
                        Taxable Benefits in Kind (£/yr)
                      </label>
                      <input
                        id="taxable-bik-input"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        value={state.taxableBenefits}
                        onChange={(e) =>
                          setState((prev) => ({ ...prev, taxableBenefits: e.target.value }))
                        }
                        aria-invalid={Boolean(bikError)}
                        aria-describedby={bikError ? 'bik-error' : undefined}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                    </div>
                  </div>

                  {taxCodeWarning && (
                    <p id="tax-code-error" role="status" className="text-xs text-[#92400E]">
                      {taxCodeWarning}
                    </p>
                  )}
                  {bonusError && (
                    <p id="bonus-error" role="alert" className="text-xs text-[#DC2626]">
                      {bonusError}
                    </p>
                  )}
                  {preTaxError && (
                    <p id="pretax-error" role="alert" className="text-xs text-[#DC2626]">
                      {preTaxError}
                    </p>
                  )}
                  {bikError && (
                    <p id="bik-error" role="alert" className="text-xs text-[#DC2626]">
                      {bikError}
                    </p>
                  )}

                  <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-[#172033]">
                    <input
                      id="ni-exempt-checkbox"
                      type="checkbox"
                      checked={state.noNi}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, noNi: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-[#CBD5E1] accent-[#007958]"
                    />
                    <span>Over State Pension age (exempt from Employee National Insurance)</span>
                  </label>
                </div>
              )}
            </div>

            {/* Salary comparison toggle */}
            <div className="border-t border-[#E2E8F0] pt-3">
              <button
                type="button"
                aria-expanded={compareEnabled}
                onClick={() => setCompareEnabled((v) => !v)}
                className="flex min-h-[44px] w-full items-center justify-between rounded-lg border border-[#CBD5E1]/90 bg-[#F8FAFC]/80 px-3.5 py-2 text-left text-xs font-semibold text-[#172033] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
              >
                <span className="flex items-center gap-2">
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#006B4E]" aria-hidden="true" />
                  <span>Compare with a second salary or offer</span>
                </span>
                <span className="text-[#005EB8]">{compareEnabled ? 'Hide' : 'Compare'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Output Panel */}
        <div className="min-w-0 lg:col-span-7">
          {hasBlockingError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50/90 p-4 text-sm text-[#991B1B] shadow-xs sm:p-6"
            >
              <p className="text-base font-bold text-[#7F1D1D]">
                Please fix the highlighted input before calculating
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                {salaryError && <li>{salaryError}</li>}
                {hoursError && <li>{hoursError}</li>}
                {daysError && <li>{daysError}</li>}
                {pensionError && <li>{pensionError}</li>}
                {employerPensionError && <li>{employerPensionError}</li>}
                {bonusError && <li>{bonusError}</li>}
                {preTaxError && <li>{preTaxError}</li>}
                {bikError && <li>{bikError}</li>}
              </ul>
              <button
                type="button"
                onClick={handleReset}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-[#7F1D1D] transition-colors hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
              >
                Reset to £30,000 default
              </button>
            </div>
          ) : (
            <ResultsBreakdown result={result} onReset={handleReset} />
          )}
        </div>
      </div>

      {/* Optional Side-by-Side Salary Comparison */}
      {compareEnabled && !hasBlockingError && (
        <section
          aria-labelledby="compare-salaries-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/82 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
            <div>
              <h2
                id="compare-salaries-heading"
                className="text-lg font-bold tracking-tight text-[#172033]"
              >
                Salary comparison (Offer A vs Offer B)
              </h2>
              <p className="mt-1 text-xs text-[#475569]">
                Compare your current calculation against a pay rise, new job offer or higher pension
                contribution using your selected region ({result.region === 'scotland' ? 'Scotland' : 'Eng / Wales / NI'}), tax code ({result.effectiveTaxCode}) and student loan settings.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3 print:hidden">
            <div>
              <label
                htmlFor="compare-salary-input"
                className="block text-xs font-semibold text-[#172033]"
              >
                Offer B annual gross salary (£)
              </label>
              <input
                id="compare-salary-input"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={compareSalary}
                onChange={(e) => setCompareSalary(e.target.value)}
                aria-invalid={Boolean(compareSalaryError)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
              />
              {compareSalaryError && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {compareSalaryError}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="compare-pension-type"
                className="block text-xs font-semibold text-[#172033]"
              >
                Offer B pension scheme
              </label>
              <select
                id="compare-pension-type"
                value={comparePensionType}
                onChange={(e) => setComparePensionType(e.target.value as PensionSchemeType)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#172033] focus:border-[#005EB8] focus:outline-none"
              >
                <option value="none">No pension</option>
                <option value="salary-sacrifice">Salary sacrifice</option>
                <option value="net-pay">Net pay</option>
                <option value="relief-at-source">Relief at source</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="compare-pension-pct"
                className="block text-xs font-semibold text-[#172033]"
              >
                Offer B pension (%)
              </label>
              <input
                id="compare-pension-pct"
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                step="any"
                disabled={comparePensionType === 'none'}
                value={comparePensionPercent}
                onChange={(e) => setComparePensionPercent(e.target.value)}
                aria-invalid={Boolean(comparePensionError)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none disabled:bg-[#F4F7FA] disabled:text-[#475569]"
              />
              {comparePensionError && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {comparePensionError}
                </p>
              )}
            </div>
          </div>

          {comparisonResult && (
            <>
              <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full min-w-[480px] border-collapse text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <tr>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5">Metric</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Current (A)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Compare (B)</th>
                  <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {[
                  {
                    label: 'Gross annual pay',
                    a: result.totalGrossPay,
                    b: comparisonResult.totalGrossPay,
                    highlight: false,
                  },
                  {
                    label: 'Income Tax (yearly)',
                    a: result.incomeTax,
                    b: comparisonResult.incomeTax,
                    highlight: false,
                  },
                  {
                    label: 'National Insurance (yearly)',
                    a: result.nationalInsurance,
                    b: comparisonResult.nationalInsurance,
                    highlight: false,
                  },
                  {
                    label: 'Employee pension pot (yearly)',
                    a: result.pension.grossContribution,
                    b: comparisonResult.pension.grossContribution,
                    highlight: false,
                  },
                  {
                    label: 'Annual take-home pay',
                    a: result.takeHomePay,
                    b: comparisonResult.takeHomePay,
                    highlight: true,
                  },
                  {
                    label: 'Monthly take-home pay',
                    a: result.periods.takeHome.monthly,
                    b: comparisonResult.periods.takeHome.monthly,
                    highlight: true,
                  },
                ].map((row) => {
                  const diff = row.b - row.a;
                  const diffFormatted = `${diff >= 0 ? '+' : '−'}${formatGBP(Math.abs(diff))}`;
                  return (
                    <tr
                      key={row.label}
                      className={row.highlight ? 'bg-[#ECFDF5]/55 font-bold text-[#172033]' : ''}
                    >
                      <td className="px-4 py-2.5 text-[#172033]">{row.label}</td>
                      <td className="px-4 py-2.5 text-right text-[#475569]">{formatGBP(row.a)}</td>
                      <td className="px-4 py-2.5 text-right text-[#172033]">{formatGBP(row.b)}</td>
                      <td
                        className={`px-4 py-2.5 text-right font-semibold ${
                          row.highlight
                            ? diff >= 0
                              ? 'text-[#006B4E]'
                              : 'text-[#DC2626]'
                            : 'text-[#475569]'
                        }`}
                      >
                        {diffFormatted}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 text-xs text-[#475569] tabular-nums">
            Effective Tax &amp; NI rate moves from{' '}
            <strong className="text-[#172033]">{formatPercent(result.effectiveTaxAndNiRate)}</strong>{' '}
            to{' '}
            <strong className="text-[#172033]">
              {formatPercent(comparisonResult.effectiveTaxAndNiRate)}
            </strong>
            .
          </p>
          </>
          )}
        </section>
      )}
    </div>
  );
}
