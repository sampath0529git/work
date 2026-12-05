'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  RotateCcw,
  Share2,
} from 'lucide-react';
import type {
  FteFromPartTimeResult,
  PartTimeFromHourlyResult,
  ProRataSalaryResult,
} from '@/lib/wage/calc';
import { AGE_BAND_OPTIONS } from '@/lib/wage/config';
import {
  formatCurrency,
  formatCurrencyWhole,
  formatDays,
  formatFteFraction,
  formatFtePercent,
  formatHourlyRate,
  formatHours,
} from '@/lib/wage/format';

export type PartTimeCalculatorTab = 'fte-to-pt' | 'pt-to-fte' | 'hourly-to-pt';

interface PartTimeResultsProps {
  tab: PartTimeCalculatorTab;
  proRataResult: ProRataSalaryResult;
  fteResult: FteFromPartTimeResult;
  hourlyResult: PartTimeFromHourlyResult;
  onReset: () => void;
}

export function PartTimeResults({
  tab,
  proRataResult,
  fteResult,
  hourlyResult,
  onReset,
}: PartTimeResultsProps) {
  const [copied, setCopied] = useState(false);
  const [sharedStatus, setSharedStatus] = useState<'idle' | 'shared' | 'copied'>('idle');

  const activeCheck =
    tab === 'fte-to-pt'
      ? proRataResult.minimumWage
      : tab === 'pt-to-fte'
        ? fteResult.minimumWage
        : hourlyResult.minimumWage;

  const holiday =
    tab === 'fte-to-pt'
      ? proRataResult.holidayEntitlement
      : tab === 'pt-to-fte'
        ? fteResult.holidayEntitlement
        : hourlyResult.holidayEntitlement;

  const annualForTax =
    tab === 'fte-to-pt'
      ? proRataResult.annualSalary
      : tab === 'pt-to-fte'
        ? fteResult.partTimeAnnualSalary
        : hourlyResult.annualSalary;

  const roundedAnnualForTax = Math.max(0, Math.round(annualForTax));

  const isAboveFullTime =
    tab === 'fte-to-pt'
      ? proRataResult.isAboveFullTime
      : tab === 'pt-to-fte'
        ? fteResult.isAboveFullTime
        : hourlyResult.fteFraction > 1.0001;

  const ageBandOption =
    AGE_BAND_OPTIONS.find((opt) => opt.id === activeCheck.ageBand) ?? AGE_BAND_OPTIONS[0];

  const isPartYear = tab === 'fte-to-pt' && proRataResult.weeksWorked < 52;

  async function handleCopy() {
    const lines =
      tab === 'fte-to-pt'
        ? [
            `Part-Time Pro Rata Salary (${formatFteFraction(proRataResult.fteFraction)} FTE · ${formatFtePercent(proRataResult.fteFraction)})`,
            `Annual: ${formatCurrency(proRataResult.annualSalary)}`,
            `Monthly: ${formatCurrency(proRataResult.monthlyPay)}`,
            `Weekly: ${formatCurrency(proRataResult.weeklyPay)}`,
            `Hourly equivalent: ${formatHourlyRate(proRataResult.hourlyRate)}/hr`,
            `Statutory holiday: ${formatDays(holiday.days)} days (${formatHours(holiday.hours)} hours)`,
          ]
        : tab === 'pt-to-fte'
          ? [
              `Full-Time Equivalent (FTE) Salary (${formatFteFraction(fteResult.fteFraction)} FTE · ${formatFtePercent(fteResult.fteFraction)})`,
              `FTE Annual Salary: ${formatCurrency(fteResult.fteAnnualSalary)}`,
              `Part-Time Annual Salary: ${formatCurrency(fteResult.partTimeAnnualSalary)}`,
              `Equivalent Hourly Rate: ${formatHourlyRate(fteResult.hourlyRate)}/hr`,
              `Statutory holiday: ${formatDays(holiday.days)} days (${formatHours(holiday.hours)} hours)`,
            ]
          : [
              `Part-Time Earnings from Hourly Rate (${formatHourlyRate(hourlyResult.hourlyRate)}/hr, ${formatHours(hourlyResult.hoursPerWeek)} hrs/wk)`,
              `Annual: ${formatCurrency(hourlyResult.annualSalary)}`,
              `Monthly: ${formatCurrency(hourlyResult.monthlyPay)}`,
              `Weekly: ${formatCurrency(hourlyResult.weeklyPay)}`,
              `Statutory holiday: ${formatDays(holiday.days)} days (${formatHours(holiday.hours)} hours)`,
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
      tab === 'pt-to-fte'
        ? `${formatCurrency(fteResult.partTimeAnnualSalary)} part-time = ${formatCurrency(fteResult.fteAnnualSalary)} FTE`
        : `${formatCurrency(annualForTax)}/yr part-time salary`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: `${title} — calculated with My Work Calculators UK Part-Time Salary Calculator.`,
          url: shareUrl,
        });
        setSharedStatus('shared');
        setTimeout(() => setSharedStatus('idle'), 2000);
        return;
      } catch {
        // Clipboard fallback below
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

  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-5 rounded-xl border border-[#E2E8F0]/90 bg-white/82 p-5 backdrop-blur-md shadow-[0_8px_30px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
    >
      {/* Headline Summary */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          {tab === 'fte-to-pt' ? (
            <>
              <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
                Pro Rata Part-Time Salary ({formatFteFraction(proRataResult.fteFraction)} FTE ·{' '}
                {formatFtePercent(proRataResult.fteFraction)})
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-[#172033] tabular-nums sm:text-3xl">
                {formatCurrency(proRataResult.annualSalary)}{' '}
                <span className="text-base font-medium text-[#475569] sm:text-lg">
                  per year
                </span>
              </p>
              <p className="mt-1 text-xs text-[#475569] tabular-nums">
                {formatCurrency(proRataResult.monthlyPay)}/mo ·{' '}
                {formatCurrency(
                  isPartYear && proRataResult.partYearSchedule === 'worked-only'
                    ? proRataResult.weeklyPayDuringWorkedWeeks
                    : proRataResult.weeklyPay,
                )}
                /wk · {formatHourlyRate(proRataResult.hourlyRate)}/hr
              </p>
            </>
          ) : tab === 'pt-to-fte' ? (
            <>
              <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
                Full-Time Equivalent (FTE) Salary ({formatFteFraction(fteResult.fteFraction)} FTE ·{' '}
                {formatFtePercent(fteResult.fteFraction)})
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-[#172033] tabular-nums sm:text-3xl">
                {formatCurrency(fteResult.fteAnnualSalary)}{' '}
                <span className="text-base font-medium text-[#475569] sm:text-lg">
                  FTE / year
                </span>
              </p>
              <p className="mt-1 text-xs text-[#475569] tabular-nums">
                FTE monthly: {formatCurrency(fteResult.fteMonthlyPay)} · Hourly rate:{' '}
                {formatHourlyRate(fteResult.hourlyRate)}/hr
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
                Part-Time Gross Pay ({formatHours(hourlyResult.hoursPerWeek)} hrs/wk ·{' '}
                {formatFtePercent(hourlyResult.fteFraction)} of 37.5h)
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-[#172033] tabular-nums sm:text-3xl">
                {formatCurrency(hourlyResult.annualSalary)}{' '}
                <span className="text-base font-medium text-[#475569] sm:text-lg">
                  per year
                </span>
              </p>
              <p className="mt-1 text-xs text-[#475569] tabular-nums">
                {formatCurrency(hourlyResult.monthlyPay)}/mo ·{' '}
                {formatCurrency(hourlyResult.weeklyPay)}/wk ·{' '}
                {formatHourlyRate(hourlyResult.hourlyRate)}/hr
              </p>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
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
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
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
            onClick={onReset}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#172033] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Gentle Warning if Part-Time Exceeds Full-Time */}
      {isAboveFullTime && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-[#92400E]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Note: this is above full-time</p>
            <p className="mt-0.5">
              Your entered hours or days exceed the full-time baseline (above 1.0 FTE). The scaled figure is still shown below in case you are modelling overtime or a longer working week.
            </p>
          </div>
        </div>
      )}

      {/* Minimum Wage Check */}
      {activeCheck.isCompliant ? (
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
              Equivalent rate of {formatHourlyRate(activeCheck.effectiveHourlyRate)}/hr is{' '}
              {activeCheck.status === 'equal'
                ? `equal to the ${formatHourlyRate(activeCheck.statutoryRate)}/hr minimum (from 1 April 2026).`
                : `${formatHourlyRate(activeCheck.differencePerHour)}/hr above the ${formatHourlyRate(activeCheck.statutoryRate)}/hr floor (rising to ${formatHourlyRate(activeCheck.upcomingRate)}/hr from 1 April 2027).`}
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
              Your equivalent rate of {formatHourlyRate(activeCheck.effectiveHourlyRate)}/hr is{' '}
              {formatHourlyRate(Math.abs(activeCheck.differencePerHour))}/hr below the legal minimum of{' '}
              {formatHourlyRate(activeCheck.statutoryRate)}/hr (from 1 April 2026).
            </p>
          </div>
        </div>
      )}

      {/* Detailed Breakdown Table */}
      <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
        {tab === 'fte-to-pt' ? (
          <table className="w-full min-w-[360px] border-collapse text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
              <tr>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5">Pay breakdown</th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                  Pro rata gross
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
              <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                <td className="px-4 py-2.5">
                  Part-time annual salary
                  {isPartYear ? ` (${formatHours(proRataResult.weeksWorked)} wks/yr)` : ''}
                </td>
                <td className="px-4 py-2.5 text-right text-[#006B4E]">
                  {formatCurrency(proRataResult.annualSalary)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Monthly (annual ÷ 12)
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(proRataResult.monthlyPay)}
                </td>
              </tr>
              {isPartYear && proRataResult.partYearSchedule === 'worked-only' ? (
                <>
                  <tr>
                    <td className="px-4 py-2.5 text-[#475569]">
                      Weekly pay (during {formatHours(proRataResult.weeksWorked)} worked weeks)
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                      {formatCurrency(proRataResult.weeklyPayDuringWorkedWeeks)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-[#475569]">
                      Weekly average (across 52 weeks)
                    </td>
                    <td className="px-4 py-2.5 text-right text-[#475569]">
                      {formatCurrency(proRataResult.weeklyPay)}
                    </td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Weekly (annual ÷ 52)</td>
                  <td className="px-4 py-2.5 text-right text-[#172033]">
                    {formatCurrency(proRataResult.weeklyPay)}
                  </td>
                </tr>
              )}
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Daily ({formatDays(proRataResult.partTimeDays)} days/wk)
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(proRataResult.dailyPay)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Equivalent hourly rate</td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                  {formatHourlyRate(proRataResult.hourlyRate)}/hr
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Percentage of full-time (FTE)</td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                  {formatFteFraction(proRataResult.fteFraction)} FTE (
                  {formatFtePercent(proRataResult.fteFraction)})
                </td>
              </tr>
            </tbody>
          </table>
        ) : tab === 'pt-to-fte' ? (
          <table className="w-full min-w-[360px] border-collapse text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
              <tr>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5">Conversion breakdown</th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
              <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                <td className="px-4 py-2.5">Full-time equivalent (FTE) annual salary</td>
                <td className="px-4 py-2.5 text-right text-[#006B4E]">
                  {formatCurrency(fteResult.fteAnnualSalary)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">FTE monthly gross</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(fteResult.fteMonthlyPay)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">FTE weekly gross</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(fteResult.fteWeeklyPay)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Your part-time annual salary</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(fteResult.partTimeAnnualSalary)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Equivalent hourly rate</td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                  {formatHourlyRate(fteResult.hourlyRate)}/hr
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">FTE fraction</td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                  {formatFteFraction(fteResult.fteFraction)} FTE (
                  {formatFtePercent(fteResult.fteFraction)})
                </td>
              </tr>
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[360px] border-collapse text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
              <tr>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5">Pay period</th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                  Part-time gross
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
              <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                <td className="px-4 py-2.5">
                  Annual gross ({formatHours(hourlyResult.weeksPerYear)} wks)
                </td>
                <td className="px-4 py-2.5 text-right text-[#006B4E]">
                  {formatCurrency(hourlyResult.annualSalary)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Monthly (annual ÷ 12)</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.monthlyPay)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Weekly ({formatHours(hourlyResult.hoursPerWeek)} hrs)
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.weeklyPay)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Daily average</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.dailyPay)}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {/* Statutory Pro-Rata Holiday Entitlement */}
      <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
        <div className="flex items-start gap-2.5">
          <Calendar
            className="mt-0.5 h-4 w-4 shrink-0 text-[#006B4E]"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-xs font-bold text-[#172033] uppercase tracking-wide">
                Statutory Holiday Entitlement (5.6 Weeks Pro Rata)
              </p>
              <span className="font-mono text-sm font-bold text-[#006B4E] tabular-nums">
                {formatDays(holiday.days)} days ({formatHours(holiday.hours)} hours)
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              Based on 5.6 statutory weeks pro rata (capped at 28 days for full-time). Bank holidays may be included inside this entitlement or paid on top depending on your employment contract.
              {holiday.cappedAt28Days ? ' Statutory daily entitlement is capped at 28 days.' : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Next Step: Estimate Take Home Pay (links with ?pay=ANNUAL&period=annual matching Calculator.tsx) */}
      <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
        <p className="text-xs font-medium text-[#475569]">
          All figures above are gross earnings before Income Tax and National Insurance.
          {tab === 'hourly-to-pt' && (
            <>
              {' '}
              Need overtime multipliers, unpaid break deductions, or 12.07% holiday accrual? Use our{' '}
              <Link
                href="/hourly-wage-calculator/"
                className="font-semibold text-[#005EB8] hover:underline"
              >
                hourly wage calculator
              </Link>
              .
            </>
          )}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {/* Query params ?pay=&period=annual are read by /components/Calculator.tsx */}
          <Link
            href={`/take-home-pay-calculator/?pay=${roundedAnnualForTax}&period=annual`}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#007958] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#005941] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            <span>
              Estimate your take home pay on {formatCurrencyWhole(roundedAnnualForTax)}
            </span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
