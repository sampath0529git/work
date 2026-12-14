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
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import type { RedundancyResult } from '@/lib/calculations/statutoryPay';
import { formatPenceAsGbp } from '@/lib/formatting/money';

interface RedundancyResultsProps {
  result: RedundancyResult | null;
}

export function RedundancyResults({ result }: RedundancyResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#DC2626]">
          Fix the highlighted input error(s) to calculate your 2026/27 UK statutory redundancy pay.
        </p>
        <p className="mt-2 text-xs text-[#475569]">
          Enter a whole-number age between 16 and 90, complete continuous service years (0 to 60),
          and a non-negative gross pay figure.
        </p>
      </div>
    );
  }

  const jurisdictionLabel =
    result.jurisdiction === 'ni'
      ? 'Northern Ireland (£783/wk cap)'
      : 'Great Britain: England, Wales & Scotland (£751/wk cap)';

  async function handleCopySummary() {
    if (!result || typeof navigator === 'undefined') return;
    const lines = [
      `2026/27 UK Redundancy Pay Summary (${jurisdictionLabel})`,
      `Eligibility: ${result.eligible ? 'Eligible (2+ complete years service)' : 'Not eligible for statutory redundancy (< 2 years)'}`,
      `Uncapped weekly pay: ${formatPenceAsGbp(result.uncappedWeeklyPayPence)}/wk (${formatPenceAsGbp(result.annualEquivalentUncappedPence)}/yr)`,
      `Capped weekly pay applied: ${formatPenceAsGbp(result.cappedWeeklyPayPence)}/wk (cap ${formatPenceAsGbp(result.weeklyPayCapPence)})`,
      `Service counted: ${result.cappedYearsOfService} years -> ${result.totalMultiplierWeeks} week(s) pay`,
      `  • Under 22 (0.5x): ${result.yearsUnder22} yrs -> ${result.weeksUnder22} wks = ${formatPenceAsGbp(result.amountUnder22Pence)}`,
      `  • Aged 22–40 (1.0x): ${result.years22To40} yrs -> ${result.weeks22To40} wks = ${formatPenceAsGbp(result.amount22To40Pence)}`,
      `  • Aged 41+ (1.5x): ${result.years41Plus} yrs -> ${result.weeks41Plus} wks = ${formatPenceAsGbp(result.amount41PlusPence)}`,
      `Statutory redundancy pay: ${formatPenceAsGbp(result.statutoryRedundancyPayPence)} (Max cap: ${formatPenceAsGbp(result.maxStatutoryPayoutPence)})`,
      `Minimum statutory notice: ${result.statutoryNoticeWeeks} ${result.statutoryNoticeWeeks === 1 ? 'week' : 'weeks'}`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Clipboard blocked in sandboxed iframe
    }
  }

  const hasExtraPackage =
    result.contractualEnhancedPayPence > 0 ||
    result.noticePayPence > 0 ||
    result.holidayPayPence > 0;

  return (
    <div aria-live="polite" className="space-y-6">
      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              2026/27 Statutory Redundancy Pay Estimate
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              {jurisdictionLabel} · Max payout{' '}
              <span className="font-semibold text-[#172033]">
                {formatPenceAsGbp(result.maxStatutoryPayoutPence)}
              </span>{' '}
              over 20 years
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              {copiedSummary ? (
                <>
                  <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#007958]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => typeof window !== 'undefined' && window.print()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-[#005EB8] print:hidden"
            >
              <Printer aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Eligibility / Cap Warnings */}
        {result.ineligibleReason && (
          <div className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] p-3.5 text-xs leading-relaxed text-[#92400E]">
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Not Eligible for Statutory Redundancy Pay</p>
              <p className="mt-0.5">{result.ineligibleReason}</p>
            </div>
          </div>
        )}

        {result.ageServiceConsistencyWarning && (
          <div className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] p-3.5 text-xs leading-relaxed text-[#92400E]">
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{result.ageServiceConsistencyWarning}</p>
          </div>
        )}

        {/* Headline KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#007958] bg-[#007958] p-4 text-white">
            <p className="text-xs font-medium text-white/90">Statutory Redundancy Pay</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {formatPenceAsGbp(result.statutoryRedundancyPayPence)}
            </p>
            <p className="mt-1.5 text-xs text-white/90">
              {result.eligible
                ? `${result.totalMultiplierWeeks} week(s) × ${formatPenceAsGbp(result.cappedWeeklyPayPence)}/wk`
                : 'Under 2 years service (£0 statutory)'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4">
            <p className="text-xs font-medium text-[#475569]">Weekly Pay Cap Check</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(result.cappedWeeklyPayPence)}/wk
            </p>
            <p className="mt-1.5 text-xs text-[#475569]">
              {result.isWeeklyPayCapped
                ? `Capped at ${formatPenceAsGbp(result.weeklyPayCapPence)} (actual ${formatPenceAsGbp(result.uncappedWeeklyPayPence)})`
                : `Within ${formatPenceAsGbp(result.weeklyPayCapPence)} statutory limit`}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4">
            <p className="text-xs font-medium text-[#475569]">Tax Status &amp; Notice</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#006B4E]">
              {result.isWithinTaxFreeLimit ? '100% Tax-Free' : 'Partial Tax'}
            </p>
            <p className="mt-1.5 text-xs text-[#475569]">
              Min statutory notice:{' '}
              <strong className="text-[#172033]">
                {result.statutoryNoticeWeeks} {result.statutoryNoticeWeeks === 1 ? 'week' : 'weeks'}
              </strong>
            </p>
          </div>
        </div>

        {/* Cap Explanations */}
        {(result.isWeeklyPayCapped || result.isServiceCapped) && (
          <div className="flex items-start gap-2.5 rounded-lg border border-[#005EB8]/25 bg-[#EFF6FF] p-3.5 text-xs leading-relaxed text-[#172033]">
            <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
            <div className="space-y-1">
              {result.isWeeklyPayCapped && (
                <p>
                  <strong className="font-semibold">Weekly Pay Cap Applied:</strong> Your gross
                  weekly pay ({formatPenceAsGbp(result.uncappedWeeklyPayPence)}/week) exceeds the
                  2026/27 statutory limit of {formatPenceAsGbp(result.weeklyPayCapPence)}/week, so
                  the calculation uses {formatPenceAsGbp(result.cappedWeeklyPayPence)}/week.
                </p>
              )}
              {result.isServiceCapped && (
                <p>
                  <strong className="font-semibold">20-Year Service Cap Applied:</strong> You entered{' '}
                  {result.rawYearsOfService} years of service; HMRC/GOV.UK counts only the{' '}
                  <strong>most recent 20 complete years</strong> working backwards from your
                  redundancy age.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Age-Band Multiplier Breakdown Table */}
        <div>
          <h3 className="text-sm font-bold text-[#172033]">
            Age-Band Service &amp; Multiplier Breakdown
          </h3>
          <div className="mt-2 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-[#475569]">
                <tr>
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">
                    Age Band
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">
                    Years Counted
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">
                    Rate / Year
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">
                    Weeks Pay
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 text-right font-semibold">
                    Subtotal
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                <tr>
                  <td className="px-3.5 py-2.5 font-medium">Under age 22</td>
                  <td className="px-3.5 py-2.5 font-mono tabular-nums">{result.yearsUnder22} yrs</td>
                  <td className="px-3.5 py-2.5">0.5 week</td>
                  <td className="px-3.5 py-2.5 font-mono tabular-nums">{result.weeksUnder22} wks</td>
                  <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.amountUnder22Pence)}
                  </td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2.5 font-medium">Aged 22 to 40</td>
                  <td className="px-3.5 py-2.5 font-mono tabular-nums">{result.years22To40} yrs</td>
                  <td className="px-3.5 py-2.5">1.0 week</td>
                  <td className="px-3.5 py-2.5 font-mono tabular-nums">{result.weeks22To40} wks</td>
                  <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.amount22To40Pence)}
                  </td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2.5 font-medium">Aged 41 and over</td>
                  <td className="px-3.5 py-2.5 font-mono tabular-nums">{result.years41Plus} yrs</td>
                  <td className="px-3.5 py-2.5">1.5 weeks</td>
                  <td className="px-3.5 py-2.5 font-mono tabular-nums">{result.weeks41Plus} wks</td>
                  <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.amount41PlusPence)}
                  </td>
                </tr>
              </tbody>
              <tfoot className="border-t border-[#E2E8F0] bg-[#FAFBFD] font-semibold text-[#172033]">
                <tr>
                  <td className="px-3.5 py-2.5">Total Statutory Entitlement</td>
                  <td className="px-3.5 py-2.5 font-mono tabular-nums">
                    {result.eligible ? `${result.cappedYearsOfService} yrs` : '0 yrs'}
                  </td>
                  <td className="px-3.5 py-2.5">—</td>
                  <td className="px-3.5 py-2.5 font-mono tabular-nums">
                    {result.totalMultiplierWeeks} wks
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#006B4E]">
                    {formatPenceAsGbp(result.statutoryRedundancyPayPence)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Full Package, Pay Conversions & Tax Breakdown */}
        <div>
          <h3 className="text-sm font-bold text-[#172033]">
            Pay Conversion, Tax Treatment &amp; Package Summary
          </h3>
          <dl className="mt-2 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] text-xs sm:text-sm">
            <div className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <dt className="text-[#475569]">Uncapped gross pay (Weekly / Monthly / Annual)</dt>
              <dd className="break-words font-mono font-semibold tabular-nums text-[#172033] sm:text-right">
                {formatPenceAsGbp(result.uncappedWeeklyPayPence)}/wk ·{' '}
                {formatPenceAsGbp(result.monthlyEquivalentUncappedPence)}/mo ·{' '}
                {formatPenceAsGbp(result.annualEquivalentUncappedPence)}/yr
              </dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <dt className="text-[#475569]">
                Statutory weekly pay cap ({result.jurisdiction === 'ni' ? 'NI 2026/27' : 'GB 2026/27'})
              </dt>
              <dd className="break-words font-mono font-semibold tabular-nums text-[#172033] sm:text-right">
                {formatPenceAsGbp(result.weeklyPayCapPence)}/wk (max payout{' '}
                {formatPenceAsGbp(result.maxStatutoryPayoutPence)})
              </dd>
            </div>
            <div className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <dt className="text-[#475569]">Statutory redundancy entitlement</dt>
              <dd className="font-mono font-bold tabular-nums text-[#006B4E] sm:text-right">
                {formatPenceAsGbp(result.statutoryRedundancyPayPence)}
              </dd>
            </div>

            {hasExtraPackage && (
              <>
                {result.contractualEnhancedPayPence > 0 && (
                  <div className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <dt className="text-[#475569]">
                      Contractual / enhanced redundancy offer (replaces statutory if higher)
                    </dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#172033] sm:text-right">
                      {formatPenceAsGbp(result.totalRedundancyCompensationPence)}
                    </dd>
                  </div>
                )}
                <div className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <dt className="text-[#475569]">Tax-free redundancy portion (up to £30,000 limit)</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[#006B4E] sm:text-right">
                    {formatPenceAsGbp(result.taxFreeRedundancyPortionPence)}
                  </dd>
                </div>
                {result.taxableExcessOver30kPence > 0 && (
                  <div className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <dt className="text-[#92400E]">Taxable redundancy excess above £30,000</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#92400E] sm:text-right">
                      {formatPenceAsGbp(result.taxableExcessOver30kPence)}
                    </dd>
                  </div>
                )}
                {result.noticePayPence > 0 && (
                  <div className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <dt className="text-[#475569]">Notice pay / PILON (taxed as normal earnings)</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#172033] sm:text-right">
                      {formatPenceAsGbp(result.noticePayPence)}
                    </dd>
                  </div>
                )}
                {result.holidayPayPence > 0 && (
                  <div className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <dt className="text-[#475569]">Accrued unused holiday pay (taxed as normal earnings)</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#172033] sm:text-right">
                      {formatPenceAsGbp(result.holidayPayPence)}
                    </dd>
                  </div>
                )}
              </>
            )}
          </dl>
        </div>

        {/* Statutory Protection Confirmation + Next-Step Internal Links */}
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4 text-xs leading-relaxed text-[#475569]">
          <p className="flex items-center gap-1.5 font-semibold text-[#172033]">
            <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-[#007958]" />
            <span>
              £30,000 Tax-Free Rule &amp; Next Steps for Your Final Payslip
            </span>
          </p>
          <p className="mt-1">
            Statutory redundancy pay is always tax-free up to HMRC&apos;s £30,000 termination
            exemption. Notice pay (PILON) and accrued holiday pay are taxed normally under PAYE.
            Use our{' '}
            <Link
              href="/take-home-pay-calculator/"
              className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              Take-Home Pay Calculator
            </Link>{' '}
            or{' '}
            <Link
              href="/annual-leave-calculator/"
              className="inline-flex items-center gap-0.5 font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              <span>Annual Leave Calculator</span>
              <ArrowRight aria-hidden="true" className="h-3 w-3" />
            </Link>{' '}
            to estimate tax on your final salary and unused holiday days.
          </p>
        </div>
      </div>

      {/* Prominent Not Legal / Employment Advice Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] p-4 text-xs leading-relaxed text-[#475569]">
        <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#006B4E]" />
        <p>
          <strong className="text-[#172033]">Estimate Only — Not Legal or Employment Advice:</strong>{' '}
          Figures reflect verified 2026/27 statutory limits ({formatPenceAsGbp(result.weeklyPayCapPence)}
          /week cap, {formatPenceAsGbp(result.maxStatutoryPayoutPence)} maximum). Contractual
          redundancy policies, settlement agreements, or irregular-hours 12-week pay exclusions may
          change your actual payment. Confirm figures with ACAS or an employment solicitor before
          signing a settlement agreement.
        </p>
      </div>
    </div>
  );
}
