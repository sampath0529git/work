'use client';

import { useMemo, useState } from 'react';
import { calculateAnnualLeave, type HolidayBasis } from '@/lib/calculations/annualLeave';
import {
  calculateStatutoryMaternityPay,
  calculateStatutoryRedundancy,
  calculateStatutorySickPay,
} from '@/lib/calculations/statutoryPay';
import { formatPenceAsGbp, poundsToPence } from '@/lib/formatting/money';
import {
  annualLeaveSchema,
  redundancySchema,
  smpSchema,
  sspSchema,
} from '@/lib/validation/calculators';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SelectField,
} from '../FormFields';
import { ResultPanel, TwoColumnCalculatorGrid } from '../ResultBreakdown';

export function AnnualLeaveCalculatorForm() {
  const [basis, setBasis] = useState<HolidayBasis>('days');
  const [daysPerWeek, setDaysPerWeek] = useState('5');
  const [hoursPerWeek, setHoursPerWeek] = useState('37.5');
  const [irregularHours, setIrregularHours] = useState('450');
  const [employmentMode, setEmploymentMode] = useState<'full-year' | 'joiner' | 'leaver'>('full-year');
  const [leaveYearStart, setLeaveYearStart] = useState('2026-04-01');
  const [leaveYearEnd, setLeaveYearEnd] = useState('2027-03-31');
  const [workerDate, setWorkerDate] = useState('2026-09-30');
  const [bankHolidays, setBankHolidays] = useState('8');

  const parsed = useMemo(
    () =>
      annualLeaveSchema.safeParse({
        basis,
        daysPerWeek,
        hoursPerWeek,
        irregularHoursWorked: irregularHours,
        employmentMode,
        bankHolidaysCount: bankHolidays,
      }),
    [basis, daysPerWeek, hoursPerWeek, irregularHours, employmentMode, bankHolidays],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateAnnualLeave({
      basis: d.basis,
      daysPerWeek: d.daysPerWeek,
      hoursPerWeek: d.hoursPerWeek,
      irregularHoursWorked: d.irregularHoursWorked,
      employmentMode: d.employmentMode,
      leaveYearStartIso: leaveYearStart,
      leaveYearEndIso: leaveYearEnd,
      workerStartOrLeaveIso: workerDate,
      bankHolidaysCount: d.bankHolidaysCount,
    });
  }, [parsed, leaveYearStart, leaveYearEnd, workerDate]);

  function handleReset() {
    setBasis('days');
    setDaysPerWeek('5');
    setHoursPerWeek('37.5');
    setIrregularHours('450');
    setEmploymentMode('full-year');
    setLeaveYearStart('2026-04-01');
    setLeaveYearEnd('2027-03-31');
    setWorkerDate('2026-09-30');
    setBankHolidays('8');
  }

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <SelectField
            id="al-basis"
            label="Calculation basis"
            value={basis}
            onChange={(v) => setBasis(v as HolidayBasis)}
            options={[
              { value: 'days', label: 'Days worked per week (standard)' },
              { value: 'hours', label: 'Hours worked per week' },
              { value: 'irregular-hours', label: 'Irregular hours / part-year (12.07%)' },
            ]}
          />
          {basis === 'days' && (
            <NumberInputField id="al-days" label="Working days per week" value={daysPerWeek} onChange={setDaysPerWeek} max={7} />
          )}
          {basis === 'hours' && (
            <NumberInputField id="al-hours" label="Contracted hours per week" value={hoursPerWeek} onChange={setHoursPerWeek} max={80} />
          )}
          {basis === 'irregular-hours' && (
            <NumberInputField id="al-irreg" label="Hours worked in pay period" value={irregularHours} onChange={setIrregularHours} />
          )}
          {basis !== 'irregular-hours' && (
            <SelectField
              id="al-mode"
              label="Employment period"
              value={employmentMode}
              onChange={(v) => setEmploymentMode(v as 'full-year' | 'joiner' | 'leaver')}
              options={[
                { value: 'full-year', label: 'Full leave year' },
                { value: 'joiner', label: 'Starting part-way through year' },
                { value: 'leaver', label: 'Leaving part-way through year' },
              ]}
            />
          )}
          {basis !== 'irregular-hours' && employmentMode !== 'full-year' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="al-start" className="block text-xs font-medium text-[#172033]">
                  Leave year start
                </label>
                <input
                  id="al-start"
                  type="date"
                  value={leaveYearStart}
                  onChange={(e) => setLeaveYearStart(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[#E2E8F0] px-3 text-sm text-[#172033] focus:border-[#007958] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="al-end" className="block text-xs font-medium text-[#172033]">
                  Leave year end
                </label>
                <input
                  id="al-end"
                  type="date"
                  value={leaveYearEnd}
                  onChange={(e) => setLeaveYearEnd(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[#E2E8F0] px-3 text-sm text-[#172033] focus:border-[#007958] focus:outline-none"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="al-worker" className="block text-xs font-medium text-[#172033]">
                  {employmentMode === 'joiner' ? 'Start date' : 'Final leaving date'}
                </label>
                <input
                  id="al-worker"
                  type="date"
                  value={workerDate}
                  onChange={(e) => setWorkerDate(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[#E2E8F0] px-3 text-sm text-[#172033] focus:border-[#007958] focus:outline-none"
                />
              </div>
            </div>
          )}
          {basis === 'days' && (
            <NumberInputField
              id="al-bh"
              label="Bank holidays in year (typically 8 in England & Wales)"
              value={bankHolidays}
              onChange={setBankHolidays}
            />
          )}
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="Statutory Annual Leave Entitlement"
            subtitle="Based on 5.6 weeks statutory minimum (capped at 28 days for full-time staff)"
            headlines={[
              {
                label: `Pro-Rata Statutory Entitlement`,
                value: `${result.proRataEntitlement} ${result.unitLabel}`,
                sublabel: `${(result.proportionWorked * 100).toFixed(1)}% of leave year`,
                highlight: true,
              },
              {
                label: 'Full Leave-Year Entitlement',
                value: `${result.statutoryFullYearEntitlement} ${result.unitLabel}`,
                sublabel: result.cappedAtStatutory28Days ? 'Capped at 28 statutory days' : 'Uncapped 5.6-week rate',
              },
            ]}
            rows={[
              { label: 'Full-year statutory entitlement', value: `${result.statutoryFullYearEntitlement} ${result.unitLabel}` },
              { label: 'Pro-rata entitlement for period', value: `${result.proRataEntitlement} ${result.unitLabel}`, emphasis: 'total' },
              ...(result.basis === 'days'
                ? [
                    {
                      label: 'Remaining days if bank holidays are deducted from entitlement',
                      value: `${result.remainingIfBankHolidaysIncluded} days`,
                    },
                  ]
                : []),
            ]}
          />
        ) : (
          <ResultPanel title="Annual Leave" headlines={[]} emptyMessage="Check your working days or hours." />
        )
      }
    />
  );
}

export function StatutorySickPayCalculatorForm() {
  const [awe, setAwe] = useState('450');
  const [qualifyingDays, setQualifyingDays] = useState('5');
  const [sickDays, setSickDays] = useState('5');

  const parsed = useMemo(
    () =>
      sspSchema.safeParse({
        averageWeeklyEarnings: awe,
        qualifyingDaysPerWeek: qualifyingDays,
        sickDaysInPeriod: sickDays,
      }),
    [awe, qualifyingDays, sickDays],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateStatutorySickPay({
      averageWeeklyEarningsPence: poundsToPence(d.averageWeeklyEarnings),
      qualifyingDaysPerWeek: d.qualifyingDaysPerWeek,
      sickDaysInPeriod: d.sickDaysInPeriod,
    });
  }, [parsed]);

  function handleReset() {
    setAwe('450');
    setQualifyingDays('5');
    setSickDays('5');
  }

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField
            id="ssp-awe"
            label="Average Weekly Earnings (AWE)"
            prefix="£"
            value={awe}
            onChange={setAwe}
            hint="2026/27 SSP is payable from day 1 with no Lower Earnings Limit."
          />
          <NumberInputField
            id="ssp-qdays"
            label="Qualifying working days per week"
            value={qualifyingDays}
            onChange={setQualifyingDays}
            min={1}
            max={7}
          />
          <NumberInputField
            id="ssp-sdays"
            label="Sick days in absence period"
            value={sickDays}
            onChange={setSickDays}
            min={1}
            max={196}
          />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="Statutory Sick Pay (SSP) 2026/27"
            subtitle="Post-6 April 2026 rules: payable from day 1 at 80% of AWE or £123.25/week, whichever is lower"
            headlines={[
              {
                label: 'Estimated Total SSP Payable',
                value: formatPenceAsGbp(result.totalSspPayablePence),
                sublabel: `${sickDays} qualifying sick day(s)`,
                highlight: true,
              },
              {
                label: 'Applicable Weekly SSP Rate',
                value: formatPenceAsGbp(result.weeklySspPence),
                sublabel: result.used80PercentRule ? '80% of AWE cap applied' : '2026/27 statutory weekly rate (£123.25)',
              },
            ]}
            rows={[
              { label: 'Waiting days deducted (from 6 April 2026)', value: `${result.waitingDaysApplied} days` },
              { label: 'Daily SSP rate', value: formatPenceAsGbp(result.dailySspPence) },
              { label: 'Weekly SSP rate', value: formatPenceAsGbp(result.weeklySspPence) },
              { label: 'Total SSP for period', value: formatPenceAsGbp(result.totalSspPayablePence), emphasis: 'total' },
            ]}
          />
        ) : (
          <ResultPanel title="Statutory Sick Pay" headlines={[]} emptyMessage="Check your earnings and sick day counts." />
        )
      }
    />
  );
}

export function MaternityPayCalculatorForm() {
  const [awe, setAwe] = useState('550');
  const [weeks, setWeeks] = useState('39');
  const [continuous26, setContinuous26] = useState(true);

  const parsed = useMemo(
    () =>
      smpSchema.safeParse({
        averageWeeklyEarnings: awe,
        weeksOfMaternityLeave: weeks,
        continuousService26Weeks: continuous26,
      }),
    [awe, weeks, continuous26],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: poundsToPence(d.averageWeeklyEarnings),
      weeksOfMaternityLeave: d.weeksOfMaternityLeave,
      continuousService26WeeksByQualifyingWeek: d.continuousService26Weeks,
    });
  }, [parsed]);

  function handleReset() {
    setAwe('550');
    setWeeks('39');
    setContinuous26(true);
  }

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField
            id="smp-awe"
            label="Average Weekly Earnings (AWE)"
            prefix="£"
            value={awe}
            onChange={setAwe}
            hint="Must be at least £129.00/week in 2026/27 to qualify for SMP."
          />
          <NumberInputField
            id="smp-weeks"
            label="Paid SMP weeks claimed (up to 39 weeks)"
            value={weeks}
            onChange={setWeeks}
            min={1}
            max={39}
          />
          <CheckboxField
            id="smp-service"
            label="Employed continuously for at least 26 weeks by the qualifying week"
            checked={continuous26}
            onChange={setContinuous26}
          />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="Statutory Maternity Pay (SMP) 2026/27"
            warnings={result.ineligibleReason ? [result.ineligibleReason] : []}
            headlines={[
              {
                label: 'Total Gross SMP',
                value: formatPenceAsGbp(result.totalGrossSmpPence),
                sublabel: result.eligible ? `Across ${weeks} paid weeks` : 'Not eligible for SMP',
                highlight: true,
              },
              {
                label: 'First 6 Weeks (90% AWE)',
                value: `${formatPenceAsGbp(result.firstSixWeeksWeeklyPence)}/wk`,
                sublabel: `Weeks 7–39: ${formatPenceAsGbp(result.remainingWeeksWeeklyPence)}/wk`,
              },
            ]}
            rows={[
              { label: 'Phase 1 (first 6 weeks at 90% AWE)', value: formatPenceAsGbp(result.firstSixWeeksTotalPence) },
              {
                label: `Phase 2 (${result.remainingWeeksCount} weeks at £194.32 or 90% AWE)`,
                value: formatPenceAsGbp(result.remainingWeeksTotalPence),
              },
              { label: 'Total gross SMP', value: formatPenceAsGbp(result.totalGrossSmpPence), emphasis: 'total' },
            ]}
            notes={[
              'SMP is subject to Income Tax and National Insurance as normal earnings. Your employer may offer enhanced contractual maternity pay.',
            ]}
          />
        ) : (
          <ResultPanel title="Statutory Maternity Pay" headlines={[]} emptyMessage="Check your weekly earnings and weeks claimed." />
        )
      }
    />
  );
}

export function RedundancyCalculatorForm() {
  const [age, setAge] = useState('44');
  const [years, setYears] = useState('8');
  const [weeklyPay, setWeeklyPay] = useState('680');

  const parsed = useMemo(
    () =>
      redundancySchema.safeParse({
        ageAtDismissal: age,
        completeYearsOfService: years,
        grossWeeklyPay: weeklyPay,
      }),
    [age, years, weeklyPay],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateStatutoryRedundancy({
      ageAtDismissal: d.ageAtDismissal,
      completeYearsOfService: d.completeYearsOfService,
      grossWeeklyPayPence: poundsToPence(d.grossWeeklyPay),
    });
  }, [parsed]);

  function handleReset() {
    setAge('44');
    setYears('8');
    setWeeklyPay('680');
  }

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField id="red-age" label="Age at redundancy date" value={age} onChange={setAge} min={16} max={90} />
          <NumberInputField
            id="red-years"
            label="Complete years of continuous service"
            value={years}
            onChange={setYears}
            min={0}
            max={60}
            hint="Statutory entitlement begins after 2 complete years and is capped at 20 years."
          />
          <NumberInputField
            id="red-pay"
            label="Gross weekly pay (before tax)"
            prefix="£"
            value={weeklyPay}
            onChange={setWeeklyPay}
            hint="Capped at the 2026/27 statutory weekly limit of £751/week."
          />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="Statutory Redundancy Pay (2026/27)"
            warnings={result.ineligibleReason ? [result.ineligibleReason] : []}
            headlines={[
              {
                label: 'Statutory Redundancy Entitlement',
                value: formatPenceAsGbp(result.statutoryRedundancyPayPence),
                sublabel: `${result.totalMultiplierWeeks} week(s) at ${formatPenceAsGbp(result.cappedWeeklyPayPence)}/wk`,
                highlight: true,
              },
              {
                label: 'Tax Treatment',
                value: result.isWithinTaxFreeLimit ? 'Tax-Free' : 'Check £30k Limit',
                sublabel: 'Statutory redundancy under £30,000 is tax-free',
              },
            ]}
            rows={[
              { label: 'Service years under age 22 (0.5x)', value: `${result.yearsUnder22} yrs` },
              { label: 'Service years age 22–40 (1.0x)', value: `${result.years22To40} yrs` },
              { label: 'Service years age 41+ (1.5x)', value: `${result.years41Plus} yrs` },
              { label: 'Capped weekly pay (2026/27 max £751)', value: formatPenceAsGbp(result.cappedWeeklyPayPence) },
              { label: 'Total statutory redundancy pay', value: formatPenceAsGbp(result.statutoryRedundancyPayPence), emphasis: 'total' },
            ]}
          />
        ) : (
          <ResultPanel title="Redundancy Pay" headlines={[]} emptyMessage="Check age, service years, and weekly pay." />
        )
      }
    />
  );
}
