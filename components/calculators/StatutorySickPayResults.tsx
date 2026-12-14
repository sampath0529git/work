'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Printer,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { SspResult } from '@/lib/calculations/statutoryPay';
import { formatPenceAsGbp } from '@/lib/formatting/money';

interface StatutorySickPayResultsProps {
  result: SspResult | null;
}

const STATUS_LABELS: Record<SspResult['employmentStatus'], string> = {
  employee: 'Employee (Full-time / Part-time)',
  worker: 'Eligible Worker',
  'zero-hours': 'Zero-Hours Contract',
  agency: 'Agency Worker',
  'self-employed': 'Self-Employed',
};

export function StatutorySickPayResults({ result }: StatutorySickPayResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid earnings (£0 or more), qualifying working days per week (1–7), and sick days
          (0–365) to calculate 2026/27 UK Statutory Sick Pay.
        </p>
      </div>
    );
  }

  async function handleCopySummary() {
    if (typeof navigator === 'undefined' || !result) return;
    const lines = [
      `UK Statutory Sick Pay (SSP) Summary (2026/27 — Post-6 April 2026 Rules)`,
      `Employment Status: ${STATUS_LABELS[result.employmentStatus]}`,
      `Eligibility Status: ${result.eligible ? 'Eligible from Day 1 (0 waiting days, no LEL floor)' : `Not Payable — ${result.ineligibleReason ?? 'Check criteria'}`}`,
      `Effective Average Weekly Earnings (AWE): ${formatPenceAsGbp(result.effectiveAwePence)}`,
      `80% of AWE: ${formatPenceAsGbp(result.eightyPercentAwePence)} (2026/27 cap: ${formatPenceAsGbp(result.statutoryFlatWeeklyPence)}/wk)`,
      `Applicable Weekly SSP Rate: ${formatPenceAsGbp(result.weeklySspPence)}`,
      `Daily SSP Rate (${result.qualifyingDaysPerWeek} qualifying days/wk): ${formatPenceAsGbp(result.dailySspPence)}`,
      `Payable Sick Days: ${result.payableDays} of ${result.sickDaysRequested}`,
      `Total SSP Payable: ${formatPenceAsGbp(result.totalSspPayablePence)}`,
      `28-Week Statutory Maximum: ${formatPenceAsGbp(result.max28WeekTotalPence)} (${result.remainingLinkedWeeksAfterSpell} weeks left)`,
    ];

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
              Statutory Sick Pay (SSP) 2026/27 Breakdown
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Post-6 April 2026 UK rules: Day-1 entitlement (0 waiting days), no Lower Earnings
              Limit, paid at 80% of AWE or £123.25/week, whichever is lower.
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
              <strong>Eligible for Day-1 Statutory Sick Pay ({STATUS_LABELS[result.employmentStatus]}):</strong>{' '}
              0 waiting days deducted. Paid on {result.payableDays} qualifying sick day(s) at{' '}
              {result.used80PercentRule
                ? `80% of AWE (${formatPenceAsGbp(result.weeklySspPence)}/week)`
                : `the 2026/27 statutory flat maximum (${formatPenceAsGbp(result.weeklySspPence)}/week)`}
              .
            </span>
          </div>
        ) : (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/70 p-4 text-xs text-[#92400E]"
          >
            <XCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>SSP Not Payable:</strong> {result.ineligibleReason}
            </span>
          </div>
        )}

        {/* Headline KPIs */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
            <p className="text-xs font-medium text-white/90">Total SSP Payable</p>
            <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {formatPenceAsGbp(result.totalSspPayablePence)}
            </p>
            <p className="mt-1 text-xs text-white/90">
              {result.payableDays} payable day(s) · 0 waiting days
            </p>
          </div>

          <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
            <p className="text-xs font-medium text-[#475569]">Weekly SSP Rate</p>
            <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {formatPenceAsGbp(result.weeklySspPence)}
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              {result.used80PercentRule
                ? '80% of AWE (below £123.25 cap)'
                : '2026/27 maximum (£123.25/wk)'}
            </p>
          </div>

          <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
            <p className="text-xs font-medium text-[#475569]">Daily Qualifying Rate</p>
            <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {formatPenceAsGbp(result.dailySspPence)}
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              Weekly rate ÷ {result.qualifyingDaysPerWeek} qualifying day(s)
            </p>
          </div>
        </div>

        {/* Notices */}
        {result.cappedAt28Weeks && result.unpaidExcessDays > 0 && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
          >
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>28-Week Statutory Cap Reached:</strong> Only {result.payableDays} qualifying
              sick day(s) remain inside the 28-week maximum for this spell or linked chain. The
              remaining {result.unpaidExcessDays} day(s) exceed statutory SSP; check Employment and
              Support Allowance (ESA) or contractual cover.
            </span>
          </div>
        )}

        {result.contractualTotalPence > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#005EB8]/20 bg-[#EFF6FF]/60 p-4 text-xs text-[#172033]">
            <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
            <span>
              <strong>Occupational / Company Sick Pay Comparison:</strong> Your contractual sick pay
              estimate totals {formatPenceAsGbp(result.contractualTotalPence)} across{' '}
              {result.sickDaysRequested} day(s)—an employer top-up of{' '}
              {formatPenceAsGbp(result.contractualTopUpOverSspPence)} above statutory SSP (statutory
              SSP is normally included within contractual sick pay rather than paid twice).
            </span>
          </div>
        )}

        {/* Component Breakdown Table */}
        <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="py-2.5 pr-4">
                  Statutory Sick Pay Calculation Component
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
                <td className="py-2.5 pr-4">80% of AWE benchmark</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.eightyPercentAwePence)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">2026/27 statutory weekly maximum</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.statutoryFlatWeeklyPence)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">
                  Applicable weekly SSP rate (min of £123.25 or 80% AWE)
                </td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono font-semibold tabular-nums">
                  {formatPenceAsGbp(result.weeklySspPence)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">
                  Daily SSP rate ({result.qualifyingDaysPerWeek} qualifying days/week)
                </td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.dailySspPence)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">Waiting days deducted (abolished 6 April 2026)</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {result.waitingDaysApplied} days
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">Payable qualifying sick days</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {result.payableDays} day(s)
                </td>
              </tr>
              <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                <td className="py-2.5 pr-4">Total gross SSP payable for period</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.totalSspPayablePence)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">Maximum 28-week entitlement at this weekly rate</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.max28WeekTotalPence)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">Remaining 28-week balance after this spell</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {result.remainingLinkedWeeksAfterSpell} week(s)
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Employer Funding Fact + Prominent Disclaimer + Internal Link */}
        <div className="space-y-3 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
          <p className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-[#172033]">
            <strong className="font-semibold">
              Employer funding note &amp; non-advice disclaimer:
            </strong>{' '}
            Under UK law, employers cannot reclaim Statutory Sick Pay from HMRC (Employment
            Allowance reduces Employer Class 1 National Insurance up to £10,500/year rather than
            reimbursing SSP). SSP counts as taxable earnings subject to PAYE Income Tax and
            National Insurance. Figures are informational estimates only — not tax, legal, or
            employment advice.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Estimating Income Tax &amp; NI deductions on your weekly pay?</span>
            <Link
              href="/take-home-pay-calculator/"
              className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              <span>Open Take Home Pay Calculator</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
