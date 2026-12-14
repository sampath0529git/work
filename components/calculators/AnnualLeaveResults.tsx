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
} from 'lucide-react';
import { useState } from 'react';
import type { AnnualLeaveResult } from '@/lib/calculations/annualLeave';
import { formatPenceAsGbp } from '@/lib/formatting/money';

interface AnnualLeaveResultsProps {
  result: AnnualLeaveResult | null;
  employmentMode: 'full-year' | 'joiner' | 'leaver';
}

export function AnnualLeaveResults({ result, employmentMode }: AnnualLeaveResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid working days (0–7), weekly hours (0–80), and valid leave year dates (e.g.
          1 April 2026 – 31 March 2027) to calculate your 2026/27 UK annual leave entitlement.
        </p>
      </div>
    );
  }

  const hasAdjustments = result.leaveAlreadyTaken > 0 || result.carriedOverLeaveApplied > 0;
  const hasPay = result.totalEntitlementPayPence > 0 || result.holidayPayPerUnitPence > 0;
  const unit = result.unitLabel;

  async function handleCopySummary() {
    if (typeof navigator === 'undefined' || !result) return;
    const lines = [
      `UK Annual Leave & Holiday Entitlement Summary (2026/27)`,
      `Calculation Basis: ${result.basis} (${result.nhsTierLabel ?? result.entitlementScheme})`,
      `Full-Year Statutory / Contractual Entitlement: ${result.statutoryFullYearEntitlement} ${unit}`,
      `Period Proportion Worked: ${(result.proportionWorked * 100).toFixed(1)}% (${result.proRataFtePercent}% FTE)`,
      `Pro-Rata Entitlement: ${result.proRataEntitlement} ${unit}`,
      `Bank Holidays (${result.ukNation}, ${result.bankHolidayTreatment}): ${result.proRataBankHolidays} ${unit}`,
      `Total Leave Entitlement: ${result.totalEntitlementWithBankHolidays} ${unit} (${result.equivalentDays} days / ${result.equivalentHours} hours)`,
      ...(hasAdjustments
        ? [
            `Carried Over (+): ${result.carriedOverLeaveApplied} ${unit}`,
            `Already Taken (−): ${result.leaveAlreadyTaken} ${unit}`,
            `Net Remaining Balance: ${result.netRemainingLeave} ${unit}`,
          ]
        : []),
      ...(hasPay
        ? [
            `Holiday Pay Value (${formatPenceAsGbp(result.holidayPayPerUnitPence)}/${unit === 'days' ? 'day' : 'hr'}): ${formatPenceAsGbp(result.totalEntitlementPayPence)}`,
            ...(hasAdjustments
              ? [`Remaining / Final Pay Settlement: ${formatPenceAsGbp(result.remainingOrFinalPayPence)}`]
              : []),
          ]
        : []),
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
        {/* Header + Copy / Print */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              2026/27 Statutory Annual Leave Entitlement
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              {result.nhsTierLabel ??
                (result.basis === 'irregular-hours'
                  ? '12.07% statutory accrual method (Working Time Regulations)'
                  : '5.6 weeks statutory minimum (capped at 28 days for full-time workers)')}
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

        {/* Headline KPIs */}
        <div className={`grid gap-4 ${hasPay ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
          <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
            <p className="text-xs font-medium text-white/90">
              {hasAdjustments
                ? employmentMode === 'leaver'
                  ? 'Final Leaving Leave Balance'
                  : 'Net Remaining Leave Balance'
                : 'Total Leave Entitlement'}
            </p>
            <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {hasAdjustments ? result.netRemainingLeave : result.totalEntitlementWithBankHolidays}{' '}
              {unit}
            </p>
            <p className="mt-1 text-xs text-white/90">
              {result.basis === 'days'
                ? `Equivalent to ${result.equivalentHours} hours (${result.roundedUpHalfDayEntitlement} days rounded up ½d)`
                : `Equivalent to ${result.equivalentDays} standard days`}
            </p>
          </div>

          <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
            <p className="text-xs font-medium text-[#475569]">
              {result.basis === 'irregular-hours'
                ? 'Accrued Leave (12.07%)'
                : 'Pro-Rata Period & FTE Share'}
            </p>
            <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {result.proRataEntitlement} {unit}
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              {(result.proportionWorked * 100).toFixed(1)}% of leave year · {result.proRataFtePercent}
              % FTE
            </p>
          </div>

          {hasPay && (
            <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
              <p className="text-xs font-medium text-[#475569]">
                {hasAdjustments ? 'Remaining / Leaving Holiday Pay' : 'Gross Holiday Pay Value'}
              </p>
              <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
                {formatPenceAsGbp(
                  hasAdjustments
                    ? result.remainingOrFinalPayPence
                    : result.totalEntitlementPayPence,
                )}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                {formatPenceAsGbp(result.holidayPayPerUnitPence)} per {unit === 'days' ? 'day' : 'hour'}
              </p>
            </div>
          )}
        </div>

        {/* Status & Compliance Notices */}
        {result.cappedAtStatutory28Days && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#005EB8]/20 bg-[#EFF6FF]/60 p-4 text-xs text-[#172033]">
            <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
            <span>
              <strong>Statutory 28-Day / 5.6-Week Cap Applied:</strong> Under the UK Working Time
              Regulations 1998, statutory paid holiday entitlement is capped at 28 days (or
              equivalent 5.6 weeks) even when working 6 or 7 days per week, unless your contract
              grants more.
            </span>
          </div>
        )}

        {result.carriedOverLeaveApplied > result.maxStatutoryCarryOverUnits && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
          >
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Carry-Over Above 1.6-Week Statutory Benchmark:</strong> Under Regulation 13A,
              up to 1.6 weeks ({result.maxStatutoryCarryOverUnits} {unit} for your pattern) of
              additional UK statutory leave can normally be carried over by written agreement. Larger
              carry-over requires contractual agreement or statutory sick/family leave exceptions.
            </span>
          </div>
        )}

        {result.isOvertakenLeave ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
          >
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Overtaken Leave Balance ({result.netRemainingLeave} {unit}):</strong> You
              have taken {Math.abs(result.netRemainingLeave)} {unit} more than your accrued
              entitlement for this period. Employers can only deduct overtaken holiday from final
              pay if there is a prior written agreement (such as in your employment contract).
            </span>
          </div>
        ) : employmentMode === 'leaver' && result.netRemainingLeave > 0 ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#007958]/25 bg-[#ECFDF5]/65 p-4 text-xs text-[#172033]">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#007958]" />
            <span>
              <strong>Untaken Holiday Payable on Leaving:</strong> On termination, employers must pay
              you for your accrued untaken statutory leave ({result.netRemainingLeave} {unit}
              {hasPay ? `, worth ${formatPenceAsGbp(result.remainingOrFinalPayPence)}` : ''}) in your
              final payslip.
            </span>
          </div>
        ) : null}

        {/* Component Breakdown Table */}
        <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="py-2.5 pr-4">
                  Annual Leave Breakdown Component
                </th>
                <th scope="col" className="whitespace-nowrap py-2.5 pl-4 text-right">
                  Entitlement / Value
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              <tr>
                <td className="py-2.5 pr-4">Full leave-year base entitlement</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {result.statutoryFullYearEntitlement} {unit}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">
                  Pro-rata proportion worked ({(result.proportionWorked * 100).toFixed(1)}%)
                </td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {result.proRataEntitlement} {unit}
                </td>
              </tr>
              {result.basis !== 'irregular-hours' && (
                <>
                  <tr>
                    <td className="py-2.5 pr-4">
                      Pro-rata bank holidays ({result.bankHolidaysCount} full-time days,{' '}
                      {result.bankHolidayTreatment})
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {result.proRataBankHolidays} {unit}
                    </td>
                  </tr>
                  {result.bankHolidayTreatment === 'included' && (
                    <tr>
                      <td className="py-2.5 pr-4">
                        Remaining bookable leave after bank holidays
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                        {result.remainingIfBankHolidaysIncluded} {unit}
                      </td>
                    </tr>
                  )}
                </>
              )}
              <tr className="bg-[#FAFBFD] font-semibold">
                <td className="py-2.5 pr-4">Total entitlement (days / hours equivalent)</td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {result.totalEntitlementWithBankHolidays} {unit} ({result.equivalentDays}d /{' '}
                  {result.equivalentHours}h)
                </td>
              </tr>
              {result.carriedOverLeaveApplied > 0 && (
                <tr>
                  <td className="py-2.5 pr-4">Carried over from previous leave year (+)</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums text-[#006B4E]">
                    +{result.carriedOverLeaveApplied} {unit}
                  </td>
                </tr>
              )}
              {result.leaveAlreadyTaken > 0 && (
                <tr>
                  <td className="py-2.5 pr-4">Annual leave already taken (−)</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                    −{result.leaveAlreadyTaken} {unit}
                  </td>
                </tr>
              )}
              <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                <td className="py-2.5 pr-4">
                  {hasAdjustments ? 'Net remaining leave balance' : 'Rounded-up half-day reference'}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                  {hasAdjustments
                    ? `${result.netRemainingLeave} ${unit}`
                    : result.basis === 'days'
                      ? `${result.roundedUpHalfDayEntitlement} days`
                      : `${result.totalEntitlementWithBankHolidays} hours`}
                </td>
              </tr>
              {hasPay && (
                <tr>
                  <td className="py-2.5 pr-4">
                    Estimated gross holiday pay ({formatPenceAsGbp(result.holidayPayPerUnitPence)}/
                    {unit === 'days' ? 'day' : 'hr'})
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono font-semibold tabular-nums">
                    {formatPenceAsGbp(
                      hasAdjustments
                        ? result.remainingOrFinalPayPence
                        : result.totalEntitlementPayPence,
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* GOV.UK Rounding Note + Prominent Non-Advice Disclaimer + Internal Link */}
        <div className="space-y-3 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
          <p className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-[#172033]">
            <strong className="font-semibold">
              Informational estimate only — not legal or employment advice:
            </strong>{' '}
            Employers cannot legally round statutory annual leave down (for example, 16.8 days
            cannot be cut to 16 days). Check your employment contract for enhanced holiday, service
            tiers, irregular-hours pay reference periods (52-week average), and bank holiday rules.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Working part-time hours and checking pro-rata take-home salary?</span>
            <Link
              href="/part-time-salary-calculator/"
              className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              <span>Open Part-Time Salary Calculator</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
