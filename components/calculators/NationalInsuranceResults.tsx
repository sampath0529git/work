'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Info,
  PiggyBank,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import {
  NI_CATEGORY_METADATA,
  type NationalInsuranceSummaryResult,
  type NiPayPeriod,
} from '@/lib/calculations/nationalInsurance';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';

interface NationalInsuranceResultsProps {
  result: NationalInsuranceSummaryResult | null;
  showEmployerComparison: boolean;
  applyEmploymentAllowance: boolean;
  includeVoluntaryClass2: boolean;
}

function periodLabel(period: NiPayPeriod): string {
  if (period === 'monthly') return 'Monthly';
  if (period === 'fortnightly') return '2-Weekly';
  if (period === 'weekly') return 'Weekly';
  return 'Annual';
}

export function NationalInsuranceResults({
  result,
  showEmployerComparison,
  applyEmploymentAllowance,
  includeVoluntaryClass2,
}: NationalInsuranceResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid non-negative figures (£0 to £999,999) to calculate your 2026/27 UK National
          Insurance contributions.
        </p>
      </div>
    );
  }

  const emp = result.employeePostSacrifice;
  const employer = result.employerPostSacrifice;
  const se = result.selfEmployed;
  const class3 = result.voluntaryClass3;
  const catMeta = NI_CATEGORY_METADATA[emp.category];
  const pLabel = periodLabel(result.period);
  const hasSacrifice = result.clampedSacrificePeriodPence > 0;

  async function handleCopySummary() {
    if (!result || typeof navigator === 'undefined') return;
    let lines: string[];
    if (result.mode === 'employee') {
      lines = [
        `2026/27 Employee Class 1 NI Summary (${catMeta.label}, ${pLabel})`,
        `Gross pay (${pLabel}): ${formatPenceAsGbp(result.grossInputPence)}`,
        ...(hasSacrifice
          ? [
              `Salary sacrifice (${pLabel}): -${formatPenceAsGbp(result.clampedSacrificePeriodPence)}`,
              `NI-able pay (${pLabel}): ${formatPenceAsGbp(result.postSacrificePeriodPayPence)}`,
            ]
          : []),
        `Employee NI due (${pLabel}): ${formatPenceAsGbp(emp.periodNiPence)}`,
        `Annual equivalent Employee NI: ${formatPenceAsGbp(emp.annualEquivalentNiPence)}`,
        `Effective NI rate: ${formatPercent(emp.effectiveRate)}`,
        ...(showEmployerComparison
          ? [
              `Employer Class 1 NI (annual): ${formatPenceAsGbp(employer.annualEmployerNiDuePence)}`,
            ]
          : []),
      ];
    } else if (result.mode === 'employer') {
      lines = [
        `2026/27 Employer Class 1 NI Summary (${catMeta.label}, ${pLabel})`,
        `Employee gross pay (${pLabel}): ${formatPenceAsGbp(result.grossInputPence)}`,
        `Annual Employer NI before allowance: ${formatPenceAsGbp(employer.annualEmployerNiBeforeAllowancePence)}`,
        `Employment Allowance offset: -${formatPenceAsGbp(employer.employmentAllowanceUsedPence)}`,
        `Net annual Employer NI due: ${formatPenceAsGbp(employer.annualEmployerNiDuePence)}`,
      ];
    } else if (result.mode === 'self-employed') {
      lines = [
        `2026/27 Self-Employed National Insurance Summary`,
        `Taxable annual profit: ${formatPenceAsGbp(se.annualProfitPence)}`,
        `Class 4 NI (6% / 2%): ${formatPenceAsGbp(se.class4NiPence)}`,
        `Class 2 status: ${se.class2CreditProtected ? 'Automatic £0 NI credit' : se.class2VoluntaryAnnualPence > 0 ? `${formatPenceAsGbp(se.class2VoluntaryAnnualPence)} voluntary` : 'Below £7,105 SPT (£0)'}`,
        `Total Self-Employed NI: ${formatPenceAsGbp(se.totalSelfEmployedNiPence)}`,
      ];
    } else {
      lines = [
        `2026/27 Voluntary Class 3 National Insurance Summary`,
        `Qualifying weeks: ${class3.weeks} weeks @ £18.40/week`,
        `Total voluntary Class 3 cost: ${formatPenceAsGbp(class3.totalAnnualPence)}`,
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

  const warnings: string[] = [];
  if ((result.mode === 'employee' || result.mode === 'employer') && result.belowNlwSacrificeFloor) {
    warnings.push(
      `Salary sacrifice reduces annualised pay to ${formatPenceAsGbp(result.annualisedPostSacrificePayPence)} — check that contractual hourly pay does not fall below the April 2026 National Living Wage (£12.71/hr for age 21+, or ${formatPenceAsGbp(result.nlwFullTimeAnnualFloorPence)}/yr on 37.5 hrs/wk).`,
    );
  }
  if (result.mode === 'employee' && emp.periodEarningsPence > 0 && !emp.lelQualified) {
    warnings.push(
      `NI-able earnings (${formatPenceAsGbp(emp.periodEarningsPence)}) are below the Lower Earnings Limit (${formatPenceAsGbp(emp.lowerEarningsLimitPence)} per ${result.period.toLowerCase()}). You pay £0 NI, and this job alone will not accrue a qualifying State Pension year unless you have other credits.`,
    );
  }
  if (
    result.mode === 'self-employed' &&
    se.annualProfitPence > 0 &&
    !se.class2CreditProtected &&
    !includeVoluntaryClass2
  ) {
    warnings.push(
      'Taxable profits are below the £7,105 Small Profits Threshold, so you do not automatically build a State Pension qualifying year. Tick voluntary Class 2 NI (£3.65/week = £189.80/yr) if you need this year on your NI record.',
    );
  }

  return (
    <div aria-live="polite" className="space-y-6">
      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              {result.mode === 'employee' && `2026/27 Employee Class 1 NI (Category ${emp.category})`}
              {result.mode === 'employer' && `2026/27 Employer Class 1 NI (Category ${employer.category})`}
              {result.mode === 'self-employed' && '2026/27 Self-Employed NI (Class 4 & Class 2)'}
              {result.mode === 'voluntary' && '2026/27 Voluntary Class 3 National Insurance'}
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              {result.mode === 'employee' &&
                `${catMeta.employeeSummary} · ${pLabel} basis`}
              {result.mode === 'employer' &&
                `${catMeta.employerSummary} · ${pLabel} basis`}
              {result.mode === 'self-employed' &&
                `Annual taxable profit: ${formatPenceAsGbp(se.annualProfitPence)} · Effective NI rate: ${formatPercent(se.effectiveRate)}`}
              {result.mode === 'voluntary' &&
                `${class3.weeks} qualifying weeks at verified 2026/27 rate of ${formatPenceAsGbp(class3.weeklyRatePence)}/week`}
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

        {/* Headline KPI Cards */}
        {result.mode === 'employee' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
              <p className="text-xs font-medium text-white/90">
                Employee NI Due ({pLabel})
              </p>
              <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                {formatPenceAsGbp(emp.periodNiPence)}
              </p>
              <p className="mt-1 text-xs text-white/90">
                {formatPenceAsGbp(emp.monthlyEquivalentNiPence)}/mo ·{' '}
                {formatPenceAsGbp(emp.weeklyEquivalentNiPence)}/wk ·{' '}
                {formatPenceAsGbp(emp.annualEquivalentNiPence)}/yr
              </p>
            </div>

            <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
              <p className="text-xs font-medium text-[#475569]">
                Pay Remaining After Employee NI
              </p>
              <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                {formatPenceAsGbp(emp.remainingPayAfterNiPence)}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Effective NI rate: {formatPercent(emp.effectiveRate)} (before Income Tax)
              </p>
            </div>
          </div>
        )}

        {result.mode === 'employer' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
              <p className="text-xs font-medium text-white/90">
                Annual Employer Class 1 NI Due
              </p>
              <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                {formatPenceAsGbp(employer.annualEmployerNiDuePence)}
              </p>
              <p className="mt-1 text-xs text-white/90">
                {formatPenceAsGbp(employer.monthlyEmployerNiDuePence)}/mo ·{' '}
                {formatPenceAsGbp(employer.weeklyEmployerNiDuePence)}/wk
              </p>
            </div>

            <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
              <p className="text-xs font-medium text-[#475569]">
                {applyEmploymentAllowance
                  ? 'Before £10,500 Employment Allowance'
                  : 'Chargeable Pay Above Threshold'}
              </p>
              <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                {applyEmploymentAllowance
                  ? formatPenceAsGbp(employer.annualEmployerNiBeforeAllowancePence)
                  : formatPenceAsGbp(employer.chargeableEarningsPence)}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                {applyEmploymentAllowance
                  ? `Allowance applied: -${formatPenceAsGbp(employer.employmentAllowanceUsedPence)}`
                  : `Effective threshold (${pLabel}): ${formatPenceAsGbp(employer.effectiveThresholdPence)}`}
              </p>
            </div>
          </div>
        )}

        {result.mode === 'self-employed' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
              <p className="text-xs font-medium text-white/90">Total Self-Employed NI Due</p>
              <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                {formatPenceAsGbp(se.totalSelfEmployedNiPence)}
              </p>
              <p className="mt-1 text-xs text-white/90">
                {formatPenceAsGbp(se.monthlyEquivalentNiPence)}/mo ·{' '}
                {formatPenceAsGbp(se.weeklyEquivalentNiPence)}/wk set-aside
              </p>
            </div>

            <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
              <p className="text-xs font-medium text-[#475569]">Class 2 State Pension Record</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#006B4E]">
                {se.class2CreditProtected
                  ? 'Automatic Credit (£0)'
                  : se.class2VoluntaryAnnualPence > 0
                    ? `${formatPenceAsGbp(se.class2VoluntaryAnnualPence)} Voluntary`
                    : 'Not Credited (£0)'}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                {se.class2CreditProtected
                  ? 'Profits ≥ £7,105 protect your State Pension year at £0 cost'
                  : 'Small Profits Threshold is £7,105/yr (voluntary £3.65/wk below)'}
              </p>
            </div>
          </div>
        )}

        {result.mode === 'voluntary' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
              <p className="text-xs font-medium text-white/90">
                Voluntary Class 3 Total ({class3.weeks} {class3.weeks === 1 ? 'week' : 'weeks'})
              </p>
              <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                {formatPenceAsGbp(class3.totalAnnualPence)}
              </p>
              <p className="mt-1 text-xs text-white/90">
                Monthly equivalent: {formatPenceAsGbp(class3.monthlyEquivalentPence)}/mo
              </p>
            </div>

            <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
              <p className="text-xs font-medium text-[#475569]">2026/27 Verified Weekly Rate</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                {formatPenceAsGbp(class3.weeklyRatePence)}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Full 52-week gap fill costs £956.80 (check State Pension forecast before paying)
              </p>
            </div>
          </div>
        )}

        {/* Warnings */}
        {warnings.length > 0 && (
          <div
            role="status"
            className="space-y-2 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
          >
            {warnings.map((w) => (
              <div key={w} className="flex items-start gap-2">
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* Category Letter Savings Callout */}
        {(result.mode === 'employee' || result.mode === 'employer') &&
          emp.categorySavingsAnnualPence > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#007958]/25 bg-[#ECFDF5]/70 p-4 text-xs text-[#172033]">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#007958]" />
              <div>
                <p className="font-semibold text-[#006B4E]">
                  Category {emp.category} saves {formatPenceAsGbp(emp.categorySavingsAnnualPence)}/yr
                  for the employee vs standard Category A
                </p>
                <p className="mt-0.5 text-[#475569]">{catMeta.description}</p>
              </div>
            </div>
          )}

        {/* Salary Sacrifice NI Savings Card */}
        {(result.mode === 'employee' || result.mode === 'employer') && hasSacrifice && (
          <div className="rounded-xl border border-[#005EB8]/25 bg-[#EFF6FF]/65 p-4">
            <div className="flex items-start gap-2.5">
              <PiggyBank aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
              <div className="w-full">
                <p className="text-xs font-bold text-[#172033]">
                  Salary Sacrifice NI Savings ({formatPenceAsGbp(result.clampedSacrificePeriodPence)}/{result.period.toLowerCase()} sacrificed)
                </p>
                <dl className="mt-2 grid gap-2 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-[#475569]">Employee NI saved</dt>
                    <dd className="font-mono font-bold tabular-nums text-[#006B4E]">
                      {formatPenceAsGbp(result.employeeNiSavedAnnualPence)}/yr
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#475569]">Employer NI saved (15%)</dt>
                    <dd className="font-mono font-bold tabular-nums text-[#005EB8]">
                      {formatPenceAsGbp(result.employerNiSavedAnnualPence)}/yr
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#475569]">Combined NI saved</dt>
                    <dd className="font-mono font-bold tabular-nums text-[#172033]">
                      {formatPenceAsGbp(result.combinedNiSavedAnnualPence)}/yr
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        )}

        {/* Detailed Breakdown Table */}
        <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
          {result.mode === 'employee' && (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="min-w-[160px] py-2.5 pr-4">
                    Class 1 Employee NI Breakdown
                  </th>
                  <th scope="col" className="whitespace-nowrap py-2.5 px-3 text-right">
                    {pLabel}
                  </th>
                  <th scope="col" className="whitespace-nowrap py-2.5 pl-3 text-right">
                    Annualised
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                <tr>
                  <td className="py-2.5 pr-4">Gross earnings</td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.grossInputPence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.grossInputPence * result.periodMultiplier)}
                  </td>
                </tr>
                {hasSacrifice && (
                  <tr>
                    <td className="py-2.5 pr-4">Less salary sacrifice</td>
                    <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums text-[#006B4E]">
                      -{formatPenceAsGbp(result.clampedSacrificePeriodPence)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums text-[#006B4E]">
                      -{formatPenceAsGbp(result.clampedSacrificePeriodPence * result.periodMultiplier)}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="py-2.5 pr-4">
                    NI-free Primary Threshold ({pLabel})
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(emp.primaryThresholdPence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(emp.primaryThresholdPence * result.periodMultiplier)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">
                    Main band earnings ({formatPercent(emp.mainBandRate)} rate)
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(emp.mainBandPence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(emp.mainBandNiPence * result.periodMultiplier)} NI
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">
                    Upper band earnings above UEL ({formatPercent(emp.upperBandRate)} rate)
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(emp.upperBandPence)}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(emp.upperBandNiPence * result.periodMultiplier)} NI
                  </td>
                </tr>
                <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                  <td className="py-3 pr-4">Total Class 1 Employee NI</td>
                  <td className="whitespace-nowrap py-3 px-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(emp.periodNiPence)}
                  </td>
                  <td className="whitespace-nowrap py-3 pl-3 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(emp.annualEquivalentNiPence)}
                  </td>
                </tr>
              </tbody>
            </table>
          )}

          {result.mode === 'employer' && (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="min-w-[160px] py-2.5 pr-4">
                    Class 1 Employer NI Breakdown
                  </th>
                  <th scope="col" className="whitespace-nowrap py-2.5 pl-4 text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                <tr>
                  <td className="py-2.5 pr-4">NI-able gross pay ({pLabel})</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(employer.periodEarningsPence)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">
                    Effective threshold (Cat {employer.category}, {pLabel})
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(employer.effectiveThresholdPence)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">Chargeable earnings above threshold ({pLabel})</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(employer.chargeableEarningsPence)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">Employer NI per {result.period.toLowerCase()} (15%)</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(employer.periodEmployerNiBeforeAllowancePence)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">Annual Employer NI before allowance</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(employer.annualEmployerNiBeforeAllowancePence)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">Employment Allowance offset (up to £10,500/yr)</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums text-[#006B4E]">
                    -{formatPenceAsGbp(employer.employmentAllowanceUsedPence)}
                  </td>
                </tr>
                <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                  <td className="py-3 pr-4">Net annual Employer NI payable</td>
                  <td className="whitespace-nowrap py-3 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(employer.annualEmployerNiDuePence)}
                  </td>
                </tr>
              </tbody>
            </table>
          )}

          {result.mode === 'self-employed' && (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="min-w-[160px] py-2.5 pr-4">
                    Self-Employed NI Breakdown
                  </th>
                  <th scope="col" className="whitespace-nowrap py-2.5 pl-4 text-right">
                    Annual Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                {result.selfEmployedDeductionAppliedPence > 0 && (
                  <tr>
                    <td className="py-2.5 pr-4">
                      {result.selfEmployedTradingAllowanceUsed
                        ? 'Less £1,000 Trading Allowance'
                        : 'Less allowable expenses'}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums text-[#006B4E]">
                      -{formatPenceAsGbp(result.selfEmployedDeductionAppliedPence)}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="py-2.5 pr-4">Taxable annual self-employed profit</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(se.annualProfitPence)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">Class 4 main band (£12,570–£50,270 @ 6%)</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(se.class4MainNiPence)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">Class 4 upper band (above £50,270 @ 2%)</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(se.class4UpperNiPence)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">Class 2 NI (voluntary £3.65/wk if under £7,105)</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(se.class2VoluntaryAnnualPence)}
                  </td>
                </tr>
                <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                  <td className="py-3 pr-4">Total Self-Employed NI</td>
                  <td className="whitespace-nowrap py-3 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(se.totalSelfEmployedNiPence)}
                  </td>
                </tr>
              </tbody>
            </table>
          )}

          {result.mode === 'voluntary' && (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="min-w-[160px] py-2.5 pr-4">
                    Voluntary Class 3 NI Breakdown
                  </th>
                  <th scope="col" className="whitespace-nowrap py-2.5 pl-4 text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                <tr>
                  <td className="py-2.5 pr-4">Qualifying weeks selected</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                    {class3.weeks} weeks
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">Verified 2026/27 weekly rate</td>
                  <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(class3.weeklyRatePence)}/week
                  </td>
                </tr>
                <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                  <td className="py-3 pr-4">Total Class 3 Voluntary Contribution</td>
                  <td className="whitespace-nowrap py-3 pl-4 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(class3.totalAnnualPence)}
                  </td>
                </tr>
              </tbody>
            </table>
          )}
        </div>

        {/* Optional Side-by-Side Employer NI Comparison in Employee Mode */}
        {result.mode === 'employee' && showEmployerComparison && (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4">
            <div className="flex items-start gap-2.5">
              <Building2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" />
              <div className="w-full">
                <p className="text-xs font-bold text-[#172033]">
                  Employer Class 1 NI on Same Pay (Category {employer.category} · 15% over{' '}
                  {employer.category === 'H' ||
                  employer.category === 'M' ||
                  employer.category === 'V' ||
                  employer.category === 'Z'
                    ? '£50,270 UST'
                    : '£5,000 ST'}
                  )
                </p>
                <dl className="mt-2 grid gap-2 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-[#475569]">Per {result.period.toLowerCase()} (before EA)</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#172033]">
                      {formatPenceAsGbp(employer.periodEmployerNiBeforeAllowancePence)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#475569]">Annualised (before EA)</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#172033]">
                      {formatPenceAsGbp(employer.annualEmployerNiBeforeAllowancePence)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#475569]">Total employment cost excl. pension</dt>
                    <dd className="font-mono font-bold tabular-nums text-[#006B4E]">
                      {formatPenceAsGbp(
                        result.annualisedPostSacrificePayPence +
                          employer.annualEmployerNiBeforeAllowancePence,
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        )}

        {/* Contextual Next-Step Calculator Link + Estimate Notice */}
        <div className="space-y-2 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 font-medium text-[#172033]">
              <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-[#007958]" />
              <span>Estimate only — not tax, payroll, or financial advice.</span>
            </p>
            {result.mode === 'employee' && (
              <Link
                href="/take-home-pay-calculator/"
                className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-[#005EB8] hover:underline underline-offset-4"
              >
                <span>Add Income Tax in Take-Home Pay Calculator</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            )}
            {result.mode === 'employer' && (
              <Link
                href="/employment-cost-calculator/"
                className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-[#005EB8] hover:underline underline-offset-4"
              >
                <span>Add Pension in Employment Cost Calculator</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            )}
            {(result.mode === 'self-employed' || result.mode === 'voluntary') && (
              <Link
                href="/self-employed-tax-calculator/"
                className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-[#005EB8] hover:underline underline-offset-4"
              >
                <span>Estimate Income Tax in Self-Employed Calculator</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
          <p className="flex items-start gap-2">
            <Info aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#006B4E]" />
            <span>
              Calculated for the 2026/27 UK tax year (6 April 2026 – 5 April 2027) in integer pence
              using Decimal.js half-up rounding.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
