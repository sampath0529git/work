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
import type {
  CappedDrawdownBasisResult,
  PensionDrawdownResult,
} from '@/lib/calculations/pensionDrawdown';
import { formatPenceAsGbp } from '@/lib/formatting/money';
import type { UkTaxRegion } from '@/lib/tax/types';

export type DrawdownCalculatorMode = 'flexi-access' | 'capped-gad';

interface PensionDrawdownResultsProps {
  mode: DrawdownCalculatorMode;
  flexiResult: PensionDrawdownResult | null;
  cappedResult: CappedDrawdownBasisResult | null;
  projectionYears: number;
  region: UkTaxRegion;
}

export function PensionDrawdownResults({
  mode,
  flexiResult,
  cappedResult,
  projectionYears,
  region,
}: PensionDrawdownResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [showAllScheduleRows, setShowAllScheduleRows] = useState(false);

  const activeResult = mode === 'flexi-access' ? flexiResult : cappedResult;

  if (!activeResult) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid non-negative pension figures (pot £0–£10,000,000, growth −100% to 50%, annual
          fee 0%–10%, inflation 0%–100%, starting age 55–95) to model your 2026/27 UK pension
          drawdown projection.
        </p>
      </div>
    );
  }

  const regionLabel = region === 'scotland' ? 'Scotland' : 'England, Wales & NI';

  async function handleCopySummary() {
    if (typeof navigator === 'undefined') return;
    let lines: string[] = [];

    if (mode === 'flexi-access' && flexiResult) {
      lines = [
        `UK Pension Drawdown Projection (2026/27, ${regionLabel})`,
        `Tax-Free Cash (25%, capped at £268,275 LSA): ${formatPenceAsGbp(flexiResult.taxFreeLumpSumPence)}`,
        `Initial Drawdown Pot: ${formatPenceAsGbp(flexiResult.initialDrawdownPotPence)}`,
        `Year 1 Gross / Net Income: ${formatPenceAsGbp(flexiResult.yearOneGrossWithdrawalPence)} gross -> ${formatPenceAsGbp(flexiResult.yearOneNetWithdrawalPence)} net (${formatPenceAsGbp(flexiResult.yearOneMonthlyNetPence)}/month)`,
        `Initial Withdrawal Rate: ${flexiResult.initialWithdrawalRatePercent}% (4% Guideline: ${formatPenceAsGbp(flexiResult.fourPercentRuleAnnualGrossPence)}/yr)`,
        `Total Gross / Net Withdrawn (${flexiResult.schedule.length} yrs): ${formatPenceAsGbp(flexiResult.totalGrossWithdrawnPence)} gross / ${formatPenceAsGbp(flexiResult.totalNetWithdrawnPence)} net (${formatPenceAsGbp(flexiResult.realTotalNetWithdrawnPence)} real terms)`,
        `Projected Closing Balance (Year ${projectionYears}, Age ${flexiResult.endAge}): ${formatPenceAsGbp(flexiResult.finalRemainingBalancePence)} (${formatPenceAsGbp(flexiResult.realFinalRemainingBalancePence)} today's money)`,
        flexiResult.yearsBeforeDepletion !== null
          ? `Pot Depletion Alert: Depletes in Year ${flexiResult.yearsBeforeDepletion} (Age ${flexiResult.depletionAge})`
          : `Longevity Status: ${flexiResult.sustainabilityStatus === 'borderline' ? 'Borderline' : 'Sustainable over horizon'}`,
      ];
    } else if (mode === 'capped-gad' && cappedResult) {
      lines = [
        `UK Capped Drawdown (GAD Basis Amount) Calculation (2026/27, ${regionLabel})`,
        `Total Pension Fund: ${formatPenceAsGbp(cappedResult.totalFundPence)}`,
        `Tax-Free Lump Sum: ${formatPenceAsGbp(cappedResult.taxFreeLumpSumPence)}`,
        `Designated Drawdown Fund: ${formatPenceAsGbp(cappedResult.designatedDrawdownFundPence)}`,
        `GOV.UK GAD Rate per £1,000: £${cappedResult.gadRatePerThousandPounds.toFixed(2)}`,
        `GAD Basis Amount (100%): ${formatPenceAsGbp(cappedResult.basisAmountAnnualPence)}/yr`,
        `Maximum Drawdown Limit (${cappedResult.drawdownPercentage}%): ${formatPenceAsGbp(cappedResult.maximumAnnualDrawdownPence)}/yr (${formatPenceAsGbp(cappedResult.maximumMonthlyDrawdownPence)}/mo)`,
        `Estimated Net Income at Limit: ${formatPenceAsGbp(cappedResult.estimatedNetAtMaxAnnualPence)}/yr`,
      ];
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Clipboard blocked
    }
  }

  const displayedSchedule = flexiResult
    ? showAllScheduleRows || flexiResult.schedule.length <= 12
      ? flexiResult.schedule
      : flexiResult.schedule.filter(
          (row, index) =>
            index < 10 ||
            row.year === flexiResult.schedule.length ||
            row.closingBalancePence === 0 ||
            row.year % 5 === 0,
        )
    : [];

  return (
    <div aria-live="polite" className="space-y-6">
      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7">
        {/* Header + Copy / Print */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              {mode === 'flexi-access'
                ? `2026/27 Pension Drawdown Projection (${projectionYears} Years)`
                : '2026/27 Capped Drawdown GAD Limit Breakdown'}
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              {mode === 'flexi-access' && flexiResult
                ? `Age ${flexiResult.startAge} to ${flexiResult.endAge} · ${regionLabel} Income Tax bands · ${flexiResult.annualGrowthPercent}% growth, ${flexiResult.annualFeePercent}% fee, ${flexiResult.annualInflationPercent}% inflation`
                : cappedResult
                  ? `${regionLabel} Income Tax bands · Official GOV.UK 1 September 2025 GAD Basis Amount method`
                  : ''}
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

        {/* Flexi-Access Projection View */}
        {mode === 'flexi-access' && flexiResult && (
          <>
            {/* Headline 4 KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-white/90">
                    Projected Pot at Year {projectionYears}
                  </p>
                  <span className="rounded bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {flexiResult.sustainabilityStatus === 'sustainable' && 'Sustainable'}
                    {flexiResult.sustainabilityStatus === 'borderline' && 'Borderline'}
                    {flexiResult.sustainabilityStatus === 'depletes' &&
                      `Depletes Yr ${flexiResult.yearsBeforeDepletion}`}
                    {flexiResult.sustainabilityStatus === 'zero-pot' && '£0 Pot'}
                  </span>
                </div>
                <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
                  {formatPenceAsGbp(flexiResult.finalRemainingBalancePence)}
                </p>
                <p className="mt-1 text-xs text-white/90">
                  Real terms (today’s prices):{' '}
                  {formatPenceAsGbp(flexiResult.realFinalRemainingBalancePence)}
                </p>
              </div>

              <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#475569]">25% Tax-Free Lump Sum</p>
                  {flexiResult.taxFreeLumpSumCapped && (
                    <span className="rounded bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                      LSA Cap £268,275
                    </span>
                  )}
                </div>
                <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
                  {formatPenceAsGbp(flexiResult.taxFreeLumpSumPence)}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Drawdown pot remaining: {formatPenceAsGbp(flexiResult.initialDrawdownPotPence)}
                </p>
              </div>

              <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
                <p className="text-xs font-medium text-[#475569]">Year 1 Estimated Net Income</p>
                <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
                  {formatPenceAsGbp(flexiResult.yearOneNetWithdrawalPence)}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  {formatPenceAsGbp(flexiResult.yearOneMonthlyNetPence)}/mo net ·{' '}
                  {formatPenceAsGbp(flexiResult.yearOneGrossWithdrawalPence)} gross (
                  {formatPenceAsGbp(flexiResult.yearOneEstimatedTaxPence)} tax)
                </p>
              </div>

              <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
                <p className="text-xs font-medium text-[#475569]">4% Rule Benchmark (Initial)</p>
                <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
                  {formatPenceAsGbp(flexiResult.fourPercentRuleAnnualGrossPence)}/yr
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Your Year 1 withdrawal rate: {flexiResult.initialWithdrawalRatePercent.toFixed(2)}%
                  of drawdown pot
                </p>
              </div>
            </div>

            {/* Dynamic Threshold & Longevity Notices */}
            {flexiResult.taxFreeLumpSumCapped && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
              >
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>£268,275 Lump Sum Allowance (LSA) Cap Applied:</strong> 25% of your
                  starting pot equals {formatPenceAsGbp(flexiResult.uncapped25PercentPence)}, but
                  standard UK tax-free pension cash (PCLS) is capped at{' '}
                  {formatPenceAsGbp(flexiResult.lumpSumAllowancePence)} unless you hold HMRC fixed or
                  individual Lifetime Allowance protection.
                </span>
              </div>
            )}

            {flexiResult.yearsBeforeDepletion !== null ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
              >
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>Pot Depletion Warning:</strong> Under these illustrative assumptions, your
                  drawdown pot runs out in <strong>Year {flexiResult.yearsBeforeDepletion}</strong>{' '}
                  (age {flexiResult.depletionAge}). Consider lowering your initial withdrawal rate
                  closer to the 4% rule ({formatPenceAsGbp(flexiResult.fourPercentRuleAnnualGrossPence)}
                  /yr) or checking fee impact.
                </span>
              </div>
            ) : flexiResult.sustainabilityStatus === 'sustainable' ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#007958]/25 bg-[#ECFDF5]/65 p-4 text-xs text-[#172033]">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#007958]" />
                <span>
                  <strong>Pot Lasts Full {projectionYears}-Year Horizon:</strong> Your drawdown pot
                  remains positive through age {flexiResult.endAge} with{' '}
                  {formatPenceAsGbp(flexiResult.finalRemainingBalancePence)} nominal (
                  {formatPenceAsGbp(flexiResult.realFinalRemainingBalancePence)} in today’s money).
                </span>
              </div>
            ) : flexiResult.sustainabilityStatus === 'borderline' ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 text-xs text-[#475569]">
                <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#006B4E]" />
                <span>
                  <strong>Borderline Sustainability:</strong> Your pot lasts {projectionYears} years
                  under steady assumptions, but your initial withdrawal rate (
                  {flexiResult.initialWithdrawalRatePercent.toFixed(2)}%) or low closing buffer leaves
                  higher sequence-of-returns risk in poor market years.
                </span>
              </div>
            ) : null}

            {flexiResult.otherAnnualTaxableIncomePence === 0 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#005EB8]/20 bg-[#EFF6FF]/60 p-4 text-xs text-[#172033]">
                <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
                <span>
                  <strong>State Pension &amp; Personal Allowance Tip:</strong> With £0 entered for
                  other taxable income, your full £12,570 Personal Allowance offsets drawdown tax. If
                  you also receive the 2026/27 full New State Pension (£241.30/week = £12,547.60/yr),
                  it uses almost all of your tax-free allowance—tick the State Pension option to see
                  the impact.
                </span>
              </div>
            )}

            {/* Summary Totals Table */}
            <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                    <th scope="col" className="py-2.5 pr-4">
                      {projectionYears}-Year Drawdown Summary Metric
                    </th>
                    <th scope="col" className="whitespace-nowrap py-2.5 pl-4 text-right">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                  <tr>
                    <td className="py-2.5 pr-4">Tax-free lump sum (25% PCLS, max £268,275)</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(flexiResult.taxFreeLumpSumPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Initial invested drawdown pot</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(flexiResult.initialDrawdownPotPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Total gross income withdrawn (nominal)</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(flexiResult.totalGrossWithdrawnPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Total estimated 2026/27 Income Tax paid</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(flexiResult.totalEstimatedTaxPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Total net drawdown income (nominal)</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(flexiResult.totalNetWithdrawnPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">
                      Total net drawdown income (real terms, today’s money)
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(flexiResult.realTotalNetWithdrawnPence)}
                    </td>
                  </tr>
                  <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                    <td className="py-2.5 pr-4">
                      Closing pot balance at Year {projectionYears} (Nominal / Real)
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(flexiResult.finalRemainingBalancePence)} /{' '}
                      {formatPenceAsGbp(flexiResult.realFinalRemainingBalancePence)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Year-by-Year Schedule Table */}
            {flexiResult.schedule.length > 0 && (
              <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#172033]">
                      Year-by-Year Drawdown &amp; Tax Schedule
                    </h3>
                    <p className="text-xs text-[#475569]">
                      Nominal vs real-terms purchasing power after {flexiResult.annualFeePercent}%
                      fees and {flexiResult.annualInflationPercent}% annual inflation.
                    </p>
                  </div>
                  {flexiResult.schedule.length > 12 && (
                    <button
                      type="button"
                      onClick={() => setShowAllScheduleRows((prev) => !prev)}
                      className="min-h-[44px] rounded-md border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#005EB8] hover:border-[#005EB8]"
                    >
                      {showAllScheduleRows
                        ? 'Show key milestones'
                        : `Show all ${flexiResult.schedule.length} years`}
                    </button>
                  )}
                </div>

                <div className="-mx-2 overflow-x-auto rounded-lg border border-[#E2E8F0] px-2 sm:mx-0 sm:px-0">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] font-semibold text-[#475569]">
                        <th scope="col" className="whitespace-nowrap px-2.5 py-2">
                          Yr (Age)
                        </th>
                        <th scope="col" className="whitespace-nowrap px-2.5 py-2 text-right">
                          Opening
                        </th>
                        <th scope="col" className="whitespace-nowrap px-2.5 py-2 text-right">
                          Growth − Fee
                        </th>
                        <th scope="col" className="whitespace-nowrap px-2.5 py-2 text-right">
                          Gross Draw
                        </th>
                        <th scope="col" className="whitespace-nowrap px-2.5 py-2 text-right">
                          Est. Tax
                        </th>
                        <th scope="col" className="whitespace-nowrap px-2.5 py-2 text-right">
                          Net (Real)
                        </th>
                        <th scope="col" className="whitespace-nowrap px-2.5 py-2 text-right">
                          Closing Pot
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                      {displayedSchedule.map((row) => (
                        <tr
                          key={row.year}
                          className={row.closingBalancePence === 0 ? 'bg-[#FEF3C7]/40' : undefined}
                        >
                          <td className="whitespace-nowrap px-2.5 py-2 font-mono font-semibold tabular-nums">
                            {row.year} ({row.age})
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono tabular-nums">
                            {formatPenceAsGbp(row.openingBalancePence)}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono tabular-nums text-[#006B4E]">
                            {formatPenceAsGbp(row.investmentGrowthPence - row.feesPence)}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono tabular-nums">
                            {formatPenceAsGbp(row.grossWithdrawalPence)}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono tabular-nums text-[#475569]">
                            {formatPenceAsGbp(row.estimatedTaxOnWithdrawalPence)}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono tabular-nums">
                            {formatPenceAsGbp(row.netWithdrawalPence)}{' '}
                            <span className="text-[11px] text-[#475569]">
                              ({formatPenceAsGbp(row.realNetWithdrawalPence)})
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono font-semibold tabular-nums">
                            {formatPenceAsGbp(row.closingBalancePence)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* Capped Drawdown (GAD Basis Limit) View */}
        {mode === 'capped-gad' && cappedResult && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
                <p className="text-xs font-medium text-white/90">
                  Maximum Taxable Drawdown ({cappedResult.drawdownPercentage}% of Basis)
                </p>
                <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                  {formatPenceAsGbp(cappedResult.maximumAnnualDrawdownPence)}/yr
                </p>
                <p className="mt-1 text-xs text-white/90">
                  Monthly ceiling: {formatPenceAsGbp(cappedResult.maximumMonthlyDrawdownPence)}/mo
                  gross
                </p>
              </div>

              <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
                <p className="text-xs font-medium text-[#475569]">Official GAD Basis Amount (100%)</p>
                <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                  {formatPenceAsGbp(cappedResult.basisAmountAnnualPence)}/yr
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Rate £{cappedResult.gadRatePerThousandPounds.toFixed(2)} per £1,000 of{' '}
                  {formatPenceAsGbp(cappedResult.designatedDrawdownFundPence)}
                </p>
              </div>
            </div>

            {cappedResult.taxFreeLumpSumCapped && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
              >
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>£268,275 Lump Sum Allowance (LSA) Cap Applied:</strong> Tax-free lump sum
                  capped at £268,275 under standard UK rules unless protected.
                </span>
              </div>
            )}

            <div className="rounded-xl border border-[#005EB8]/20 bg-[#EFF6FF]/60 p-4 text-xs text-[#172033]">
              <p className="font-semibold text-[#005EB8]">
                GOV.UK Formula (Drawdown Tables Effective 1 September 2025)
              </p>
              <p className="mt-1 break-words font-mono text-xs text-[#172033]">
                Basis Amount = ({formatPenceAsGbp(cappedResult.designatedDrawdownFundPence)} ÷ £1,000)
                × £{cappedResult.gadRatePerThousandPounds.toFixed(2)} ={' '}
                {formatPenceAsGbp(cappedResult.basisAmountAnnualPence)} · Limit ={' '}
                {cappedResult.drawdownPercentage}% ×{' '}
                {formatPenceAsGbp(cappedResult.basisAmountAnnualPence)} ={' '}
                {formatPenceAsGbp(cappedResult.maximumAnnualDrawdownPence)}/yr
              </p>
            </div>

            <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                    <th scope="col" className="py-2.5 pr-4">
                      Capped Drawdown Breakdown Item
                    </th>
                    <th scope="col" className="whitespace-nowrap py-2.5 pl-4 text-right">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                  <tr>
                    <td className="py-2.5 pr-4">Total pension fund before lump sum</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(cappedResult.totalFundPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">25% tax-free lump sum (PCLS, max £268,275)</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      −{formatPenceAsGbp(cappedResult.taxFreeLumpSumPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Designated capped drawdown fund</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(cappedResult.designatedDrawdownFundPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">100% GAD Basis Amount (annual)</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(cappedResult.basisAmountAnnualPence)}
                    </td>
                  </tr>
                  <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                    <td className="py-2.5 pr-4">
                      Maximum taxable drawdown ({cappedResult.drawdownPercentage}% cap)
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(cappedResult.maximumAnnualDrawdownPence)}/yr (
                      {formatPenceAsGbp(cappedResult.maximumMonthlyDrawdownPence)}/mo)
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Estimated 2026/27 Income Tax at maximum limit</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(cappedResult.estimatedTaxAtMaxAnnualPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Estimated net annual / monthly income at limit</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(cappedResult.estimatedNetAtMaxAnnualPence)}/yr (
                      {formatPenceAsGbp(cappedResult.estimatedNetAtMaxMonthlyPence)}/mo)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Prominent Non-Advice Disclaimer & Contextual Link */}
        <div className="space-y-3 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
          <p className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-[#172033]">
            <strong className="font-semibold">
              Illustrative estimate only — not pension, tax, or regulated financial advice:
            </strong>{' '}
            This free UK pension drawdown calculator assumes steady annual returns, fees, and
            inflation. Real investment values can fall as well as rise. Seek free MoneyHelper /
            Pension Wise guidance or regulated financial advice before taking drawdown income.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Still contributing before retirement and checking HMRC tax relief?</span>
            <Link
              href="/pension-tax-relief-calculator/"
              className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              <span>Open Pension Tax Relief Calculator</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
