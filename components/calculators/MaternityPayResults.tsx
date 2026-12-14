'use client';

import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Printer,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { SmpResult } from '@/lib/calculations/statutoryPay';
import { formatPenceAsGbp } from '@/lib/formatting/money';

interface MaternityPayResultsProps {
  result: SmpResult | null;
}

const STATUS_LABELS: Record<SmpResult['employmentStatus'], string> = {
  employee: 'Employee (Full-time / Part-time)',
  agency: 'Agency Worker (Class 1 NI)',
  'self-employed': 'Self-Employed',
};

function formatDisplayDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function MaternityPayResults({ result }: MaternityPayResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid earnings (£0 or more), paid SMP weeks (1–39), and total maternity leave weeks
          (up to 52) to calculate 2026/27 UK Statutory Maternity Pay.
        </p>
      </div>
    );
  }

  async function handleCopySummary() {
    if (typeof navigator === 'undefined' || !result) return;
    const lines = [
      `UK Statutory Maternity Pay (SMP) Summary (2026/27)`,
      `Employment Status: ${STATUS_LABELS[result.employmentStatus]}`,
      `Eligibility Status: ${result.eligible ? 'Eligible for Statutory Maternity Pay' : `Not Eligible — ${result.ineligibleReason ?? 'Check criteria'}`}`,
      `Effective Average Weekly Earnings (AWE): ${formatPenceAsGbp(result.effectiveAwePence)} (2026/27 LEL: £129.00/wk)`,
      `First ${result.firstSixWeeksCount} Week(s) Rate (90% AWE): ${formatPenceAsGbp(result.firstSixWeeksWeeklyPence)}/wk (Total: ${formatPenceAsGbp(result.firstSixWeeksTotalPence)})`,
      `Remaining ${result.remainingWeeksCount} Week(s) Rate: ${formatPenceAsGbp(result.remainingWeeksWeeklyPence)}/wk (Total: ${formatPenceAsGbp(result.remainingWeeksTotalPence)})`,
      `Total Gross SMP (${result.paidWeeksRequested} Paid Weeks): ${formatPenceAsGbp(result.totalGrossSmpPence)}`,
      `Total Leave Planned: ${result.totalLeaveWeeks} week(s) (${result.unpaidLeaveWeeks} unpaid week(s))`,
    ];

    if (result.qualifyingDates) {
      lines.push(
        `Qualifying Week (15th wk before EWC): ${formatDisplayDate(result.qualifyingDates.qualifyingWeekStartIso)} – ${formatDisplayDate(result.qualifyingDates.qualifyingWeekEndIso)}`,
        `26-Week Employment Start Deadline: On or before ${formatDisplayDate(result.qualifyingDates.mustBeEmployedSinceIso)}`,
      );
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div aria-live="polite" className="space-y-6">
      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7">
        {/* Header + Actions */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              Statutory Maternity Pay (SMP) 2026/27 Breakdown
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              2026/27 UK statutory rates: 90% of AWE for the first 6 weeks, then the lower of
              £194.32/week or 90% of AWE for up to 33 more weeks (£129.00/wk LEL).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#007958] hover:text-[#006B4E] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              {copiedSummary ? (
                <>
                  <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#007958]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Copy summary</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => typeof window !== 'undefined' && window.print()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#005EB8] hover:text-[#005EB8] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              <Printer aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Eligibility Status Banner */}
        {result.eligible ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#007958]/25 bg-[#ECFDF5]/70 p-4 text-xs text-[#172033]">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#007958]" />
            <span>
              <strong>Eligible for Statutory Maternity Pay ({STATUS_LABELS[result.employmentStatus]}):</strong>{' '}
              Your effective AWE ({formatPenceAsGbp(result.effectiveAwePence)}/wk) meets the
              2026/27 £129.00/wk Lower Earnings Limit and 26-week service rule. Weeks 1–
              {result.firstSixWeeksCount} pay {formatPenceAsGbp(result.firstSixWeeksWeeklyPence)}
              /wk;{' '}
              {result.remainingWeeksCount > 0
                ? `remaining ${result.remainingWeeksCount} week(s) pay ${formatPenceAsGbp(result.remainingWeeksWeeklyPence)}/wk (${result.used90PercentCapInPhase2 ? '90% of AWE cap' : '2026/27 statutory standard rate'}).`
                : 'no Phase 2 weeks selected.'}
            </span>
          </div>
        ) : (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/70 p-4 text-xs text-[#92400E]"
          >
            <XCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Not Eligible for SMP:</strong> {result.ineligibleReason}
            </span>
          </div>
        )}

        {/* Headline KPIs */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
            <p className="text-xs font-medium text-white/90">Total Gross SMP</p>
            <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {formatPenceAsGbp(result.totalGrossSmpPence)}
            </p>
            <p className="mt-1 text-xs text-white/90">
              {result.eligible
                ? `Across ${result.paidWeeksRequested} paid week(s)`
                : 'Not eligible for employer SMP'}
            </p>
          </div>

          <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
            <p className="text-xs font-medium text-[#475569]">Weeks 1–6 (90% AWE)</p>
            <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {formatPenceAsGbp(result.firstSixWeeksWeeklyPence)}
              <span className="text-xs font-medium text-[#475569]">/wk</span>
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              Phase 1 total: {formatPenceAsGbp(result.firstSixWeeksTotalPence)}
            </p>
          </div>

          <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
            <p className="text-xs font-medium text-[#475569]">Weeks 7–39 Rate</p>
            <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {formatPenceAsGbp(result.remainingWeeksWeeklyPence)}
              <span className="text-xs font-medium text-[#475569]">/wk</span>
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              {result.remainingWeeksCount > 0
                ? `${result.remainingWeeksCount} wks = ${formatPenceAsGbp(result.remainingWeeksTotalPence)}`
                : 'Up to 33 wks at £194.32 or 90%'}
            </p>
          </div>
        </div>

        {/* Qualifying Week Timeline Card (when due date supplied) */}
        {result.qualifyingDates && (
          <div className="rounded-xl border border-[#005EB8]/20 bg-[#EFF6FF]/60 p-4 text-xs text-[#172033]">
            <div className="flex items-center gap-2 font-semibold text-[#172033]">
              <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0 text-[#005EB8]" />
              <span>
                Key Maternity Dates (Due {formatDisplayDate(result.qualifyingDates.dueDateIso)})
              </span>
            </div>
            <dl className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
                <dt className="text-[#475569]">Expected Week of Childbirth (EWC)</dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#172033]">
                  {formatDisplayDate(result.qualifyingDates.expectedWeekStartIso)} –{' '}
                  {formatDisplayDate(result.qualifyingDates.expectedWeekEndIso)}
                </dd>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
                <dt className="text-[#475569]">Qualifying Week (15th wk before EWC)</dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#006B4E]">
                  {formatDisplayDate(result.qualifyingDates.qualifyingWeekStartIso)} –{' '}
                  {formatDisplayDate(result.qualifyingDates.qualifyingWeekEndIso)}
                </dd>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
                <dt className="text-[#475569]">26-Week Employment Start Deadline</dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#172033]">
                  On or before {formatDisplayDate(result.qualifyingDates.mustBeEmployedSinceIso)}
                </dd>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
                <dt className="text-[#475569]">Earliest SMP Start (11 wks before EWC)</dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#172033]">
                  {formatDisplayDate(result.qualifyingDates.earliestSmpStartIso)}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {/* Component Breakdown Table */}
        <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="py-2.5 pr-4">
                  Statutory Maternity Pay Calculation Component
                </th>
                <th scope="col" className="whitespace-nowrap py-2.5 pl-4 text-right">
                  2026/27 Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              <tr>
                <td className="py-2.5 pr-4">Effective Average Weekly Earnings (AWE)</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.effectiveAwePence)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">2026/27 Lower Earnings Limit (LEL) check</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.lowerEarningsLimitWeeklyPence)}/wk (
                  {result.meetsEarningsThreshold ? 'Met' : 'Not met'})
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">90% of AWE weekly figure</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.ninetyPercentAwePence)}/wk
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">
                  Phase 1 ({result.firstSixWeeksCount} weeks at 90% AWE)
                </td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.firstSixWeeksTotalPence)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">
                  Phase 2 ({result.remainingWeeksCount} weeks at{' '}
                  {result.used90PercentCapInPhase2 ? '90% AWE' : '£194.32/wk'})
                </td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.remainingWeeksTotalPence)}
                </td>
              </tr>
              <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                <td className="py-2.5 pr-4">
                  Total gross SMP ({result.paidWeeksRequested} paid weeks)
                </td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.totalGrossSmpPence)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">Average weekly SMP across paid weeks</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.averageWeeklyOverPaidWeeksPence)}/wk
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">
                  Average weekly equivalent across full {result.totalLeaveWeeks}-week leave
                </td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.averageWeeklyOverLeavePence)}/wk
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">Planned leave split (paid + unpaid statutory leave)</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {result.paidWeeksRequested} paid + {result.unpaidLeaveWeeks} unpaid wks
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* PAYE Tax/NI + OMP Note + Disclaimer + Internal Links */}
        <div className="space-y-3 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
          <div className="flex items-start gap-2 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-[#172033]">
            <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
            <p>
              <strong className="font-semibold">
                PAYE tax, Occupational Maternity Pay &amp; non-advice disclaimer:
              </strong>{' '}
              SMP is taxable gross pay subject to Income Tax, Class 1 National Insurance, pension
              contributions, and student loan deductions where weekly earnings exceed HMRC
              thresholds. Contractual Occupational Maternity Pay (OMP) usually tops up rather than
              doubles SMP. Figures are 2026/27 informational estimates — not tax, legal, or payroll
              advice.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/take-home-pay-calculator/"
              className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              <span>Estimate PAYE Tax &amp; NI on Take Home Pay Calculator</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/annual-leave-calculator/"
              className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              <span>Check holiday accrual during maternity leave</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
