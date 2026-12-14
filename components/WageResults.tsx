'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Printer,
  RotateCcw,
  Share2,
} from 'lucide-react';
import type {
  HourlyToEarningsResult,
  SalaryToHourlyResult,
  WageTaxNetBreakdown,
} from '@/lib/wage/calc';
import { AGE_BAND_OPTIONS } from '@/lib/wage/config';
import {
  formatCurrency,
  formatCurrencyWhole,
  formatHourlyRate,
  formatHours,
} from '@/lib/wage/format';

export type WageCalculatorMode = 'hourly-to-earnings' | 'salary-to-hourly';

interface WageResultsProps {
  mode: WageCalculatorMode;
  hourlyResult: HourlyToEarningsResult;
  salaryResult: SalaryToHourlyResult;
  netBreakdown: WageTaxNetBreakdown;
  validationErrors?: string[];
  onReset: () => void;
}

export function WageResults({
  mode,
  hourlyResult,
  salaryResult,
  netBreakdown,
  validationErrors = [],
  onReset,
}: WageResultsProps) {
  const [copied, setCopied] = useState(false);
  const [sharedStatus, setSharedStatus] = useState<'idle' | 'shared' | 'copied'>('idle');
  const [showMethodDetails, setShowMethodDetails] = useState(true);

  const activeCheck =
    mode === 'hourly-to-earnings'
      ? hourlyResult.minimumWage
      : salaryResult.minimumWage;

  const annualGross =
    mode === 'hourly-to-earnings'
      ? hourlyResult.totalAnnual
      : salaryResult.annualSalary;

  const roundedAnnualForTax = Math.max(0, Math.round(annualGross));
  const ageBandOption =
    AGE_BAND_OPTIONS.find((opt) => opt.id === activeCheck.ageBand) ?? AGE_BAND_OPTIONS[0];

  const hasOvertime =
    mode === 'hourly-to-earnings' && hourlyResult.overtimeHoursPerWeek > 0;
  const hasBonus =
    mode === 'hourly-to-earnings'
      ? hourlyResult.bonusAnnual > 0
      : salaryResult.bonusAnnual > 0;
  const hasHolidayAccrual =
    mode === 'hourly-to-earnings' && hourlyResult.holidayPayMode === 'accrual-12-07';

  async function handleCopy() {
    const lines =
      mode === 'hourly-to-earnings'
        ? [
            `2026/27 UK Hourly Wage Estimate (${formatHourlyRate(hourlyResult.baseHourlyRate)}/hr, ${formatHours(hourlyResult.paidHoursPerWeek)} paid hrs/wk, ${netBreakdown.employmentStatus === 'self-employed' ? 'Self-employed' : 'Employed PAYE'})`,
            `Gross Annual: ${formatCurrency(hourlyResult.totalAnnual)} · Gross Monthly: ${formatCurrency(hourlyResult.totalMonthly)}`,
            `Net Take-Home Annual: ${formatCurrency(netBreakdown.netAnnual)} · Net Monthly: ${formatCurrency(netBreakdown.netMonthly)} · Net Hourly: ${formatHourlyRate(netBreakdown.netHourly)}/hr`,
            `Income Tax: ${formatCurrency(netBreakdown.incomeTax)}/yr · ${netBreakdown.niLabel}: ${formatCurrency(netBreakdown.nationalInsurance)}/yr`,
            netBreakdown.studentLoan > 0
              ? `Student Loan: ${formatCurrency(netBreakdown.studentLoan)}/yr`
              : null,
          ].filter(Boolean)
        : [
            `2026/27 UK Salary to Hourly Estimate (${formatCurrency(salaryResult.annualSalary)}/yr, ${formatHours(salaryResult.hoursPerWeek)} hrs/wk, ${salaryResult.weeksDivisor.toFixed(2).replace(/\.00$/, '')} weeks)`,
            `Gross Hourly: ${formatHourlyRate(salaryResult.hourlyRate)}/hr · Net Take-Home Hourly: ${formatHourlyRate(netBreakdown.netHourly)}/hr`,
            `Net Take-Home Monthly: ${formatCurrency(netBreakdown.netMonthly)} · Net Annual: ${formatCurrency(netBreakdown.netAnnual)}`,
            `Income Tax: ${formatCurrency(netBreakdown.incomeTax)}/yr · ${netBreakdown.niLabel}: ${formatCurrency(netBreakdown.nationalInsurance)}/yr`,
          ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleShare() {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const title =
      mode === 'hourly-to-earnings'
        ? `${formatHourlyRate(hourlyResult.baseHourlyRate)}/hr = ${formatCurrency(hourlyResult.totalAnnual)}/yr (${formatCurrency(netBreakdown.netMonthly)}/mo net)`
        : `${formatCurrencyWhole(salaryResult.annualSalary)}/yr = ${formatHourlyRate(salaryResult.hourlyRate)}/hr (${formatHourlyRate(netBreakdown.netHourly)}/hr net)`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: `${title} — calculated with My Work Calculators UK Hourly Wage Calculator.`,
          url: shareUrl,
        });
        setSharedStatus('shared');
        setTimeout(() => setSharedStatus('idle'), 2000);
        return;
      } catch {
        // Fallback to copying share URL below
      }
    }

    try {
      if (shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        setSharedStatus('copied');
        setTimeout(() => setSharedStatus('idle'), 2000);
      }
    } catch {
      setSharedStatus('idle');
    }
  }

  function handlePrint() {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }

  if (validationErrors.length > 0) {
    return (
      <div
        role="alert"
        className="flex flex-col gap-4 rounded-xl border border-[#DC2626]/30 bg-red-50/70 p-4 shadow-xs sm:p-6"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-[#172033]">
              Check your inputs to calculate hourly &amp; net pay
            </h2>
            <p className="mt-1 text-xs text-[#475569]">
              Please fix the highlighted fields so we do not show an inaccurate estimate:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs font-medium text-[#DC2626]">
              {validationErrors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        </div>
        <div>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset to default values</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-5 rounded-xl border border-[#E2E8F0]/90 bg-white/82 p-4 backdrop-blur-md shadow-[0_8px_30px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
    >
      {/* Headline Summary */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          {mode === 'hourly-to-earnings' ? (
            <>
              <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
                2026/27 Wage Estimate ({formatHours(hourlyResult.paidHoursPerWeek)} paid hrs/wk ·{' '}
                {netBreakdown.employmentStatus === 'self-employed'
                  ? 'Self-employed'
                  : netBreakdown.effectiveTaxCode}
                )
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-[#172033] tabular-nums sm:text-3xl">
                {formatCurrency(hourlyResult.totalAnnual)}{' '}
                <span className="text-base font-medium text-[#475569] sm:text-lg">
                  gross per year
                </span>
              </p>
              <p className="mt-1 text-xs font-semibold text-[#006B4E] tabular-nums">
                Net take-home: {formatCurrency(netBreakdown.netAnnual)}/yr ·{' '}
                {formatCurrency(netBreakdown.netMonthly)}/mo ·{' '}
                {formatHourlyRate(netBreakdown.netHourly)}/hr
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
                2026/27 Hourly Equivalent ({formatHours(salaryResult.hoursPerWeek)} hrs/wk ·{' '}
                {netBreakdown.employmentStatus === 'self-employed'
                  ? 'Self-employed'
                  : netBreakdown.effectiveTaxCode}
                )
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-[#172033] tabular-nums sm:text-3xl">
                {formatHourlyRate(salaryResult.hourlyRate)}{' '}
                <span className="text-base font-medium text-[#475569] sm:text-lg">
                  gross per hour
                </span>
              </p>
              <p className="mt-1 text-xs font-semibold text-[#006B4E] tabular-nums">
                Net hourly rate: {formatHourlyRate(netBreakdown.netHourly)}/hr ·{' '}
                {formatCurrency(netBreakdown.netMonthly)}/mo take-home
              </p>
            </>
          )}
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center print:hidden">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1]/90 bg-white/85 px-3 py-2 text-xs font-semibold text-[#172033] backdrop-blur-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#006B4E]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy result'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1]/90 bg-white/85 px-3 py-2 text-xs font-semibold text-[#172033] backdrop-blur-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {sharedStatus === 'shared'
                ? 'Shared'
                : sharedStatus === 'copied'
                  ? 'Link copied'
                  : 'Share'}
            </span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1]/90 bg-white/85 px-3 py-2 text-xs font-semibold text-[#172033] backdrop-blur-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print / PDF</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#172033] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Warnings if invalid tax code entered */}
      {netBreakdown.warnings.map((msg) => (
        <div
          key={msg}
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-[#92400E]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{msg}</p>
        </div>
      ))}

      {/* Minimum Wage Compliance Check */}
      {annualGross === 0 ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs leading-relaxed text-[#475569]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#475569]" aria-hidden="true" />
          <p>
            £0.00 pay entered — gross and net take-home figures are £0.00. Enter an hourly rate or salary above £0 to check {ageBandOption.label} compliance ({formatHourlyRate(activeCheck.statutoryRate)}/hr from 1 April 2026).
          </p>
        </div>
      ) : activeCheck.isCompliant ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-[#007958]/30 bg-[#ECFDF5]/60 p-3.5 text-xs leading-relaxed text-[#172033]"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[#006B4E]"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-[#006B4E]">
              Meets UK statutory minimum wage ({ageBandOption.label})
            </p>
            <p className="mt-0.5 text-[#475569] tabular-nums">
              {activeCheck.status === 'equal'
                ? `Matches the statutory floor of ${formatHourlyRate(activeCheck.statutoryRate)}/hr (from 1 April 2026).`
                : `${formatHourlyRate(activeCheck.differencePerHour)}/hr above the ${formatHourlyRate(activeCheck.statutoryRate)}/hr statutory floor (rising to ${formatHourlyRate(activeCheck.upcomingRate)}/hr from 1 April 2027).`}
            </p>
          </div>
        </div>
      ) : (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-[#92400E]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Below UK statutory minimum wage for {ageBandOption.label}
            </p>
            <p className="mt-0.5 tabular-nums">
              Your hourly rate of {formatHourlyRate(activeCheck.effectiveHourlyRate)}/hr is{' '}
              {formatHourlyRate(Math.abs(activeCheck.differencePerHour))}/hr below the legal minimum of{' '}
              {formatHourlyRate(activeCheck.statutoryRate)}/hr (from 1 April 2026).
            </p>
          </div>
        </div>
      )}

      {/* Detailed Gross vs Net Breakdown Table */}
      <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
        {mode === 'hourly-to-earnings' ? (
          <table className="w-full min-w-[460px] border-collapse text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
              <tr>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5">Pay period</th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                  {hasOvertime || hasBonus ? 'Combined gross' : 'Gross pay'}
                </th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                  Net take-home
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  {hasHolidayAccrual ? 'Effective hourly (incl. 12.07%)' : 'Hourly rate'}
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-[#172033]">
                  {formatHourlyRate(hourlyResult.effectiveHourlyRate)}/hr
                </td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                  {formatHourlyRate(netBreakdown.netHourly)}/hr
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Daily ({formatHours(hourlyResult.paidHoursPerWeek / hourlyResult.daysPerWeek)} paid hrs)
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.totalDaily)}
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-[#006B4E]">
                  {formatCurrency(netBreakdown.netDaily)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Daily (253 UK working days/yr)
                </td>
                <td className="px-4 py-2.5 text-right text-[#475569]">
                  {formatCurrency(hourlyResult.totalDaily253)}
                </td>
                <td className="px-4 py-2.5 text-right text-[#475569]">
                  {formatCurrency(netBreakdown.netDaily253)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Weekly</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.totalWeekly)}
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-[#006B4E]">
                  {formatCurrency(netBreakdown.netWeekly)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">4-weekly</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.totalFourWeekly)}
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-[#006B4E]">
                  {formatCurrency(netBreakdown.netFourWeekly)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Monthly (annual ÷ 12)</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.totalMonthly)}
                </td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                  {formatCurrency(netBreakdown.netMonthly)}
                </td>
              </tr>
              <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                <td className="px-4 py-2.5">
                  Annual ({formatHours(hourlyResult.effectiveWeeksPerYear)} paid wks)
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.totalAnnual)}
                </td>
                <td className="px-4 py-2.5 text-right text-[#006B4E]">
                  {formatCurrency(netBreakdown.netAnnual)}
                </td>
              </tr>
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[440px] border-collapse text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
              <tr>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5">Pay period</th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Gross pay</th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                  Net take-home
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
              <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                <td className="px-4 py-2.5">
                  Hourly rate ({formatHours(salaryResult.annualPaidHours)} hrs/yr)
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatHourlyRate(salaryResult.hourlyRate)}/hr
                </td>
                <td className="px-4 py-2.5 text-right text-[#006B4E]">
                  {formatHourlyRate(netBreakdown.netHourly)}/hr
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Daily ({salaryResult.daysPerWeek} days/wk)
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(salaryResult.dailyPay)}
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-[#006B4E]">
                  {formatCurrency(netBreakdown.netDaily)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Daily (253 UK working days/yr)
                </td>
                <td className="px-4 py-2.5 text-right text-[#475569]">
                  {formatCurrency(salaryResult.dailyPay253)}
                </td>
                <td className="px-4 py-2.5 text-right text-[#475569]">
                  {formatCurrency(netBreakdown.netDaily253)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Weekly</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(salaryResult.weeklyPay)}
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-[#006B4E]">
                  {formatCurrency(netBreakdown.netWeekly)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">4-weekly</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(salaryResult.fourWeeklyPay)}
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-[#006B4E]">
                  {formatCurrency(netBreakdown.netFourWeekly)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Monthly (annual ÷ 12)</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(salaryResult.monthlyPay)}
                </td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                  {formatCurrency(netBreakdown.netMonthly)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium text-[#172033]">Annual salary</td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                  {formatCurrency(salaryResult.annualSalary)}
                </td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                  {formatCurrency(netBreakdown.netAnnual)}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {/* Annual Tax, NI, Student Loan & Pension Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-3 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
          <p className="text-[11px] font-medium text-[#475569]">Income Tax / yr</p>
          <p className="mt-1 text-base font-bold text-[#172033] tabular-nums">
            {formatCurrency(netBreakdown.incomeTax)}
          </p>
        </div>
        <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-3 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
          <p className="text-[11px] font-medium text-[#475569]">{netBreakdown.niLabel}</p>
          <p className="mt-1 text-base font-bold text-[#172033] tabular-nums">
            {formatCurrency(netBreakdown.nationalInsurance)}
          </p>
        </div>
        <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-3 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
          <p className="text-[11px] font-medium text-[#475569]">Student loan / yr</p>
          <p className="mt-1 text-base font-bold text-[#172033] tabular-nums">
            {formatCurrency(netBreakdown.studentLoan)}
          </p>
        </div>
        <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-3 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
          <p className="text-[11px] font-medium text-[#475569]">Pension / yr</p>
          <p className="mt-1 text-base font-bold text-[#172033] tabular-nums">
            {formatCurrency(netBreakdown.pensionCashDeduction)}
          </p>
        </div>
      </div>

      {/* Extra Breakdown Notes */}
      {(hourlyResult.unpaidBreakHoursPerWeek > 0 || hasHolidayAccrual || hasOvertime || hasBonus) && (
        <p className="text-xs leading-relaxed text-[#475569] tabular-nums">
          {mode === 'hourly-to-earnings' && hourlyResult.unpaidBreakHoursPerWeek > 0 && (
            <span>
              Scheduled {formatHours(hourlyResult.scheduledHoursPerWeek)} hrs/wk minus{' '}
              {formatHours(hourlyResult.unpaidBreakHoursPerWeek)} hrs/wk unpaid breaks ={' '}
              <strong>{formatHours(hourlyResult.paidHoursPerWeek)} paid hrs/wk</strong>.{' '}
            </span>
          )}
          {hasHolidayAccrual && (
            <span>
              Includes +12.07% irregular-hours rolled-up holiday pay (+
              {formatHourlyRate(hourlyResult.holidayPayPerHour)}/hr on top of{' '}
              {formatHourlyRate(hourlyResult.baseHourlyRate)}/hr base pay).{' '}
            </span>
          )}
          {hasOvertime && (
            <span>
              Overtime: {formatHours(hourlyResult.overtimeHoursPerWeek)} hrs/wk at{' '}
              {hourlyResult.overtimeMultiplier}× adds {formatCurrency(hourlyResult.overtimeAnnual)}
              /yr.{' '}
            </span>
          )}
          {hasBonus && (
            <span>
              Includes{' '}
              {formatCurrency(
                mode === 'hourly-to-earnings'
                  ? hourlyResult.bonusAnnual
                  : salaryResult.bonusAnnual,
              )}
              /yr bonus/commission.
            </span>
          )}
        </p>
      )}

      {/* How this was calculated */}
      <div className="border-t border-[#E2E8F0] pt-4">
        <button
          type="button"
          aria-expanded={showMethodDetails}
          onClick={() => setShowMethodDetails((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between text-left text-xs font-semibold tracking-wide text-[#172033] uppercase hover:text-[#005EB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] print:hidden"
        >
          <span>How this hourly wage was calculated</span>
          <ChevronDown
            className={`h-4 w-4 text-[#475569] transition-transform duration-150 ${
              showMethodDetails ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showMethodDetails && (
          <div className="mt-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/85 p-3.5 text-xs leading-relaxed text-[#475569] tabular-nums">
            {mode === 'hourly-to-earnings' ? (
              <p>
                Base weekly pay is{' '}
                <strong className="text-[#172033]">
                  {formatHourlyRate(hourlyResult.effectiveHourlyRate)}/hr ×{' '}
                  {formatHours(hourlyResult.paidHoursPerWeek)} paid hrs ={' '}
                  {formatCurrency(hourlyResult.baseWeekly)}
                </strong>
                , multiplied across{' '}
                <strong className="text-[#172033]">
                  {formatHours(hourlyResult.effectiveWeeksPerYear)} weeks
                </strong>{' '}
                (plus {formatCurrency(hourlyResult.overtimeAnnual)} overtime and{' '}
                {formatCurrency(hourlyResult.bonusAnnual)} bonus) to give{' '}
                <strong className="text-[#172033]">
                  {formatCurrency(hourlyResult.totalAnnual)}/yr
                </strong>{' '}
                gross. After 2026/27 {netBreakdown.region === 'scotland' ? 'Scottish ' : ''}Income Tax (
                {formatCurrency(netBreakdown.incomeTax)}), {netBreakdown.niLabel} (
                {formatCurrency(netBreakdown.nationalInsurance)}), pension and student loans, net
                take-home is{' '}
                <strong className="text-[#006B4E]">
                  {formatCurrency(netBreakdown.netAnnual)}/yr ({formatHourlyRate(netBreakdown.netHourly)}
                  /hr)
                </strong>
                .
              </p>
            ) : (
              <p>
                Annual gross pay of{' '}
                <strong className="text-[#172033]">
                  {formatCurrency(salaryResult.annualSalary)}
                </strong>{' '}
                divided by{' '}
                <strong className="text-[#172033]">
                  {salaryResult.weeksDivisor.toFixed(2).replace(/\.00$/, '')} weeks ×{' '}
                  {formatHours(salaryResult.hoursPerWeek)} hrs/wk ={' '}
                  {formatHours(salaryResult.annualPaidHours)} paid hours
                </strong>{' '}
                equals{' '}
                <strong className="text-[#172033]">
                  {formatHourlyRate(salaryResult.hourlyRate)}/hr gross
                </strong>
                . After 2026/27 {netBreakdown.region === 'scotland' ? 'Scottish ' : ''}Income Tax (
                {formatCurrency(netBreakdown.incomeTax)}) and {netBreakdown.niLabel} (
                {formatCurrency(netBreakdown.nationalInsurance)}), net take-home is{' '}
                <strong className="text-[#006B4E]">
                  {formatHourlyRate(netBreakdown.netHourly)}/hr ({formatCurrency(netBreakdown.netMonthly)}
                  /mo)
                </strong>
                .
              </p>
            )}
          </div>
        )}
      </div>

      {/* Next Step: Full PAYE Breakdown */}
      <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm print:hidden">
        <p className="text-xs font-medium text-[#475569]">
          Want a full band-by-band tax &amp; NI payslip chart or salary offer comparison on{' '}
          <strong className="text-[#172033]">{formatCurrencyWhole(roundedAnnualForTax)}/yr</strong>?
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Link
            href={`/take-home-pay-calculator/?salary=${roundedAnnualForTax}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#007958] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#005941] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            <span>
              Open full Take Home Pay breakdown for {formatCurrencyWhole(roundedAnnualForTax)}
            </span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[11px] leading-relaxed text-[#475569]">
        <strong className="text-[#172033]">Assumptions &amp; disclaimer (Not tax advice):</strong> Uses 2026/27 UK tax rules (6 April 2026 – 5 April 2027) and April 2026 minimum wage floors. Monthly pay = annual ÷ 12; 253 working-day daily pay = annual ÷ 253; weekly pay = hourly × paid weekly hours. Figures are an estimate only and not tax or financial advice.
      </div>
    </div>
  );
}
