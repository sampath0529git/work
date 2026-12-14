'use client';

import { Check, Link2, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  type BankHolidayTreatment,
  calculateAnnualLeave,
  type EntitlementScheme,
  type HolidayBasis,
  type HolidayPayRateUnit,
  resolveNationBankHolidays,
  type UkLeaveNation,
} from '@/lib/calculations/annualLeave';
import { poundsToPence } from '@/lib/formatting/money';
import { annualLeaveSchema } from '@/lib/validation/calculators';
import { AnnualLeaveResults } from './AnnualLeaveResults';
import {
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  SelectField,
} from './FormFields';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';

interface LeavePreset {
  label: string;
  basis: HolidayBasis;
  entitlementScheme: EntitlementScheme;
  daysPerWeek: string;
  hoursPerWeek: string;
  fullTimeHoursPerWeek: string;
  irregularHours: string;
  customFullTimeDays: string;
  employmentMode: 'full-year' | 'joiner' | 'leaver';
  leaveYearStart: string;
  leaveYearEnd: string;
  workerDate: string;
  ukNation: UkLeaveNation;
  bankHolidaysCount: string;
  bankHolidayTreatment: BankHolidayTreatment;
  leaveAlreadyTaken: string;
  carriedOverLeave: string;
  payRateUnit: HolidayPayRateUnit;
  payRate: string;
}

const LEAVE_PRESETS: LeavePreset[] = [
  {
    label: 'Full-Time (28d)',
    basis: 'days',
    entitlementScheme: 'statutory',
    daysPerWeek: '5',
    hoursPerWeek: '37.5',
    fullTimeHoursPerWeek: '37.5',
    irregularHours: '450',
    customFullTimeDays: '28',
    employmentMode: 'full-year',
    leaveYearStart: '2026-04-01',
    leaveYearEnd: '2027-03-31',
    workerDate: '2026-09-30',
    ukNation: 'england-wales',
    bankHolidaysCount: '8',
    bankHolidayTreatment: 'included',
    leaveAlreadyTaken: '0',
    carriedOverLeave: '0',
    payRateUnit: 'none',
    payRate: '0',
  },
  {
    label: 'Part-Time (3d)',
    basis: 'days',
    entitlementScheme: 'statutory',
    daysPerWeek: '3',
    hoursPerWeek: '22.5',
    fullTimeHoursPerWeek: '37.5',
    irregularHours: '450',
    customFullTimeDays: '28',
    employmentMode: 'full-year',
    leaveYearStart: '2026-04-01',
    leaveYearEnd: '2027-03-31',
    workerDate: '2026-09-30',
    ukNation: 'england-wales',
    bankHolidaysCount: '8',
    bankHolidayTreatment: 'included',
    leaveAlreadyTaken: '0',
    carriedOverLeave: '0',
    payRateUnit: 'none',
    payRate: '0',
  },
  {
    label: '20h / 37.5h Week',
    basis: 'hours',
    entitlementScheme: 'statutory',
    daysPerWeek: '3',
    hoursPerWeek: '20',
    fullTimeHoursPerWeek: '37.5',
    irregularHours: '450',
    customFullTimeDays: '28',
    employmentMode: 'full-year',
    leaveYearStart: '2026-04-01',
    leaveYearEnd: '2027-03-31',
    workerDate: '2026-09-30',
    ukNation: 'england-wales',
    bankHolidaysCount: '8',
    bankHolidayTreatment: 'included',
    leaveAlreadyTaken: '0',
    carriedOverLeave: '0',
    payRateUnit: 'hourly',
    payRate: '15',
  },
  {
    label: 'Leaving 30 Sep',
    basis: 'days',
    entitlementScheme: 'statutory',
    daysPerWeek: '5',
    hoursPerWeek: '37.5',
    fullTimeHoursPerWeek: '37.5',
    irregularHours: '450',
    customFullTimeDays: '28',
    employmentMode: 'leaver',
    leaveYearStart: '2026-04-01',
    leaveYearEnd: '2027-03-31',
    workerDate: '2026-09-30',
    ukNation: 'england-wales',
    bankHolidaysCount: '8',
    bankHolidayTreatment: 'included',
    leaveAlreadyTaken: '6',
    carriedOverLeave: '0',
    payRateUnit: 'daily',
    payRate: '135',
  },
  {
    label: 'Irregular (12.07%)',
    basis: 'irregular-hours',
    entitlementScheme: 'statutory',
    daysPerWeek: '5',
    hoursPerWeek: '37.5',
    fullTimeHoursPerWeek: '37.5',
    irregularHours: '1000',
    customFullTimeDays: '28',
    employmentMode: 'full-year',
    leaveYearStart: '2026-04-01',
    leaveYearEnd: '2027-03-31',
    workerDate: '2026-09-30',
    ukNation: 'england-wales',
    bankHolidaysCount: '8',
    bankHolidayTreatment: 'included',
    leaveAlreadyTaken: '0',
    carriedOverLeave: '0',
    payRateUnit: 'hourly',
    payRate: '13.50',
  },
  {
    label: 'NHS 5–10 Yrs',
    basis: 'days',
    entitlementScheme: 'nhs-5-to-10',
    daysPerWeek: '5',
    hoursPerWeek: '37.5',
    fullTimeHoursPerWeek: '37.5',
    irregularHours: '450',
    customFullTimeDays: '29',
    employmentMode: 'full-year',
    leaveYearStart: '2026-04-01',
    leaveYearEnd: '2027-03-31',
    workerDate: '2026-09-30',
    ukNation: 'england-wales',
    bankHolidaysCount: '8',
    bankHolidayTreatment: 'additional',
    leaveAlreadyTaken: '0',
    carriedOverLeave: '0',
    payRateUnit: 'annual',
    payRate: '39959',
  },
];

function sanitizeQueryNum(raw: string | null, fallback: string, min: number, max: number): string {
  if (!raw || raw.trim() === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) return fallback;
  return String(n);
}

export function AnnualLeaveCalculator() {
  const searchParams = useSearchParams();
  const qpBasis = searchParams.get('basis');
  const qpMode = searchParams.get('mode');
  const qpNation = searchParams.get('nation');

  const [basis, setBasis] = useState<HolidayBasis>(
    qpBasis === 'hours' || qpBasis === 'irregular-hours' ? qpBasis : 'days',
  );
  const [entitlementScheme, setEntitlementScheme] = useState<EntitlementScheme>('statutory');
  const [daysPerWeek, setDaysPerWeek] = useState(() =>
    sanitizeQueryNum(searchParams.get('days'), '5', 0, 7),
  );
  const [hoursPerWeek, setHoursPerWeek] = useState(() =>
    sanitizeQueryNum(searchParams.get('hours'), '37.5', 0, 80),
  );
  const [fullTimeHoursPerWeek, setFullTimeHoursPerWeek] = useState('37.5');
  const [irregularHours, setIrregularHours] = useState(() =>
    sanitizeQueryNum(searchParams.get('irreg'), '450', 0, 4000),
  );
  const [customFullTimeDays, setCustomFullTimeDays] = useState('28');
  const [employmentMode, setEmploymentMode] = useState<'full-year' | 'joiner' | 'leaver'>(
    qpMode === 'joiner' || qpMode === 'leaver' ? qpMode : 'full-year',
  );
  const [leaveYearStart, setLeaveYearStart] = useState('2026-04-01');
  const [leaveYearEnd, setLeaveYearEnd] = useState('2027-03-31');
  const [workerDate, setWorkerDate] = useState('2026-09-30');
  const [ukNation, setUkNation] = useState<UkLeaveNation>(
    qpNation === 'scotland' || qpNation === 'northern-ireland' || qpNation === 'custom'
      ? qpNation
      : 'england-wales',
  );
  const [bankHolidaysCount, setBankHolidaysCount] = useState(() =>
    String(
      resolveNationBankHolidays(
        qpNation === 'scotland' || qpNation === 'northern-ireland' || qpNation === 'custom'
          ? qpNation
          : 'england-wales',
      ),
    ),
  );
  const [bankHolidayTreatment, setBankHolidayTreatment] =
    useState<BankHolidayTreatment>('included');
  const [leaveAlreadyTaken, setLeaveAlreadyTaken] = useState('0');
  const [carriedOverLeave, setCarriedOverLeave] = useState('0');
  const [payRateUnit, setPayRateUnit] = useState<HolidayPayRateUnit>('none');
  const [payRate, setPayRate] = useState('0');
  const [copiedLink, setCopiedLink] = useState(false);

  const effectiveScheme: EntitlementScheme =
    basis === 'irregular-hours' ? 'statutory' : entitlementScheme;

  const parsed = useMemo(
    () =>
      annualLeaveSchema.safeParse({
        basis,
        daysPerWeek: basis === 'days' || basis === 'hours' ? daysPerWeek : '5',
        hoursPerWeek: basis === 'hours' ? hoursPerWeek : '37.5',
        fullTimeHoursPerWeek,
        irregularHoursWorked: basis === 'irregular-hours' ? irregularHours : '0',
        entitlementScheme: effectiveScheme,
        customFullTimeDays: effectiveScheme === 'custom' ? customFullTimeDays : '28',
        employmentMode: basis === 'irregular-hours' ? 'full-year' : employmentMode,
        leaveYearStartIso: leaveYearStart,
        leaveYearEndIso: leaveYearEnd,
        workerStartOrLeaveIso: workerDate,
        ukNation,
        bankHolidaysCount:
          ukNation === 'custom'
            ? bankHolidaysCount
            : String(resolveNationBankHolidays(ukNation)),
        bankHolidayTreatment,
        leaveAlreadyTaken,
        carriedOverLeave,
        payRateUnit,
        payRate: payRateUnit === 'none' ? '0' : payRate,
      }),
    [
      basis,
      daysPerWeek,
      hoursPerWeek,
      fullTimeHoursPerWeek,
      irregularHours,
      effectiveScheme,
      customFullTimeDays,
      employmentMode,
      leaveYearStart,
      leaveYearEnd,
      workerDate,
      ukNation,
      bankHolidaysCount,
      bankHolidayTreatment,
      leaveAlreadyTaken,
      carriedOverLeave,
      payRateUnit,
      payRate,
    ],
  );

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateAnnualLeave({
      basis: d.basis,
      daysPerWeek: d.daysPerWeek,
      hoursPerWeek: d.hoursPerWeek,
      fullTimeHoursPerWeek: d.fullTimeHoursPerWeek,
      irregularHoursWorked: d.irregularHoursWorked,
      entitlementScheme: d.entitlementScheme,
      customFullTimeDays: d.customFullTimeDays,
      employmentMode: d.employmentMode,
      leaveYearStartIso: d.leaveYearStartIso,
      leaveYearEndIso: d.leaveYearEndIso,
      workerStartOrLeaveIso: d.workerStartOrLeaveIso,
      ukNation: d.ukNation,
      bankHolidaysCount: d.bankHolidaysCount,
      bankHolidayTreatment: d.bankHolidayTreatment,
      leaveAlreadyTaken: d.leaveAlreadyTaken,
      carriedOverLeave: d.carriedOverLeave,
      payRateUnit: d.payRateUnit,
      payRatePence: poundsToPence(d.payRate),
    });
  }, [parsed]);

  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;

  function applyPreset(preset: LeavePreset) {
    setBasis(preset.basis);
    setEntitlementScheme(preset.entitlementScheme);
    setDaysPerWeek(preset.daysPerWeek);
    setHoursPerWeek(preset.hoursPerWeek);
    setFullTimeHoursPerWeek(preset.fullTimeHoursPerWeek);
    setIrregularHours(preset.irregularHours);
    setCustomFullTimeDays(preset.customFullTimeDays);
    setEmploymentMode(preset.employmentMode);
    setLeaveYearStart(preset.leaveYearStart);
    setLeaveYearEnd(preset.leaveYearEnd);
    setWorkerDate(preset.workerDate);
    setUkNation(preset.ukNation);
    setBankHolidaysCount(preset.bankHolidaysCount);
    setBankHolidayTreatment(preset.bankHolidayTreatment);
    setLeaveAlreadyTaken(preset.leaveAlreadyTaken);
    setCarriedOverLeave(preset.carriedOverLeave);
    setPayRateUnit(preset.payRateUnit);
    setPayRate(preset.payRate);
  }

  function handleReset() {
    applyPreset(LEAVE_PRESETS[0]);
  }

  function handleNationChange(nextNation: UkLeaveNation) {
    setUkNation(nextNation);
    if (nextNation !== 'custom') {
      setBankHolidaysCount(String(resolveNationBankHolidays(nextNation)));
    }
  }

  function handleSchemeChange(nextScheme: EntitlementScheme) {
    setEntitlementScheme(nextScheme);
    if (nextScheme.startsWith('nhs-')) {
      setBankHolidayTreatment('additional');
    }
  }

  async function handleCopyShareLink() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    const params = new URLSearchParams();
    params.set('basis', basis);
    params.set('mode', employmentMode);
    params.set('nation', ukNation);
    if (basis === 'days') params.set('days', daysPerWeek);
    if (basis === 'hours') params.set('hours', hoursPerWeek);
    if (basis === 'irregular-hours') params.set('irreg', irregularHours);

    const shareUrl = `${window.location.origin}/annual-leave-calculator/?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div className="space-y-4">
      {/* Quick Presets & Local Privacy Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0]/90 bg-white/80 px-3.5 py-2.5 backdrop-blur-md shadow-[0_4px_18px_-10px_rgba(23,32,51,0.08)] sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569]">Quick scenarios:</span>
          {LEAVE_PRESETS.map((preset) => (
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
            className="space-y-5 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
          >
            <FormHeaderBar onReset={handleReset} />

            <SegmentedToggle
              label="Calculation basis"
              value={basis}
              onChange={setBasis}
              options={[
                { value: 'days', label: 'Days / Week' },
                { value: 'hours', label: 'Hours / Week' },
                { value: 'irregular-hours', label: 'Irregular (12.07%)' },
              ]}
            />

            {basis !== 'irregular-hours' && (
              <SelectField
                id="al-scheme"
                label="Entitlement scheme / service tier"
                value={entitlementScheme}
                onChange={(v) => handleSchemeChange(v as EntitlementScheme)}
                options={[
                  { value: 'statutory', label: 'UK Statutory Minimum (5.6 weeks / max 28 days)' },
                  { value: 'nhs-under-5', label: 'NHS Agenda for Change: <5 yrs (27d + BH)' },
                  { value: 'nhs-5-to-10', label: 'NHS Agenda for Change: 5–10 yrs (29d + BH)' },
                  { value: 'nhs-10-plus', label: 'NHS Agenda for Change: 10+ yrs (33d + BH)' },
                  { value: 'custom', label: 'Custom contractual full-time entitlement' },
                ]}
                hint="NHS Agenda for Change tiers add bank holidays separately (35, 37, or 41 total days FT)."
              />
            )}

            {effectiveScheme === 'custom' && basis !== 'irregular-hours' && (
              <NumberInputField
                id="al-custom-ft"
                label="Full-time contractual leave days (per year)"
                suffix="days"
                value={customFullTimeDays}
                onChange={setCustomFullTimeDays}
                min={0}
                max={60}
                step="0.5"
                error={fieldErrors.customFullTimeDays?.[0]}
              />
            )}

            {basis === 'days' && (
              <NumberInputField
                id="al-days"
                label="Working days per week"
                suffix="days"
                value={daysPerWeek}
                onChange={setDaysPerWeek}
                min={0}
                max={7}
                step="0.5"
                hint="5 days/week gives 28 statutory days; 3 days/week gives 16.8 days."
                error={fieldErrors.daysPerWeek?.[0]}
              />
            )}

            {basis === 'hours' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberInputField
                  id="al-hours"
                  label="Contracted hours per week"
                  suffix="hrs"
                  value={hoursPerWeek}
                  onChange={setHoursPerWeek}
                  min={0}
                  max={80}
                  step="0.5"
                  error={fieldErrors.hoursPerWeek?.[0]}
                />
                <NumberInputField
                  id="al-ft-hours"
                  label="Full-time weekly hours"
                  suffix="hrs"
                  value={fullTimeHoursPerWeek}
                  onChange={setFullTimeHoursPerWeek}
                  min={1}
                  max={60}
                  step="0.25"
                  hint="Typically 37.5 or 38.75 hrs."
                  error={fieldErrors.fullTimeHoursPerWeek?.[0]}
                />
                <div className="sm:col-span-2">
                  <NumberInputField
                    id="al-hours-days"
                    label="Working days per week (for daily & bank-holiday equivalence)"
                    suffix="days"
                    value={daysPerWeek}
                    onChange={setDaysPerWeek}
                    min={0}
                    max={7}
                    step="0.5"
                    error={fieldErrors.daysPerWeek?.[0]}
                  />
                </div>
              </div>
            )}

            {basis === 'irregular-hours' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberInputField
                  id="al-irreg"
                  label="Actual hours worked in period"
                  suffix="hrs"
                  value={irregularHours}
                  onChange={setIrregularHours}
                  min={0}
                  max={4000}
                  step="0.5"
                  hint="Accrues at statutory 12.07% of hours worked."
                  error={fieldErrors.irregularHoursWorked?.[0]}
                />
                <NumberInputField
                  id="al-irreg-ft"
                  label="Full-time benchmark hours/week"
                  suffix="hrs"
                  value={fullTimeHoursPerWeek}
                  onChange={setFullTimeHoursPerWeek}
                  min={1}
                  max={60}
                  step="0.25"
                  hint="Used for the 5.6-week annual accrual cap."
                  error={fieldErrors.fullTimeHoursPerWeek?.[0]}
                />
              </div>
            )}

            {basis !== 'irregular-hours' && (
              <>
                <SegmentedToggle
                  label="Employment period"
                  value={employmentMode}
                  onChange={setEmploymentMode}
                  options={[
                    { value: 'full-year', label: 'Full Year' },
                    { value: 'joiner', label: 'Starter (Mid-Yr)' },
                    { value: 'leaver', label: 'Leaving Job' },
                  ]}
                />

                {employmentMode !== 'full-year' && (
                  <div className="grid gap-3 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3.5 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor="al-start" className="block text-xs font-medium text-[#172033]">
                        Leave year start (e.g. 1 Apr)
                      </label>
                      <input
                        id="al-start"
                        type="date"
                        value={leaveYearStart}
                        onChange={(e) => setLeaveYearStart(e.target.value)}
                        className="h-11 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] focus:border-[#007958] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="al-end" className="block text-xs font-medium text-[#172033]">
                        Leave year end (e.g. 31 Mar)
                      </label>
                      <input
                        id="al-end"
                        type="date"
                        value={leaveYearEnd}
                        onChange={(e) => setLeaveYearEnd(e.target.value)}
                        className="h-11 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] focus:border-[#007958] focus:outline-none"
                      />
                      {fieldErrors.leaveYearEndIso?.[0] && (
                        <p role="alert" className="text-xs font-medium text-[#DC2626]">
                          {fieldErrors.leaveYearEndIso[0]}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <label htmlFor="al-worker" className="block text-xs font-medium text-[#172033]">
                        {employmentMode === 'joiner' ? 'Employment start date' : 'Final leaving date'}
                      </label>
                      <input
                        id="al-worker"
                        type="date"
                        value={workerDate}
                        onChange={(e) => setWorkerDate(e.target.value)}
                        className="h-11 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033] focus:border-[#007958] focus:outline-none"
                      />
                      {fieldErrors.workerStartOrLeaveIso?.[0] && (
                        <p role="alert" className="text-xs font-medium text-[#DC2626]">
                          {fieldErrors.workerStartOrLeaveIso[0]}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Bank Holidays & Nation */}
                <div className="space-y-4 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3.5">
                  <SelectField
                    id="al-nation"
                    label="UK bank holiday region"
                    value={ukNation}
                    onChange={(v) => handleNationChange(v as UkLeaveNation)}
                    options={[
                      { value: 'england-wales', label: 'England & Wales (8 bank holidays)' },
                      { value: 'scotland', label: 'Scotland (9 bank holidays)' },
                      { value: 'northern-ireland', label: 'Northern Ireland (10 bank holidays)' },
                      { value: 'custom', label: 'Custom bank holiday count' },
                    ]}
                  />

                  {ukNation === 'custom' && (
                    <NumberInputField
                      id="al-bh"
                      label="Full-time bank holidays in leave year"
                      suffix="days"
                      value={bankHolidaysCount}
                      onChange={setBankHolidaysCount}
                      min={0}
                      max={20}
                      step="1"
                      error={fieldErrors.bankHolidaysCount?.[0]}
                    />
                  )}

                  {!effectiveScheme.startsWith('nhs-') && (
                    <SegmentedToggle
                      label="Bank holiday contract rule"
                      value={bankHolidayTreatment}
                      onChange={setBankHolidayTreatment}
                      options={[
                        { value: 'included', label: 'Included in entitlement' },
                        { value: 'additional', label: 'Granted on top (+)' },
                      ]}
                    />
                  )}
                </div>
              </>
            )}

            {/* Leave Taken, Carry-Over & Optional Holiday Pay */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <NumberInputField
                id="al-taken"
                label={`Leave already taken (${basis === 'days' ? 'days' : 'hrs'})`}
                suffix={basis === 'days' ? 'days' : 'hrs'}
                value={leaveAlreadyTaken}
                onChange={setLeaveAlreadyTaken}
                min={0}
                max={365}
                step="0.5"
                error={fieldErrors.leaveAlreadyTaken?.[0]}
              />
              <NumberInputField
                id="al-carry"
                label={`Carried over from prior yr (${basis === 'days' ? 'days' : 'hrs'})`}
                suffix={basis === 'days' ? 'days' : 'hrs'}
                value={carriedOverLeave}
                onChange={setCarriedOverLeave}
                min={0}
                max={60}
                step="0.5"
                hint="Reg 13A allows up to 1.6 weeks (8 days FT) by agreement."
                error={fieldErrors.carriedOverLeave?.[0]}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField
                id="al-pay-unit"
                label="Holiday pay calculation (optional)"
                value={payRateUnit}
                onChange={(v) => setPayRateUnit(v as HolidayPayRateUnit)}
                options={[
                  { value: 'none', label: 'Days / hours only (no £ pay)' },
                  { value: 'hourly', label: 'Hourly rate (£/hr)' },
                  { value: 'daily', label: 'Daily rate (£/day)' },
                  { value: 'annual', label: 'Annual gross salary (£/yr)' },
                ]}
              />
              {payRateUnit !== 'none' && (
                <NumberInputField
                  id="al-pay-rate"
                  label={
                    payRateUnit === 'hourly'
                      ? 'Hourly pay rate'
                      : payRateUnit === 'daily'
                        ? 'Daily pay rate'
                        : 'Annual gross salary'
                  }
                  prefix="£"
                  value={payRate}
                  onChange={setPayRate}
                  min={0}
                  max={1_000_000}
                  step="0.01"
                  error={fieldErrors.payRate?.[0]}
                />
              )}
            </div>
          </form>
        }
        results={<AnnualLeaveResults result={result} employmentMode={employmentMode} />}
      />
    </div>
  );
}
