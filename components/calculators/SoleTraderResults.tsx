'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Layers,
  Printer,
} from 'lucide-react';
import { useState } from 'react';
import type { LtdComparisonResult } from '@/lib/calculations/ltdComparison';
import type { SelfEmployedResult } from '@/lib/calculations/selfEmployedEngine';
import { SELF_EMPLOYED_TAX_YEAR_2026_27 } from '@/lib/calculations/selfEmployedRates2026_27';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';

interface SoleTraderResultsProps {
  result: SelfEmployedResult | null;
  ltdResult: LtdComparisonResult | null;
  isVatRegistered?: boolean;
}

export function SoleTraderResults({
  result,
  ltdResult,
  isVatRegistered = false,
}: SoleTraderResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid non-negative figures (£0 to £10,000,000) to calculate your 2026/27 UK sole trader Income Tax, National Insurance, and Limited Company comparison.
        </p>
      </div>
    );
  }

  const rules = SELF_EMPLOYED_TAX_YEAR_2026_27;
  const hasPaye = result.payeSalaryPence > 0;
  const hasPension = result.pensionNetPence > 0;
  const hasClass2Voluntary = result.class2VoluntaryPence > 0;
  const hasStudentLoan = result.saStudentLoanDuePence > 0 || result.studentLoanAnnualPence > 0;
  const paTapered = result.personalAllowancePence < rules.personalAllowance.standardPence;

  const warnings: string[] = [];
  if (result.hasTradingLoss) {
    warnings.push(
      `Expenses exceed turnover by ${formatPenceAsGbp(Math.abs(result.rawProfitBeforeLossFloorPence))}. Taxable profit is floored at £0.00 here (loss relief is separate).`,
    );
  }
  if (result.pensionExceedsAnnualAllowance) {
    warnings.push(
      `Gross personal pension (${formatPenceAsGbp(result.pensionGrossPence)}) exceeds the standard £60,000 Annual Allowance.`,
    );
  }
  if (
    result.inputMode === 'turnover' &&
    result.tradingAllowanceBetterThanActual &&
    !result.tradingAllowanceApplied
  ) {
    warnings.push(
      `Actual expenses (${formatPenceAsGbp(result.actualExpensesEnteredPence)}) are under £1,000. Choosing Automatic or the £1,000 Trading Allowance would lower your tax bill.`,
    );
  }

  const ltdSavingsPence = ltdResult
    ? ltdResult.netLtdTakeHomePence - result.netSelfEmployedProfitAfterTaxPence
    : 0;

  async function handleCopySummary() {
    if (!result || typeof navigator === 'undefined') return;
    const lines = [
      `2026/27 UK Sole Trader Tax Summary (${result.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'})`,
      `Taxable profit: ${formatPenceAsGbp(result.taxableSelfEmployedProfitPence)}`,
      `Income Tax: ${formatPenceAsGbp(result.saIncomeTaxDuePence)}`,
      `Class 4 NI: ${formatPenceAsGbp(result.class4NiPence)}`,
      ...(hasClass2Voluntary
        ? [`Voluntary Class 2 NI: ${formatPenceAsGbp(result.class2VoluntaryPence)}`]
        : []),
      ...(hasStudentLoan ? [`Student Loan: ${formatPenceAsGbp(result.saStudentLoanDuePence)}`] : []),
      `Total Sole Trader tax & NI: ${formatPenceAsGbp(result.estimatedSelfAssessmentDuePence)} (${formatPenceAsGbp(result.quarterlySetAsidePence)}/qtr · ${formatPenceAsGbp(result.monthlySetAsidePence)}/mo)`,
      `Take-home sole trader profit: ${formatPenceAsGbp(result.netSelfEmployedProfitAfterTaxPence)}`,
      ...(ltdResult
        ? [
            `Ltd Company net take-home (salary + dividends): ${formatPenceAsGbp(ltdResult.netLtdTakeHomePence)} (${ltdSavingsPence >= 0 ? `Ltd saves ${formatPenceAsGbp(ltdSavingsPence)}` : `Sole trader saves ${formatPenceAsGbp(Math.abs(ltdSavingsPence))}`})`,
          ]
        : []),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Clipboard blocked in restricted browser context
    }
  }

  return (
    <div aria-live="polite" className="space-y-6">
      {/* Main KPI Card & Period Table (Annual / Quarterly / Monthly) */}
      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              Estimated 2026/27 Sole Trader Tax &amp; NI
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Taxable profit:{' '}
              <span className="font-mono font-semibold tabular-nums text-[#172033]">
                {formatPenceAsGbp(result.taxableSelfEmployedProfitPence)}
              </span>{' '}
              · Region:{' '}
              <span className="font-semibold text-[#172033]">
                {result.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'}
              </span>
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

        {/* Headline Boxes */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
            <p className="text-xs font-medium text-white/90">
              {hasPaye ? 'Sole Trader Self Assessment Bill' : 'Total Sole Trader Tax & NI'}
            </p>
            <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {formatPenceAsGbp(result.estimatedSelfAssessmentDuePence)}
            </p>
            <p className="mt-1.5 text-xs text-white/90 tabular-nums">
              Quarterly:{' '}
              <strong className="font-mono text-white">
                {formatPenceAsGbp(result.quarterlySetAsidePence)}/qtr
              </strong>{' '}
              · Monthly:{' '}
              <strong className="font-mono text-white">
                {formatPenceAsGbp(result.monthlySetAsidePence)}/mo
              </strong>
            </p>
          </div>

          <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
            <p className="text-xs font-medium text-[#475569]">Take-Home Sole Trader Profit</p>
            <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {formatPenceAsGbp(result.netSelfEmployedProfitAfterTaxPence)}
            </p>
            <p className="mt-1.5 text-xs text-[#475569] tabular-nums">
              Monthly:{' '}
              <strong className="font-mono text-[#172033]">
                {formatPenceAsGbp(result.monthlyNetSelfEmployedProfitAfterTaxPence)}/mo
              </strong>{' '}
              · Effective:{' '}
              <strong className="font-mono text-[#172033]">
                {formatPercent(result.effectiveRateOnProfit)}
              </strong>{' '}
              · Marginal:{' '}
              <strong className="font-mono text-[#172033]">
                {formatPercent(result.marginalRateOnNextPound)}
              </strong>
            </p>
          </div>
        </div>

        {/* Warnings */}
        {warnings.length > 0 && (
          <div
            role="status"
            className="space-y-2 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
          >
            {warnings.map((warning) => (
              <div key={warning} className="flex items-start gap-2">
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{warning}</span>
              </div>
            ))}
          </div>
        )}

        {/* Pension Tax Relief Savings Highlight */}
        {hasPension && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#007958]/30 bg-[#ECFDF5]/65 px-4 py-3 text-xs text-[#006B4E]">
            <span>
              <strong>Pension tax relief benefit:</strong>{' '}
              {formatPenceAsGbp(result.pensionBasicReliefAtSourcePence)} basic-rate relief added by
              provider
              {result.pensionSelfAssessmentTaxReductionPence > 0
                ? ` + ${formatPenceAsGbp(result.pensionSelfAssessmentTaxReductionPence)} extra Self Assessment Income Tax saved`
                : ' (extra SA relief applies above the basic-rate band)'}
              .
            </span>
            <span className="font-mono font-bold tabular-nums">
              Total relief: {formatPenceAsGbp(result.pensionTotalTaxReliefBenefitPence)}
            </span>
          </div>
        )}

        {/* Breakdown Table: Annual / Quarterly / Monthly */}
        <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="py-2.5 pr-4">
                  Item (2026/27 tax year)
                </th>
                <th scope="col" className="whitespace-nowrap py-2.5 px-3 text-right">
                  Annual
                </th>
                <th scope="col" className="whitespace-nowrap py-2.5 px-3 text-right">
                  Quarterly (÷ 4)
                </th>
                <th scope="col" className="whitespace-nowrap py-2.5 pl-3 text-right">
                  Monthly (÷ 12)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {result.inputMode === 'turnover' ? (
                <>
                  <tr className="text-[#172033]">
                    <td className="py-2.5 pr-4">Annual turnover</td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(result.turnoverPence)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(result.turnoverPence / 4))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(result.turnoverPence / 12))}
                    </td>
                  </tr>
                  <tr className="text-[#172033]">
                    <td className="py-2.5 pr-4">
                      {result.tradingAllowanceApplied
                        ? 'Less £1,000 Trading Allowance'
                        : 'Less allowable business expenses'}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                      −{formatPenceAsGbp(result.deductionAppliedPence)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                      −{formatPenceAsGbp(Math.round(result.deductionAppliedPence / 4))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                      −{formatPenceAsGbp(Math.round(result.deductionAppliedPence / 12))}
                    </td>
                  </tr>
                </>
              ) : null}

              <tr className="bg-[#F8FAFC] font-semibold text-[#172033]">
                <td className="py-2.5 pr-4">Taxable sole trader profit</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.taxableSelfEmployedProfitPence)}
                </td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(Math.round(result.taxableSelfEmployedProfitPence / 4))}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(Math.round(result.taxableSelfEmployedProfitPence / 12))}
                </td>
              </tr>

              <tr className="text-[#172033]">
                <td className="py-2.5 pr-4">
                  Personal Allowance{paTapered ? ' (tapered above £100,000)' : ''}
                </td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.personalAllowancePence)}
                </td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(result.personalAllowancePence / 4))}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(result.personalAllowancePence / 12))}
                </td>
              </tr>

              <tr className="text-[#172033]">
                <td className="py-2.5 pr-4">
                  Income Tax{hasPaye ? ' (due via Self Assessment)' : ''}
                </td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.saIncomeTaxDuePence)}
                </td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(result.saIncomeTaxDuePence / 4))}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(result.saIncomeTaxDuePence / 12))}
                </td>
              </tr>

              <tr className="text-[#172033]">
                <td className="py-2.5 pr-4">Class 4 National Insurance (6% / 2%)</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.class4NiPence)}
                </td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(result.class4NiPence / 4))}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(result.class4NiPence / 12))}
                </td>
              </tr>

              {hasClass2Voluntary && (
                <tr className="text-[#172033]">
                  <td className="py-2.5 pr-4">Voluntary Class 2 NI (£3.65/wk × 52)</td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.class2VoluntaryPence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(result.class2VoluntaryPence / 4))}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(result.class2VoluntaryPence / 12))}
                  </td>
                </tr>
              )}

              {hasStudentLoan && (
                <tr className="text-[#172033]">
                  <td className="py-2.5 pr-4">Student Loan repayment (SA)</td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.saStudentLoanDuePence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(result.saStudentLoanDuePence / 4))}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(result.saStudentLoanDuePence / 12))}
                  </td>
                </tr>
              )}

              <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                <td className="py-3 pr-4">Total Self Assessment tax &amp; NI</td>
                <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.estimatedSelfAssessmentDuePence)}
                </td>
                <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.quarterlySetAsidePence)}
                </td>
                <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.monthlySetAsidePence)}
                </td>
              </tr>

              <tr className="font-semibold text-[#172033]">
                <td className="py-3 pr-4">Take-home sole trader profit</td>
                <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.netSelfEmployedProfitAfterTaxPence)}
                </td>
                <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.quarterlyNetSelfEmployedProfitAfterTaxPence)}
                </td>
                <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.monthlyNetSelfEmployedProfitAfterTaxPence)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Ltd Company vs Sole Trader Comparison Card */}
      {ltdResult && (
        <div className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Building2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#005EB8]" />
              <div>
                <h3 className="text-base font-bold text-[#172033]">
                  Ltd Company vs Sole Trader Tax Comparison (2026/27)
                </h3>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Assumes all post-tax profit ({formatPenceAsGbp(ltdResult.tradingProfitPence)}) is extracted as{' '}
                  {formatPenceAsGbp(ltdResult.directorSalaryPence)} salary + dividends under 2026/27 Corporation Tax ({ltdResult.corporationTaxRateLabel}) and Dividend Tax rates (10.75% / 35.75% / 39.35%).
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
              <p className="text-[11px] font-medium text-[#475569]">Sole Trader Take-Home</p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#172033]">
                {formatPenceAsGbp(result.netSelfEmployedProfitAfterTaxPence)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#475569] tabular-nums">
                Effective: {formatPercent(result.effectiveRateOnProfit)}
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
              <p className="text-[11px] font-medium text-[#475569]">Limited Company Take-Home</p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#172033]">
                {formatPenceAsGbp(ltdResult.netLtdTakeHomePence)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#475569] tabular-nums">
                Effective: {formatPercent(ltdResult.effectiveLtdRate)}
              </p>
            </div>
            <div
              className={`rounded-lg border p-3 ${
                ltdSavingsPence > 0
                  ? 'border-[#007958]/40 bg-[#ECFDF5]/65 text-[#006B4E]'
                  : 'border-[#005EB8]/30 bg-[#EFF6FF]/65 text-[#005EB8]'
              }`}
            >
              <p className="text-[11px] font-medium">
                {ltdSavingsPence > 0
                  ? 'Estimated Ltd Co. Advantage'
                  : ltdSavingsPence < 0
                    ? 'Sole Trader Retains More'
                    : 'Equal Net Take-Home'}
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
                {formatPenceAsGbp(Math.abs(ltdSavingsPence))}/yr
              </p>
              <p className="mt-0.5 text-[11px] text-[#475569]">
                Before extra Ltd accountancy fees
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] font-semibold text-[#475569]">
                  <th scope="col" className="py-2 pr-3">Tax / Extraction Component</th>
                  <th scope="col" className="py-2 px-3 text-right">Sole Trader</th>
                  <th scope="col" className="py-2 pl-3 text-right">Limited Company</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums text-[#172033]">
                <tr>
                  <td className="py-2 pr-3">Pre-tax business profit</td>
                  <td className="py-2 px-3 text-right font-mono">
                    {formatPenceAsGbp(result.taxableSelfEmployedProfitPence)}
                  </td>
                  <td className="py-2 pl-3 text-right font-mono">
                    {formatPenceAsGbp(ltdResult.tradingProfitPence)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3">Director salary / Employer Class 1 NI (15% &gt; £5k)</td>
                  <td className="py-2 px-3 text-right font-mono text-[#475569]">£0.00 / £0.00</td>
                  <td className="py-2 pl-3 text-right font-mono">
                    {formatPenceAsGbp(ltdResult.directorSalaryPence)} /{' '}
                    {formatPenceAsGbp(ltdResult.employerNiPence)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3">Corporation Tax ({ltdResult.corporationTaxRateLabel})</td>
                  <td className="py-2 px-3 text-right font-mono text-[#475569]">N/A</td>
                  <td className="py-2 pl-3 text-right font-mono">
                    {formatPenceAsGbp(ltdResult.corporationTaxPence)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3">Income Tax + Employee / Class 4 &amp; Class 2 NI</td>
                  <td className="py-2 px-3 text-right font-mono">
                    {formatPenceAsGbp(result.saIncomeTaxDuePence + result.totalSelfEmployedNiPence)}
                  </td>
                  <td className="py-2 pl-3 text-right font-mono">
                    {formatPenceAsGbp(
                      ltdResult.personalIncomeTaxOnDirectorSalaryPence + ltdResult.employeeNiPence,
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3">
                    Dividend Tax (after £500 allowance: 10.75% / 35.75% / 39.35%)
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-[#475569]">N/A</td>
                  <td className="py-2 pl-3 text-right font-mono">
                    {formatPenceAsGbp(ltdResult.dividendTaxPence)}
                  </td>
                </tr>
                {(result.saStudentLoanDuePence > 0 || ltdResult.studentLoanOnLtdIncomePence > 0) && (
                  <tr>
                    <td className="py-2 pr-3">Student Loan repayment (SA)</td>
                    <td className="py-2 px-3 text-right font-mono">
                      {formatPenceAsGbp(result.saStudentLoanDuePence)}
                    </td>
                    <td className="py-2 pl-3 text-right font-mono">
                      {formatPenceAsGbp(ltdResult.studentLoanOnLtdIncomePence)}
                    </td>
                  </tr>
                )}
                <tr className="bg-[#F8FAFC] font-bold">
                  <td className="py-2.5 pr-3">Total Tax, NI &amp; Student Loan</td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {formatPenceAsGbp(result.estimatedSelfAssessmentDuePence)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono">
                    {formatPenceAsGbp(ltdResult.totalLtdTaxAndNiPence)}
                  </td>
                </tr>
                <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                  <td className="py-2.5 pr-3">Net Annual Take-Home Cash</td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {formatPenceAsGbp(result.netSelfEmployedProfitAfterTaxPence)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono">
                    {formatPenceAsGbp(ltdResult.netLtdTakeHomePence)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Income Tax & Class 4 NI Band Breakdowns */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <h3 className="text-sm font-bold text-[#172033]">
            Income Tax Band Breakdown ({result.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'})
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] font-semibold text-[#475569]">
                  <th scope="col" className="py-2 pr-2">Band</th>
                  <th scope="col" className="py-2 px-2 text-right">Amount</th>
                  <th scope="col" className="py-2 px-2 text-right">Rate</th>
                  <th scope="col" className="py-2 pl-2 text-right">Tax</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                <tr className="text-[#475569]">
                  <td className="py-2 pr-2">Personal Allowance</td>
                  <td className="py-2 px-2 text-right font-mono">
                    {formatPenceAsGbp(
                      Math.min(result.totalNonSavingsIncomePence, result.personalAllowancePence),
                    )}
                  </td>
                  <td className="py-2 px-2 text-right font-mono">0%</td>
                  <td className="py-2 pl-2 text-right font-mono">£0.00</td>
                </tr>
                {result.nonSavingsTaxBands.map((band) => (
                  <tr key={band.bandName} className="text-[#172033]">
                    <td className="py-2 pr-2">{band.bandName}</td>
                    <td className="py-2 px-2 text-right font-mono">
                      {formatPenceAsGbp(band.taxableIncomePence)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono">
                      {formatPercent(band.rate, 0)}
                    </td>
                    <td className="py-2 pl-2 text-right font-mono font-semibold">
                      {formatPenceAsGbp(band.taxPence)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#F8FAFC] font-bold text-[#172033]">
                  <td colSpan={3} className="py-2 pr-2">Total Income Tax</td>
                  <td className="py-2 pl-2 text-right font-mono">
                    {formatPenceAsGbp(result.nonSavingsIncomeTaxPence)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <h3 className="text-sm font-bold text-[#172033]">
            Class 4 National Insurance Breakdown
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] font-semibold text-[#475569]">
                  <th scope="col" className="py-2 pr-2">Profit band</th>
                  <th scope="col" className="py-2 px-2 text-right">Amount</th>
                  <th scope="col" className="py-2 px-2 text-right">Rate</th>
                  <th scope="col" className="py-2 pl-2 text-right">NI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                {result.class4Bands.map((band) => (
                  <tr key={band.bandName} className="text-[#172033]">
                    <td className="py-2 pr-2">{band.bandName}</td>
                    <td className="py-2 px-2 text-right font-mono">
                      {formatPenceAsGbp(band.profitInBandPence)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono">
                      {formatPercent(band.rate, 0)}
                    </td>
                    <td className="py-2 pl-2 text-right font-mono font-semibold">
                      {formatPenceAsGbp(band.niPence)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#F8FAFC] font-bold text-[#172033]">
                  <td colSpan={3} className="py-2 pr-2">Total Class 4 NI</td>
                  <td className="py-2 pl-2 text-right font-mono">
                    {formatPenceAsGbp(result.class4NiPence)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Payments on Account & Deadlines */}
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <div className="flex items-start gap-3">
          <Calendar aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#007958]" />
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#172033]">
                Payments on Account &amp; Sole Trader Deadlines (2026/27)
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                {result.paymentsOnAccountRequired ? (
                  <>
                    Income Tax and Class 4 NI due via Self Assessment (
                    <strong className="font-mono text-[#172033]">
                      {formatPenceAsGbp(result.paymentsOnAccountBasePence)}
                    </strong>
                    , excluding student loan) exceeds £1,000, so two 50% Payments on Account apply (31 January and 31 July).
                  </>
                ) : (
                  <>
                    Payments on Account are <strong className="text-[#172033]">not required</strong> because Income Tax + Class 4 NI due via Self Assessment ({formatPenceAsGbp(result.paymentsOnAccountBasePence)}) is £1,000 or less (or ≥80% collected via PAYE).
                  </>
                )}
              </p>
            </div>

            {result.paymentsOnAccountRequired && (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
                  <p className="text-[11px] font-medium text-[#475569]">
                    1st Payment on Account (31 Jan)
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#172033]">
                    {formatPenceAsGbp(result.suggestedFirstPaymentOnAccountPence)}
                  </p>
                </div>
                <div className="rounded-lg border border-[#007958]/40 bg-[#ECFDF5]/60 p-3">
                  <p className="text-[11px] font-medium text-[#006B4E]">
                    First-January Cash Demand (~150%)
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#006B4E]">
                    {formatPenceAsGbp(result.firstJanuaryCashDemandPence)}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
                  <p className="text-[11px] font-medium text-[#475569]">
                    2nd Payment on Account (31 Jul)
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#172033]">
                    {formatPenceAsGbp(result.suggestedFirstPaymentOnAccountPence)}
                  </p>
                </div>
              </div>
            )}

            <p className="text-xs leading-relaxed text-[#475569]">
              <strong className="text-[#172033]">Key deadlines:</strong> Register for Self Assessment by{' '}
              <strong className="text-[#172033]">{rules.selfAssessment.registerByDateFor2026_27}</strong>; file and pay your 2026/27 return by{' '}
              <strong className="text-[#172033]">{rules.selfAssessment.balancingPaymentDueFor2026_27}</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Step-by-Step Explanation */}
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <div className="flex items-start gap-3">
          <Layers aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#007958]" />
          <div className="min-w-0 flex-1 space-y-2 text-xs leading-relaxed text-[#475569]">
            <h3 className="text-sm font-bold text-[#172033]">
              How your sole trader tax was calculated
            </h3>
            <p>
              <strong className="text-[#172033]">1. Trading profit:</strong>{' '}
              {result.inputMode === 'profit'
                ? `Direct profit entered: ${formatPenceAsGbp(result.taxableSelfEmployedProfitPence)}.`
                : `${formatPenceAsGbp(result.turnoverPence)} turnover − ${formatPenceAsGbp(result.deductionAppliedPence)} (${result.tradingAllowanceApplied ? '£1,000 Trading Allowance' : 'allowable expenses'}) = ${formatPenceAsGbp(result.taxableSelfEmployedProfitPence)}.`}
            </p>
            <p>
              <strong className="text-[#172033]">2. Income Tax &amp; NI:</strong>{' '}
              Personal Allowance {formatPenceAsGbp(result.personalAllowancePence)}; Income Tax due{' '}
              {formatPenceAsGbp(result.saIncomeTaxDuePence)}; Class 4 NI (6% / 2%){' '}
              {formatPenceAsGbp(result.class4NiPence)}
              {hasClass2Voluntary ? ` + voluntary Class 2 NI ${formatPenceAsGbp(result.class2VoluntaryPence)}` : ''}.
            </p>
          </div>
        </div>
      </div>

      {/* Status & Not Tax Advice Box */}
      <div className="space-y-3 rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-xs leading-relaxed text-[#475569] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm sm:p-5">
        <div className="flex items-start gap-2">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#007958]" />
          <p>
            <strong className="text-[#172033]">Class 2 NI status:</strong>{' '}
            {result.class2CreditProtected
              ? 'Profit is £7,105 or above: State Pension NI credit is automatic at £0.'
              : hasClass2Voluntary
                ? `Voluntary Class 2 NI (${formatPenceAsGbp(result.class2VoluntaryPence)} = £3.65/week × 52) included.`
                : 'Below £7,105 Small Profits Threshold (£0 compulsory NI; voluntary Class 2 optional at £3.65/week).'}
          </p>
        </div>

        <div className="flex items-start gap-2">
          <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
          <p>
            <strong className="text-[#172033]">VAT (£90,000) &amp; MTD (£50,000) check:</strong>{' '}
            {isVatRegistered ? (
              <>
                VAT-registered mode (figures exclude VAT).{' '}
                <Link href="/vat-calculator/" className="font-semibold text-[#005EB8] underline underline-offset-2">
                  Open UK VAT Calculator
                </Link>
                .{' '}
              </>
            ) : result.exceedsVatThreshold ? (
              <>
                <strong className="text-[#92400E]">Exceeds £90,000 VAT threshold</strong> — check mandatory registration with our{' '}
                <Link href="/vat-calculator/" className="font-semibold text-[#005EB8] underline underline-offset-2">
                  UK VAT Calculator
                </Link>
                .{' '}
              </>
            ) : (
              'Within £90,000 rolling VAT registration threshold. '
            )}
            {result.exceedsMtdApril2026Threshold ? (
              <strong className="text-[#92400E]">
                Gross income exceeds £50,000 (Making Tax Digital mandatory from 6 April 2026).
              </strong>
            ) : (
              'MTD quarterly digital updates phase in from 6 April 2026 (>£50k), 6 April 2027 (>£30k), and 6 April 2028 (>£20k).'
            )}
          </p>
        </div>

        <p className="border-t border-[#E2E8F0] pt-2.5 text-[11px] text-[#475569]">
          <strong className="text-[#172033]">Not tax advice — Assumptions:</strong> Illustrative 2026/27 UK planning estimates only; not financial, tax, or legal advice. Ltd comparison assumes 100% profit extraction via salary + dividends and omits extra limited company accountancy fees.
        </p>
      </div>
    </div>
  );
}
