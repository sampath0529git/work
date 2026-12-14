'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Printer,
} from 'lucide-react';
import { useState } from 'react';
import type { SelfAssessmentResult } from '@/lib/calculations/selfAssessmentEngine';
import { SELF_EMPLOYED_TAX_YEAR_2026_27 } from '@/lib/calculations/selfEmployedRates2026_27';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';

interface SelfAssessmentResultsProps {
  result: SelfAssessmentResult | null;
}

export function SelfAssessmentResults({ result }: SelfAssessmentResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid non-negative income figures (£0 to £10,000,000) and a valid UK tax code to
          view your 2026/27 Self Assessment calculation.
        </p>
      </div>
    );
  }

  const rules = SELF_EMPLOYED_TAX_YEAR_2026_27;
  const balancingAbs = Math.abs(result.balancingPaymentOrRefundPence);
  const paTapered = result.personalAllowancePence < rules.personalAllowance.standardPence;

  const warnings: string[] = [...result.taxCodeWarnings];
  if (result.selfEmploymentLossPence > 0) {
    warnings.push(
      `Self-employment expenses exceed turnover by ${formatPenceAsGbp(result.selfEmploymentLossPence)}. Trading profit is floored at £0.00 here (loss relief claims are separate).`,
    );
  }
  if (result.rentalLossPence > 0) {
    warnings.push(
      `Property expenses exceed gross rent by ${formatPenceAsGbp(result.rentalLossPence)}. Rental profit is floored at £0.00 here.`,
    );
  }
  if (result.pensionExceedsAnnualAllowance) {
    warnings.push(
      `Gross personal pension (${formatPenceAsGbp(result.pensionGrossPence)}) exceeds the standard £60,000 Annual Allowance.`,
    );
  }

  async function handleCopySummary() {
    if (!result || typeof navigator === 'undefined') return;
    const lines = [
      `2026/27 UK Self Assessment Tax Summary (${result.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'} · Code ${result.taxCodeApplied})`,
      `Total taxable income (after expenses/allowances): ${formatPenceAsGbp(result.totalTaxableSourcesBeforePaPence)}`,
      `Total Income Tax: ${formatPenceAsGbp(result.totalIncomeTaxPence)}`,
      `Class 4 NI: ${formatPenceAsGbp(result.class4NiPence)}${result.class2VoluntaryPence > 0 ? ` · Voluntary Class 2 NI: ${formatPenceAsGbp(result.class2VoluntaryPence)}` : ''}`,
      ...(result.saStudentLoanDuePence > 0
        ? [`Self Assessment Student Loan due: ${formatPenceAsGbp(result.saStudentLoanDuePence)}`]
        : []),
      `PAYE / CIS tax credited: -${formatPenceAsGbp(result.totalAtSourceTaxCreditedPence)}`,
      ...(result.priorPaymentsOnAccountPaidPence > 0
        ? [`Prior Payments on Account paid: -${formatPenceAsGbp(result.priorPaymentsOnAccountPaidPence)}`]
        : []),
      result.isRefundDue
        ? `Estimated HMRC Refund Due: ${formatPenceAsGbp(balancingAbs)}`
        : `Balancing Payment Due (31 Jan 2028): ${formatPenceAsGbp(result.balancingPaymentOrRefundPence)}`,
      ...(result.paymentsOnAccountRequired
        ? [
            `1st Payment on Account (31 Jan 2028): ${formatPenceAsGbp(result.firstPaymentOnAccountPence)}`,
            `2nd Payment on Account (31 Jul 2028): ${formatPenceAsGbp(result.secondPaymentOnAccountPence)}`,
            `Total First January Cash Demand: ${formatPenceAsGbp(result.firstJanuaryCashDemandPence)}`,
          ]
        : []),
      `Net annual take-home across all sources: ${formatPenceAsGbp(result.netAnnualIncomeAfterTaxPence)} (${formatPenceAsGbp(result.netMonthlyIncomeAfterTaxPence)}/mo)`,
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
      {/* Main KPI & Action Bar */}
      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-[#172033]">
              Estimated 2026/27 Self Assessment Tax Bill
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Total taxable sources:{' '}
              <span className="font-mono font-semibold tabular-nums text-[#172033]">
                {formatPenceAsGbp(result.totalTaxableSourcesBeforePaPence)}
              </span>{' '}
              · Effective rate:{' '}
              <span className="font-mono font-semibold tabular-nums text-[#172033]">
                {formatPercent(result.effectiveTaxRate)}
              </span>{' '}
              · Tax code:{' '}
              <span className="font-mono font-semibold text-[#172033]">
                {result.taxCodeApplied}
              </span>
            </p>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center print:hidden">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#005EB8] hover:text-[#005EB8] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              {copiedSummary ? (
                <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#007958]" />
              ) : (
                <Copy aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              <span>{copiedSummary ? 'Copied' : 'Copy summary'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:border-[#005EB8] hover:text-[#005EB8] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              <Printer aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>

        {/* 2 Primary Headline KPI Boxes */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div
            className={`rounded-xl border p-4 ${
              result.isRefundDue
                ? 'border-[#005EB8] bg-[#005EB8] text-white'
                : 'border-[#007958] bg-[#007958] text-white'
            }`}
          >
            <p className="text-xs font-semibold text-white/90">
              {result.isRefundDue
                ? 'Estimated Overpayment Refund Due'
                : 'Balancing Payment Due (31 Jan 2028)'}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {formatPenceAsGbp(balancingAbs)}
            </p>
            <p className="mt-1 text-xs text-white/90">
              {result.paymentsOnAccountRequired
                ? `Plus ${formatPenceAsGbp(result.firstPaymentOnAccountPence)} 1st PoA = ${formatPenceAsGbp(result.firstJanuaryCashDemandPence)} due 31 Jan`
                : result.isRefundDue
                  ? 'Credits & prior PoAs exceed total tax liability'
                  : 'No Payments on Account required on this bill'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4">
            <p className="text-xs font-semibold text-[#475569]">
              Net Annual Income (After All Tax, NI &amp; Loans)
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#172033] sm:text-3xl">
              {formatPenceAsGbp(result.netAnnualIncomeAfterTaxPence)}
            </p>
            <p className="mt-1 font-mono text-xs tabular-nums text-[#475569]">
              {formatPenceAsGbp(result.netMonthlyIncomeAfterTaxPence)}/month ·{' '}
              {formatPenceAsGbp(result.netWeeklyIncomeAfterTaxPence)}/week
            </p>
          </div>
        </div>

        {/* Warnings */}
        {warnings.length > 0 && (
          <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
            {warnings.map((w) => (
              <div key={w} className="flex items-start gap-2">
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <p>{w}</p>
              </div>
            ))}
          </div>
        )}

        {/* Income Aggregation by Source */}
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
          <table className="w-full min-w-[460px] text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Income Aggregation by Source (2026/27)
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  Income Category
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Gross Entered
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Expenses / Allowance
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Taxable Profit / Income
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              <tr>
                <td className="px-4 py-2.5 font-medium">PAYE Salary &amp; Benefits (P11D)</td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.employmentAndBenefitsPence)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#475569]">
                  £0.00
                </td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                  {formatPenceAsGbp(result.employmentAndBenefitsPence)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">
                  Self-Employment{' '}
                  {result.tradingAllowanceApplied ? '(£1,000 Trading Allowance)' : '(Actual costs)'}
                </td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.selfEmploymentTurnoverPence)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#006B4E]">
                  -{formatPenceAsGbp(result.selfEmploymentDeductionAppliedPence)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                  {formatPenceAsGbp(result.taxableTradingProfitPence)}
                </td>
              </tr>
              {(result.rentalGrossIncomePence > 0 || result.rentalExpensesEnteredPence > 0) && (
                <tr>
                  <td className="px-4 py-2.5 font-medium">
                    Property / Rental{' '}
                    {result.propertyAllowanceApplied
                      ? '(£1,000 Property Allowance)'
                      : '(Actual costs)'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.rentalGrossIncomePence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#006B4E]">
                    -{formatPenceAsGbp(result.rentalDeductionAppliedPence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                    {formatPenceAsGbp(result.taxablePropertyProfitPence)}
                  </td>
                </tr>
              )}
              {(result.pensionIncomePence > 0 || result.otherTaxableIncomePence > 0) && (
                <tr>
                  <td className="px-4 py-2.5 font-medium">Taxable Pension &amp; Other Income</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.pensionIncomePence + result.otherTaxableIncomePence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#475569]">
                    £0.00
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                    {formatPenceAsGbp(result.pensionIncomePence + result.otherTaxableIncomePence)}
                  </td>
                </tr>
              )}
              {result.savingsInterestPence > 0 && (
                <tr>
                  <td className="px-4 py-2.5 font-medium">
                    Savings Interest (PSA: {formatPenceAsGbp(result.personalSavingsAllowancePence)})
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.savingsInterestPence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#475569]">
                    £0.00
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                    {formatPenceAsGbp(result.savingsInterestPence)}
                  </td>
                </tr>
              )}
              {result.dividendIncomePence > 0 && (
                <tr>
                  <td className="px-4 py-2.5 font-medium">
                    Dividends (£500 tax-free allowance)
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.dividendIncomePence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#475569]">
                    £0.00
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                    {formatPenceAsGbp(result.dividendIncomePence)}
                  </td>
                </tr>
              )}
              <tr className="bg-[#FAFBFD] font-semibold">
                <td className="px-4 py-2.5">Total Taxable Income (Before Personal Allowance)</td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.totalGrossReceiptsBeforeExpensesPence)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#006B4E]">
                  -{formatPenceAsGbp(result.selfEmploymentDeductionAppliedPence + result.rentalDeductionAppliedPence)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.totalTaxableSourcesBeforePaPence)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Full Self Assessment Tax & Credits Reconciliation */}
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4">
          <h3 className="text-sm font-bold text-[#172033]">
            Self Assessment Tax, NI &amp; Balancing Payment Calculation
          </h3>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[#475569]">
                Personal Allowance applied
                {paTapered ? ' (tapered above £100k Adjusted Net Income)' : ''}
              </dt>
              <dd className="font-mono font-medium tabular-nums text-[#172033]">
                {formatPenceAsGbp(result.personalAllowancePence)}
              </dd>
            </div>
            {result.totalGrossReliefsPence > 0 && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#475569]">
                  Gross Pension &amp; Gift Aid relief (extends basic band &amp; reduces ANI)
                </dt>
                <dd className="font-mono font-medium tabular-nums text-[#006B4E]">
                  {formatPenceAsGbp(result.totalGrossReliefsPence)}
                </dd>
              </div>
            )}
            {result.nonSavingsTaxBands.map((band) => (
              <div key={band.bandName} className="flex items-center justify-between gap-4 pl-3 text-xs">
                <dt className="text-[#475569]">
                  {band.bandName} ({Math.round(band.rate * 100)}% on{' '}
                  {formatPenceAsGbp(band.taxableIncomePence)})
                </dt>
                <dd className="font-mono tabular-nums text-[#172033]">
                  {formatPenceAsGbp(band.taxPence)}
                </dd>
              </div>
            ))}
            <div className="flex items-center justify-between gap-4 border-t border-[#E2E8F0] pt-2">
              <dt className="text-[#475569]">Total Non-Savings Income Tax</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#172033]">
                {formatPenceAsGbp(result.nonSavingsIncomeTaxPence)}
              </dd>
            </div>
            {result.savingsTaxPence > 0 && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#475569]">Savings Interest Tax (after Starting Rate &amp; PSA)</dt>
                <dd className="font-mono font-medium tabular-nums text-[#172033]">
                  {formatPenceAsGbp(result.savingsTaxPence)}
                </dd>
              </div>
            )}
            {result.dividendTaxPence > 0 && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#475569]">Dividend Tax (10.75% / 35.75% / 39.35% above £500)</dt>
                <dd className="font-mono font-medium tabular-nums text-[#172033]">
                  {formatPenceAsGbp(result.dividendTaxPence)}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[#475569]">Class 4 NI on self-employed profit (6% / 2%)</dt>
              <dd className="font-mono font-medium tabular-nums text-[#172033]">
                {formatPenceAsGbp(result.class4NiPence)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[#475569]">Class 2 NI status</dt>
              <dd className="font-mono font-medium tabular-nums text-[#172033]">
                {result.class2CreditProtected
                  ? 'Protected credit (£0)'
                  : result.class2VoluntaryPence > 0
                    ? `${formatPenceAsGbp(result.class2VoluntaryPence)} (voluntary)`
                    : '£0.00'}
              </dd>
            </div>
            {result.saStudentLoanDuePence > 0 && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#475569]">Additional Student Loan due via Self Assessment</dt>
                <dd className="font-mono font-medium tabular-nums text-[#172033]">
                  {formatPenceAsGbp(result.saStudentLoanDuePence)}
                </dd>
              </div>
            )}
            {result.payeClass1NiPence > 0 && (
              <div className="flex items-center justify-between gap-4 text-xs text-[#475569]">
                <dt>PAYE Class 1 Employee NI (already deducted by employer, not on SA bill)</dt>
                <dd className="font-mono tabular-nums">{formatPenceAsGbp(result.payeClass1NiPence)}</dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-4 border-t border-[#E2E8F0] pt-2">
              <dt className="font-medium text-[#172033]">
                Total Self Assessment Liability Before Credits
              </dt>
              <dd className="font-mono font-semibold tabular-nums text-[#172033]">
                {formatPenceAsGbp(result.totalTaxAndNiLiabilityBeforeCreditsPence)}
              </dd>
            </div>
            {result.payeTaxCreditedPence > 0 && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#475569]">
                  Less PAYE Income Tax already paid{' '}
                  {result.payeTaxAutoEstimated ? '(estimated from salary/tax code)' : '(entered)'}
                </dt>
                <dd className="font-mono font-medium tabular-nums text-[#006B4E]">
                  -{formatPenceAsGbp(result.payeTaxCreditedPence)}
                </dd>
              </div>
            )}
            {result.cisDeductionsPence > 0 && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#475569]">Less CIS tax deductions suffered at source</dt>
                <dd className="font-mono font-medium tabular-nums text-[#006B4E]">
                  -{formatPenceAsGbp(result.cisDeductionsPence)}
                </dd>
              </div>
            )}
            {result.priorPaymentsOnAccountPaidPence > 0 && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#475569]">Less Prior Payments on Account paid toward 2026/27</dt>
                <dd className="font-mono font-medium tabular-nums text-[#006B4E]">
                  -{formatPenceAsGbp(result.priorPaymentsOnAccountPaidPence)}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-4 border-t border-[#E2E8F0] pt-2.5 text-base font-bold text-[#172033]">
              <dt>
                {result.isRefundDue
                  ? 'Net Overpayment Refund Due'
                  : 'Balancing Payment Due (31 Jan 2028)'}
              </dt>
              <dd className="font-mono tabular-nums text-[#006B4E]">
                {formatPenceAsGbp(balancingAbs)}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Payments on Account & Key Deadlines Card */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
          <div className="flex items-center gap-2">
            <Calendar aria-hidden="true" className="h-4 w-4 text-[#006B4E]" />
            <h3 className="text-sm font-bold text-[#172033]">
              Payments on Account &amp; Deadlines (2026/27)
            </h3>
          </div>
          {result.paymentsOnAccountRequired ? (
            <dl className="mt-3 space-y-2 text-xs text-[#475569]">
              <div className="flex justify-between gap-3">
                <dt>1st Payment on Account (31 Jan 2028 · 50%)</dt>
                <dd className="font-mono font-semibold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(result.firstPaymentOnAccountPence)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>2nd Payment on Account (31 Jul 2028 · 50%)</dt>
                <dd className="font-mono font-semibold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(result.secondPaymentOnAccountPence)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-[#E2E8F0] pt-2 font-semibold text-[#172033]">
                <dt>Total First January Cash Demand (Balancing + 1st PoA)</dt>
                <dd className="font-mono tabular-nums text-[#006B4E]">
                  {formatPenceAsGbp(result.firstJanuaryCashDemandPence)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-xs leading-relaxed text-[#475569]">
              Payments on Account are not triggered because your Income Tax plus Class 4 NI due
              via Self Assessment is £1,000 or less (or 80%+ is collected at source via PAYE/CIS).
              File and pay your return by <strong className="text-[#172033]">31 January 2028</strong>.
            </p>
          )}
          <p className="mt-3 text-[11px] text-[#475569]">
            Register if newly required by{' '}
            <strong className="text-[#172033]">{rules.selfAssessment.registerByDateFor2026_27}</strong>.
          </p>
        </div>

        {/* Compliance Checks: MTD & VAT */}
        <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
          <div className="flex items-center gap-2">
            <Info aria-hidden="true" className="h-4 w-4 text-[#005EB8]" />
            <h3 className="text-sm font-bold text-[#172033]">
              Making Tax Digital (MTD) &amp; VAT Checks
            </h3>
          </div>
          <div className="mt-3 space-y-2.5 text-xs text-[#475569]">
            <div className="flex items-start gap-2">
              <CheckCircle2
                aria-hidden="true"
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  result.exceedsMtdApril2026Threshold ? 'text-amber-600' : 'text-[#007958]'
                }`}
              />
              <p>
                <strong className="text-[#172033]">MTD for Income Tax:</strong> Combined
                self-employment + property gross receipts total{' '}
                <span className="font-mono font-semibold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(result.qualifyingMtdGrossIncomePence)}
                </span>
                .{' '}
                {result.exceedsMtdApril2026Threshold
                  ? 'Exceeds £50,000 — quarterly digital updates via MTD software apply from 6 April 2026.'
                  : 'Below £50,000 (April 2026 threshold); £30,000 threshold follows in April 2027.'}
              </p>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2
                aria-hidden="true"
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  result.exceedsVatThreshold ? 'text-amber-600' : 'text-[#007958]'
                }`}
              />
              <p>
                <strong className="text-[#172033]">VAT Threshold (£90,000):</strong>{' '}
                {result.exceedsVatThreshold ? (
                  <>
                    Self-employment turnover exceeds £90,000 — check{' '}
                    <Link href="/vat-calculator/" className="font-semibold text-[#005EB8] underline">
                      UK VAT Calculator
                    </Link>
                    .
                  </>
                ) : (
                  'Below the £90,000 rolling 12-month mandatory UK VAT registration threshold.'
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Prominent Not Tax Advice Disclaimer */}
      <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 text-xs leading-relaxed text-[#475569]">
        <strong className="text-[#172033]">Not Tax Advice:</strong> This Self Assessment estimate
        uses verified 2026/27 HMRC and Scottish Government bands for planning only. Actual bills
        depend on your full return, reliefs, and statutory HMRC rounding rules.
      </div>
    </div>
  );
}
