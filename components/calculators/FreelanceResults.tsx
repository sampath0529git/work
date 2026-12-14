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
import type { FreelanceTaxResult } from '@/lib/calculations/freelanceEngine';
import { SELF_EMPLOYED_TAX_YEAR_2026_27 } from '@/lib/calculations/selfEmployedRates2026_27';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';

interface FreelanceResultsProps {
  result: FreelanceTaxResult | null;
  isVatRegistered?: boolean;
}

export function FreelanceResults({
  result,
  isVatRegistered = false,
}: FreelanceResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid non-negative figures (£0 to £10,000,000) to calculate your 2026/27 UK freelance tax, Class 4 National Insurance, Student Loan, and take-home profit.
        </p>
      </div>
    );
  }

  const tax = result.tax;
  const ltd = result.ltdComparison;
  const ir35 = result.insideIr35Estimate;
  const rules = SELF_EMPLOYED_TAX_YEAR_2026_27;

  const hasPaye = tax.payeSalaryPence > 0;
  const hasPension = tax.pensionNetPence > 0;
  const hasClass2Voluntary = tax.class2VoluntaryPence > 0;
  const hasStudentLoan = tax.saStudentLoanDuePence > 0 || tax.studentLoanAnnualPence > 0;
  const paTapered = tax.personalAllowancePence < rules.personalAllowance.standardPence;

  const warnings: string[] = [];
  if (tax.hasTradingLoss) {
    warnings.push(
      `Expenses exceed gross freelance income by ${formatPenceAsGbp(Math.abs(tax.rawProfitBeforeLossFloorPence))}. Taxable profit is floored at £0.00 here (loss relief is separate).`,
    );
  }
  if (tax.pensionExceedsAnnualAllowance) {
    warnings.push(
      `Gross personal pension (${formatPenceAsGbp(tax.pensionGrossPence)}) exceeds the standard £60,000 Annual Allowance.`,
    );
  }
  if (
    tax.inputMode === 'turnover' &&
    tax.tradingAllowanceBetterThanActual &&
    !tax.tradingAllowanceApplied
  ) {
    warnings.push(
      `Actual expenses (${formatPenceAsGbp(tax.actualExpensesEnteredPence)}) are below £1,000. Switching to Automatic or the £1,000 Trading Allowance would reduce your tax bill.`,
    );
  }

  const ltdSavingsPence = ltd
    ? ltd.netLtdTakeHomePence - tax.netSelfEmployedProfitAfterTaxPence
    : 0;

  async function handleCopySummary() {
    if (!result || typeof navigator === 'undefined') return;
    const lines = [
      `2026/27 UK Freelance Tax Summary (${tax.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'})`,
      `Gross freelance income: ${formatPenceAsGbp(result.derivedGrossTurnoverPence)}`,
      `Taxable freelance profit: ${formatPenceAsGbp(tax.taxableSelfEmployedProfitPence)}`,
      `Income Tax: ${formatPenceAsGbp(tax.saIncomeTaxDuePence)}`,
      `Class 4 NI: ${formatPenceAsGbp(tax.class4NiPence)}`,
      ...(hasClass2Voluntary
        ? [`Voluntary Class 2 NI: ${formatPenceAsGbp(tax.class2VoluntaryPence)}`]
        : []),
      ...(hasStudentLoan ? [`Student Loan: ${formatPenceAsGbp(tax.saStudentLoanDuePence)}`] : []),
      `Total Freelance tax & NI: ${formatPenceAsGbp(tax.estimatedSelfAssessmentDuePence)} (${formatPenceAsGbp(tax.quarterlySetAsidePence)}/qtr · ${formatPenceAsGbp(tax.monthlySetAsidePence)}/mo)`,
      `Take-home freelance profit: ${formatPenceAsGbp(tax.netSelfEmployedProfitAfterTaxPence)}`,
      ...(ltd
        ? [
            `Ltd Company net take-home (salary + dividends): ${formatPenceAsGbp(ltd.netLtdTakeHomePence)}`,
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
      {/* Main KPI Card & Breakdown Table */}
      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              Estimated 2026/27 Freelance Tax Breakdown
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Taxable profit:{' '}
              <span className="font-mono font-semibold tabular-nums text-[#172033]">
                {formatPenceAsGbp(tax.taxableSelfEmployedProfitPence)}
              </span>{' '}
              · Region:{' '}
              <span className="font-semibold text-[#172033]">
                {tax.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'}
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

        {/* Headline KPIs */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
            <p className="text-xs font-medium text-white/90">
              {hasPaye ? 'Freelance Self Assessment Tax Due' : 'Total Freelance Tax & NI'}
            </p>
            <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {formatPenceAsGbp(tax.estimatedSelfAssessmentDuePence)}
            </p>
            <p className="mt-1.5 text-xs text-white/90 tabular-nums">
              Quarterly:{' '}
              <strong className="font-mono text-white">
                {formatPenceAsGbp(tax.quarterlySetAsidePence)}/qtr
              </strong>{' '}
              · Monthly:{' '}
              <strong className="font-mono text-white">
                {formatPenceAsGbp(tax.monthlySetAsidePence)}/mo
              </strong>
            </p>
          </div>

          <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
            <p className="text-xs font-medium text-[#475569]">Net Take-Home Freelance Profit</p>
            <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {formatPenceAsGbp(tax.netSelfEmployedProfitAfterTaxPence)}
            </p>
            <p className="mt-1.5 text-xs text-[#475569] tabular-nums">
              Effective tax rate:{' '}
              <strong className="font-mono text-[#172033]">
                {formatPercent(tax.effectiveRateOnProfit)}
              </strong>{' '}
              · Marginal:{' '}
              <strong className="font-mono text-[#172033]">
                {formatPercent(tax.marginalRateOnNextPound)}
              </strong>
              {result.incomeMode === 'day-rate' && result.billableDaysPerYear > 0
                ? ` · ${formatPenceAsGbp(result.effectiveNetDailyPence)}/day net`
                : result.incomeMode === 'hourly-rate' && result.billableHoursPerYear > 0
                  ? ` · ${formatPenceAsGbp(result.effectiveNetHourlyPence)}/hr net`
                  : ''}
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

        {/* Pension Savings Callout */}
        {hasPension && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#007958]/30 bg-[#ECFDF5]/65 px-4 py-3 text-xs text-[#006B4E]">
            <span>
              <strong>Pension tax relief benefit:</strong>{' '}
              {formatPenceAsGbp(tax.pensionBasicReliefAtSourcePence)} basic-rate relief added by
              provider
              {tax.pensionSelfAssessmentTaxReductionPence > 0
                ? ` + ${formatPenceAsGbp(tax.pensionSelfAssessmentTaxReductionPence)} extra Self Assessment Income Tax saved`
                : ' (higher-rate relief applies above basic rate)'}
              .
            </span>
            <span className="font-mono font-bold tabular-nums">
              Total relief: {formatPenceAsGbp(tax.pensionTotalTaxReliefBenefitPence)}
            </span>
          </div>
        )}

        {/* Annual / Quarterly / Monthly / Weekly Table */}
        <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="py-2.5 pr-4">
                  Item (2026/27 tax year)
                </th>
                <th scope="col" className="whitespace-nowrap py-2.5 px-2.5 text-right">
                  Annual
                </th>
                <th scope="col" className="whitespace-nowrap py-2.5 px-2.5 text-right">
                  Quarterly
                </th>
                <th scope="col" className="whitespace-nowrap py-2.5 px-2.5 text-right">
                  Monthly
                </th>
                <th scope="col" className="whitespace-nowrap py-2.5 pl-2.5 text-right">
                  Weekly
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {tax.inputMode === 'turnover' ? (
                <>
                  <tr className="text-[#172033]">
                    <td className="py-2.5 pr-4">Gross freelance income</td>
                    <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(tax.turnoverPence)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(tax.turnoverPence / 4))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(tax.turnoverPence / 12))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-2.5 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(Math.round(tax.turnoverPence / 52))}
                    </td>
                  </tr>
                  <tr className="text-[#172033]">
                    <td className="py-2.5 pr-4">
                      {tax.tradingAllowanceApplied
                        ? 'Less £1,000 Trading Allowance'
                        : 'Less allowable expenses'}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums">
                      −{formatPenceAsGbp(tax.deductionAppliedPence)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                      −{formatPenceAsGbp(Math.round(tax.deductionAppliedPence / 4))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                      −{formatPenceAsGbp(Math.round(tax.deductionAppliedPence / 12))}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-2.5 text-right font-mono tabular-nums text-[#475569]">
                      −{formatPenceAsGbp(Math.round(tax.deductionAppliedPence / 52))}
                    </td>
                  </tr>
                </>
              ) : null}

              <tr className="bg-[#F8FAFC] font-semibold text-[#172033]">
                <td className="py-2.5 pr-4">Taxable trading profit</td>
                <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(tax.taxableSelfEmployedProfitPence)}
                </td>
                <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(Math.round(tax.taxableSelfEmployedProfitPence / 4))}
                </td>
                <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(Math.round(tax.taxableSelfEmployedProfitPence / 12))}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(Math.round(tax.taxableSelfEmployedProfitPence / 52))}
                </td>
              </tr>

              <tr className="text-[#172033]">
                <td className="py-2.5 pr-4">
                  Personal Allowance{paTapered ? ' (tapered >£100k)' : ''}
                </td>
                <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(tax.personalAllowancePence)}
                </td>
                <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(tax.personalAllowancePence / 4))}
                </td>
                <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(tax.personalAllowancePence / 12))}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-2.5 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(tax.personalAllowancePence / 52))}
                </td>
              </tr>

              <tr className="text-[#172033]">
                <td className="py-2.5 pr-4">
                  Income Tax{hasPaye ? ' (due via SA)' : ''}
                </td>
                <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(tax.saIncomeTaxDuePence)}
                </td>
                <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(tax.saIncomeTaxDuePence / 4))}
                </td>
                <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(tax.saIncomeTaxDuePence / 12))}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-2.5 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(tax.saIncomeTaxDuePence / 52))}
                </td>
              </tr>

              <tr className="text-[#172033]">
                <td className="py-2.5 pr-4">Class 4 National Insurance (6% / 2%)</td>
                <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(tax.class4NiPence)}
                </td>
                <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(tax.class4NiPence / 4))}
                </td>
                <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(tax.class4NiPence / 12))}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-2.5 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(Math.round(tax.class4NiPence / 52))}
                </td>
              </tr>

              {hasClass2Voluntary && (
                <tr className="text-[#172033]">
                  <td className="py-2.5 pr-4">Voluntary Class 2 NI (£3.65/wk × 52)</td>
                  <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(tax.class2VoluntaryPence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(tax.class2VoluntaryPence / 4))}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(tax.class2VoluntaryPence / 12))}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-2.5 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(tax.class2VoluntaryPence / 52))}
                  </td>
                </tr>
              )}

              {hasStudentLoan && (
                <tr className="text-[#172033]">
                  <td className="py-2.5 pr-4">Student Loan repayment (SA)</td>
                  <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(tax.saStudentLoanDuePence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(tax.saStudentLoanDuePence / 4))}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-2.5 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(tax.saStudentLoanDuePence / 12))}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-2.5 text-right font-mono tabular-nums text-[#475569]">
                    {formatPenceAsGbp(Math.round(tax.saStudentLoanDuePence / 52))}
                  </td>
                </tr>
              )}

              <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                <td className="py-3 pr-4">Total Freelance Tax &amp; NI</td>
                <td className="whitespace-nowrap py-3 px-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(tax.estimatedSelfAssessmentDuePence)}
                </td>
                <td className="whitespace-nowrap py-3 px-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(tax.quarterlySetAsidePence)}
                </td>
                <td className="whitespace-nowrap py-3 px-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(tax.monthlySetAsidePence)}
                </td>
                <td className="whitespace-nowrap py-3 pl-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(tax.weeklySetAsidePence)}
                </td>
              </tr>

              <tr className="font-semibold text-[#172033]">
                <td className="py-3 pr-4">Net take-home profit</td>
                <td className="whitespace-nowrap py-3 px-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(tax.netSelfEmployedProfitAfterTaxPence)}
                </td>
                <td className="whitespace-nowrap py-3 px-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(tax.quarterlyNetSelfEmployedProfitAfterTaxPence)}
                </td>
                <td className="whitespace-nowrap py-3 px-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(tax.monthlyNetSelfEmployedProfitAfterTaxPence)}
                </td>
                <td className="whitespace-nowrap py-3 pl-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(tax.weeklyNetSelfEmployedProfitAfterTaxPence)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Ltd Company vs Freelance & Optional Inside IR35 Comparison */}
      {(ltd || ir35) && (
        <div className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <div className="flex items-start gap-2.5">
            <Building2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#005EB8]" />
            <div>
              <h3 className="text-base font-bold text-[#172033]">
                {ltd && ir35
                  ? 'Sole Trader vs Ltd Company (Outside IR35) vs Inside IR35'
                  : ltd
                    ? 'Ltd Company vs Freelance Sole Trader Comparison (2026/27)'
                    : 'Freelance Sole Trader vs Inside IR35 (Deemed PAYE)'}
              </h3>
              <p className="mt-0.5 text-xs text-[#475569]">
                Compares net take-home cash on{' '}
                {formatPenceAsGbp(tax.taxableSelfEmployedProfitPence)} pre-tax profit using verified
                2026/27 Corporation Tax, 15% Employer NI (&gt;£5,000), and 10.75% / 35.75% / 39.35%
                dividend tax rates.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] font-semibold text-[#475569]">
                  <th scope="col" className="py-2 pr-3">Component</th>
                  <th scope="col" className="py-2 px-3 text-right">Freelance (Sole Trader)</th>
                  {ltd && (
                    <th scope="col" className="py-2 px-3 text-right">Ltd Co. (Outside IR35)</th>
                  )}
                  {ir35 && (
                    <th scope="col" className="py-2 pl-3 text-right">Inside IR35 (PAYE)</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] tabular-nums text-[#172033]">
                <tr>
                  <td className="py-2 pr-3">Pre-tax profit / contract pot</td>
                  <td className="py-2 px-3 text-right font-mono">
                    {formatPenceAsGbp(tax.taxableSelfEmployedProfitPence)}
                  </td>
                  {ltd && (
                    <td className="py-2 px-3 text-right font-mono">
                      {formatPenceAsGbp(ltd.tradingProfitPence)}
                    </td>
                  )}
                  {ir35 && (
                    <td className="py-2 pl-3 text-right font-mono">
                      {formatPenceAsGbp(ir35.availableContractProfitPence)}
                    </td>
                  )}
                </tr>
                <tr>
                  <td className="py-2 pr-3">Employer NI (15% &gt; £5,000)</td>
                  <td className="py-2 px-3 text-right font-mono text-[#475569]">£0.00</td>
                  {ltd && (
                    <td className="py-2 px-3 text-right font-mono">
                      {formatPenceAsGbp(ltd.employerNiPence)}
                    </td>
                  )}
                  {ir35 && (
                    <td className="py-2 pl-3 text-right font-mono">
                      {formatPenceAsGbp(ir35.employerNiPence)}
                    </td>
                  )}
                </tr>
                {ltd && (
                  <tr>
                    <td className="py-2 pr-3">Corporation Tax ({ltd.corporationTaxRateLabel})</td>
                    <td className="py-2 px-3 text-right font-mono text-[#475569]">N/A</td>
                    <td className="py-2 px-3 text-right font-mono">
                      {formatPenceAsGbp(ltd.corporationTaxPence)}
                    </td>
                    {ir35 && <td className="py-2 pl-3 text-right font-mono text-[#475569]">N/A</td>}
                  </tr>
                )}
                <tr>
                  <td className="py-2 pr-3">Personal Income Tax + Employee / Class 4 &amp; 2 NI</td>
                  <td className="py-2 px-3 text-right font-mono">
                    {formatPenceAsGbp(tax.saIncomeTaxDuePence + tax.totalSelfEmployedNiPence)}
                  </td>
                  {ltd && (
                    <td className="py-2 px-3 text-right font-mono">
                      {formatPenceAsGbp(
                        ltd.personalIncomeTaxOnDirectorSalaryPence + ltd.employeeNiPence,
                      )}
                    </td>
                  )}
                  {ir35 && (
                    <td className="py-2 pl-3 text-right font-mono">
                      {formatPenceAsGbp(ir35.incomeTaxPence + ir35.employeeClass1NiPence)}
                    </td>
                  )}
                </tr>
                {ltd && (
                  <tr>
                    <td className="py-2 pr-3">Dividend Tax (10.75% / 35.75% / 39.35% &gt; £500)</td>
                    <td className="py-2 px-3 text-right font-mono text-[#475569]">N/A</td>
                    <td className="py-2 px-3 text-right font-mono">
                      {formatPenceAsGbp(ltd.dividendTaxPence)}
                    </td>
                    {ir35 && <td className="py-2 pl-3 text-right font-mono text-[#475569]">N/A</td>}
                  </tr>
                )}
                {(tax.saStudentLoanDuePence > 0 ||
                  (ltd?.studentLoanOnLtdIncomePence ?? 0) > 0 ||
                  (ir35?.studentLoanPence ?? 0) > 0) && (
                  <tr>
                    <td className="py-2 pr-3">Student Loan deduction</td>
                    <td className="py-2 px-3 text-right font-mono">
                      {formatPenceAsGbp(tax.saStudentLoanDuePence)}
                    </td>
                    {ltd && (
                      <td className="py-2 px-3 text-right font-mono">
                        {formatPenceAsGbp(ltd.studentLoanOnLtdIncomePence)}
                      </td>
                    )}
                    {ir35 && (
                      <td className="py-2 pl-3 text-right font-mono">
                        {formatPenceAsGbp(ir35.studentLoanPence)}
                      </td>
                    )}
                  </tr>
                )}
                <tr className="bg-[#F8FAFC] font-bold">
                  <td className="py-2.5 pr-3">Total Tax, NI &amp; Student Loan</td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {formatPenceAsGbp(tax.estimatedSelfAssessmentDuePence)}
                  </td>
                  {ltd && (
                    <td className="py-2.5 px-3 text-right font-mono">
                      {formatPenceAsGbp(ltd.totalLtdTaxAndNiPence)}
                    </td>
                  )}
                  {ir35 && (
                    <td className="py-2.5 pl-3 text-right font-mono">
                      {formatPenceAsGbp(ir35.totalTaxAndNiPence)}
                    </td>
                  )}
                </tr>
                <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                  <td className="py-2.5 pr-3">Net Annual Take-Home Cash</td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {formatPenceAsGbp(tax.netSelfEmployedProfitAfterTaxPence)}
                  </td>
                  {ltd && (
                    <td className="py-2.5 px-3 text-right font-mono">
                      {formatPenceAsGbp(ltd.netLtdTakeHomePence)}
                    </td>
                  )}
                  {ir35 && (
                    <td className="py-2.5 pl-3 text-right font-mono">
                      {formatPenceAsGbp(ir35.netTakeHomePence)}
                    </td>
                  )}
                </tr>
              </tbody>
            </table>
          </div>

          {ltd && (
            <p className="text-xs text-[#475569]">
              <strong className="text-[#172033]">Structure comparison note:</strong>{' '}
              {ltdSavingsPence > 0
                ? `Extracting 100% of profit via a Limited Company saves ${formatPenceAsGbp(ltdSavingsPence)}/year in tax & NI (before Ltd accountancy fees).`
                : ltdSavingsPence < 0
                  ? `Operating as a freelance sole trader retains ${formatPenceAsGbp(Math.abs(ltdSavingsPence))}/year more cash than extracting 100% of profit through a single-director Limited Company.`
                  : 'Sole trader and Limited Company net take-home cash are identical at this profit level.'}
            </p>
          )}
        </div>
      )}

      {/* Band Breakdowns */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <h3 className="text-sm font-bold text-[#172033]">
            Income Tax Bands ({tax.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'})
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
                      Math.min(tax.totalNonSavingsIncomePence, tax.personalAllowancePence),
                    )}
                  </td>
                  <td className="py-2 px-2 text-right font-mono">0%</td>
                  <td className="py-2 pl-2 text-right font-mono">£0.00</td>
                </tr>
                {tax.nonSavingsTaxBands.map((band) => (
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
                    {formatPenceAsGbp(tax.nonSavingsIncomeTaxPence)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <h3 className="text-sm font-bold text-[#172033]">
            Class 4 National Insurance Bands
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
                {tax.class4Bands.map((band) => (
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
                    {formatPenceAsGbp(tax.class4NiPence)}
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
                Payments on Account &amp; 2026/27 Freelance Deadlines
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                {tax.paymentsOnAccountRequired ? (
                  <>
                    Income Tax and Class 4 NI due via Self Assessment (
                    <strong className="font-mono text-[#172033]">
                      {formatPenceAsGbp(tax.paymentsOnAccountBasePence)}
                    </strong>
                    , excluding student loan) exceeds £1,000, so two 50% Payments on Account apply (31 January and 31 July).
                  </>
                ) : (
                  <>
                    Payments on Account are <strong className="text-[#172033]">not triggered</strong> because Income Tax + Class 4 NI due via Self Assessment ({formatPenceAsGbp(tax.paymentsOnAccountBasePence)}) is £1,000 or less (or ≥80% paid via PAYE).
                  </>
                )}
              </p>
            </div>

            {tax.paymentsOnAccountRequired && (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
                  <p className="text-[11px] font-medium text-[#475569]">
                    1st Payment on Account (31 Jan)
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#172033]">
                    {formatPenceAsGbp(tax.suggestedFirstPaymentOnAccountPence)}
                  </p>
                </div>
                <div className="rounded-lg border border-[#007958]/40 bg-[#ECFDF5]/60 p-3">
                  <p className="text-[11px] font-medium text-[#006B4E]">
                    First-January Cash Outlay (~150%)
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#006B4E]">
                    {formatPenceAsGbp(tax.firstJanuaryCashDemandPence)}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
                  <p className="text-[11px] font-medium text-[#475569]">
                    2nd Payment on Account (31 Jul)
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#172033]">
                    {formatPenceAsGbp(tax.suggestedFirstPaymentOnAccountPence)}
                  </p>
                </div>
              </div>
            )}

            <p className="text-xs leading-relaxed text-[#475569]">
              <strong className="text-[#172033]">Key deadlines:</strong> Register for Self Assessment by{' '}
              <strong className="text-[#172033]">{rules.selfAssessment.registerByDateFor2026_27}</strong>; file your 2026/27 return and settle balancing tax by{' '}
              <strong className="text-[#172033]">{rules.selfAssessment.balancingPaymentDueFor2026_27}</strong>; 2nd Payment on Account due{' '}
              <strong className="text-[#172033]">{rules.selfAssessment.nextCyclePoa2Date}</strong>.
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
              How your freelance tax figures were worked out
            </h3>
            <p>
              <strong className="text-[#172033]">1. Trading profit:</strong>{' '}
              {tax.inputMode === 'profit'
                ? `Direct taxable profit entered: ${formatPenceAsGbp(tax.taxableSelfEmployedProfitPence)}.`
                : `${formatPenceAsGbp(tax.turnoverPence)} gross freelance income − ${formatPenceAsGbp(tax.deductionAppliedPence)} (${tax.tradingAllowanceApplied ? '£1,000 Trading Allowance' : 'allowable expenses'}) = ${formatPenceAsGbp(tax.taxableSelfEmployedProfitPence)}.`}
            </p>
            <p>
              <strong className="text-[#172033]">2. Income Tax &amp; NI:</strong>{' '}
              Personal Allowance {formatPenceAsGbp(tax.personalAllowancePence)}; Income Tax{' '}
              {formatPenceAsGbp(tax.saIncomeTaxDuePence)}; Class 4 NI (6% / 2%){' '}
              {formatPenceAsGbp(tax.class4NiPence)}
              {hasClass2Voluntary ? ` + voluntary Class 2 NI ${formatPenceAsGbp(tax.class2VoluntaryPence)}` : ''}
              {hasStudentLoan ? `; Student Loan ${formatPenceAsGbp(tax.saStudentLoanDuePence)}` : ''}.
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
            {tax.class2CreditProtected
              ? 'Profit is £7,105 or above: State Pension NI credit is automatic at £0.'
              : hasClass2Voluntary
                ? `Voluntary Class 2 NI (${formatPenceAsGbp(tax.class2VoluntaryPence)} = £3.65/week × 52) included.`
                : 'Below £7,105 Small Profits Threshold (£0 compulsory NI; voluntary Class 2 optional at £3.65/week).'}
          </p>
        </div>

        <div className="flex items-start gap-2">
          <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
          <p>
            <strong className="text-[#172033]">VAT (£90,000) &amp; Making Tax Digital (£50,000) check:</strong>{' '}
            {isVatRegistered ? (
              <>
                VAT-registered mode (turnover excludes VAT).{' '}
                <Link href="/vat-calculator/" className="font-semibold text-[#005EB8] underline underline-offset-2">
                  Open UK VAT Calculator
                </Link>
                .{' '}
              </>
            ) : tax.exceedsVatThreshold ? (
              <>
                <strong className="text-[#92400E]">Exceeds £90,000 VAT threshold</strong> — check mandatory registration with our{' '}
                <Link href="/vat-calculator/" className="font-semibold text-[#005EB8] underline underline-offset-2">
                  UK VAT Calculator
                </Link>
                .{' '}
              </>
            ) : (
              'Within the £90,000 rolling VAT registration threshold. '
            )}
            {tax.exceedsMtdApril2026Threshold ? (
              <strong className="text-[#92400E]">
                Gross freelance income exceeds £50,000 (Making Tax Digital quarterly updates mandatory from 6 April 2026).
              </strong>
            ) : (
              'MTD quarterly updates apply from 6 April 2026 (>£50k), 6 April 2027 (>£30k), and 6 April 2028 (>£20k).'
            )}
          </p>
        </div>

        <p className="border-t border-[#E2E8F0] pt-2.5 text-[11px] text-[#475569]">
          <strong className="text-[#172033]">Not tax advice — Assumptions:</strong> Illustrative 2026/27 UK planning estimates only; not financial, tax, or legal advice. Assumes standard 1257L / S1257L Personal Allowance and excludes capital allowances, trading loss carry-backs, and Ltd accountancy fees.
        </p>
      </div>
    </div>
  );
}
