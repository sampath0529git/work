'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  Building2,
  Check,
  Copy,
  Info,
  Layers,
  Printer,
  Scale,
} from 'lucide-react';
import { useState } from 'react';
import type { Ir35ComparisonResult } from '@/lib/calculations/ir35Engine';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';

interface Ir35ResultsProps {
  result: Ir35ComparisonResult | null;
}

export function Ir35Results({ result }: Ir35ResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid contract figures (£0 to £10,000,000) to compare your 2026/27 Inside IR35
          umbrella/deemed PAYE take-home pay against Outside IR35 Limited Company income.
        </p>
      </div>
    );
  }

  const { inside, outside } = result;
  const outsideWins = result.outsideAdvantageAnnualPence >= 0;
  const diffAbsAnnual = Math.abs(result.outsideAdvantageAnnualPence);
  const diffAbsMonthly = Math.abs(result.outsideAdvantageMonthlyPence);

  const hasPension =
    inside.pensionSacrificeAnnualPence > 0 || outside.employerPensionAnnualPence > 0;
  const hasStudentLoan = inside.studentLoanPence > 0 || outside.studentLoanPence > 0;
  const insidePaTapered = inside.personalAllowancePence < 12_570_00;
  const outsidePaTapered = outside.personalAllowancePence < 12_570_00;

  async function handleCopySummary() {
    if (!result || typeof navigator === 'undefined') return;
    const lines = [
      `2026/27 UK IR35 Take-Home Pay Comparison (${result.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'})`,
      `Gross contract value: ${formatPenceAsGbp(result.grossContractIncomePence)} (${result.billableDaysPerYear} days)`,
      `Inside IR35 (${result.arrangement === 'umbrella-off-payroll' ? 'Umbrella PAYE' : 'Small client 5%'}):`,
      `  Deemed Gross Salary: ${formatPenceAsGbp(inside.deemedGrossSalaryPence)}`,
      `  Employer NI (15% > £5k): ${formatPenceAsGbp(inside.employerNiPence)}`,
      `  Income Tax + Employee NI: ${formatPenceAsGbp(inside.incomeTaxPence + inside.employeeClass1NiPence)}`,
      `  Net Take-Home: ${formatPenceAsGbp(inside.netTakeHomeAnnualPence)}/yr (${formatPenceAsGbp(inside.netTakeHomeMonthlyPence)}/mo · ${formatPercent(inside.effectiveKeepPercent)} kept)`,
      `Outside IR35 (Limited Company):`,
      `  Director Salary: ${formatPenceAsGbp(outside.directorSalaryPence)} | Dividends: ${formatPenceAsGbp(outside.distributableDividendsPence)}`,
      `  Corporation Tax: ${formatPenceAsGbp(outside.corporationTaxPence)} | Dividend Tax: ${formatPenceAsGbp(outside.dividendTaxPence)}`,
      `  Net Take-Home: ${formatPenceAsGbp(outside.netTakeHomeAnnualPence)}/yr (${formatPenceAsGbp(outside.netTakeHomeMonthlyPence)}/mo · ${formatPercent(outside.effectiveKeepPercent)} kept)`,
      `Difference: Outside IR35 ${outsideWins ? '+' : '-'}${formatPenceAsGbp(diffAbsAnnual)}/yr`,
      `Equivalent Inside IR35 day rate: ${formatPenceAsGbp(result.equivalentInsideDayRatePence)}/day`,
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
      {/* Main KPI & Side-by-Side Comparison Card */}
      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              2026/27 Inside vs Outside IR35 Take-Home Pay
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Gross contract pot:{' '}
              <span className="font-mono font-semibold tabular-nums text-[#172033]">
                {formatPenceAsGbp(result.grossContractIncomePence)}
              </span>{' '}
              · {result.billableDaysPerYear} working days ·{' '}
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

        {/* Dual KPI Headline Cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/85 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/90 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Inside IR35 Net Take-Home
              </p>
              <span className="rounded-md bg-[#E2E8F0]/80 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#172033]">
                {formatPercent(inside.effectiveKeepPercent)} kept
              </span>
            </div>
            <p className="mt-1.5 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {formatPenceAsGbp(inside.netTakeHomeAnnualPence)}
            </p>
            <p className="mt-1.5 text-xs text-[#475569] tabular-nums">
              <strong className="font-mono text-[#172033]">
                {formatPenceAsGbp(inside.netTakeHomeMonthlyPence)}/mo
              </strong>{' '}
              ·{' '}
              <strong className="font-mono text-[#172033]">
                {formatPenceAsGbp(inside.netTakeHomeWeeklyPence)}/wk
              </strong>{' '}
              · {formatPenceAsGbp(inside.netTakeHomeDailyPence)}/day
            </p>
          </div>

          <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-white/90">
                Outside IR35 Net Take-Home
              </p>
              <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-white">
                {formatPercent(outside.effectiveKeepPercent)} kept
              </span>
            </div>
            <p className="mt-1.5 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {formatPenceAsGbp(outside.netTakeHomeAnnualPence)}
            </p>
            <p className="mt-1.5 text-xs text-white/90 tabular-nums">
              <strong className="font-mono text-white">
                {formatPenceAsGbp(outside.netTakeHomeMonthlyPence)}/mo
              </strong>{' '}
              ·{' '}
              <strong className="font-mono text-white">
                {formatPenceAsGbp(outside.netTakeHomeWeeklyPence)}/wk
              </strong>{' '}
              · {formatPenceAsGbp(outside.netTakeHomeDailyPence)}/day
            </p>
          </div>
        </div>

        {/* Take-Home Gap & Equivalent Inside Day-Rate Callout */}
        <div className="grid gap-4 rounded-xl border border-[#005EB8]/25 bg-[#EFF6FF]/75 p-4 sm:grid-cols-2">
          <div className="flex items-start gap-2.5">
            <Scale aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#005EB8]" />
            <div>
              <p className="text-xs font-semibold text-[#172033]">
                {outsideWins ? 'Outside IR35 Net Advantage' : 'Inside IR35 Net Advantage'}
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#005EB8]">
                {outsideWins ? '+' : '+'}
                {formatPenceAsGbp(diffAbsAnnual)}/year
              </p>
              <p className="text-xs text-[#475569] tabular-nums">
                {formatPenceAsGbp(diffAbsMonthly)}/month difference in net take-home cash
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <ArrowUpRight aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#006B4E]" />
            <div>
              <p className="text-xs font-semibold text-[#172033]">
                Equivalent Inside IR35 Rate Needed
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#006B4E]">
                {result.rateMode === 'hourly-rate'
                  ? `${formatPenceAsGbp(result.equivalentInsideHourlyRatePence)}/hr`
                  : `${formatPenceAsGbp(result.equivalentInsideDayRatePence)}/day`}
              </p>
              <p className="text-xs text-[#475569] tabular-nums">
                {result.requiredDayRateUpliftPercent > 0
                  ? `+${formatPercent(result.requiredDayRateUpliftPercent)} uplift (${formatPenceAsGbp(result.equivalentInsideContractPence)}/yr) to match Outside IR35`
                  : 'Matches Outside IR35 net cash at this contract level'}
              </p>
            </div>
          </div>
        </div>

        {/* Side-by-Side Tax & Deduction Breakdown Table */}
        <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="min-w-[180px] py-2.5 pr-4">
                  2026/27 Breakdown (Annual)
                </th>
                <th scope="col" className="whitespace-nowrap py-2.5 px-3 text-right">
                  Inside IR35 ({result.arrangement === 'umbrella-off-payroll' ? 'Umbrella' : '5% Deemed'})
                </th>
                <th scope="col" className="whitespace-nowrap py-2.5 pl-3 text-right">
                  Outside IR35 (Ltd Co.)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums text-[#172033]">
              <tr>
                <td className="py-2.5 pr-4">Gross contract income</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono">
                  {formatPenceAsGbp(inside.grossContractIncomePence)}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono">
                  {formatPenceAsGbp(outside.grossContractIncomePence)}
                </td>
              </tr>

              {(inside.umbrellaMarginAnnualPence > 0 ||
                inside.fivePercentAllowancePence > 0 ||
                outside.businessExpensesAnnualPence > 0) && (
                <tr>
                  <td className="py-2.5 pr-4">
                    {result.arrangement === 'umbrella-off-payroll'
                      ? 'Umbrella margin / Ltd business expenses'
                      : '5% statutory allowance / Ltd expenses'}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono text-[#475569]">
                    −
                    {formatPenceAsGbp(
                      inside.umbrellaMarginAnnualPence + inside.fivePercentAllowancePence,
                    )}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono text-[#475569]">
                    −{formatPenceAsGbp(outside.businessExpensesAnnualPence)}
                  </td>
                </tr>
              )}

              {hasPension && (
                <tr>
                  <td className="py-2.5 pr-4">Pension contribution (into pot)</td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono text-[#006B4E]">
                    −{formatPenceAsGbp(inside.pensionSacrificeAnnualPence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono text-[#006B4E]">
                    −{formatPenceAsGbp(outside.employerPensionAnnualPence)}
                  </td>
                </tr>
              )}

              <tr>
                <td className="py-2.5 pr-4">Employer Class 1 NI (15% &gt; £5,000)</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono">
                  −{formatPenceAsGbp(inside.employerNiPence)}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono">
                  {outside.employerNiPence > 0
                    ? `−${formatPenceAsGbp(outside.employerNiPence)}`
                    : '£0.00'}
                </td>
              </tr>

              {inside.apprenticeshipLevyPence > 0 && (
                <tr>
                  <td className="py-2.5 pr-4">Apprenticeship Levy (0.5% umbrella)</td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono">
                    −{formatPenceAsGbp(inside.apprenticeshipLevyPence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono text-[#475569]">
                    N/A
                  </td>
                </tr>
              )}

              <tr className="bg-[#F8FAFC] font-semibold">
                <td className="py-2.5 pr-4">Deemed gross PAYE / Director salary</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono">
                  {formatPenceAsGbp(inside.deemedGrossSalaryPence)}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono">
                  {formatPenceAsGbp(outside.directorSalaryPence)}
                </td>
              </tr>

              <tr>
                <td className="py-2.5 pr-4">
                  Personal Allowance{' '}
                  {insidePaTapered || outsidePaTapered ? '(tapered >£100k)' : ''}
                </td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono text-[#475569]">
                  {formatPenceAsGbp(inside.personalAllowancePence)}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono text-[#475569]">
                  {formatPenceAsGbp(outside.personalAllowancePence)}
                </td>
              </tr>

              <tr>
                <td className="py-2.5 pr-4">Corporation Tax ({outside.corporationTaxRateLabel})</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono text-[#475569]">
                  N/A
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono">
                  −{formatPenceAsGbp(outside.corporationTaxPence)}
                </td>
              </tr>

              <tr>
                <td className="py-2.5 pr-4">Distributable Ltd Dividends</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono text-[#475569]">
                  N/A
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono">
                  {formatPenceAsGbp(outside.distributableDividendsPence)}
                </td>
              </tr>

              <tr>
                <td className="py-2.5 pr-4">Income Tax on Salary</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono">
                  −{formatPenceAsGbp(inside.incomeTaxPence)}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono">
                  −{formatPenceAsGbp(outside.incomeTaxOnSalaryPence)}
                </td>
              </tr>

              <tr>
                <td className="py-2.5 pr-4">Employee Class 1 NI (8% / 2%)</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono">
                  −{formatPenceAsGbp(inside.employeeClass1NiPence)}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono">
                  {outside.employeeClass1NiPence > 0
                    ? `−${formatPenceAsGbp(outside.employeeClass1NiPence)}`
                    : '£0.00'}
                </td>
              </tr>

              <tr>
                <td className="py-2.5 pr-4">Dividend Tax (10.75% / 35.75% / 39.35% &gt; £500)</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono text-[#475569]">
                  N/A
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono">
                  −{formatPenceAsGbp(outside.dividendTaxPence)}
                </td>
              </tr>

              {hasStudentLoan && (
                <tr>
                  <td className="py-2.5 pr-4">Student Loan repayment</td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono">
                    −{formatPenceAsGbp(inside.studentLoanPence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono">
                    −{formatPenceAsGbp(outside.studentLoanPence)}
                  </td>
                </tr>
              )}

              <tr className="bg-[#F8FAFC] font-bold">
                <td className="py-2.5 pr-4">Total Tax, NI &amp; Fees</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono">
                  {formatPenceAsGbp(inside.totalTaxAndDeductionsPence)}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono">
                  {formatPenceAsGbp(outside.totalTaxAndDeductionsPence)}
                </td>
              </tr>

              <tr className="bg-[#ECFDF5]/65 font-bold text-[#006B4E]">
                <td className="py-3 pr-4">Annual Net Take-Home Cash</td>
                <td className="whitespace-nowrap py-3 px-3 text-right font-mono">
                  {formatPenceAsGbp(inside.netTakeHomeAnnualPence)}
                </td>
                <td className="whitespace-nowrap py-3 pl-3 text-right font-mono">
                  {formatPenceAsGbp(outside.netTakeHomeAnnualPence)}
                </td>
              </tr>

              <tr className="font-semibold text-[#172033]">
                <td className="py-2.5 pr-4">Monthly Net Take-Home Cash</td>
                <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono">
                  {formatPenceAsGbp(inside.netTakeHomeMonthlyPence)}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono">
                  {formatPenceAsGbp(outside.netTakeHomeMonthlyPence)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Period Summary Grid */}
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <div className="flex items-start gap-2.5">
          <Building2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#005EB8]" />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-[#172033]">
              Take-Home Pay by Period (2026/27)
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] font-semibold text-[#475569]">
                    <th scope="col" className="py-2 pr-3">Pay Period</th>
                    <th scope="col" className="py-2 px-3 text-right">Inside IR35 Net</th>
                    <th scope="col" className="py-2 px-3 text-right">Outside IR35 Net</th>
                    <th scope="col" className="py-2 pl-3 text-right">Difference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] tabular-nums text-[#172033]">
                  {[
                    {
                      label: 'Annual',
                      inVal: inside.netTakeHomeAnnualPence,
                      outVal: outside.netTakeHomeAnnualPence,
                    },
                    {
                      label: 'Monthly',
                      inVal: inside.netTakeHomeMonthlyPence,
                      outVal: outside.netTakeHomeMonthlyPence,
                    },
                    {
                      label: 'Weekly (52 wks)',
                      inVal: inside.netTakeHomeWeeklyPence,
                      outVal: outside.netTakeHomeWeeklyPence,
                    },
                    {
                      label: `Per Working Day (${result.billableDaysPerYear} days)`,
                      inVal: inside.netTakeHomeDailyPence,
                      outVal: outside.netTakeHomeDailyPence,
                    },
                  ].map((row) => {
                    const diff = row.outVal - row.inVal;
                    return (
                      <tr key={row.label}>
                        <td className="py-2 pr-3 font-medium">{row.label}</td>
                        <td className="py-2 px-3 text-right font-mono">
                          {formatPenceAsGbp(row.inVal)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-[#006B4E]">
                          {formatPenceAsGbp(row.outVal)}
                        </td>
                        <td className="py-2 pl-3 text-right font-mono text-[#005EB8]">
                          {diff >= 0 ? '+' : '−'}
                          {formatPenceAsGbp(Math.abs(diff))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Methodology & Cross-links */}
      <div className="space-y-3 rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-xs leading-relaxed text-[#475569] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm sm:p-5">
        <div className="flex items-start gap-2">
          <Layers aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#007958]" />
          <p>
            <strong className="text-[#172033]">How Inside vs Outside IR35 is calculated:</strong>{' '}
            Inside IR35 reduces your gross assignment rate by umbrella margin (or 5% small-client
            allowance) and salary-sacrifice pension, deducts 15% Employer NI above £5,000 (plus
            0.5% Apprenticeship Levy if selected) to find your Deemed Gross PAYE Salary, then
            applies {result.region === 'scotland' ? 'Scottish' : 'rUK'} Income Tax and 8%/2%
            Employee Class 1 NI. Outside IR35 deducts Ltd expenses and employer pension, applies
            19%/25% Corporation Tax, and extracts profit via director salary and dividends (10.75% /
            35.75% / 39.35% above £500).
          </p>
        </div>

        <div className="flex items-start gap-2">
          <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
          <p>
            Need to check sole trader self-assessment or permanent PAYE roles? Compare with our{' '}
            <Link
              href="/freelance-tax-calculator/"
              className="font-semibold text-[#005EB8] underline underline-offset-2"
            >
              Freelance Tax Calculator
            </Link>
            ,{' '}
            <Link
              href="/sole-trader-tax-calculator/"
              className="font-semibold text-[#005EB8] underline underline-offset-2"
            >
              Sole Trader Tax Calculator
            </Link>
            , or{' '}
            <Link
              href="/take-home-pay-calculator/"
              className="font-semibold text-[#005EB8] underline underline-offset-2"
            >
              Take-Home Pay Calculator
            </Link>
            .
          </p>
        </div>

        <p className="border-t border-[#E2E8F0] pt-2.5 text-[11px] text-[#475569]">
          <strong className="text-[#172033]">Not tax advice — Assumptions:</strong> Illustrative
          2026/27 UK contractor planning estimates only. Assumes 100% extraction of post-tax Outside
          IR35 Limited Company profits, standard 1257L / S1257L coding, and excludes VAT Flat Rate
          Scheme adjustments or accountancy fees unless entered under business expenses.
        </p>
      </div>
    </div>
  );
}
