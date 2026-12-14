'use client';

import { Check, Link2, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  calculateStatutorySickPay,
  type SspEarningsInputMode,
  type SspEmploymentStatus,
} from '@/lib/calculations/statutoryPay';
import { poundsToPence } from '@/lib/formatting/money';
import { sspSchema } from '@/lib/validation/calculators';
import {
  CheckboxField,
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  SelectField,
} from './FormFields';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';
import { StatutorySickPayResults } from './StatutorySickPayResults';

interface SspPreset {
  label: string;
  earningsInputMode: SspEarningsInputMode;
  earningsAmount: string;
  qualifyingDaysPerWeek: string;
  sickDaysInPeriod: string;
  employmentStatus: SspEmploymentStatus;
  isLinkedPeriod: boolean;
  priorLinkedSspWeeksUsed: string;
  contractualDailySickPay: string;
}

const SSP_PRESETS: SspPreset[] = [
  {
    label: '£450/wk (5 Days)',
    earningsInputMode: 'awe',
    earningsAmount: '450',
    qualifyingDaysPerWeek: '5',
    sickDaysInPeriod: '5',
    employmentStatus: 'employee',
    isLinkedPeriod: false,
    priorLinkedSspWeeksUsed: '0',
    contractualDailySickPay: '0',
  },
  {
    label: 'Low Earner (£100/wk)',
    earningsInputMode: 'awe',
    earningsAmount: '100',
    qualifyingDaysPerWeek: '5',
    sickDaysInPeriod: '5',
    employmentStatus: 'employee',
    isLinkedPeriod: false,
    priorLinkedSspWeeksUsed: '0',
    contractualDailySickPay: '0',
  },
  {
    label: '3-Day Part-Time (£185/wk)',
    earningsInputMode: 'awe',
    earningsAmount: '185',
    qualifyingDaysPerWeek: '3',
    sickDaysInPeriod: '3',
    employmentStatus: 'employee',
    isLinkedPeriod: false,
    priorLinkedSspWeeksUsed: '0',
    contractualDailySickPay: '0',
  },
  {
    label: '8-Wk Total (£2,400)',
    earningsInputMode: 'eight-week-total',
    earningsAmount: '2400',
    qualifyingDaysPerWeek: '5',
    sickDaysInPeriod: '10',
    employmentStatus: 'worker',
    isLinkedPeriod: false,
    priorLinkedSspWeeksUsed: '0',
    contractualDailySickPay: '0',
  },
  {
    label: 'Linked Spell (10 Wks Used)',
    earningsInputMode: 'awe',
    earningsAmount: '450',
    qualifyingDaysPerWeek: '5',
    sickDaysInPeriod: '20',
    employmentStatus: 'employee',
    isLinkedPeriod: true,
    priorLinkedSspWeeksUsed: '10',
    contractualDailySickPay: '0',
  },
];

function sanitizeQueryNum(raw: string | null, fallback: string, min: number, max: number): string {
  if (!raw || raw.trim() === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) return fallback;
  return String(n);
}

export function StatutorySickPayCalculator() {
  const searchParams = useSearchParams();
  const qpMode = searchParams.get('mode');
  const qpStatus = searchParams.get('status');

  const [earningsInputMode, setEarningsInputMode] = useState<SspEarningsInputMode>(
    qpMode === 'eight-week-total' || qpMode === 'annual-salary' ? qpMode : 'awe',
  );
  const [earningsAmount, setEarningsAmount] = useState(() =>
    sanitizeQueryNum(searchParams.get('earnings'), '450', 0, 5_000_000),
  );
  const [qualifyingDaysPerWeek, setQualifyingDaysPerWeek] = useState(() =>
    sanitizeQueryNum(searchParams.get('qdays'), '5', 1, 7),
  );
  const [sickDaysInPeriod, setSickDaysInPeriod] = useState(() =>
    sanitizeQueryNum(searchParams.get('sdays'), '5', 0, 365),
  );
  const [employmentStatus, setEmploymentStatus] = useState<SspEmploymentStatus>(
    qpStatus === 'worker' ||
      qpStatus === 'zero-hours' ||
      qpStatus === 'agency' ||
      qpStatus === 'self-employed'
      ? qpStatus
      : 'employee',
  );
  const [isLinkedPeriod, setIsLinkedPeriod] = useState(searchParams.get('linked') === '1');
  const [priorLinkedSspWeeksUsed, setPriorLinkedSspWeeksUsed] = useState(() =>
    sanitizeQueryNum(searchParams.get('prior'), '0', 0, 28),
  );
  const [contractualDailySickPay, setContractualDailySickPay] = useState('0');
  const [copiedLink, setCopiedLink] = useState(false);

  const parsed = useMemo(
    () =>
      sspSchema.safeParse({
        averageWeeklyEarnings: earningsAmount,
        earningsInputMode,
        qualifyingDaysPerWeek,
        sickDaysInPeriod,
        employmentStatus,
        isLinkedPeriod,
        priorLinkedSspWeeksUsed,
        contractualDailySickPay,
      }),
    [
      earningsAmount,
      earningsInputMode,
      qualifyingDaysPerWeek,
      sickDaysInPeriod,
      employmentStatus,
      isLinkedPeriod,
      priorLinkedSspWeeksUsed,
      contractualDailySickPay,
    ],
  );

  const fieldErrors = useMemo(() => {
    if (parsed.success) return {};
    const out: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!out[key]) out[key] = issue.message;
    }
    return out;
  }, [parsed]);

  const result = useMemo(() => {
    if (!parsed.success) return null;
    const d = parsed.data;
    return calculateStatutorySickPay({
      averageWeeklyEarningsPence: poundsToPence(d.averageWeeklyEarnings),
      earningsInputMode: d.earningsInputMode,
      qualifyingDaysPerWeek: d.qualifyingDaysPerWeek,
      sickDaysInPeriod: d.sickDaysInPeriod,
      employmentStatus: d.employmentStatus,
      isLinkedPeriod: d.isLinkedPeriod,
      priorLinkedSspWeeksUsed: d.priorLinkedSspWeeksUsed,
      contractualDailySickPayPence: poundsToPence(d.contractualDailySickPay),
    });
  }, [parsed]);

  function applyPreset(preset: SspPreset) {
    setEarningsInputMode(preset.earningsInputMode);
    setEarningsAmount(preset.earningsAmount);
    setQualifyingDaysPerWeek(preset.qualifyingDaysPerWeek);
    setSickDaysInPeriod(preset.sickDaysInPeriod);
    setEmploymentStatus(preset.employmentStatus);
    setIsLinkedPeriod(preset.isLinkedPeriod);
    setPriorLinkedSspWeeksUsed(preset.priorLinkedSspWeeksUsed);
    setContractualDailySickPay(preset.contractualDailySickPay);
  }

  function handleReset() {
    applyPreset(SSP_PRESETS[0]);
  }

  async function handleCopyShareLink() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    const params = new URLSearchParams({
      mode: earningsInputMode,
      earnings: earningsAmount,
      qdays: qualifyingDaysPerWeek,
      sdays: sickDaysInPeriod,
      status: employmentStatus,
      linked: isLinkedPeriod ? '1' : '0',
      prior: priorLinkedSspWeeksUsed,
    });
    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked
    }
  }

  const earningsLabel =
    earningsInputMode === 'eight-week-total'
      ? 'Gross earnings over 8-week relevant period'
      : earningsInputMode === 'annual-salary'
        ? 'Gross annual salary (divided by 52 weeks)'
        : 'Average Weekly Earnings (AWE)';

  const earningsHint =
    earningsInputMode === 'eight-week-total'
      ? 'Enter total gross pay received in the 8 weeks before sickness; divided by 8 automatically.'
      : earningsInputMode === 'annual-salary'
        ? 'Estimated as gross annual salary ÷ 52. Fixed-pay employees still qualify from Day 1.'
        : '2026/27 SSP is payable from Day 1 with no Lower Earnings Limit (80% of AWE or £123.25/wk).';

  return (
    <div className="space-y-4">
      {/* Quick Scenarios & Privacy Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0]/90 bg-white/80 px-3.5 py-2.5 backdrop-blur-md sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569]">Quick scenarios:</span>
          {SSP_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="inline-flex min-h-[44px] items-center rounded-md border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-medium text-[#172033] transition-colors hover:border-[#007958] hover:text-[#006B4E] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#007958]" />
            <span>Calculated locally — no personal data stored</span>
          </span>
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#005EB8] transition-colors hover:border-[#005EB8] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
          >
            {copiedLink ? (
              <>
                <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#007958]" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Share</span>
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
              label="Earnings input method"
              value={earningsInputMode}
              onChange={(v) => setEarningsInputMode(v as SspEarningsInputMode)}
              options={[
                { value: 'awe', label: 'Weekly AWE' },
                { value: 'eight-week-total', label: '8-Week Total' },
                { value: 'annual-salary', label: 'Annual Salary' },
              ]}
            />

            <NumberInputField
              id="ssp-awe"
              label={earningsLabel}
              prefix="£"
              value={earningsAmount}
              onChange={setEarningsAmount}
              step="10"
              error={fieldErrors.averageWeeklyEarnings}
              hint={earningsHint}
            />

            <SelectField
              id="ssp-status"
              label="Employment status"
              value={employmentStatus}
              onChange={(v) => setEmploymentStatus(v as SspEmploymentStatus)}
              options={[
                { value: 'employee', label: 'Employee (Full-time / Part-time)' },
                { value: 'worker', label: 'Eligible Worker (PAYE)' },
                { value: 'zero-hours', label: 'Zero-Hours / Casual Worker' },
                { value: 'agency', label: 'Agency Worker' },
                { value: 'self-employed', label: 'Self-Employed (Ineligible for SSP)' },
              ]}
              hint="Employees, agency workers, and eligible PAYE workers qualify for Day-1 SSP."
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <NumberInputField
                id="ssp-qdays"
                label="Qualifying days / week"
                value={qualifyingDaysPerWeek}
                onChange={setQualifyingDaysPerWeek}
                min={1}
                max={7}
                step="1"
                error={fieldErrors.qualifyingDaysPerWeek}
                hint="Contracted working days per week (1–7)"
              />

              <NumberInputField
                id="ssp-sdays"
                label="Qualifying sick days"
                value={sickDaysInPeriod}
                onChange={setSickDaysInPeriod}
                min={0}
                max={365}
                step="1"
                error={fieldErrors.sickDaysInPeriod}
                hint="Normal work days missed (0–365)"
              />
            </div>

            <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
              <CheckboxField
                id="ssp-linked"
                label="Linked sickness spell (previous SSP absence ended within the last 8 weeks)"
                checked={isLinkedPeriod}
                onChange={setIsLinkedPeriod}
                hint="Linked spells share the same 28-week maximum statutory SSP cap."
              />

              {isLinkedPeriod && (
                <NumberInputField
                  id="ssp-prior-weeks"
                  label="SSP weeks already paid in linked spells"
                  value={priorLinkedSspWeeksUsed}
                  onChange={setPriorLinkedSspWeeksUsed}
                  min={0}
                  max={28}
                  step="0.5"
                  error={fieldErrors.priorLinkedSspWeeksUsed}
                  hint="Deducted from your 28-week maximum SSP entitlement"
                />
              )}

              <NumberInputField
                id="ssp-contractual"
                label="Optional contractual / company sick pay (£ per day)"
                prefix="£"
                value={contractualDailySickPay}
                onChange={setContractualDailySickPay}
                min={0}
                max={10000}
                step="5"
                error={fieldErrors.contractualDailySickPay}
                hint="Leave at £0 to calculate statutory SSP only"
              />
            </div>
          </form>
        }
        results={<StatutorySickPayResults result={result} />}
      />
    </div>
  );
}
