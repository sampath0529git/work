'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  hourlyToEarnings,
  salaryToHourly,
  type HolidayPayMode,
  type SalaryInputPeriod,
} from '@/lib/wage/calc';
import {
  AGE_BAND_OPTIONS,
  DEFAULT_DAYS_PER_WEEK,
  DEFAULT_HOURS,
  WEEKS_BASIS_OPTIONS,
  WEEKS_PER_YEAR,
  type AgeBand,
  type WeeksBasis,
} from '@/lib/wage/config';
import { WageResults, type WageCalculatorMode } from './WageResults';

interface WageCalculatorState {
  mode: WageCalculatorMode;
  hourlyRate: string;
  hoursPerWeek: string;
  daysPerWeek: string;
  weeksPerYear: string;
  unpaidWeeks: string;
  unpaidBreakMinutesPerDay: string;
  overtimeHoursPerWeek: string;
  overtimeMultiplier: string;
  holidayPayMode: HolidayPayMode;
  salary: string;
  salaryPeriod: SalaryInputPeriod;
  weeksBasis: WeeksBasis;
  ageBand: AgeBand;
}

const DEFAULT_STATE: WageCalculatorState = {
  mode: 'hourly-to-earnings',
  hourlyRate: '15',
  hoursPerWeek: String(DEFAULT_HOURS),
  daysPerWeek: String(DEFAULT_DAYS_PER_WEEK),
  weeksPerYear: String(WEEKS_PER_YEAR),
  unpaidWeeks: '0',
  unpaidBreakMinutesPerDay: '0',
  overtimeHoursPerWeek: '0',
  overtimeMultiplier: '1.5',
  holidayPayMode: 'included',
  salary: '30000',
  salaryPeriod: 'annual',
  weeksBasis: '52',
  ageBand: '21plus',
};

const VALID_AGE_BANDS: AgeBand[] = ['21plus', '18to20', 'under18', 'apprentice'];
const VALID_WEEKS_BASIS: WeeksBasis[] = ['52', '52.14', 'exclude-holiday'];
const VALID_SALARY_PERIODS: SalaryInputPeriod[] = ['annual', 'monthly', 'weekly'];
const OVERTIME_MULTIPLIER_PRESETS = ['1.25', '1.5', '2'] as const;

function parseSafeNumber(raw: string, fallback: number): number {
  if (raw.trim() === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

export function WageCalculator() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [state, setState] = useState<WageCalculatorState>(() => {
    const pMode = searchParams.get('mode');
    const pAge = searchParams.get('age') as AgeBand | null;
    const pBasis = searchParams.get('weeksBasis') as WeeksBasis | null;
    const pSalaryPeriod = searchParams.get('salaryPeriod') as SalaryInputPeriod | null;
    const pHoliday = searchParams.get('holiday');

    return {
      mode:
        pMode === 'salary-to-hourly' || pMode === 'hourly-to-earnings'
          ? pMode
          : DEFAULT_STATE.mode,
      hourlyRate: searchParams.get('rate') ?? DEFAULT_STATE.hourlyRate,
      hoursPerWeek: searchParams.get('hours') ?? DEFAULT_STATE.hoursPerWeek,
      daysPerWeek: searchParams.get('days') ?? DEFAULT_STATE.daysPerWeek,
      weeksPerYear: searchParams.get('weeks') ?? DEFAULT_STATE.weeksPerYear,
      unpaidWeeks: searchParams.get('unpaidWeeks') ?? DEFAULT_STATE.unpaidWeeks,
      unpaidBreakMinutesPerDay:
        searchParams.get('breaks') ?? DEFAULT_STATE.unpaidBreakMinutesPerDay,
      overtimeHoursPerWeek:
        searchParams.get('otHours') ?? DEFAULT_STATE.overtimeHoursPerWeek,
      overtimeMultiplier:
        searchParams.get('otMult') ?? DEFAULT_STATE.overtimeMultiplier,
      holidayPayMode:
        pHoliday === 'accrual-12-07' || pHoliday === 'included'
          ? pHoliday
          : DEFAULT_STATE.holidayPayMode,
      salary: searchParams.get('salary') ?? DEFAULT_STATE.salary,
      salaryPeriod:
        pSalaryPeriod && VALID_SALARY_PERIODS.includes(pSalaryPeriod)
          ? pSalaryPeriod
          : DEFAULT_STATE.salaryPeriod,
      weeksBasis:
        pBasis && VALID_WEEKS_BASIS.includes(pBasis) ? pBasis : DEFAULT_STATE.weeksBasis,
      ageBand: pAge && VALID_AGE_BANDS.includes(pAge) ? pAge : DEFAULT_STATE.ageBand,
    };
  });

  const [showAdvancedHourly, setShowAdvancedHourly] = useState<boolean>(
    () =>
      state.weeksPerYear !== DEFAULT_STATE.weeksPerYear ||
      state.unpaidWeeks !== '0' ||
      state.unpaidBreakMinutesPerDay !== '0' ||
      state.overtimeHoursPerWeek !== '0' ||
      state.holidayPayMode !== 'included',
  );

  // Sync non-default inputs to URL query string for bookmarkable & shareable state
  useEffect(() => {
    const params = new URLSearchParams();
    if (state.mode !== DEFAULT_STATE.mode) params.set('mode', state.mode);
    if (state.hourlyRate !== DEFAULT_STATE.hourlyRate) params.set('rate', state.hourlyRate);
    if (state.hoursPerWeek !== DEFAULT_STATE.hoursPerWeek) {
      params.set('hours', state.hoursPerWeek);
    }
    if (state.daysPerWeek !== DEFAULT_STATE.daysPerWeek) params.set('days', state.daysPerWeek);
    if (state.weeksPerYear !== DEFAULT_STATE.weeksPerYear) {
      params.set('weeks', state.weeksPerYear);
    }
    if (state.unpaidWeeks !== DEFAULT_STATE.unpaidWeeks) {
      params.set('unpaidWeeks', state.unpaidWeeks);
    }
    if (state.unpaidBreakMinutesPerDay !== DEFAULT_STATE.unpaidBreakMinutesPerDay) {
      params.set('breaks', state.unpaidBreakMinutesPerDay);
    }
    if (state.overtimeHoursPerWeek !== DEFAULT_STATE.overtimeHoursPerWeek) {
      params.set('otHours', state.overtimeHoursPerWeek);
    }
    if (state.overtimeMultiplier !== DEFAULT_STATE.overtimeMultiplier) {
      params.set('otMult', state.overtimeMultiplier);
    }
    if (state.holidayPayMode !== DEFAULT_STATE.holidayPayMode) {
      params.set('holiday', state.holidayPayMode);
    }
    if (state.salary !== DEFAULT_STATE.salary) params.set('salary', state.salary);
    if (state.salaryPeriod !== DEFAULT_STATE.salaryPeriod) {
      params.set('salaryPeriod', state.salaryPeriod);
    }
    if (state.weeksBasis !== DEFAULT_STATE.weeksBasis) {
      params.set('weeksBasis', state.weeksBasis);
    }
    if (state.ageBand !== DEFAULT_STATE.ageBand) params.set('age', state.ageBand);

    const query = params.toString();
    const target = query ? `${pathname}?${query}` : pathname;
    router.replace(target, { scroll: false });
  }, [pathname, router, state]);

  const hourlyRateError = useMemo(() => {
    if (state.mode !== 'hourly-to-earnings') return null;
    if (state.hourlyRate.trim() === '') return 'Enter an hourly rate in pounds.';
    const val = Number(state.hourlyRate);
    if (!Number.isFinite(val) || val < 0) return 'Hourly rate must be £0 or higher.';
    if (val > 10_000) return 'Please enter an hourly rate below £10,000.';
    return null;
  }, [state.mode, state.hourlyRate]);

  const salaryError = useMemo(() => {
    if (state.mode !== 'salary-to-hourly') return null;
    if (state.salary.trim() === '') return 'Enter your salary or pay amount.';
    const val = Number(state.salary);
    if (!Number.isFinite(val) || val < 0) return 'Pay amount must be £0 or higher.';
    if (val > 50_000_000) return 'Please enter an amount below £50,000,000.';
    return null;
  }, [state.mode, state.salary]);

  const hoursError = useMemo(() => {
    const val = Number(state.hoursPerWeek);
    if (!Number.isFinite(val) || val <= 0 || val > 168) {
      return 'Weekly hours must be between 0.5 and 168.';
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

  const breakError = useMemo(() => {
    if (state.mode !== 'hourly-to-earnings') return null;
    const mins = Number(state.unpaidBreakMinutesPerDay);
    if (!Number.isFinite(mins) || mins < 0 || mins > 240) {
      return 'Daily unpaid breaks must be between 0 and 240 minutes.';
    }
    const hrs = Number(state.hoursPerWeek);
    const days = Number(state.daysPerWeek);
    if (Number.isFinite(hrs) && Number.isFinite(days) && days > 0) {
      const breakHoursPerWeek = (mins * days) / 60;
      if (breakHoursPerWeek > hrs) {
        return 'Total weekly break time cannot exceed weekly working hours.';
      }
    }
    return null;
  }, [state.mode, state.unpaidBreakMinutesPerDay, state.hoursPerWeek, state.daysPerWeek]);

  const hourlyResult = useMemo(
    () =>
      hourlyToEarnings({
        hourlyRate: hourlyRateError ? 0 : parseSafeNumber(state.hourlyRate, 0),
        hoursPerWeek: hoursError ? DEFAULT_HOURS : parseSafeNumber(state.hoursPerWeek, DEFAULT_HOURS),
        daysPerWeek: daysError ? DEFAULT_DAYS_PER_WEEK : parseSafeNumber(state.daysPerWeek, DEFAULT_DAYS_PER_WEEK),
        weeksPerYear: Math.min(52.142857, parseSafeNumber(state.weeksPerYear, WEEKS_PER_YEAR)),
        unpaidWeeks: parseSafeNumber(state.unpaidWeeks, 0),
        unpaidBreakMinutesPerDay: breakError
          ? 0
          : parseSafeNumber(state.unpaidBreakMinutesPerDay, 0),
        overtimeHoursPerWeek: parseSafeNumber(state.overtimeHoursPerWeek, 0),
        overtimeMultiplier: parseSafeNumber(state.overtimeMultiplier, 1.5),
        holidayPayMode: state.holidayPayMode,
        ageBand: state.ageBand,
      }),
    [state, hourlyRateError, hoursError, daysError, breakError],
  );

  const salaryResult = useMemo(
    () =>
      salaryToHourly({
        salary: salaryError ? 0 : parseSafeNumber(state.salary, 0),
        salaryPeriod: state.salaryPeriod,
        hoursPerWeek: hoursError ? DEFAULT_HOURS : parseSafeNumber(state.hoursPerWeek, DEFAULT_HOURS),
        daysPerWeek: daysError ? DEFAULT_DAYS_PER_WEEK : parseSafeNumber(state.daysPerWeek, DEFAULT_DAYS_PER_WEEK),
        weeksBasis: state.weeksBasis,
        ageBand: state.ageBand,
      }),
    [state, salaryError, hoursError, daysError],
  );

  const handleReset = useCallback(() => {
    setState(DEFAULT_STATE);
    setShowAdvancedHourly(false);
  }, []);

  const selectedBasisMeta =
    WEEKS_BASIS_OPTIONS.find((opt) => opt.id === state.weeksBasis) ??
    WEEKS_BASIS_OPTIONS[0];

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* Input Form Panel */}
      <section
        aria-label="Hourly wage calculator inputs"
        className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-5 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-5"
      >
        {/* Two-way Mode Switcher */}
        <div
          role="tablist"
          aria-label="Conversion direction"
          className="grid grid-cols-2 gap-1 rounded-lg bg-[#F4F7FA] p-1"
        >
          <button
            type="button"
            role="tab"
            id="tab-hourly-to-earnings"
            aria-selected={state.mode === 'hourly-to-earnings'}
            aria-controls="panel-hourly-to-earnings"
            onClick={() =>
              setState((prev) => ({ ...prev, mode: 'hourly-to-earnings' }))
            }
            className={`min-h-[42px] rounded-md px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] sm:text-sm ${
              state.mode === 'hourly-to-earnings'
                ? 'bg-[#007958] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#172033]'
            }`}
          >
            Hourly to annual
          </button>
          <button
            type="button"
            role="tab"
            id="tab-salary-to-hourly"
            aria-selected={state.mode === 'salary-to-hourly'}
            aria-controls="panel-salary-to-hourly"
            onClick={() =>
              setState((prev) => ({ ...prev, mode: 'salary-to-hourly' }))
            }
            className={`min-h-[42px] rounded-md px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] sm:text-sm ${
              state.mode === 'salary-to-hourly'
                ? 'bg-[#007958] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#172033]'
            }`}
          >
            Salary to hourly
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {state.mode === 'hourly-to-earnings' ? (
            <div id="panel-hourly-to-earnings" role="tabpanel" aria-labelledby="tab-hourly-to-earnings" className="space-y-4">
              <div>
                <label
                  htmlFor="hourly-rate-input"
                  className="block text-sm font-semibold text-[#172033]"
                >
                  Hourly wage (£)
                </label>
                <div className="mt-1.5 flex rounded-lg border border-[#CBD5E1] bg-white focus-within:border-[#005EB8] focus-within:ring-2 focus-within:ring-[#005EB8]/20">
                  <span
                    aria-hidden="true"
                    className="flex items-center border-r border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm font-semibold text-[#475569]"
                  >
                    £
                  </span>
                  <input
                    id="hourly-rate-input"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    value={state.hourlyRate}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, hourlyRate: e.target.value }))
                    }
                    aria-invalid={Boolean(hourlyRateError)}
                    aria-describedby={hourlyRateError ? 'hourly-rate-error' : undefined}
                    className="min-h-[44px] w-full rounded-r-lg px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:outline-none"
                  />
                </div>
                {hourlyRateError && (
                  <p id="hourly-rate-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                    {hourlyRateError}
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="wage-hours-input"
                    className="block text-sm font-semibold text-[#172033]"
                  >
                    Hours per week
                  </label>
                  <input
                    id="wage-hours-input"
                    type="number"
                    inputMode="decimal"
                    min={0.5}
                    max={168}
                    step="0.5"
                    value={state.hoursPerWeek}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, hoursPerWeek: e.target.value }))
                    }
                    aria-invalid={Boolean(hoursError)}
                    aria-describedby={hoursError ? 'wage-hours-error' : undefined}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                  />
                  {hoursError && (
                    <p id="wage-hours-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                      {hoursError}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="wage-days-input"
                    className="block text-sm font-semibold text-[#172033]"
                  >
                    Days per week
                  </label>
                  <input
                    id="wage-days-input"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    max={7}
                    step="0.5"
                    value={state.daysPerWeek}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, daysPerWeek: e.target.value }))
                    }
                    aria-invalid={Boolean(daysError)}
                    aria-describedby={daysError ? 'wage-days-error' : undefined}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                  />
                  {daysError && (
                    <p id="wage-days-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                      {daysError}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div id="panel-salary-to-hourly" role="tabpanel" aria-labelledby="tab-salary-to-hourly" className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-7">
                  <label
                    htmlFor="salary-input"
                    className="block text-sm font-semibold text-[#172033]"
                  >
                    Pay amount (£)
                  </label>
                  <div className="mt-1.5 flex rounded-lg border border-[#CBD5E1] bg-white focus-within:border-[#005EB8] focus-within:ring-2 focus-within:ring-[#005EB8]/20">
                    <span
                      aria-hidden="true"
                      className="flex items-center border-r border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm font-semibold text-[#475569]"
                    >
                      £
                    </span>
                    <input
                      id="salary-input"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={state.salary}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, salary: e.target.value }))
                      }
                      aria-invalid={Boolean(salaryError)}
                      aria-describedby={salaryError ? 'salary-input-error' : undefined}
                      className="min-h-[44px] w-full rounded-r-lg px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:outline-none"
                    />
                  </div>
                  {salaryError && (
                    <p id="salary-input-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                      {salaryError}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-5">
                  <label
                    htmlFor="salary-period-select"
                    className="block text-sm font-semibold text-[#172033]"
                  >
                    Period
                  </label>
                  <select
                    id="salary-period-select"
                    value={state.salaryPeriod}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        salaryPeriod: e.target.value as SalaryInputPeriod,
                      }))
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#172033] focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                  >
                    <option value="annual">Yearly</option>
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="salary-hours-input"
                    className="block text-sm font-semibold text-[#172033]"
                  >
                    Hours per week
                  </label>
                  <input
                    id="salary-hours-input"
                    type="number"
                    inputMode="decimal"
                    min={0.5}
                    max={168}
                    step="0.5"
                    value={state.hoursPerWeek}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, hoursPerWeek: e.target.value }))
                    }
                    aria-invalid={Boolean(hoursError)}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                  />
                  {hoursError && (
                    <p role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                      {hoursError}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="salary-days-input"
                    className="block text-sm font-semibold text-[#172033]"
                  >
                    Days per week
                  </label>
                  <input
                    id="salary-days-input"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    max={7}
                    step="0.5"
                    value={state.daysPerWeek}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, daysPerWeek: e.target.value }))
                    }
                    aria-invalid={Boolean(daysError)}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                  />
                  {daysError && (
                    <p role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                      {daysError}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="weeks-basis-select"
                  className="block text-sm font-semibold text-[#172033]"
                >
                  Annual weeks basis
                </label>
                <select
                  id="weeks-basis-select"
                  value={state.weeksBasis}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      weeksBasis: e.target.value as WeeksBasis,
                    }))
                  }
                  aria-describedby="weeks-basis-help"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#172033] focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                >
                  {WEEKS_BASIS_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p id="weeks-basis-help" className="mt-1 text-xs text-[#475569]">
                  {selectedBasisMeta.helperText}
                </p>
              </div>
            </div>
          )}

          {/* Age Band for Minimum Wage Compliance Check */}
          <div className="border-t border-[#E2E8F0] pt-4">
            <label
              htmlFor="age-band-select"
              className="block text-sm font-semibold text-[#172033]"
            >
              Age band (minimum wage check)
            </label>
            <select
              id="age-band-select"
              value={state.ageBand}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  ageBand: e.target.value as AgeBand,
                }))
              }
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#172033] focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
            >
              {AGE_BAND_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label} ({opt.rateLabel})
                </option>
              ))}
            </select>
          </div>

          {/* Optional Advanced Pay Rules for Hourly-to-Earnings Mode */}
          {state.mode === 'hourly-to-earnings' && (
            <div className="border-t border-[#E2E8F0] pt-3">
              <button
                type="button"
                aria-expanded={showAdvancedHourly}
                onClick={() => setShowAdvancedHourly((v) => !v)}
                className="flex min-h-[40px] w-full items-center justify-between text-left text-sm font-semibold text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
              >
                <span>Overtime, unpaid breaks, weeks &amp; holiday pay</span>
                {showAdvancedHourly ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {showAdvancedHourly && (
                <div className="mt-3 space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="weeks-per-year-input"
                        className="block text-xs font-semibold text-[#172033]"
                      >
                        Weeks per year
                      </label>
                      <input
                        id="weeks-per-year-input"
                        type="number"
                        min={1}
                        max={52.14}
                        step="0.01"
                        value={state.weeksPerYear}
                        onChange={(e) =>
                          setState((prev) => ({ ...prev, weeksPerYear: e.target.value }))
                        }
                        className="mt-1 min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="unpaid-weeks-input"
                        className="block text-xs font-semibold text-[#172033]"
                      >
                        Unpaid weeks off/yr
                      </label>
                      <input
                        id="unpaid-weeks-input"
                        type="number"
                        min={0}
                        max={52}
                        step="0.5"
                        value={state.unpaidWeeks}
                        onChange={(e) =>
                          setState((prev) => ({ ...prev, unpaidWeeks: e.target.value }))
                        }
                        className="mt-1 min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="unpaid-breaks-input"
                      className="block text-xs font-semibold text-[#172033]"
                    >
                      Unpaid break per working day (minutes)
                    </label>
                    <input
                      id="unpaid-breaks-input"
                      type="number"
                      min={0}
                      max={240}
                      step="5"
                      value={state.unpaidBreakMinutesPerDay}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          unpaidBreakMinutesPerDay: e.target.value,
                        }))
                      }
                      aria-invalid={Boolean(breakError)}
                      className="mt-1 min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                    />
                    {breakError && (
                      <p role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                        {breakError}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="overtime-hours-input"
                        className="block text-xs font-semibold text-[#172033]"
                      >
                        Overtime hours / week
                      </label>
                      <input
                        id="overtime-hours-input"
                        type="number"
                        min={0}
                        max={80}
                        step="0.5"
                        value={state.overtimeHoursPerWeek}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            overtimeHoursPerWeek: e.target.value,
                          }))
                        }
                        className="mt-1 min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="overtime-mult-input"
                        className="block text-xs font-semibold text-[#172033]"
                      >
                        Overtime multiplier
                      </label>
                      <input
                        id="overtime-mult-input"
                        type="number"
                        min={1}
                        max={4}
                        step="0.05"
                        value={state.overtimeMultiplier}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            overtimeMultiplier: e.target.value,
                          }))
                        }
                        className="mt-1 min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                      <div className="mt-1.5 flex gap-1">
                        {OVERTIME_MULTIPLIER_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setState((prev) => ({ ...prev, overtimeMultiplier: preset }))
                            }
                            className={`rounded border px-2 py-0.5 text-xs font-medium transition-colors ${
                              state.overtimeMultiplier === preset
                                ? 'border-[#007958] bg-[#ECFDF5] text-[#006B4E]'
                                : 'border-[#CBD5E1] bg-white text-[#475569] hover:text-[#172033]'
                            }`}
                          >
                            {preset}×
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="holiday-pay-mode-select"
                      className="block text-xs font-semibold text-[#172033]"
                    >
                      Statutory holiday pay treatment
                    </label>
                    <select
                      id="holiday-pay-mode-select"
                      value={state.holidayPayMode}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          holidayPayMode: e.target.value as HolidayPayMode,
                        }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#172033] focus:border-[#005EB8] focus:outline-none"
                    >
                      <option value="included">
                        Paid annual leave included in 52 weeks
                      </option>
                      <option value="accrual-12-07">
                        Add +12.07% rolled-up holiday pay (irregular / zero-hours)
                      </option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Output Panel */}
      <div className="lg:col-span-7">
        <WageResults
          mode={state.mode}
          hourlyResult={hourlyResult}
          salaryResult={salaryResult}
          onReset={handleReset}
        />
      </div>
    </div>
  );
}
