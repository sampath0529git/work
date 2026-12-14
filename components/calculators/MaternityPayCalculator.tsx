'use client';

import { Check, Link2, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  calculateStatutoryMaternityPay,
  type SmpEarningsInputMode,
  type SmpEmploymentStatus,
} from '@/lib/calculations/statutoryPay';
import { poundsToPence } from '@/lib/formatting/money';
import { smpSchema } from '@/lib/validation/calculators';
import {
  CheckboxField,
  FieldWrapper,
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  SelectField,
} from './FormFields';
import { MaternityPayResults } from './MaternityPayResults';
import { TwoColumnCalculatorGrid } from './ResultBreakdown';

interface SmpPreset {
  label: string;
  earningsInputMode: SmpEarningsInputMode;
  earningsAmount: string;
  employmentStatus: SmpEmploymentStatus;
  paidWeeks: string;
  totalLeaveWeeks: string;
  continuous26: boolean;
}

const SMP_PRESETS: SmpPreset[] = [
  {
    label: '£550/wk (39 Wks)',
    earningsInputMode: 'awe',
    earningsAmount: '550',
    employmentStatus: 'employee',
    paidWeeks: '39',
    totalLeaveWeeks: '52',
    continuous26: true,
  },
  {
    label: '£500/wk (GOV.UK Ex.)',
    earningsInputMode: 'awe',
    earningsAmount: '500',
    employmentStatus: 'employee',
    paidWeeks: '39',
    totalLeaveWeeks: '52',
    continuous26: true,
  },
  {
    label: 'Low Earner (£150/wk)',
    earningsInputMode: 'awe',
    earningsAmount: '150',
    employmentStatus: 'employee',
    paidWeeks: '39',
    totalLeaveWeeks: '52',
    continuous26: true,
  },
  {
    label: 'Below LEL (£110/wk)',
    earningsInputMode: 'awe',
    earningsAmount: '110',
    employmentStatus: 'employee',
    paidWeeks: '39',
    totalLeaveWeeks: '52',
    continuous26: true,
  },
  {
    label: '£35k Annual Salary',
    earningsInputMode: 'annual-salary',
    earningsAmount: '35000',
    employmentStatus: 'employee',
    paidWeeks: '39',
    totalLeaveWeeks: '52',
    continuous26: true,
  },
];

function sanitizeQueryNum(raw: string | null, fallback: string, min: number, max: number): string {
  if (!raw || raw.trim() === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) return fallback;
  return String(n);
}

function sanitizeQueryDate(raw: string | null): string {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return '';
  return raw;
}

export function MaternityPayCalculator() {
  const searchParams = useSearchParams();
  const qpMode = searchParams.get('mode');
  const qpStatus = searchParams.get('status');

  const [earningsInputMode, setEarningsInputMode] = useState<SmpEarningsInputMode>(
    qpMode === 'eight-week-total' ||
      qpMode === 'monthly-salary' ||
      qpMode === 'annual-salary'
      ? qpMode
      : 'awe',
  );
  const [earningsAmount, setEarningsAmount] = useState(() =>
    sanitizeQueryNum(searchParams.get('earnings'), '550', 0, 10_000_000),
  );
  const [employmentStatus, setEmploymentStatus] = useState<SmpEmploymentStatus>(
    qpStatus === 'agency' || qpStatus === 'self-employed' ? qpStatus : 'employee',
  );
  const [paidWeeks, setPaidWeeks] = useState(() =>
    sanitizeQueryNum(searchParams.get('paid'), '39', 1, 39),
  );
  const [totalLeaveWeeks, setTotalLeaveWeeks] = useState(() =>
    sanitizeQueryNum(searchParams.get('leave'), '52', 1, 52),
  );
  const [continuous26, setContinuous26] = useState(
    searchParams.get('service') === '0' ? false : true,
  );
  const [dueDate, setDueDate] = useState(() => sanitizeQueryDate(searchParams.get('due')));
  const [copiedLink, setCopiedLink] = useState(false);

  const parsed = useMemo(
    () =>
      smpSchema.safeParse({
        averageWeeklyEarnings: earningsAmount,
        earningsInputMode,
        employmentStatus,
        weeksOfMaternityLeave: paidWeeks,
        totalLeaveWeeks,
        continuousService26Weeks: continuous26,
        dueDate,
      }),
    [
      earningsAmount,
      earningsInputMode,
      employmentStatus,
      paidWeeks,
      totalLeaveWeeks,
      continuous26,
      dueDate,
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
    return calculateStatutoryMaternityPay({
      averageWeeklyEarningsPence: poundsToPence(d.averageWeeklyEarnings),
      earningsInputMode: d.earningsInputMode,
      employmentStatus: d.employmentStatus,
      weeksOfMaternityLeave: d.weeksOfMaternityLeave,
      totalLeaveWeeks: d.totalLeaveWeeks,
      continuousService26WeeksByQualifyingWeek: d.continuousService26Weeks,
      dueDateIso: d.dueDate || undefined,
    });
  }, [parsed]);

  function applyPreset(preset: SmpPreset) {
    setEarningsInputMode(preset.earningsInputMode);
    setEarningsAmount(preset.earningsAmount);
    setEmploymentStatus(preset.employmentStatus);
    setPaidWeeks(preset.paidWeeks);
    setTotalLeaveWeeks(preset.totalLeaveWeeks);
    setContinuous26(preset.continuous26);
  }

  function handleReset() {
    applyPreset(SMP_PRESETS[0]);
    setDueDate('');
  }

  async function handleCopyShareLink() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    const params = new URLSearchParams({
      mode: earningsInputMode,
      earnings: earningsAmount,
      status: employmentStatus,
      paid: paidWeeks,
      leave: totalLeaveWeeks,
      service: continuous26 ? '1' : '0',
    });
    if (dueDate) params.set('due', dueDate);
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
      ? 'Gross pay in 8-week relevant period'
      : earningsInputMode === 'monthly-salary'
        ? 'Gross monthly salary (× 12 ÷ 52)'
        : earningsInputMode === 'annual-salary'
          ? 'Gross annual salary (÷ 52 weeks)'
          : 'Average Weekly Earnings (AWE)';

  const earningsHint =
    earningsInputMode === 'eight-week-total'
      ? 'Enter total gross pay across the 8 weeks up to the Qualifying Week; divided by 8 automatically.'
      : earningsInputMode === 'monthly-salary'
        ? 'Converted via HMRC monthly AWE rule (monthly gross × 12 ÷ 52). Must be at least £129.00/wk.'
        : earningsInputMode === 'annual-salary'
          ? 'Estimated as gross annual salary ÷ 52. Must equal at least £129.00/week (£6,708/yr) for SMP.'
          : '2026/27 SMP requires AWE of at least £129.00/week (Lower Earnings Limit).';

  return (
    <div className="space-y-4">
      {/* Quick Scenarios & Privacy Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0]/90 bg-white/80 px-3.5 py-2.5 backdrop-blur-md sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569]">Quick scenarios:</span>
          {SMP_PRESETS.map((preset) => (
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
              onChange={(v) => setEarningsInputMode(v as SmpEarningsInputMode)}
              options={[
                { value: 'awe', label: 'Weekly AWE' },
                { value: 'eight-week-total', label: '8-Wk Total' },
                { value: 'monthly-salary', label: 'Monthly' },
                { value: 'annual-salary', label: 'Annual' },
              ]}
            />

            <NumberInputField
              id="smp-awe"
              label={earningsLabel}
              prefix="£"
              value={earningsAmount}
              onChange={setEarningsAmount}
              step="10"
              error={fieldErrors.averageWeeklyEarnings}
              hint={earningsHint}
            />

            <SelectField
              id="smp-status"
              label="Employment status"
              value={employmentStatus}
              onChange={(v) => setEmploymentStatus(v as SmpEmploymentStatus)}
              options={[
                { value: 'employee', label: 'Employee (Full-time / Part-time PAYE)' },
                { value: 'agency', label: 'Agency Worker (Class 1 NI deducted)' },
                { value: 'self-employed', label: 'Self-Employed (Check Maternity Allowance)' },
              ]}
              hint="SMP applies to employed earners paying Class 1 NI; self-employed workers claim Maternity Allowance."
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <NumberInputField
                id="smp-paid-weeks"
                label="Paid SMP weeks claimed"
                value={paidWeeks}
                onChange={setPaidWeeks}
                min={1}
                max={39}
                step="1"
                error={fieldErrors.weeksOfMaternityLeave}
                hint="Maximum 39 statutory paid weeks (6 + 33)"
              />

              <NumberInputField
                id="smp-leave-weeks"
                label="Total maternity leave weeks"
                value={totalLeaveWeeks}
                onChange={setTotalLeaveWeeks}
                min={1}
                max={52}
                step="1"
                error={fieldErrors.totalLeaveWeeks}
                hint="Up to 52 weeks statutory leave (39 paid + 13 unpaid)"
              />
            </div>

            <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
              <CheckboxField
                id="smp-service"
                label="Employed continuously by the same employer for 26+ weeks into the Qualifying Week"
                checked={continuous26}
                onChange={setContinuous26}
                hint="The Qualifying Week is the 15th week before the week your baby is due."
              />

              <FieldWrapper
                id="smp-due-date"
                label="Optional: Baby’s due date (calculates Qualifying Week & key dates)"
                hint="Leave blank if you only need your 2026/27 SMP payout amounts."
                error={fieldErrors.dueDate}
              >
                <input
                  id="smp-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.dueDate)}
                  aria-describedby={
                    fieldErrors.dueDate ? 'smp-due-date-error' : 'smp-due-date-hint'
                  }
                  className="h-11 w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-sm text-[#172033] focus:border-[#007958] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007958]/25"
                />
              </FieldWrapper>
            </div>
          </form>
        }
        results={<MaternityPayResults result={result} />}
      />
    </div>
  );
}
