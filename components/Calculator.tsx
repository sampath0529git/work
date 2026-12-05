'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  DEFAULT_TAX_YEAR,
  type PayPeriod,
  type PensionSchemeType,
  type StudentLoanPlan,
  type TaxRegion,
} from '@/lib/tax/config';
import { calcTakeHome } from '@/lib/tax/calc';
import { ResultsBreakdown } from './ResultsBreakdown';

interface CalculatorState {
  salary: string;
  period: PayPeriod;
  region: TaxRegion;
  taxCode: string;
  pensionType: PensionSchemeType;
  pensionMode: 'percent' | 'amount';
  pensionValue: string;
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
    if (val > 50_000_000) return 'Please enter a salary below £50,000,000.';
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

  const handleReset = useCallback(() => {
    setState(DEFAULT_STATE);
    setShowAdvanced(false);
  }, []);

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* Input Form Panel */}
      <section
        aria-label="Salary and tax inputs"
        className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-5 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-5"
      >
        <div className="space-y-4">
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
                  step="any"
                  value={state.salary}
                  onChange={(e) => setState((prev) => ({ ...prev, salary: e.target.value }))}
                  aria-invalid={Boolean(salaryError)}
                  aria-describedby={salaryError ? 'gross-pay-error' : undefined}
                  className="min-h-[44px] w-full rounded-r-lg px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:outline-none"
                />
              </div>
              {salaryError && (
                <p id="gross-pay-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                  {salaryError}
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
                className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-[#F4F7FA] p-1"
              >
                <button
                  type="button"
                  aria-pressed={state.region === 'rUK'}
                  onClick={() => setState((prev) => ({ ...prev, region: 'rUK' }))}
                  className={`min-h-[38px] rounded-md px-2 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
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
                  className={`min-h-[38px] rounded-md px-2 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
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
                  step="0.5"
                  min={1}
                  max={168}
                  value={state.hoursPerWeek}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, hoursPerWeek: e.target.value }))
                  }
                  aria-invalid={Boolean(hoursError)}
                  className="mt-1 min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                />
                {hoursError && (
                  <p role="alert" className="mt-1 text-xs text-[#DC2626]">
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
                  step="0.5"
                  min={1}
                  max={7}
                  value={state.daysPerWeek}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, daysPerWeek: e.target.value }))
                  }
                  aria-invalid={Boolean(daysError)}
                  className="mt-1 min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                />
                {daysError && (
                  <p role="alert" className="mt-1 text-xs text-[#DC2626]">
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
              <div className="mt-3 grid grid-cols-12 gap-2">
                <div className="col-span-7">
                  <label
                    htmlFor="pension-value-input"
                    className="block text-xs font-semibold text-[#475569]"
                  >
                    {state.pensionMode === 'percent' ? 'Contribution (%)' : 'Annual amount (£)'}
                  </label>
                  <input
                    id="pension-value-input"
                    type="number"
                    min={0}
                    max={state.pensionMode === 'percent' ? 100 : undefined}
                    step="any"
                    value={state.pensionValue}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, pensionValue: e.target.value }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                  />
                </div>
                <div className="col-span-5">
                  <span className="block text-xs font-semibold text-[#475569]">Type</span>
                  <div className="mt-1 grid grid-cols-2 gap-1 rounded-lg bg-[#F4F7FA] p-1">
                    <button
                      type="button"
                      aria-pressed={state.pensionMode === 'percent'}
                      onClick={() =>
                        setState((prev) => ({ ...prev, pensionMode: 'percent' }))
                      }
                      className={`min-h-[32px] rounded-md text-xs font-semibold focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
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
                      className={`min-h-[32px] rounded-md text-xs font-semibold focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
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

            <label className="mt-3 flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm text-[#172033]">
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
              className="flex min-h-[40px] w-full items-center justify-between text-left text-sm font-semibold text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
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
                      className="mt-1 min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm uppercase text-[#172033] focus:border-[#005EB8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="annual-bonus-input"
                      className="block text-xs font-semibold text-[#172033]"
                    >
                      Annual bonus (£)
                    </label>
                    <input
                      id="annual-bonus-input"
                      type="number"
                      min={0}
                      step="any"
                      value={state.bonus}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, bonus: e.target.value }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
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
                      min={0}
                      step="any"
                      value={state.otherPreTax}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, otherPreTax: e.target.value }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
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
                      min={0}
                      step="any"
                      value={state.taxableBenefits}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, taxableBenefits: e.target.value }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                    />
                  </div>
                </div>

                <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-medium text-[#172033]">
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
        </div>
      </section>

      {/* Output Panel */}
      <div className="lg:col-span-7">
        <ResultsBreakdown result={result} onReset={handleReset} />
      </div>
    </div>
  );
}
