'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { getTaxCodeValidationError } from '@/lib/tax/calc';
import {
  DEFAULT_TAX_YEAR,
  type PensionSchemeType,
  type StudentLoanPlan,
  type TaxRegion,
} from '@/lib/tax/config';
import {
  calcWageNetBreakdown,
  hourlyToEarnings,
  salaryToHourly,
  type EmploymentStatus,
  type HolidayPayMode,
  type SalaryInputPeriod,
} from '@/lib/wage/calc';
import {
  AGE_BAND_OPTIONS,
  DEFAULT_DAYS_PER_WEEK,
  DEFAULT_HOURS,
  MINIMUM_WAGE,
  WEEKS_365,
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
  employmentStatus: EmploymentStatus;
  region: TaxRegion;
  taxCode: string;
  pensionType: PensionSchemeType;
  pensionPercent: string;
  studentLoanPlan: StudentLoanPlan;
  postgradLoan: boolean;
  bonus: string;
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
  employmentStatus: 'employed',
  region: 'rUK',
  taxCode: '1257L',
  pensionType: 'none',
  pensionPercent: '5',
  studentLoanPlan: 'none',
  postgradLoan: false,
  bonus: '0',
};

const VALID_AGE_BANDS: AgeBand[] = ['21plus', '18to20', 'under18', 'apprentice'];
const VALID_WEEKS_BASIS: WeeksBasis[] = ['52', '52.14', 'exclude-holiday'];
const VALID_SALARY_PERIODS: SalaryInputPeriod[] = ['annual', 'monthly', 'weekly'];
const VALID_PENSION_TYPES: PensionSchemeType[] = [
  'none',
  'salary-sacrifice',
  'net-pay',
  'relief-at-source',
];
const VALID_LOANS: StudentLoanPlan[] = ['none', 'plan1', 'plan2', 'plan4', 'plan5'];
const OVERTIME_MULTIPLIER_PRESETS = ['1.25', '1.5', '2'] as const;

interface WagePreset {
  id: string;
  label: string;
  mode: WageCalculatorMode;
  hourlyRate?: string;
  salary?: string;
}

const QUICK_PRESETS: readonly WagePreset[] = [
  {
    id: 'nlw',
    label: `£${MINIMUM_WAGE.current.nlw21Plus.toFixed(2)} NLW`,
    mode: 'hourly-to-earnings',
    hourlyRate: String(MINIMUM_WAGE.current.nlw21Plus),
  },
  {
    id: '15hr',
    label: '£15/hr',
    mode: 'hourly-to-earnings',
    hourlyRate: '15',
  },
  {
    id: '20hr',
    label: '£20/hr',
    mode: 'hourly-to-earnings',
    hourlyRate: '20',
  },
  {
    id: '30k',
    label: '£30k Salary',
    mode: 'salary-to-hourly',
    salary: '30000',
  },
];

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
    const pStatus = searchParams.get('status');
    const pRegion = searchParams.get('region');
    const pPensionType = searchParams.get('pensionType') as PensionSchemeType | null;
    const pLoan = searchParams.get('loan') as StudentLoanPlan | null;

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
      employmentStatus:
        pStatus === 'self-employed' || pStatus === 'employed'
          ? pStatus
          : DEFAULT_STATE.employmentStatus,
      region:
        pRegion === 'scotland' || pRegion === 'rUK' ? pRegion : DEFAULT_STATE.region,
      taxCode: searchParams.get('taxCode') ?? DEFAULT_STATE.taxCode,
      pensionType:
        pPensionType && VALID_PENSION_TYPES.includes(pPensionType)
          ? pPensionType
          : DEFAULT_STATE.pensionType,
      pensionPercent: searchParams.get('pension') ?? DEFAULT_STATE.pensionPercent,
      studentLoanPlan:
        pLoan && VALID_LOANS.includes(pLoan) ? pLoan : DEFAULT_STATE.studentLoanPlan,
      postgradLoan: searchParams.get('postgrad') === '1',
      bonus: searchParams.get('bonus') ?? DEFAULT_STATE.bonus,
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

  const [showTaxOptions, setShowTaxOptions] = useState<boolean>(
    () =>
      state.taxCode !== DEFAULT_STATE.taxCode ||
      state.pensionType !== DEFAULT_STATE.pensionType ||
      state.studentLoanPlan !== DEFAULT_STATE.studentLoanPlan ||
      state.postgradLoan ||
      state.bonus !== '0',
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
    if (state.employmentStatus !== DEFAULT_STATE.employmentStatus) {
      params.set('status', state.employmentStatus);
    }
    if (state.region !== DEFAULT_STATE.region) params.set('region', state.region);
    if (state.taxCode !== DEFAULT_STATE.taxCode) params.set('taxCode', state.taxCode);
    if (state.pensionType !== DEFAULT_STATE.pensionType) {
      params.set('pensionType', state.pensionType);
      params.set('pension', state.pensionPercent);
    }
    if (state.studentLoanPlan !== DEFAULT_STATE.studentLoanPlan) {
      params.set('loan', state.studentLoanPlan);
    }
    if (state.postgradLoan) params.set('postgrad', '1');
    if (state.bonus !== DEFAULT_STATE.bonus) params.set('bonus', state.bonus);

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
    if (state.hoursPerWeek.trim() === '') return 'Enter weekly working hours (0.5 to 168).';
    const val = Number(state.hoursPerWeek);
    if (!Number.isFinite(val) || val < 0.5 || val > 168) {
      return 'Weekly hours must be between 0.5 and 168.';
    }
    return null;
  }, [state.hoursPerWeek]);

  const daysError = useMemo(() => {
    if (state.daysPerWeek.trim() === '') return 'Enter working days per week (1 to 7).';
    const val = Number(state.daysPerWeek);
    if (!Number.isFinite(val) || val < 1 || val > 7) {
      return 'Working days per week must be between 1 and 7.';
    }
    return null;
  }, [state.daysPerWeek]);

  const weeksError = useMemo(() => {
    if (state.mode !== 'hourly-to-earnings') return null;
    if (state.weeksPerYear.trim() === '') return 'Enter paid weeks per year (1 to 52.14).';
    const val = Number(state.weeksPerYear);
    if (!Number.isFinite(val) || val < 1 || val > 52.15) {
      return 'Weeks per year must be between 1 and 52.14.';
    }
    return null;
  }, [state.mode, state.weeksPerYear]);

  const unpaidWeeksError = useMemo(() => {
    if (state.mode !== 'hourly-to-earnings') return null;
    if (state.unpaidWeeks.trim() === '') return null;
    const unpaid = Number(state.unpaidWeeks);
    if (!Number.isFinite(unpaid) || unpaid < 0 || unpaid > 52) {
      return 'Unpaid weeks off must be between 0 and 52.';
    }
    const weeks = Number(state.weeksPerYear);
    if (Number.isFinite(weeks) && unpaid > weeks) {
      return 'Unpaid weeks off cannot exceed weeks per year.';
    }
    return null;
  }, [state.mode, state.unpaidWeeks, state.weeksPerYear]);

  const breakError = useMemo(() => {
    if (state.mode !== 'hourly-to-earnings') return null;
    if (state.unpaidBreakMinutesPerDay.trim() === '') return null;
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

  const overtimeHoursError = useMemo(() => {
    if (state.mode !== 'hourly-to-earnings') return null;
    if (state.overtimeHoursPerWeek.trim() === '') return null;
    const hrs = Number(state.overtimeHoursPerWeek);
    if (!Number.isFinite(hrs) || hrs < 0 || hrs > 80) {
      return 'Weekly overtime hours must be between 0 and 80.';
    }
    return null;
  }, [state.mode, state.overtimeHoursPerWeek]);

  const overtimeMultError = useMemo(() => {
    if (state.mode !== 'hourly-to-earnings') return null;
    if (state.overtimeMultiplier.trim() === '') return 'Overtime multiplier must be between 1 and 4.';
    const mult = Number(state.overtimeMultiplier);
    if (!Number.isFinite(mult) || mult < 1 || mult > 4) {
      return 'Overtime multiplier must be between 1 and 4.';
    }
    return null;
  }, [state.mode, state.overtimeMultiplier]);

  const bonusError = useMemo(() => {
    if (state.bonus.trim() === '') return null;
    const val = Number(state.bonus);
    if (!Number.isFinite(val) || val < 0) return 'Annual bonus must be £0 or higher.';
    if (val > 50_000_000) return 'Please enter an annual bonus below £50,000,000.';
    return null;
  }, [state.bonus]);

  const pensionError = useMemo(() => {
    if (state.pensionType === 'none') return null;
    if (state.pensionPercent.trim() === '') return 'Enter a pension percentage (0–100%).';
    const val = Number(state.pensionPercent);
    if (!Number.isFinite(val) || val < 0 || val > 100) {
      return 'Pension percentage must be between 0% and 100%.';
    }
    return null;
  }, [state.pensionType, state.pensionPercent]);

  const taxCodeError = useMemo(() => {
    if (state.employmentStatus !== 'employed') return null;
    return getTaxCodeValidationError(state.taxCode, state.region, DEFAULT_TAX_YEAR);
  }, [state.employmentStatus, state.taxCode, state.region]);

  const blockingErrors = useMemo(
    () =>
      [
        hourlyRateError,
        salaryError,
        hoursError,
        daysError,
        weeksError,
        unpaidWeeksError,
        breakError,
        overtimeHoursError,
        overtimeMultError,
        bonusError,
        pensionError,
      ].filter((e): e is string => Boolean(e)),
    [
      hourlyRateError,
      salaryError,
      hoursError,
      daysError,
      weeksError,
      unpaidWeeksError,
      breakError,
      overtimeHoursError,
      overtimeMultError,
      bonusError,
      pensionError,
    ],
  );

  const cleanBonus = bonusError ? 0 : parseSafeNumber(state.bonus, 0);

  const hourlyResult = useMemo(
    () =>
      hourlyToEarnings({
        hourlyRate: hourlyRateError ? 0 : parseSafeNumber(state.hourlyRate, 0),
        hoursPerWeek: hoursError
          ? DEFAULT_HOURS
          : parseSafeNumber(state.hoursPerWeek, DEFAULT_HOURS),
        daysPerWeek: daysError
          ? DEFAULT_DAYS_PER_WEEK
          : parseSafeNumber(state.daysPerWeek, DEFAULT_DAYS_PER_WEEK),
        weeksPerYear: weeksError
          ? WEEKS_PER_YEAR
          : Math.min(WEEKS_365, parseSafeNumber(state.weeksPerYear, WEEKS_PER_YEAR)),
        unpaidWeeks: unpaidWeeksError ? 0 : parseSafeNumber(state.unpaidWeeks, 0),
        unpaidBreakMinutesPerDay: breakError
          ? 0
          : parseSafeNumber(state.unpaidBreakMinutesPerDay, 0),
        overtimeHoursPerWeek: overtimeHoursError
          ? 0
          : parseSafeNumber(state.overtimeHoursPerWeek, 0),
        overtimeMultiplier: overtimeMultError
          ? 1.5
          : parseSafeNumber(state.overtimeMultiplier, 1.5),
        holidayPayMode: state.holidayPayMode,
        bonusAnnual: cleanBonus,
        ageBand: state.ageBand,
      }),
    [
      state,
      hourlyRateError,
      hoursError,
      daysError,
      weeksError,
      unpaidWeeksError,
      breakError,
      overtimeHoursError,
      overtimeMultError,
      cleanBonus,
    ],
  );

  const salaryResult = useMemo(
    () =>
      salaryToHourly({
        salary: salaryError ? 0 : parseSafeNumber(state.salary, 0),
        salaryPeriod: state.salaryPeriod,
        hoursPerWeek: hoursError
          ? DEFAULT_HOURS
          : parseSafeNumber(state.hoursPerWeek, DEFAULT_HOURS),
        daysPerWeek: daysError
          ? DEFAULT_DAYS_PER_WEEK
          : parseSafeNumber(state.daysPerWeek, DEFAULT_DAYS_PER_WEEK),
        weeksBasis: state.weeksBasis,
        bonusAnnual: cleanBonus,
        ageBand: state.ageBand,
      }),
    [state, salaryError, hoursError, daysError, cleanBonus],
  );

  const netBreakdown = useMemo(() => {
    const grossAnnual =
      state.mode === 'hourly-to-earnings'
        ? hourlyResult.totalAnnual
        : salaryResult.annualSalary;
    const annualPaidHours =
      state.mode === 'hourly-to-earnings'
        ? (hourlyResult.paidHoursPerWeek + hourlyResult.overtimeHoursPerWeek) *
          hourlyResult.effectiveWeeksPerYear
        : salaryResult.annualPaidHours;
    const daysPerWeek =
      state.mode === 'hourly-to-earnings'
        ? hourlyResult.daysPerWeek
        : salaryResult.daysPerWeek;
    const weeksPerYear =
      state.mode === 'hourly-to-earnings'
        ? hourlyResult.effectiveWeeksPerYear
        : salaryResult.weeksDivisor;

    return calcWageNetBreakdown({
      grossAnnual,
      annualPaidHours,
      daysPerWeek,
      weeksPerYear,
      employmentStatus: state.employmentStatus,
      region: state.region,
      taxCode: state.taxCode,
      pension: {
        type: state.pensionType,
        mode: 'percent',
        value: pensionError ? 0 : parseSafeNumber(state.pensionPercent, 0),
      },
      studentLoanPlan: state.studentLoanPlan,
      postgradLoan: state.postgradLoan,
    });
  }, [
    state.mode,
    state.employmentStatus,
    state.region,
    state.taxCode,
    state.pensionType,
    state.pensionPercent,
    state.studentLoanPlan,
    state.postgradLoan,
    pensionError,
    hourlyResult,
    salaryResult,
  ]);

  const handleReset = useCallback(() => {
    setState(DEFAULT_STATE);
    setShowAdvancedHourly(false);
    setShowTaxOptions(false);
  }, []);

  const handleApplyPreset = useCallback((preset: WagePreset) => {
    setState((prev) => ({
      ...prev,
      mode: preset.mode,
      hourlyRate: preset.hourlyRate ?? prev.hourlyRate,
      salary: preset.salary ?? prev.salary,
      salaryPeriod: preset.salary ? 'annual' : prev.salaryPeriod,
      hoursPerWeek: String(DEFAULT_HOURS),
      daysPerWeek: String(DEFAULT_DAYS_PER_WEEK),
    }));
  }, []);

  const selectedBasisMeta =
    WEEKS_BASIS_OPTIONS.find((opt) => opt.id === state.weeksBasis) ??
    WEEKS_BASIS_OPTIONS[0];

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* Input Form Panel */}
      <section
        aria-label="Hourly wage calculator inputs"
        className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-5 print:hidden"
      >
        {/* Two-way Mode Switcher */}
        <div
          role="tablist"
          aria-label="Conversion direction"
          className="grid grid-cols-1 gap-1 rounded-lg bg-[#F4F7FA] p-1 min-[340px]:grid-cols-2"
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
            className={`min-h-[44px] rounded-md px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] sm:text-sm ${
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
            className={`min-h-[44px] rounded-md px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] sm:text-sm ${
              state.mode === 'salary-to-hourly'
                ? 'bg-[#007958] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#172033]'
            }`}
          >
            Salary to hourly
          </button>
        </div>

        {/* Quick Presets */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Quick wage examples">
          <span className="mr-1 text-[11px] font-semibold text-[#475569]">Quick fill:</span>
          {QUICK_PRESETS.map((preset) => {
            const isActive =
              state.mode === preset.mode &&
              (preset.hourlyRate
                ? state.hourlyRate === preset.hourlyRate
                : state.salary === preset.salary);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`min-h-[44px] rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                  isActive
                    ? 'border-[#007958] bg-[#ECFDF5] text-[#006B4E]'
                    : 'border-[#CBD5E1] bg-white text-[#475569] hover:border-[#005EB8] hover:text-[#172033]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 space-y-4">
          {state.mode === 'hourly-to-earnings' ? (
            <div
              id="panel-hourly-to-earnings"
              role="tabpanel"
              aria-labelledby="tab-hourly-to-earnings"
              className="space-y-4"
            >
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
                    placeholder="15.00"
                    value={state.hourlyRate}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, hourlyRate: e.target.value }))
                    }
                    aria-invalid={Boolean(hourlyRateError)}
                    aria-describedby={hourlyRateError ? 'hourly-rate-error' : 'hourly-rate-help'}
                    className="min-h-[44px] w-full rounded-r-lg px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:outline-none"
                  />
                </div>
                <p id="hourly-rate-help" className="mt-1 text-[11px] text-[#475569]">
                  Gross wage per hour before tax &amp; NI (enter £0 to clear).
                </p>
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
            <div
              id="panel-salary-to-hourly"
              role="tabpanel"
              aria-labelledby="tab-salary-to-hourly"
              className="space-y-4"
            >
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="min-w-0 sm:col-span-7">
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
                      placeholder="30000"
                      value={state.salary}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, salary: e.target.value }))
                      }
                      aria-invalid={Boolean(salaryError)}
                      aria-describedby={salaryError ? 'salary-input-error' : 'salary-input-help'}
                      className="min-h-[44px] w-full rounded-r-lg px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:outline-none"
                    />
                  </div>
                  <p id="salary-input-help" className="mt-1 text-[11px] text-[#475569]">
                    Gross salary before tax &amp; NI deductions.
                  </p>
                  {salaryError && (
                    <p id="salary-input-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                      {salaryError}
                    </p>
                  )}
                </div>

                <div className="min-w-0 sm:col-span-5">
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
                    aria-describedby={hoursError ? 'salary-hours-error' : undefined}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                  />
                  {hoursError && (
                    <p id="salary-hours-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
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
                    aria-describedby={daysError ? 'salary-days-error' : undefined}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-base font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none focus:ring-2 focus:ring-[#005EB8]/20"
                  />
                  {daysError && (
                    <p id="salary-days-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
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

          {/* Employment Status & Tax Region for Net Take-Home Pay */}
          <div className="grid gap-3 border-t border-[#E2E8F0] pt-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-semibold text-[#172033]">
                Employment status
              </span>
              <div
                role="group"
                aria-label="Employment status"
                className="mt-1.5 grid grid-cols-1 gap-1 rounded-lg bg-[#F4F7FA] p-1 min-[360px]:grid-cols-2"
              >
                <button
                  type="button"
                  aria-pressed={state.employmentStatus === 'employed'}
                  onClick={() =>
                    setState((prev) => ({ ...prev, employmentStatus: 'employed' }))
                  }
                  className={`min-h-[44px] rounded-md px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                    state.employmentStatus === 'employed'
                      ? 'bg-[#007958] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#172033]'
                  }`}
                >
                  Employed
                </button>
                <button
                  type="button"
                  aria-pressed={state.employmentStatus === 'self-employed'}
                  onClick={() =>
                    setState((prev) => ({ ...prev, employmentStatus: 'self-employed' }))
                  }
                  className={`min-h-[44px] rounded-md px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                    state.employmentStatus === 'self-employed'
                      ? 'bg-[#007958] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#172033]'
                  }`}
                >
                  Self-employed
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#172033]">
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
                  Eng / Wal / NI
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

          {/* Age Band for Minimum Wage Compliance Check */}
          <div>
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
                className="flex min-h-[44px] w-full items-center justify-between text-left text-sm font-semibold text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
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
                        inputMode="decimal"
                        min={1}
                        max={52.14}
                        step="0.01"
                        value={state.weeksPerYear}
                        onChange={(e) =>
                          setState((prev) => ({ ...prev, weeksPerYear: e.target.value }))
                        }
                        aria-invalid={Boolean(weeksError)}
                        aria-describedby={weeksError ? 'weeks-per-year-error' : undefined}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                      {weeksError && (
                        <p id="weeks-per-year-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                          {weeksError}
                        </p>
                      )}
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
                        inputMode="decimal"
                        min={0}
                        max={52}
                        step="0.5"
                        value={state.unpaidWeeks}
                        onChange={(e) =>
                          setState((prev) => ({ ...prev, unpaidWeeks: e.target.value }))
                        }
                        aria-invalid={Boolean(unpaidWeeksError)}
                        aria-describedby={unpaidWeeksError ? 'unpaid-weeks-error' : undefined}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                      {unpaidWeeksError && (
                        <p id="unpaid-weeks-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                          {unpaidWeeksError}
                        </p>
                      )}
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
                      inputMode="numeric"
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
                      aria-describedby={breakError ? 'unpaid-breaks-error' : undefined}
                      className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                    />
                    {breakError && (
                      <p id="unpaid-breaks-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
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
                        inputMode="decimal"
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
                        aria-invalid={Boolean(overtimeHoursError)}
                        aria-describedby={overtimeHoursError ? 'overtime-hours-error' : undefined}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                      {overtimeHoursError && (
                        <p id="overtime-hours-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                          {overtimeHoursError}
                        </p>
                      )}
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
                        inputMode="decimal"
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
                        aria-invalid={Boolean(overtimeMultError)}
                        aria-describedby={overtimeMultError ? 'overtime-mult-error' : undefined}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                      {overtimeMultError && (
                        <p id="overtime-mult-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                          {overtimeMultError}
                        </p>
                      )}
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {OVERTIME_MULTIPLIER_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setState((prev) => ({ ...prev, overtimeMultiplier: preset }))
                            }
                            className={`min-h-[44px] flex-1 rounded border px-2.5 py-1.5 text-xs font-medium transition-colors ${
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
                      className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs font-medium text-[#172033] focus:border-[#005EB8] focus:outline-none"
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

          {/* Optional Tax Code, Pension, Student Loan & Annual Bonus */}
          <div className="border-t border-[#E2E8F0] pt-3">
            <button
              type="button"
              aria-expanded={showTaxOptions}
              onClick={() => setShowTaxOptions((v) => !v)}
              className="flex min-h-[44px] w-full items-center justify-between text-left text-sm font-semibold text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
            >
              <span>Tax code, pension, student loan &amp; bonus</span>
              {showTaxOptions ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {showTaxOptions && (
              <div className="mt-3 space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="wage-bonus-input"
                      className="block text-xs font-semibold text-[#172033]"
                    >
                      Annual bonus / commission (£)
                    </label>
                    <input
                      id="wage-bonus-input"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="100"
                      value={state.bonus}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, bonus: e.target.value }))
                      }
                      aria-invalid={Boolean(bonusError)}
                      aria-describedby={bonusError ? 'wage-bonus-error' : undefined}
                      className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                    />
                    {bonusError && (
                      <p id="wage-bonus-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                        {bonusError}
                      </p>
                    )}
                  </div>

                  {state.employmentStatus === 'employed' && (
                    <div>
                      <label
                        htmlFor="wage-tax-code-input"
                        className="block text-xs font-semibold text-[#172033]"
                      >
                        PAYE tax code
                      </label>
                      <input
                        id="wage-tax-code-input"
                        type="text"
                        value={state.taxCode}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            taxCode: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="1257L"
                        aria-invalid={Boolean(taxCodeError)}
                        aria-describedby={taxCodeError ? 'wage-tax-code-error' : undefined}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm font-semibold uppercase text-[#172033] focus:border-[#005EB8] focus:outline-none"
                      />
                      {taxCodeError && (
                        <p id="wage-tax-code-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                          {taxCodeError}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="wage-pension-type-select"
                      className="block text-xs font-semibold text-[#172033]"
                    >
                      {state.employmentStatus === 'self-employed'
                        ? 'Personal pension'
                        : 'Workplace pension'}
                    </label>
                    <select
                      id="wage-pension-type-select"
                      value={state.pensionType}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          pensionType: e.target.value as PensionSchemeType,
                        }))
                      }
                      className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs font-medium text-[#172033] focus:border-[#005EB8] focus:outline-none"
                    >
                      <option value="none">No pension</option>
                      {state.employmentStatus === 'employed' ? (
                        <>
                          <option value="salary-sacrifice">Salary sacrifice</option>
                          <option value="net-pay">Net pay (auto-enrolment)</option>
                          <option value="relief-at-source">Relief at source</option>
                        </>
                      ) : (
                        <option value="relief-at-source">Personal (Relief at Source)</option>
                      )}
                    </select>
                  </div>

                  {state.pensionType !== 'none' && (
                    <div>
                      <label
                        htmlFor="wage-pension-percent-input"
                        className="block text-xs font-semibold text-[#172033]"
                      >
                        Contribution (% of gross)
                      </label>
                      <input
                        id="wage-pension-percent-input"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={100}
                        step="0.5"
                        value={state.pensionPercent}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            pensionPercent: e.target.value,
                          }))
                        }
                        aria-invalid={Boolean(pensionError)}
                        aria-describedby={pensionError ? 'wage-pension-error' : undefined}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                      {pensionError && (
                        <p id="wage-pension-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                          {pensionError}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="wage-student-loan-select"
                    className="block text-xs font-semibold text-[#172033]"
                  >
                    Student loan plan
                  </label>
                  <select
                    id="wage-student-loan-select"
                    value={state.studentLoanPlan}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        studentLoanPlan: e.target.value as StudentLoanPlan,
                      }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs font-medium text-[#172033] focus:border-[#005EB8] focus:outline-none"
                  >
                    <option value="none">No student loan</option>
                    <option value="plan1">Plan 1 (£26,900 threshold · 9%)</option>
                    <option value="plan2">Plan 2 (£29,385 threshold · 9%)</option>
                    <option value="plan4">Plan 4 Scotland (£33,795 threshold · 9%)</option>
                    <option value="plan5">Plan 5 (£25,000 threshold · 9%)</option>
                  </select>
                </div>

                <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-[#172033]">
                  <input
                    type="checkbox"
                    checked={state.postgradLoan}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        postgradLoan: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-[#CBD5E1] text-[#007958] focus:ring-[#005EB8]"
                  />
                  <span>Postgraduate Loan (£21,000 threshold · 6%)</span>
                </label>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Output Panel */}
      <div className="min-w-0 lg:col-span-7">
        <WageResults
          mode={state.mode}
          hourlyResult={hourlyResult}
          salaryResult={salaryResult}
          netBreakdown={netBreakdown}
          validationErrors={blockingErrors}
          onReset={handleReset}
        />
      </div>
    </div>
  );
}
