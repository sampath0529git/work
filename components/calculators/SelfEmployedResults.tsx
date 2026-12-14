'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Layers,
  Printer,
} from 'lucide-react';
import { useState } from 'react';
import type { SelfEmployedResult } from '@/lib/calculations/selfEmployedEngine';
import { SELF_EMPLOYED_TAX_YEAR_2026_27 } from '@/lib/calculations/selfEmployedRates2026_27';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';

interface SelfEmployedResultsProps {
  result: SelfEmployedResult | null;
  isVatRegistered?: boolean;
}

export function SelfEmployedResults({
  result,
  isVatRegistered = false,
}: SelfEmployedResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid non-negative figures (£0 to £10,000,000) to calculate your 2026/27 UK self-employed tax and Class 4 National Insurance.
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
      `Your expenses exceed turnover by ${formatPenceAsGbp(Math.abs(result.rawProfitBeforeLossFloorPence))}. Taxable profit is floored at £0.00 here because trading loss relief is outside the scope of this tool.`,
    );
  }
  if (result.pensionExceedsAnnualAllowance) {
    warnings.push(
      `Gross personal pension contributions (${formatPenceAsGbp(result.pensionGrossPence)}) exceed the standard £60,000 Annual Allowance. You may face an Annual Allowance tax charge unless carrying forward unused allowance.`,
    );
  } else if (hasPension && result.pensionExceedsRelevantEarnings) {
    warnings.push(
      `Tax relief on personal pension contributions is normally capped at 100% of relevant UK earnings (or £3,600 gross). Check your available relief before contributing more than ${formatPenceAsGbp(result.totalNonSavingsIncomePence)}.`,
    );
  }
  if (
    result.inputMode === 'turnover' &&
    result.tradingAllowanceBetterThanActual &&
    !result.tradingAllowanceApplied
  ) {
    warnings.push(
      `Your actual allowable expenses (${formatPenceAsGbp(result.actualExpensesEnteredPence)}) are below £1,000. Selecting Automatic or the £1,000 Trading Allowance would reduce your taxable profit.`,
    );
  }

  async function handleCopySummary() {
    if (!result || typeof navigator === 'undefined') return;
    const lines = [
      `2026/27 UK Self-Employed Tax Estimate (${result.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'})`,
      `Taxable profit: ${formatPenceAsGbp(result.taxableSelfEmployedProfitPence)}`,
      `Income Tax (SA): ${formatPenceAsGbp(result.saIncomeTaxDuePence)}`,
      `Class 4 NI: ${formatPenceAsGbp(result.class4NiPence)}`,
      ...(hasClass2Voluntary
        ? [`Voluntary Class 2 NI: ${formatPenceAsGbp(result.class2VoluntaryPence)}`]
        : []),
      ...(hasStudentLoan
        ? [`Student Loan (SA): ${formatPenceAsGbp(result.saStudentLoanDuePence)}`]
        : []),
      `Total Self Assessment bill: ${formatPenceAsGbp(result.estimatedSelfAssessmentDuePence)} (${formatPenceAsGbp(result.monthlySetAsidePence)}/mo · ${formatPenceAsGbp(result.weeklySetAsidePence)}/wk)`,
      `Take-home self-employed profit: ${formatPenceAsGbp(result.netSelfEmployedProfitAfterTaxPence)} (${formatPenceAsGbp(result.monthlyNetSelfEmployedProfitAfterTaxPence)}/mo)`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Clipboard blocked in restricted context
    }
  }

  return (
    <div aria-live="polite" className="space-y-6">
      {/* Main KPI Card & Breakdown */}
      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              Estimated 2026/27 Self-Employed Tax &amp; Class 4 NI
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

        {/* Primary Headlines */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
            <p className="text-xs font-medium text-white/90">
              {hasPaye ? 'Estimated Self Assessment Bill' : 'Total Tax, NI & Student Loan'}
            </p>
            <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {formatPenceAsGbp(result.estimatedSelfAssessmentDuePence)}
            </p>
            <p className="mt-1.5 text-xs text-white/90 tabular-nums">
              Set aside:{' '}
              <strong className="font-mono text-white">
                {formatPenceAsGbp(result.monthlySetAsidePence)}/mo
              </strong>{' '}
              ·{' '}
              <strong className="font-mono text-white">
                {formatPenceAsGbp(result.weeklySetAsidePence)}/wk
              </strong>
            </p>
          </div>

          <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
            <p className="text-xs font-medium text-[#475569]">
              Take-Home Self-Employed Profit
            </p>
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

        {/* Pension Tax Relief Benefit Highlight */}
        {hasPension && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#007958]/30 bg-[#ECFDF5]/65 px-4 py-3 text-xs text-[#006B4E]">
            <span>
              <strong>Pension tax relief benefit:</strong>{' '}
              {formatPenceAsGbp(result.pensionBasicReliefAtSourcePence)} basic-rate relief added by
              provider
              {result.pensionSelfAssessmentTaxReductionPence > 0
                ? ` + ${formatPenceAsGbp(result.pensionSelfAssessmentTaxReductionPence)} extra Self Assessment Income Tax saved`
                : ' (higher/taper relief applies if taxable income exceeds basic-rate band)'}
              .
            </span>
            <span className="font-mono font-bold tabular-nums">
              Total relief: {formatPenceAsGbp(result.pensionTotalTaxReliefBenefitPence)}
            </span>
          </div>
        )}

        {/* Marginal Rate Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/80 bg-[#F4F7FA]/75 px-4 py-3 text-xs text-[#475569] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
          <div>
            <strong className="text-[#172033]">Marginal rate on next £1 of profit:</strong>{' '}
            <span className="font-mono font-semibold text-[#006B4E] tabular-nums">
              {formatPercent(result.marginalRateOnNextPound)}
            </span>{' '}
            <span className="tabular-nums">
              ({formatPercent(result.marginalIncomeTaxRate, 0)} Income Tax +{' '}
              {formatPercent(result.marginalClass4NiRate, 0)} Class 4 NI
              {result.marginalStudentLoanRate > 0
                ? ` + ${formatPercent(result.marginalStudentLoanRate, 0)} Student Loan`
                : ''}
              )
            </span>
          </div>
          <div className="tabular-nums">
            Effective rate on total income:{' '}
            <strong className="font-mono text-[#172033]">
              {formatPercent(result.effectiveRateOnTotalIncome)}
            </strong>
          </div>
        </div>

        {/* Summary Breakdown Table */}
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
                  Monthly (÷ 12)
                </th>
                <th scope="col" className="whitespace-nowrap py-2.5 pl-3 text-right">
                  Weekly (÷ 52)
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
                      {formatPenceAsGbp(Math.round(result.turnoverPence / 12))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(result.turnoverPence / 52))}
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
                      −{formatPenceAsGbp(Math.round(result.deductionAppliedPence / 12))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                      −{formatPenceAsGbp(Math.round(result.deductionAppliedPence / 52))}
                    </td>
                  </tr>
                </>
              ) : null}

              <tr className="bg-[#F8FAFC] font-semibold text-[#172033]">
                <td className="py-2.5 pr-4">Taxable self-employed profit</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.taxableSelfEmployedProfitPence)}
                </td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(Math.round(result.taxableSelfEmployedProfitPence / 12))}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(Math.round(result.taxableSelfEmployedProfitPence / 52))}
                </td>
              </tr>

              {hasPaye && (
                <>
                  <tr className="text-[#172033]">
                    <td className="py-2.5 pr-4">Optional PAYE employed salary</td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(result.payeSalaryPence)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(result.payeSalaryPence / 12))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(result.payeSalaryPence / 52))}
                    </td>
                  </tr>
                  <tr className="text-[#172033]">
                    <td className="py-2.5 pr-4">Combined non-savings income</td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(result.totalNonSavingsIncomePence)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(result.totalNonSavingsIncomePence / 12))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(result.totalNonSavingsIncomePence / 52))}
                    </td>
                  </tr>
                </>
              )}

              {hasPension && (
                <tr className="text-[#172033]">
                  <td className="py-2.5 pr-4">
                    Gross personal pension (Relief at Source, net{' '}
                    {formatPenceAsGbp(result.pensionNetPence)} ÷ 0.8)
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.pensionGrossPence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(result.pensionGrossPence / 12))}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(result.pensionGrossPence / 52))}
                  </td>
                </tr>
              )}

              <tr className="text-[#172033]">
                <td className="py-2.5 pr-4">
                  Personal Allowance{paTapered ? ' (tapered above £100,000)' : ''}
                </td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.personalAllowancePence)}
                </td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(result.personalAllowancePence / 12))}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(result.personalAllowancePence / 52))}
                </td>
              </tr>

              {hasPaye ? (
                <>
                  <tr className="text-[#172033]">
                    <td className="py-2.5 pr-4">Total Income Tax on combined income</td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(result.totalIncomeTaxPence)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(result.totalIncomeTaxPence / 12))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(result.totalIncomeTaxPence / 52))}
                    </td>
                  </tr>
                  <tr className="text-[#475569]">
                    <td className="py-2.5 pr-4">
                      Less estimated PAYE tax already paid on salary (1257L)
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                      −{formatPenceAsGbp(result.payeIncomeTaxEstimatePence)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                      −{formatPenceAsGbp(Math.round(result.payeIncomeTaxEstimatePence / 12))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums">
                      −{formatPenceAsGbp(Math.round(result.payeIncomeTaxEstimatePence / 52))}
                    </td>
                  </tr>
                  <tr className="text-[#172033]">
                    <td className="py-2.5 pr-4 font-medium">
                      Income Tax due via Self Assessment
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(result.saIncomeTaxDuePence)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(result.saIncomeTaxDuePence / 12))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(result.saIncomeTaxDuePence / 52))}
                    </td>
                  </tr>
                </>
              ) : (
                <tr className="text-[#172033]">
                  <td className="py-2.5 pr-4">Income Tax</td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.saIncomeTaxDuePence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(result.saIncomeTaxDuePence / 12))}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(result.saIncomeTaxDuePence / 52))}
                  </td>
                </tr>
              )}

              <tr className="text-[#172033]">
                <td className="py-2.5 pr-4">Class 4 National Insurance (6% / 2% on profit)</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.class4NiPence)}
                </td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(result.class4NiPence / 12))}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(result.class4NiPence / 52))}
                </td>
              </tr>

              {hasClass2Voluntary && (
                <tr className="text-[#172033]">
                  <td className="py-2.5 pr-4">Voluntary Class 2 NI (£3.65/wk × 52)</td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.class2VoluntaryPence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(result.class2VoluntaryPence / 12))}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(result.class2VoluntaryPence / 52))}
                  </td>
                </tr>
              )}

              {hasStudentLoan && (
                <tr className="text-[#172033]">
                  <td className="py-2.5 pr-4">
                    Student Loan repayment{hasPaye ? ' (additional due via Self Assessment)' : ''}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.saStudentLoanDuePence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(result.saStudentLoanDuePence / 12))}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(result.saStudentLoanDuePence / 52))}
                  </td>
                </tr>
              )}

              <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                <td className="py-3 pr-4">Total Self Assessment bill due</td>
                <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.estimatedSelfAssessmentDuePence)}
                </td>
                <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.monthlySetAsidePence)}
                </td>
                <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.weeklySetAsidePence)}
                </td>
              </tr>

              <tr className="font-semibold text-[#172033]">
                <td className="py-3 pr-4">Take-home self-employed profit</td>
                <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.netSelfEmployedProfitAfterTaxPence)}
                </td>
                <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.monthlyNetSelfEmployedProfitAfterTaxPence)}
                </td>
                <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.weeklyNetSelfEmployedProfitAfterTaxPence)}
                </td>
              </tr>

              {hasPaye && (
                <tr className="text-xs text-[#475569]">
                  <td className="py-2.5 pr-4">
                    Estimated Class 1 NI on PAYE salary (informational — deducted by employer)
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.payeClass1NiPence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(Math.round(result.payeClass1NiPence / 12))}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(Math.round(result.payeClass1NiPence / 52))}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Band-by-Band Tables */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Income Tax Bands */}
        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <h3 className="text-sm font-bold text-[#172033]">
            Income Tax Band Breakdown ({result.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'})
          </h3>
          <p className="mt-1 text-xs text-[#475569]">
            Applied to {hasPaye ? 'combined PAYE + self-employed' : 'taxable'} income after Personal Allowance ({formatPenceAsGbp(result.personalAllowancePence)}).
          </p>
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
                  <td colSpan={3} className="py-2 pr-2">
                    Total Income Tax
                  </td>
                  <td className="py-2 pl-2 text-right font-mono">
                    {formatPenceAsGbp(result.nonSavingsIncomeTaxPence)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Class 4 NI Bands */}
        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <h3 className="text-sm font-bold text-[#172033]">
            Class 4 National Insurance Breakdown
          </h3>
          <p className="mt-1 text-xs text-[#475569]">
            Charged UK-wide strictly on self-employed taxable profit ({formatPenceAsGbp(result.taxableSelfEmployedProfitPence)}), not reduced by pensions.
          </p>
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
                  <td colSpan={3} className="py-2 pr-2">
                    Total Class 4 NI
                  </td>
                  <td className="py-2 pl-2 text-right font-mono">
                    {formatPenceAsGbp(result.class4NiPence)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Payments on Account & Key Dates */}
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <div className="flex items-start gap-3">
          <Calendar aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#007958]" />
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#172033]">
                Payments on Account &amp; First-January Cash Demand (2026/27)
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                {result.paymentsOnAccountRequired ? (
                  <>
                    Because your Income Tax and Class 4 NI via Self Assessment (
                    <strong className="font-mono text-[#172033]">
                      {formatPenceAsGbp(result.paymentsOnAccountBasePence)}
                    </strong>
                    , excluding student loan) is over £1,000 and less than 80% of total tax was collected via PAYE, HMRC Payments on Account apply at{' '}
                    <strong className="text-[#172033]">50% per instalment</strong>.
                  </>
                ) : (
                  <>
                    Payments on Account are <strong className="text-[#172033]">not expected</strong> because your Income Tax and Class 4 NI due via Self Assessment (
                    <strong className="font-mono text-[#172033]">
                      {formatPenceAsGbp(result.paymentsOnAccountBasePence)}
                    </strong>
                    , excluding student loan) is £1,000 or less, or at least 80% of your tax is collected via PAYE.
                  </>
                )}
              </p>
            </div>

            {result.paymentsOnAccountRequired && (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
                  <p className="text-[11px] font-medium text-[#475569]">
                    Each Payment on Account (50%)
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#172033]">
                    {formatPenceAsGbp(result.suggestedFirstPaymentOnAccountPence)}
                  </p>
                </div>
                <div className="rounded-lg border border-[#007958]/40 bg-[#ECFDF5]/60 p-3">
                  <p className="text-[11px] font-medium text-[#006B4E]">
                    First-January cash demand (~150%)
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#006B4E]">
                    {formatPenceAsGbp(result.firstJanuaryCashDemandPence)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#475569]">
                    Balancing payment + 1st payment on account
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
                  <p className="text-[11px] font-medium text-[#475569]">
                    Second Payment on Account (31 July)
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#172033]">
                    {formatPenceAsGbp(result.suggestedFirstPaymentOnAccountPence)}
                  </p>
                </div>
              </div>
            )}

            <p className="text-xs leading-relaxed text-[#475569]">
              <strong className="text-[#172033]">2026/27 deadlines:</strong> Register for Self Assessment by{' '}
              <strong className="text-[#172033]">{rules.selfAssessment.registerByDateFor2026_27}</strong> (if newly self-employed). Your 2026/27 online return and balancing payment are due by{' '}
              <strong className="text-[#172033]">{rules.selfAssessment.balancingPaymentDueFor2026_27}</strong> (with any 1st Payment on Account due{' '}
              <strong className="text-[#172033]">{rules.selfAssessment.nextCyclePoa1Date}</strong> and 2nd due{' '}
              <strong className="text-[#172033]">{rules.selfAssessment.nextCyclePoa2Date}</strong>).
            </p>
          </div>
        </div>
      </div>

      {/* How This Was Calculated Step-by-Step Panel */}
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <div className="flex items-start gap-3">
          <Layers aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#007958]" />
          <div className="min-w-0 flex-1 space-y-3">
            <h3 className="text-sm font-bold text-[#172033]">
              How this was calculated (step by step)
            </h3>
            <ol className="space-y-2 text-xs leading-relaxed text-[#475569]">
              <li>
                <strong className="text-[#172033]">1. Taxable profit:</strong>{' '}
                {result.inputMode === 'profit'
                  ? `Direct profit entered: ${formatPenceAsGbp(result.taxableSelfEmployedProfitPence)}.`
                  : `${formatPenceAsGbp(result.turnoverPence)} turnover minus ${formatPenceAsGbp(result.deductionAppliedPence)} (${
                      result.tradingAllowanceApplied
                        ? '£1,000 Trading Allowance'
                        : 'actual allowable expenses'
                    }) = ${formatPenceAsGbp(result.taxableSelfEmployedProfitPence)}.`}
              </li>
              <li>
                <strong className="text-[#172033]">2. Combined non-savings income:</strong>{' '}
                {hasPaye
                  ? `${formatPenceAsGbp(result.taxableSelfEmployedProfitPence)} profit + ${formatPenceAsGbp(result.payeSalaryPence)} PAYE salary = ${formatPenceAsGbp(result.totalNonSavingsIncomePence)}.`
                  : `${formatPenceAsGbp(result.taxableSelfEmployedProfitPence)} self-employed profit.`}
                {hasPension
                  ? ` Less ${formatPenceAsGbp(result.pensionGrossPence)} gross pension gives ${formatPenceAsGbp(result.adjustedNetIncomePence)} adjusted net income.`
                  : ''}
              </li>
              <li>
                <strong className="text-[#172033]">3. Personal Allowance &amp; Income Tax:</strong>{' '}
                Personal Allowance is {formatPenceAsGbp(result.personalAllowancePence)}; Income Tax across{' '}
                {result.region === 'scotland' ? 'Scottish' : 'England, Wales & NI'} bands totals{' '}
                {formatPenceAsGbp(result.totalIncomeTaxPence)}
                {hasPaye
                  ? `, minus ${formatPenceAsGbp(result.payeIncomeTaxEstimatePence)} estimated PAYE tax paid (1257L) = ${formatPenceAsGbp(result.saIncomeTaxDuePence)} due via Self Assessment.`
                  : '.'}
              </li>
              <li>
                <strong className="text-[#172033]">4. Class 4 &amp; Class 2 National Insurance:</strong>{' '}
                6% on profit between £12,570 and £50,270, plus 2% over £50,270 ={' '}
                {formatPenceAsGbp(result.class4NiPence)} (on self-employed profit only)
                {hasClass2Voluntary
                  ? `, plus ${formatPenceAsGbp(result.class2VoluntaryPence)} voluntary Class 2 NI (£3.65/week × 52).`
                  : '.'}
              </li>
              <li>
                <strong className="text-[#172033]">5. Student loan &amp; totals:</strong>{' '}
                {hasStudentLoan
                  ? `Student loan due via Self Assessment: ${formatPenceAsGbp(result.saStudentLoanDuePence)}. `
                  : 'No student loan selected. '}
                Total Self Assessment bill:{' '}
                <strong className="font-mono text-[#172033]">
                  {formatPenceAsGbp(result.estimatedSelfAssessmentDuePence)}
                </strong>{' '}
                (set aside{' '}
                <strong className="font-mono text-[#172033]">
                  {formatPenceAsGbp(result.monthlySetAsidePence)}/month
                </strong>{' '}
                or{' '}
                <strong className="font-mono text-[#172033]">
                  {formatPenceAsGbp(result.weeklySetAsidePence)}/week
                </strong>
                ).
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* Informational Notes (Class 2, VAT £90k, MTD £50k, NI Annual Max, Not Tax Advice) */}
      <div className="space-y-3 rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-xs leading-relaxed text-[#475569] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm sm:p-5">
        <div className="flex items-start gap-2">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#007958]" />
          <p>
            <strong className="text-[#172033]">Class 2 National Insurance status:</strong>{' '}
            {result.class2CreditProtected
              ? `Your profit is at or above the £7,105 Small Profits Threshold, so Class 2 NI is treated as paid (£0 charge) and your State Pension qualifying year is protected.`
              : hasClass2Voluntary
                ? `Voluntary Class 2 NI (${formatPenceAsGbp(result.class2VoluntaryPence)} = £3.65/week × 52) is included in your Self Assessment total above because your profit is below £7,105.`
                : `Your profit is below the £7,105 Small Profits Threshold, so Class 2 NI is not due. Tick the voluntary Class 2 option (£3.65/week = £189.80/year) if you want to protect your State Pension record.`}
          </p>
        </div>

        <div className="flex items-start gap-2">
          <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
          <p>
            <strong className="text-[#172033]">VAT registration check (£90,000 threshold):</strong>{' '}
            {isVatRegistered ? (
              <>
                Marked as <strong className="text-[#172033]">VAT-registered</strong> — ensure your turnover and expense figures exclude VAT. Use our{' '}
                <Link href="/vat-calculator/" className="font-semibold text-[#005EB8] underline underline-offset-2">
                  UK VAT Calculator
                </Link>{' '}
                for invoice VAT checks.
              </>
            ) : result.exceedsVatThreshold ? (
              <>
                <strong className="text-[#92400E]">Above £90,000 VAT threshold:</strong> Your {result.inputMode === 'turnover' ? 'turnover' : 'profit'} exceeds the £90,000 rolling 12-month taxable turnover limit. Check whether mandatory VAT registration applies and model 20% VAT with our{' '}
                <Link href="/vat-calculator/" className="font-semibold text-[#005EB8] underline underline-offset-2">
                  UK VAT Calculator
                </Link>
                .
              </>
            ) : (
              <>
                Within the £90,000 mandatory UK VAT registration threshold for rolling 12-month taxable turnover.
              </>
            )}
          </p>
        </div>

        <div className="flex items-start gap-2">
          <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
          <p>
            <strong className="text-[#172033]">Making Tax Digital (MTD) status:</strong>{' '}
            {result.exceedsMtdApril2026Threshold ? (
              <strong className="text-[#92400E]">
                Exceeds £50,000 threshold (mandatory MTD from 6 April 2026 based on qualifying gross income).{' '}
              </strong>
            ) : result.exceedsMtdApril2027Threshold ? (
              <strong className="text-[#172033]">
                Between £30,000 and £50,000 (enters mandatory MTD from 6 April 2027).{' '}
              </strong>
            ) : result.exceedsMtdApril2028Threshold ? (
              <strong className="text-[#172033]">
                Between £20,000 and £30,000 (enters mandatory MTD from 6 April 2028).{' '}
              </strong>
            ) : (
              'Currently below the £20,000–£50,000 phased MTD thresholds. '
            )}
            Qualifying income is gross self-employment plus property turnover across 6 April 2026 (£50k+), 6 April 2027 (£30k+), and 6 April 2028 (£20k+).
          </p>
        </div>

        {hasPaye && (
          <div className="flex items-start gap-2">
            <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
            <p>
              <strong className="text-[#172033]">Employed &amp; self-employed NI note:</strong>{' '}
              Class 1 NI ({formatPenceAsGbp(result.payeClass1NiPence)} annual equivalent estimate) is deducted by your employer per pay period, while Class 4 NI ({formatPenceAsGbp(result.class4NiPence)}) applies separately on profit. If combined Class 1, Class 2 and Class 4 contributions exceed HMRC&apos;s annual maximum, HMRC calculates any refund or allows Class 1 deferment (Class 4 cannot be deferred); this annual maximum is not calculated here.
            </p>
          </div>
        )}

        <p className="border-t border-[#E2E8F0] pt-2.5 text-[11px] text-[#475569]">
          <strong className="text-[#172033]">Not tax advice — Assumptions &amp; exclusions:</strong>{' '}
          These 2026/27 figures are illustrative planning estimates and do not constitute tax, financial, or legal advice. Assumes sole trader basis and standard 1257L / S1257L PAYE code where applicable; excludes savings interest, dividends, High Income Child Benefit Charge, Marriage Allowance, capital allowances, trading loss relief, partnerships, VAT accounting, and annual NI maximum refunds.
        </p>
      </div>
    </div>
  );
}
