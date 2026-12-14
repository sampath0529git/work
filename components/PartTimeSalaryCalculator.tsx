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
  type PartTimePayView,
} from './PartTimeResults';

interface PartTimeCalculatorState {
  tab: PartTimeCalculatorTab;
  payView: PartTimePayView;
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
  region: TaxRegion;
  taxCode: string;
  pensionType: PensionSchemeType;
  pensionPercent: string;
  studentLoanPlan: StudentLoanPlan;
  postgradLoan: boolean;
  bonus: string;
}

const DEFAULT_STATE: PartTimeCalculatorState = {
  tab: 'fte-to-pt',
  payView: 'gross',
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
  region: 'rUK',
  taxCode: '1257L',
  pensionType: 'none',
  pensionPercent: '5',
  studentLoanPlan: 'none',
  postgradLoan: false,
  bonus: '0',
};

const VALID_TABS: PartTimeCalculatorTab[] = ['fte-to-pt', 'pt-to-fte', 'hourly-to-pt'];
const VALID_PERIODS: SalaryInputPeriod[] = ['annual', 'monthly', 'weekly'];
const VALID_AGE_BANDS: AgeBand[] = ['21plus', '18to20', 'under18', 'apprentice'];
const VALID_PENSION_TYPES: PensionSchemeType[] = [
  'none',
  'salary-sacrifice',
  'net-pay',
  'relief-at-source',
];
const VALID_LOANS: StudentLoanPlan[] = ['none', 'plan1', 'plan2', 'plan4', 'plan5'];
const FT_HOURS_PRESETS = ['35', '37.5', '39', '40'] as const;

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
    const pView = searchParams.get('view') as PartTimePayView | null;
    const pPeriod = searchParams.get('period') as SalaryInputPeriod | null;
    const pBasis = searchParams.get('basis');
    const pSchedule = searchParams.get('schedule');
    const pAge = searchParams.get('age') as AgeBand | null;
    const pRegion = searchParams.get('region');
    const pPensionType = searchParams.get('pensionType') as PensionSchemeType | null;
    const pLoan = searchParams.get('loan') as StudentLoanPlan | null;

    return {
      tab: pTab && VALID_TABS.includes(pTab) ? pTab : DEFAULT_STATE.tab,
      payView: pView === 'net' || pView === 'gross' ? pView : DEFAULT_STATE.payView,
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

  const [showPartYear, setShowPartYear] = useState<boolean>(
    () => state.weeksWorked !== DEFAULT_STATE.weeksWorked,
  );

  const [showTaxOptions, setShowTaxOptions] = useState<boolean>(
    () =>
      state.payView === 'net' ||
      state.taxCode !== DEFAULT_STATE.taxCode ||
      state.pensionType !== DEFAULT_STATE.pensionType ||
      state.studentLoanPlan !== DEFAULT_STATE.studentLoanPlan ||
      state.postgradLoan ||
      state.bonus !== DEFAULT_STATE.bonus,
  );

  // Sync non-default inputs to URL query string cleanly without scrolling
  useEffect(() => {
    const params = new URLSearchParams();
    if (state.tab !== DEFAULT_STATE.tab) params.set('tab', state.tab);
    if (state.payView !== DEFAULT_STATE.payView) params.set('view', state.payView);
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
    if (state.region !== DEFAULT_STATE.region) {
      params.set('region', state.region);
    }
    if (state.taxCode !== DEFAULT_STATE.taxCode) {
      params.set('taxCode', state.taxCode);
    }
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

  const fullTimeSalaryError = useMemo(() => {
    if (state.tab !== 'fte-to-pt') return null;
    if (state.fullTimeSalary.trim() === '') return 'Enter a full-time salary amount.';
    const val = Number(state.fullTimeSalary);
    if (!Number.isFinite(val) || val < 0) return 'Salary must be £0 or higher.';
    if (val > 50_000_000) return 'Enter a salary below £50,000,000.';
    return null;
  }, [state.tab, state.fullTimeSalary]);

  const partTimeSalaryError = useMemo(() => {
    if (state.tab !== 'pt-to-fte') return null;
    if (state.partTimeSalary.trim() === '') return 'Enter your part-time salary amount.';
    const val = Number(state.partTimeSalary);
    if (!Number.isFinite(val) || val < 0) return 'Salary must be £0 or higher.';
    if (val > 50_000_000) return 'Enter a salary below £50,000,000.';
    return null;
  }, [state.tab, state.partTimeSalary]);

  const hourlyRateError = useMemo(() => {
    if (state.tab !== 'hourly-to-pt') return null;
    if (state.hourlyRate.trim() === '') return 'Enter your hourly pay rate.';
    const val = Number(state.hourlyRate);
    if (!Number.isFinite(val) || val < 0) return 'Hourly rate must be £0 or higher.';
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
    if (!Number.isFinite(val) || val < 0 || val > 168) {
      return 'Hours per week must be between 0 and 168.';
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
    if (!Number.isFinite(val) || val < 0 || val > 7) {
      return 'Part-time days must be between 0 and 7.';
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

  const bonusError = useMemo(() => {
    if (state.bonus.trim() === '') return null;
    const val = Number(state.bonus);
    if (!Number.isFinite(val) || val < 0) return 'Annual bonus must be £0 or higher.';
    if (val > 50_000_000) return 'Enter an annual bonus below £50,000,000.';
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

  const taxCodeError = useMemo(
    () => getTaxCodeValidationError(state.taxCode, state.region, DEFAULT_TAX_YEAR),
    [state.taxCode, state.region],
  );

  const cleanBonus = bonusError ? 0 : parseSafeNumber(state.bonus, 0);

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
        bonusAnnual: cleanBonus,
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
      cleanBonus,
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
        bonusAnnual: cleanBonus,
        ageBand: state.ageBand,
      }),
    [
      state,
      partTimeSalaryError,
      ftHoursError,
      ptHoursError,
      ftDaysError,
      ptDaysError,
      cleanBonus,
    ],
  );

  const hourlyResult = useMemo(
    () =>
      partTimeFromHourly({
        hourlyRate: hourlyRateError ? 0 : parseSafeNumber(state.hourlyRate, 0),
        hoursPerWeek: ptHoursError ? 0 : parseSafeNumber(state.partTimeHours, 0),
        fullTimeHours: ftHoursError
          ? DEFAULT_FT_HOURS
          : parseSafeNumber(state.fullTimeHours, DEFAULT_FT_HOURS),
        weeksPerYear: weeksError
          ? WEEKS_PER_YEAR
          : parseSafeNumber(state.weeksWorked, WEEKS_PER_YEAR),
        bonusAnnual: cleanBonus,
        ageBand: state.ageBand,
      }),
    [state, hourlyRateError, ptHoursError, ftHoursError, weeksError, cleanBonus],
  );

  const netInputs = useMemo(() => {
    if (state.tab === 'fte-to-pt') {
      return {
        grossAnnual: proRataResult.annualSalary,
        annualPaidHours: proRataResult.annualPaidHours,
        daysPerWeek: proRataResult.partTimeDays,
        weeksPerYear: proRataResult.weeksWorked,
      };
    }
    if (state.tab === 'pt-to-fte') {
      return {
        grossAnnual: fteResult.partTimeAnnualSalary,
        annualPaidHours: fteResult.annualPaidHours,
        daysPerWeek: fteResult.partTimeDays,
        weeksPerYear: WEEKS_PER_YEAR,
      };
    }
    return {
      grossAnnual: hourlyResult.annualSalary,
      annualPaidHours: hourlyResult.annualPaidHours,
      daysPerWeek: hourlyResult.daysPerWeek,
      weeksPerYear: hourlyResult.weeksPerYear,
    };
  }, [state.tab, proRataResult, fteResult, hourlyResult]);

  const netBreakdown = useMemo(
    () =>
      calcWageNetBreakdown({
        grossAnnual: netInputs.grossAnnual,
        annualPaidHours: netInputs.annualPaidHours,
        daysPerWeek: netInputs.daysPerWeek,
        weeksPerYear: netInputs.weeksPerYear,
        employmentStatus: 'employed',
        region: state.region,
        taxCode: state.taxCode,
        pension: {
          type: state.pensionType,
          mode: 'percent',
          value: pensionError ? 0 : parseSafeNumber(state.pensionPercent, 0),
        },
        studentLoanPlan: state.studentLoanPlan,
        postgradLoan: state.postgradLoan,
      }),
    [
      netInputs,
      state.region,
      state.taxCode,
      state.pensionType,
      state.pensionPercent,
      state.studentLoanPlan,
      state.postgradLoan,
      pensionError,
    ],
  );

  const pensionTaxNiSaved = useMemo(() => {
    if (state.pensionType === 'none' || pensionError) return 0;
    const pct = parseSafeNumber(state.pensionPercent, 0);
    if (pct <= 0) return 0;
    const baseline = calcWageNetBreakdown({
      grossAnnual: netInputs.grossAnnual,
      annualPaidHours: netInputs.annualPaidHours,
      daysPerWeek: netInputs.daysPerWeek,
      weeksPerYear: netInputs.weeksPerYear,
      employmentStatus: 'employed',
      region: state.region,
      taxCode: state.taxCode,
      pension: { type: 'none', mode: 'percent', value: 0 },
      studentLoanPlan: state.studentLoanPlan,
      postgradLoan: state.postgradLoan,
    });
    const baselineDeductions =
      baseline.incomeTax + baseline.nationalInsurance + baseline.studentLoan;
    const currentTaxAndNiAndLoan =
      netBreakdown.incomeTax + netBreakdown.nationalInsurance + netBreakdown.studentLoan;
    return Math.max(0, baselineDeductions - currentTaxAndNiAndLoan);
  }, [
    state.pensionType,
    state.pensionPercent,
    state.region,
    state.taxCode,
    state.studentLoanPlan,
    state.postgradLoan,
    pensionError,
    netInputs,
    netBreakdown,
  ]);

  const handleReset = useCallback(() => {
    setState(DEFAULT_STATE);
    setShowPartYear(false);
    setShowTaxOptions(false);
  }, []);

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* Input Panel */}
      <section
        aria-label="Part time salary calculator inputs"
        className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-5 print:hidden"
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
            className={`min-h-[44px] rounded-md px-2 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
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
            className={`min-h-[44px] rounded-md px-2 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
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
            className={`min-h-[44px] rounded-md px-2 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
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
              <div className="min-w-0 sm:col-span-7">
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

              <div className="min-w-0 sm:col-span-5">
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
                className="mt-1.5 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2"
              >
                <button
                  type="button"
                  aria-pressed={state.basis === 'hours'}
                  onClick={() => setState((prev) => ({ ...prev, basis: 'hours' }))}
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] sm:text-sm ${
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
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] sm:text-sm ${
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
                  min={0}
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
                    min={0}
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
                    className={`min-h-[44px] rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#005EB8] ${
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
                  min={0}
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

          {/* Pay Display View & UK Tax Region */}
          <div className="grid gap-3 border-t border-[#E2E8F0] pt-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-semibold text-[#172033]">
                Headline pay display
              </span>
              <div
                role="group"
                aria-label="Toggle gross or net take-home pay focus"
                className="mt-1.5 grid grid-cols-1 gap-1 rounded-lg bg-[#F4F7FA] p-1 min-[360px]:grid-cols-2"
              >
                <button
                  type="button"
                  aria-pressed={state.payView === 'gross'}
                  onClick={() => setState((prev) => ({ ...prev, payView: 'gross' }))}
                  className={`min-h-[44px] rounded-md px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                    state.payView === 'gross'
                      ? 'bg-[#007958] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#172033]'
                  }`}
                >
                  Gross pay
                </button>
                <button
                  type="button"
                  aria-pressed={state.payView === 'net'}
                  onClick={() => setState((prev) => ({ ...prev, payView: 'net' }))}
                  className={`min-h-[44px] rounded-md px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                    state.payView === 'net'
                      ? 'bg-[#007958] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#172033]'
                  }`}
                >
                  Net take-home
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
                className="flex min-h-[44px] w-full items-center justify-between text-left text-sm font-semibold text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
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
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <input
                        id="pt-weeks-worked-input"
                        type="number"
                        inputMode="numeric"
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
                        aria-describedby={weeksError ? 'pt-weeks-error' : undefined}
                        className="min-h-[44px] min-w-[96px] flex-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm font-semibold text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({ ...prev, weeksWorked: '39' }))
                        }
                        className="min-h-[44px] shrink-0 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] hover:text-[#172033]"
                      >
                        39 wks
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({ ...prev, weeksWorked: '52' }))
                        }
                        className="min-h-[44px] shrink-0 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] hover:text-[#172033]"
                      >
                        52 wks
                      </button>
                    </div>
                    {weeksError && (
                      <p id="pt-weeks-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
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
                        className={`min-h-[44px] rounded-md border px-2.5 py-2 text-xs font-semibold transition-colors ${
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
                        className={`min-h-[44px] rounded-md border px-2.5 py-2 text-xs font-semibold transition-colors ${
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
                      htmlFor="pt-bonus-input"
                      className="block text-xs font-semibold text-[#172033]"
                    >
                      Bonus / commission (£/yr)
                    </label>
                    <input
                      id="pt-bonus-input"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="100"
                      value={state.bonus}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, bonus: e.target.value }))
                      }
                      aria-invalid={Boolean(bonusError)}
                      aria-describedby={bonusError ? 'pt-bonus-error' : undefined}
                      className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                    />
                    {bonusError && (
                      <p id="pt-bonus-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                        {bonusError}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="pt-tax-code-input"
                      className="block text-xs font-semibold text-[#172033]"
                    >
                      PAYE tax code
                    </label>
                    <input
                      id="pt-tax-code-input"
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
                      aria-describedby={taxCodeError ? 'pt-tax-code-error' : undefined}
                      className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm font-semibold uppercase text-[#172033] focus:border-[#005EB8] focus:outline-none"
                    />
                    {taxCodeError && (
                      <p id="pt-tax-code-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                        {taxCodeError}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pt-pension-type-select"
                      className="block text-xs font-semibold text-[#172033]"
                    >
                      Workplace pension
                    </label>
                    <select
                      id="pt-pension-type-select"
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
                      <option value="salary-sacrifice">Salary sacrifice</option>
                      <option value="net-pay">Net pay (auto-enrolment)</option>
                      <option value="relief-at-source">Relief at source</option>
                    </select>
                  </div>

                  {state.pensionType !== 'none' && (
                    <div>
                      <label
                        htmlFor="pt-pension-percent-input"
                        className="block text-xs font-semibold text-[#172033]"
                      >
                        Employee rate (% of gross)
                      </label>
                      <input
                        id="pt-pension-percent-input"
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
                        aria-describedby={pensionError ? 'pt-pension-error' : undefined}
                        className="mt-1 min-h-[44px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#172033] tabular-nums focus:border-[#005EB8] focus:outline-none"
                      />
                      {pensionError && (
                        <p id="pt-pension-error" role="alert" className="mt-1 text-xs font-medium text-[#DC2626]">
                          {pensionError}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {state.pensionType !== 'none' && (
                  <p className="text-[11px] leading-relaxed text-[#475569]">
                    UK auto-enrolment minimum is 8% total (typically 5% employee including tax relief + 3% employer). Salary sacrifice reduces both Income Tax and Class 1 NI.
                  </p>
                )}

                <div>
                  <label
                    htmlFor="pt-student-loan-select"
                    className="block text-xs font-semibold text-[#172033]"
                  >
                    Student loan plan
                  </label>
                  <select
                    id="pt-student-loan-select"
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
        <PartTimeResults
          tab={state.tab}
          payView={state.payView}
          onPayViewChange={(view) => setState((prev) => ({ ...prev, payView: view }))}
          proRataResult={proRataResult}
          fteResult={fteResult}
          hourlyResult={hourlyResult}
          netBreakdown={netBreakdown}
          pensionTaxNiSaved={pensionTaxNiSaved}
          onReset={handleReset}
        />
      </div>
    </div>
  );
}
