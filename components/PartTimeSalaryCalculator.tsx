'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  fteFromPartTime,
  partTimeFromHourly,
  proRataSalary,
  type PartTimeBasis,
  type PartYearPaySchedule,
  type SalaryInputPeriod,
} from '@/lib/wage/calc';
import {
  AGE_BAND_OPTIONS,
  DEFAULT_FT_DAYS,
  DEFAULT_FT_HOURS,
  WEEKS_PER_YEAR,
  type AgeBand,
} from '@/lib/wage/config';
import { formatCurrency } from '@/lib/wage/format';
import {
  PartTimeResults,
  type PartTimeCalculatorTab,
} from './PartTimeResults';

interface PartTimeCalculatorState {
  tab: PartTimeCalculatorTab;
  fullTimeSalary: string;
  salaryPeriod: SalaryInputPeriod;
  basis: PartTimeBasis;
  fullTimeHours: string;
  partTimeHours: string;
  fullTimeDays: string;
  partTimeDays: string;
  weeksWorked: string;
  partYearSchedule: PartYearPaySchedule;
  partTimeSalary: string;
  hourlyRate: string;
  ageBand: AgeBand;
}

const DEFAULT_STATE: PartTimeCalculatorState = {
  tab: 'fte-to-pt',
  fullTimeSalary: '30000',
  salaryPeriod: 'annual',
  basis: 'hours',
  fullTimeHours: String(DEFAULT_FT_HOURS),
  partTimeHours: '22.5',
  fullTimeDays: String(DEFAULT_FT_DAYS),
  partTimeDays: '3',
  weeksWorked: String(WEEKS_PER_YEAR),
  partYearSchedule: 'spread',
  partTimeSalary: '18000',
  hourlyRate: '15',
  ageBand: '21plus',
};

const VALID_TABS: PartTimeCalculatorTab[] = ['fte-to-pt', 'pt-to-fte', 'hourly-to-pt'];
const VALID_PERIODS: SalaryInputPeriod[] = ['annual', 'monthly', 'weekly'];
const VALID_AGE_BANDS: AgeBand[] = ['21plus', '18to20', 'under18', 'apprentice'];
const FT_HOURS_PRESETS = ['35', '37.5', '40'] as const;

function parseSafeNumber(raw: string, fallback: number): number {
  if (raw.trim() === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

export function PartTimeSalaryCalculator() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [state, setState] = useState<PartTimeCalculatorState>(() => {
    const pTab = searchParams.get('tab') as PartTimeCalculatorTab | null;
    const pPeriod = searchParams.get('period') as SalaryInputPeriod | null;
    const pBasis = searchParams.get('basis');
    const pSchedule = searchParams.get('schedule');
    const pAge = searchParams.get('age') as AgeBand | null;

    return {
      tab: pTab && VALID_TABS.includes(pTab) ? pTab : DEFAULT_STATE.tab,
      fullTimeSalary: searchParams.get('fte') ?? DEFAULT_STATE.fullTimeSalary,
      salaryPeriod:
        pPeriod && VALID_PERIODS.includes(pPeriod)
          ? pPeriod
          : DEFAULT_STATE.salaryPeriod,
      basis:
        pBasis === 'days' || pBasis === 'hours' ? pBasis : DEFAULT_STATE.basis,
      fullTimeHours: searchParams.get('ftHours') ?? DEFAULT_STATE.fullTimeHours,
      partTimeHours: searchParams.get('ptHours') ?? DEFAULT_STATE.partTimeHours,
      fullTimeDays: searchParams.get('ftDays') ?? DEFAULT_STATE.fullTimeDays,
      partTimeDays: searchParams.get('ptDays') ?? DEFAULT_STATE.partTimeDays,
      weeksWorked: searchParams.get('weeks') ?? DEFAULT_STATE.weeksWorked,
      partYearSchedule:
        pSchedule === 'worked-only' || pSchedule === 'spread'
          ? pSchedule
          : DEFAULT_STATE.partYearSchedule,
      partTimeSalary: searchParams.get('ptSalary') ?? DEFAULT_STATE.partTimeSalary,
      hourlyRate: searchParams.get('rate') ?? DEFAULT_STATE.hourlyRate,
      ageBand:
        pAge && VALID_AGE_BANDS.includes(pAge) ? pAge : DEFAULT_STATE.ageBand,
    };
  });

  const [showPartYear, setShowPartYear] = useState<boolean>(
    () => state.weeksWorked !== DEFAULT_STATE.weeksWorked,
  );

  // Sync non-default inputs to URL query string cleanly without scrolling
  useEffect(() => {
    const params = new URLSearchParams();
    if (state.tab !== DEFAULT_STATE.tab) params.set('tab', state.tab);
    if (state.fullTimeSalary !== DEFAULT_STATE.fullTimeSalary) {
      params.set('fte', state.fullTimeSalary);
    }
    if (state.salaryPeriod !== DEFAULT_STATE.salaryPeriod) {
      params.set('period', state.salaryPeriod);
    }
    if (state.basis !== DEFAULT_STATE.basis) params.set('basis', state.basis);
    if (state.fullTimeHours !== DEFAULT_STATE.fullTimeHours) {
      params.set('ftHours', state.fullTimeHours);
    }
    if (state.partTimeHours !== DEFAULT_STATE.partTimeHours) {
      params.set('ptHours', state.partTimeHours);
    }
    if (state.fullTimeDays !== DEFAULT_STATE.fullTimeDays) {
      params.set('ftDays', state.fullTimeDays);
    }
    if (state.partTimeDays !== DEFAULT_STATE.partTimeDays) {
      params.set('ptDays', state.partTimeDays);
    }
    if (state.weeksWorked !== DEFAULT_STATE.weeksWorked) {
      params.set('weeks', state.weeksWorked);
    }
    if (state.partYearSchedule !== DEFAULT_STATE.partYearSchedule) {
      params.set('schedule', state.partYearSchedule);
    }
    if (state.partTimeSalary !== DEFAULT_STATE.partTimeSalary) {
      params.set('ptSalary', state.partTimeSalary);
    }
    if (state.hourlyRate !== DEFAULT_STATE.hourlyRate) {
      params.set('rate', state.hourlyRate);
    }
    if (state.ageBand !== DEFAULT_STATE.ageBand) {
      params.set('age', state.ageBand);
    }

    const query = params.toString();
    const target = query ? `${pathname}?${query}` : pathname;
    router.replace(target, { scroll: false });
  }, [pathname, router, state]);

  const fullTimeSalaryError = useMemo(() => {
    if (state.tab !== 'fte-to-pt') return null;
    if (state.fullTimeSalary.trim() === '') return 'Enter a full-time salary amount.';
    const val = Number(state.fullTimeSalary);
    if (!Number.isFinite(val) || val <= 0) return 'Salary must be greater than £0.';
    if (val > 50_000_000) return 'Enter a salary below £50,000,000.';
    return null;
  }, [state.tab, state.fullTimeSalary]);

  const partTimeSalaryError = useMemo(() => {
    if (state.tab !== 'pt-to-fte') return null;
    if (state.partTimeSalary.trim() === '') return 'Enter your part-time salary amount.';
    const val = Number(state.partTimeSalary);
    if (!Number.isFinite(val) || val <= 0) return 'Salary must be greater than £0.';
    if (val > 50_000_000) return 'Enter a salary below £50,000,000.';
    return null;
  }, [state.tab, state.partTimeSalary]);

  const hourlyRateError = useMemo(() => {
    if (state.tab !== 'hourly-to-pt') return null;
    if (state.hourlyRate.trim() === '') return 'Enter your hourly pay rate.';
    const val = Number(state.hourlyRate);
    if (!Number.isFinite(val) || val <= 0) return 'Hourly rate must be greater than £0.';
    if (val > 10_000) return 'Enter an hourly rate below £10,000.';
    return null;
  }, [state.tab, state.hourlyRate]);

  const ftHoursError = useMemo(() => {
    if (state.tab === 'hourly-to-pt' || state.basis !== 'hours') return null;
    if (state.fullTimeHours.trim() === '') return 'Enter full-time weekly hours.';
    const val = Number(state.fullTimeHours);
    if (!Number.isFinite(val) || val <= 0 || val > 168) {
      return 'Full-time hours must be between 0.5 and 168 per week.';
    }
    return null;
  }, [state.tab, state.basis, state.fullTimeHours]);

  const ptHoursError = useMemo(() => {
    if (state.tab !== 'hourly-to-pt' && state.basis !== 'hours') return null;
    if (state.partTimeHours.trim() === '') return 'Enter part-time weekly hours.';
    const val = Number(state.partTimeHours);
    if (!Number.isFinite(val) || val <= 0 || val > 168) {
      return 'Hours per week must be between 0.5 and 168.';
    }
    return null;
  }, [state.tab, state.basis, state.partTimeHours]);

  const ftDaysError = useMemo(() => {
    if (state.tab === 'hourly-to-pt' || state.basis !== 'days') return null;
    if (state.fullTimeDays.trim() === '') return 'Enter full-time days per week.';
    const val = Number(state.fullTimeDays);
    if (!Number.isFinite(val) || val <= 0 || val > 7) {
      return 'Full-time days must be between 0.5 and 7.';
    }
    return null;
  }, [state.tab, state.basis, state.fullTimeDays]);

  const ptDaysError = useMemo(() => {
    if (state.tab === 'hourly-to-pt' || state.basis !== 'days') return null;
    if (state.partTimeDays.trim() === '') return 'Enter part-time days per week.';
    const val = Number(state.partTimeDays);
    if (!Number.isFinite(val) || val <= 0 || val > 7) {
      return 'Part-time days must be between 0.5 and 7.';
    }
    return null;
  }, [state.tab, state.basis, state.partTimeDays]);

  const weeksError = useMemo(() => {
    if (state.tab === 'pt-to-fte') return null;
    if (state.weeksWorked.trim() === '') return 'Enter weeks worked per year.';
    const val = Number(state.weeksWorked);
    if (!Number.isFinite(val) || val <= 0 || val > 52) {
      return 'Weeks per year must be between 1 and 52.';
    }
    return null;
  }, [state.tab, state.weeksWorked]);

  const proRataResult = useMemo(
    () =>
      proRataSalary({
        fullTimeSalary: fullTimeSalaryError ? 0 : parseSafeNumber(state.fullTimeSalary, 0),
        salaryPeriod: state.salaryPeriod,
        basis: state.basis,
        fullTimeHours: ftHoursError
          ? DEFAULT_FT_HOURS
          : parseSafeNumber(state.fullTimeHours, DEFAULT_FT_HOURS),
        partTimeHours: ptHoursError ? 0 : parseSafeNumber(state.partTimeHours, 0),
        fullTimeDays: ftDaysError
          ? DEFAULT_FT_DAYS
          : parseSafeNumber(state.fullTimeDays, DEFAULT_FT_DAYS),
        partTimeDays: ptDaysError ? 0 : parseSafeNumber(state.partTimeDays, 0),
        weeksWorked: weeksError
          ? WEEKS_PER_YEAR
          : parseSafeNumber(state.weeksWorked, WEEKS_PER_YEAR),
        partYearSchedule: state.partYearSchedule,
        ageBand: state.ageBand,
      }),
    [
      state,
      fullTimeSalaryError,
      ftHoursError,
      ptHoursError,
      ftDaysError,
      ptDaysError,
      weeksError,
    ],
  );

  const fteResult = useMemo(
    () =>
      fteFromPartTime({
        partTimeSalary: partTimeSalaryError ? 0 : parseSafeNumber(state.partTimeSalary, 0),
        salaryPeriod: state.salaryPeriod,
        basis: state.basis,
        fullTimeHours: ftHoursError
          ? DEFAULT_FT_HOURS
          : parseSafeNumber(state.fullTimeHours, DEFAULT_FT_HOURS),
        partTimeHours: ptHoursError ? 0 : parseSafeNumber(state.partTimeHours, 0),
        fullTimeDays: ftDaysError
          ? DEFAULT_FT_DAYS
          : parseSafeNumber(state.fullTimeDays, DEFAULT_FT_DAYS),
        partTimeDays: ptDaysError ? 0 : parseSafeNumber(state.partTimeDays, 0),
        ageBand: state.ageBand,
      }),
    [
      state,
      partTimeSalaryError,
      ftHoursError,
      ptHoursError,
      ftDaysError,
      ptDaysError,
    ],
  );

  const hourlyResult = useMemo(
    () =>
      partTimeFromHourly({
        hourlyRate: hourlyRateError ? 0 : parseSafeNumber(state.hourlyRate, 0),
        hoursPerWeek: ptHoursError ? 0 : parseSafeNumber(state.partTimeHours, 0),
        weeksPerYear: weeksError
          ? WEEKS_PER_YEAR
          : parseSafeNumber(state.weeksWorked, WEEKS_PER_YEAR),
        ageBand: state.ageBand,
      }),
    [state, hourlyRateError, ptHoursError, weeksError],
  );

  const handleReset = useCallback(() => {
    setState(DEFAULT_STATE);
    setShowPartYear(false);
  }, []);

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* Input Panel */}
      <section
        aria-label="Part time salary calculator inputs"
        className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-5 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-5"
      >
        {/* 3-Tab Mode Switcher */}
        <div
          role="tablist"
          aria-label="Calculation mode"
          className="grid grid-cols-1 gap-1 rounded-lg bg-[#F4F7FA] p-1 sm:grid-cols-3"
        >
          <button
            type="button"
            role="tab"
            id="tab-fte-to-pt"
            aria-selected={state.tab === 'fte-to-pt'}
            aria-controls="panel-part-time-calc"
            onClick={() => setState((prev) => ({ ...prev, tab: 'fte-to-pt' }))}
            className={`min-h-[42px] rounded-md px-2 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
              state.tab === 'fte-to-pt'
                ? 'bg-[#007958] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#172033]'
            }`}
          >
            Full-time to part-time
          </button>
          <button
            type="button"
            role="tab"
            id="tab-pt-to-fte"
            aria-selected={state.tab === 'pt-to-fte'}
            aria-controls="panel-part-time-calc"
            onClick={() => setState((prev) => ({ ...prev, tab: 'pt-to-fte' }))}
            className={`min-h-[42px] rounded-md px-2 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
              state.tab === 'pt-to-fte'
                ? 'bg-[#007958] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#172033]'
            }`}
          >
            Part-time to FTE
          </button>
          <button
            type="button"
            role="tab"
            id="tab-hourly-to-pt"
            aria-selected={state.tab === 'hourly-to-pt'}
            aria-controls="panel-part-time-calc"
            onClick={() => setState((prev) => ({ ...prev, tab: 'hourly-to-pt' }))}
            className={`min-h-[42px] rounded-md px-2 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
              state.tab === 'hourly-to-pt'
                ? 'bg-[#007958] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#172033]'
            }`}
          >
            Hourly to part-time
          </button>
        </div>

        <div
          id="panel-part-time-calc"
          role="tabpanel"
          aria-labelledby={`tab-${state.tab}`}
          className="mt-5 space-y-4"
        >
          {/* Tab 1 & 2 Salary + Period */}
          {state.tab !== 'hourly-to-pt' ? (
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <label
                  htmlFor="pt-salary-input"
                  className="block text-sm font-semibold text-[#172033]"
                >
                  {state.tab === 'fte-to-pt'
                    ? 'Full-time salary (£)'
                    : 'Your part-time salary (£)'}
                </label>
                <div className="mt-1.5 flex rounded-lg border border-[#CBD5E1] bg-white focus-within:border-[#005EB8] focus-within:ring-2 focus-within:ring-[#005EB8]/20">
                  <span
                    aria-hidden="true"
                    className="flex items-center border-r border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm font-semibold text-[#475569]"
                  >
                    £
                  </span>
                  <input
                    id="pt-salary-input"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    value={
                      state.tab === 'fte-to-pt'
                        ? state.fullTimeSalary
                        : state.partTimeSalary
                    }
                    onChange={(e) =>
                      setState((prev) =>
                        prev.tab === 'fte-to-pt'
                          ? { ...prev, fullTimeSalary: e.target.value }
                          : { ...prev, partTimeSalary: e.target.value },
                      )
                    }
                    aria-invalid={Boolean(
                      state.tab === 'fte-to-pt'
                        ? fullTimeSalaryError
                        : partTimeSalaryError,
                    )}
                    aria-describedby={
                      (state.tab === 'fte-to-pt'
                        ? fullTimeSalaryError
                        : partTimeSalaryError)
                        ? 'pt-salary-error'
                        : undefined
                    }
                    className="min-h-[44px] w-full rounded-r-lg px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:outline-none"
                  />
                </div>
                {(state.tab === 'fte-to-pt'
                  ? fullTimeSalaryError
                  : partTimeSalaryError) && (
                  <p
                    id="pt-salary-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-[#DC2626]"
                  >
                    {state.tab === 'fte-to-pt'
                      ? fullTimeSalaryError
                      : partTimeSalaryError}
                  </p>
                )}
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor="pt-salary-period"
                  className="block text-sm font-semibold text-[#172033]"
                >
                  Period
                </label>
                <select
                  id="pt-salary-period"
                  value={state.salaryPeriod}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      salaryPeriod: e.target.value as SalaryInputPeriod,
                    }))
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#172033] focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                >
                  <option value="annual">Annual</option>
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
            </div>
          ) : (
            /* Tab 3: Hourly Rate */
            <div>
              <label
                htmlFor="pt-hourly-rate-input"
                className="block text-sm font-semibold text-[#172033]"
              >
                Hourly rate (£)
              </label>
              <div className="mt-1.5 flex rounded-lg border border-[#CBD5E1] bg-white focus-within:border-[#005EB8] focus-within:ring-2 focus-within:ring-[#005EB8]/20">
                <span
                  aria-hidden="true"
                  className="flex items-center border-r border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm font-semibold text-[#475569]"
                >
                  £
                </span>
                <input
                  id="pt-hourly-rate-input"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  value={state.hourlyRate}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, hourlyRate: e.target.value }))
                  }
                  aria-invalid={Boolean(hourlyRateError)}
                  aria-describedby={hourlyRateError ? 'pt-hourly-error' : undefined}
                  className="min-h-[44px] w-full rounded-r-lg px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:outline-none"
                />
              </div>
              {hourlyRateError && (
                <p
                  id="pt-hourly-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-[#DC2626]"
                >
                  {hourlyRateError}
                </p>
              )}
            </div>
          )}

          {/* Basis Selector for Tabs 1 & 2 */}
          {state.tab !== 'hourly-to-pt' && (
            <div>
              <span className="block text-sm font-semibold text-[#172033]">
                Pro rata basis
              </span>
              <div
                role="group"
                aria-label="Work out by hours or days"
                className="mt-1.5 grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  aria-pressed={state.basis === 'hours'}
                  onClick={() => setState((prev) => ({ ...prev, basis: 'hours' }))}
                  className={`min-h-[42px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] sm:text-sm ${
                    state.basis === 'hours'
                      ? 'border-[#007958] bg-[#ECFDF5] text-[#006B4E]'
                      : 'border-[#CBD5E1] bg-white text-[#475569] hover:text-[#172033]'
                  }`}
                >
                  Work out by hours
                </button>
                <button
                  type="button"
                  aria-pressed={state.basis === 'days'}
                  onClick={() => setState((prev) => ({ ...prev, basis: 'days' }))}
                  className={`min-h-[42px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] sm:text-sm ${
                    state.basis === 'days'
                      ? 'border-[#007958] bg-[#ECFDF5] text-[#006B4E]'
                      : 'border-[#CBD5E1] bg-white text-[#475569] hover:text-[#172033]'
                  }`}
                >
                  Work out by days
                </button>
              </div>
            </div>
          )}

          {/* Hours or Days Inputs */}
          {state.tab === 'hourly-to-pt' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pt-worked-hours-input"
                  className="block text-sm font-semibold text-[#172033]"
                >
                  Part-time hours / week
                </label>
                <input
                  id="pt-worked-hours-input"
                  type="number"
                  inputMode="decimal"
                  min={0.5}
                  max={168}
                  step="0.5"
                  value={state.partTimeHours}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, partTimeHours: e.target.value }))
                  }
                  aria-invalid={Boolean(ptHoursError)}
                  aria-describedby={ptHoursError ? 'pt-hours-error' : undefined}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                />
                {ptHoursError && (
                  <p
                    id="pt-hours-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-[#DC2626]"
                  >
                    {ptHoursError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pt-hourly-weeks-input"
                  className="block text-sm font-semibold text-[#172033]"
                >
                  Weeks per year
                </label>
                <input
                  id="pt-hourly-weeks-input"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  max={52}
                  step="1"
                  value={state.weeksWorked}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, weeksWorked: e.target.value }))
                  }
                  aria-invalid={Boolean(weeksError)}
                  aria-describedby={weeksError ? 'pt-weeks-error' : undefined}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                />
                {weeksError && (
                  <p
                    id="pt-weeks-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-[#DC2626]"
                  >
                    {weeksError}
                  </p>
                )}
              </div>
            </div>
          ) : state.basis === 'hours' ? (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="pt-worked-hours-input"
                    className="block text-sm font-semibold text-[#172033]"
                  >
                    Part-time hours / week
                  </label>
                  <input
                    id="pt-worked-hours-input"
                    type="number"
                    inputMode="decimal"
                    min={0.5}
                    max={168}
                    step="0.5"
                    value={state.partTimeHours}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, partTimeHours: e.target.value }))
                    }
                    aria-invalid={Boolean(ptHoursError)}
                    aria-describedby={ptHoursError ? 'pt-hours-error' : undefined}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                  />
                  {ptHoursError && (
                    <p
                      id="pt-hours-error"
                      role="alert"
                      className="mt-1 text-xs font-medium text-[#DC2626]"
                    >
                      {ptHoursError}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="ft-hours-input"
                    className="block text-sm font-semibold text-[#172033]"
                  >
                    Full-time hours / week
                  </label>
                  <input
                    id="ft-hours-input"
                    type="number"
                    inputMode="decimal"
                    min={0.5}
                    max={168}
                    step="0.5"
                    value={state.fullTimeHours}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, fullTimeHours: e.target.value }))
                    }
                    aria-invalid={Boolean(ftHoursError)}
                    aria-describedby={ftHoursError ? 'ft-hours-error' : undefined}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                  />
                  {ftHoursError && (
                    <p
                      id="ft-hours-error"
                      role="alert"
                      className="mt-1 text-xs font-medium text-[#DC2626]"
                    >
                      {ftHoursError}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#475569]">
                  Full-time presets:
                </span>
                {FT_HOURS_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setState((prev) => ({ ...prev, fullTimeHours: preset }))
                    }
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
                      state.fullTimeHours === preset
                        ? 'border-[#007958] bg-[#ECFDF5] text-[#006B4E]'
                        : 'border-[#CBD5E1] bg-white text-[#475569] hover:text-[#172033]'
                    }`}
                  >
                    {preset} hrs
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pt-days-input"
                  className="block text-sm font-semibold text-[#172033]"
                >
                  Part-time days / week
                </label>
                <input
                  id="pt-days-input"
                  type="number"
                  inputMode="decimal"
                  min={0.5}
                  max={7}
                  step="0.5"
                  value={state.partTimeDays}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, partTimeDays: e.target.value }))
                  }
                  aria-invalid={Boolean(ptDaysError)}
                  aria-describedby={ptDaysError ? 'pt-days-error' : undefined}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                />
                {ptDaysError && (
                  <p
                    id="pt-days-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-[#DC2626]"
                  >
                    {ptDaysError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="ft-days-input"
                  className="block text-sm font-semibold text-[#172033]"
                >
                  Full-time days / week
                </label>
                <input
                  id="ft-days-input"
                  type="number"
                  inputMode="decimal"
                  min={0.5}
                  max={7}
                  step="0.5"
                  value={state.fullTimeDays}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, fullTimeDays: e.target.value }))
                  }
                  aria-invalid={Boolean(ftDaysError)}
                  aria-describedby={ftDaysError ? 'ft-days-error' : undefined}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                />
                {ftDaysError && (
                  <p
                    id="ft-days-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-[#DC2626]"
                  >
                    {ftDaysError}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Age Band for Minimum Wage Compliance Check */}
          <div className="border-t border-[#E2E8F0] pt-4">
            <label
              htmlFor="pt-age-band-select"
              className="block text-sm font-semibold text-[#172033]"
            >
              Age band (minimum wage check)
            </label>
            <select
              id="pt-age-band-select"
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

          {/* Optional Term-Time / Part-Year Options for Tab 1 */}
          {state.tab === 'fte-to-pt' && (
            <div className="border-t border-[#E2E8F0] pt-3">
              <button
                type="button"
                aria-expanded={showPartYear}
                onClick={() => setShowPartYear((v) => !v)}
                className="flex min-h-[40px] w-full items-center justify-between text-left text-sm font-semibold text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
              >
                <span>Term-time &amp; part-year weeks worked</span>
                {showPartYear ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {showPartYear && (
                <div className="mt-3 space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <div>
                    <label
                      htmlFor="pt-weeks-worked-input"
                      className="block text-xs font-semibold text-[#172033]"
                    >
                      Weeks worked per year (max 52)
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                      <input
                        id="pt-weeks-worked-input"
                        type="number"
                        min={1}
                        max={52}
                        step="1"
                        value={state.weeksWorked}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            weeksWorked: e.target.value,
                          }))
                        }
                        aria-invalid={Boolean(weeksError)}
                        className="min-h-[40px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({ ...prev, weeksWorked: '39' }))
                        }
                        className="min-h-[40px] shrink-0 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#475569] hover:text-[#172033]"
                      >
                        39 wks
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({ ...prev, weeksWorked: '52' }))
                        }
                        className="min-h-[40px] shrink-0 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#475569] hover:text-[#172033]"
                      >
                        52 wks
                      </button>
                    </div>
                    {weeksError && (
                      <p role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                        {weeksError}
                      </p>
                    )}
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-[#172033]">
                      Part-year payment schedule
                    </span>
                    <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      <button
                        type="button"
                        aria-pressed={state.partYearSchedule === 'spread'}
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            partYearSchedule: 'spread',
                          }))
                        }
                        className={`min-h-[38px] rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          state.partYearSchedule === 'spread'
                            ? 'border-[#007958] bg-[#ECFDF5] text-[#006B4E]'
                            : 'border-[#CBD5E1] bg-white text-[#475569]'
                        }`}
                      >
                        Spread across 12 months
                      </button>
                      <button
                        type="button"
                        aria-pressed={state.partYearSchedule === 'worked-only'}
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            partYearSchedule: 'worked-only',
                          }))
                        }
                        className={`min-h-[38px] rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          state.partYearSchedule === 'worked-only'
                            ? 'border-[#007958] bg-[#ECFDF5] text-[#006B4E]'
                            : 'border-[#CBD5E1] bg-white text-[#475569]'
                        }`}
                      >
                        Paid only for weeks worked
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                      Your total annual pay ({formatCurrency(proRataResult.annualSalary)}) is the same either way — spreading pays 12 equal monthly instalments of{' '}
                      {formatCurrency(proRataResult.monthlyPay)}, while paying only for weeks worked concentrates pay across {proRataResult.weeksWorked} weeks.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Output Panel */}
      <div className="lg:col-span-7">
        <PartTimeResults
          tab={state.tab}
          proRataResult={proRataResult}
          fteResult={fteResult}
          hourlyResult={hourlyResult}
          onReset={handleReset}
        />
      </div>
    </div>
  );
}
