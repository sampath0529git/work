'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  RotateCcw,
  Share2,
} from 'lucide-react';
import type { HourlyToEarningsResult, SalaryToHourlyResult } from '@/lib/wage/calc';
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
  onReset: () => void;
}

export function WageResults({
  mode,
  hourlyResult,
  salaryResult,
  onReset,
}: WageResultsProps) {
  const [copied, setCopied] = useState(false);
  const [sharedStatus, setSharedStatus] = useState<'idle' | 'shared' | 'copied'>('idle');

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
  const hasHolidayAccrual =
    mode === 'hourly-to-earnings' && hourlyResult.holidayPayMode === 'accrual-12-07';

  async function handleCopy() {
    const lines =
      mode === 'hourly-to-earnings'
        ? [
            `Hourly Wage Estimate (${formatHourlyRate(hourlyResult.baseHourlyRate)}/hr, ${formatHours(hourlyResult.paidHoursPerWeek)} paid hrs/wk)`,
            `Daily: ${formatCurrency(hourlyResult.totalDaily)}`,
            `Weekly: ${formatCurrency(hourlyResult.totalWeekly)}`,
            `4-Weekly: ${formatCurrency(hourlyResult.totalFourWeekly)}`,
            `Monthly: ${formatCurrency(hourlyResult.totalMonthly)}`,
            `Annual: ${formatCurrency(hourlyResult.totalAnnual)}`,
          ]
        : [
            `Salary to Hourly Estimate (${formatCurrency(salaryResult.annualSalary)}/yr, ${formatHours(salaryResult.hoursPerWeek)} hrs/wk, ${salaryResult.weeksDivisor.toFixed(2).replace(/\.00$/, '')} weeks)`,
            `Hourly rate: ${formatHourlyRate(salaryResult.hourlyRate)}/hr`,
            `Daily: ${formatCurrency(salaryResult.dailyPay)}`,
            `Weekly: ${formatCurrency(salaryResult.weeklyPay)}`,
            `4-Weekly: ${formatCurrency(salaryResult.fourWeeklyPay)}`,
            `Monthly: ${formatCurrency(salaryResult.monthlyPay)}`,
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
        ? `${formatHourlyRate(hourlyResult.baseHourlyRate)}/hr = ${formatCurrency(hourlyResult.totalAnnual)}/yr`
        : `${formatCurrencyWhole(salaryResult.annualSalary)}/yr = ${formatHourlyRate(salaryResult.hourlyRate)}/hr`;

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

  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-5 rounded-xl border border-[#E2E8F0]/90 bg-white/82 p-5 backdrop-blur-md shadow-[0_8px_30px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
    >
      {/* Headline Summary */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          {mode === 'hourly-to-earnings' ? (
            <>
              <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
                2026/27 Gross Earnings Estimate ({formatHours(hourlyResult.paidHoursPerWeek)} paid hrs/wk)
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-[#172033] tabular-nums sm:text-3xl">
                {formatCurrency(hourlyResult.totalAnnual)}{' '}
                <span className="text-base font-medium text-[#475569] sm:text-lg">
                  per year
                </span>
              </p>
              <p className="mt-1 text-xs text-[#475569] tabular-nums">
                {formatCurrency(hourlyResult.totalMonthly)} per month ·{' '}
                {formatCurrency(hourlyResult.totalWeekly)} per week ·{' '}
                {formatCurrency(hourlyResult.totalDaily)} per day
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
                Hourly Rate Equivalent ({formatHours(salaryResult.hoursPerWeek)} hrs/wk)
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-[#172033] tabular-nums sm:text-3xl">
                {formatHourlyRate(salaryResult.hourlyRate)}{' '}
                <span className="text-base font-medium text-[#475569] sm:text-lg">
                  per hour
                </span>
              </p>
              <p className="mt-1 text-xs text-[#475569] tabular-nums">
                {formatCurrency(salaryResult.weeklyPay)} per week ·{' '}
                {formatCurrency(salaryResult.monthlyPay)} per month ·{' '}
                {formatCurrency(salaryResult.annualSalary)} per year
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

      {/* Minimum Wage Compliance Check */}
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

      {/* Detailed Breakdown Table */}
      <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
        {mode === 'hourly-to-earnings' ? (
          <table className="w-full min-w-[400px] border-collapse text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
              <tr>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5">Pay period</th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                  Base pay
                </th>
                {hasOvertime && (
                  <>
                    <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                      Overtime ({hourlyResult.overtimeMultiplier}×)
                    </th>
                    <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                      Combined gross
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  {hasHolidayAccrual ? 'Effective hourly (incl. 12.07%)' : 'Hourly rate'}
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-[#172033]">
                  {formatHourlyRate(hourlyResult.effectiveHourlyRate)}
                </td>
                {hasOvertime && (
                  <>
                    <td className="px-4 py-2.5 text-right text-[#475569]">
                      {formatHourlyRate(hourlyResult.overtimeHourlyRate)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                      —
                    </td>
                  </>
                )}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Daily ({formatHours(hourlyResult.paidHoursPerWeek / hourlyResult.daysPerWeek)} paid hrs)
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.baseDaily)}
                </td>
                {hasOvertime && (
                  <>
                    <td className="px-4 py-2.5 text-right text-[#475569]">
                      {formatCurrency(hourlyResult.overtimeDaily)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                      {formatCurrency(hourlyResult.totalDaily)}
                    </td>
                  </>
                )}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Weekly</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.baseWeekly)}
                </td>
                {hasOvertime && (
                  <>
                    <td className="px-4 py-2.5 text-right text-[#475569]">
                      {formatCurrency(hourlyResult.overtimeWeekly)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                      {formatCurrency(hourlyResult.totalWeekly)}
                    </td>
                  </>
                )}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">4-weekly</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.baseFourWeekly)}
                </td>
                {hasOvertime && (
                  <>
                    <td className="px-4 py-2.5 text-right text-[#475569]">
                      {formatCurrency(hourlyResult.overtimeFourWeekly)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                      {formatCurrency(hourlyResult.totalFourWeekly)}
                    </td>
                  </>
                )}
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Monthly (annual ÷ 12)</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.baseMonthly)}
                </td>
                {hasOvertime && (
                  <>
                    <td className="px-4 py-2.5 text-right text-[#475569]">
                      {formatCurrency(hourlyResult.overtimeMonthly)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                      {formatCurrency(hourlyResult.totalMonthly)}
                    </td>
                  </>
                )}
              </tr>
              <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                <td className="px-4 py-2.5">
                  Annual ({formatHours(hourlyResult.effectiveWeeksPerYear)} paid wks)
                </td>
                <td className="px-4 py-2.5 text-right text-[#006B4E]">
                  {formatCurrency(hourlyResult.baseAnnual)}
                </td>
                {hasOvertime && (
                  <>
                    <td className="px-4 py-2.5 text-right text-[#475569]">
                      {formatCurrency(hourlyResult.overtimeAnnual)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-[#006B4E]">
                      {formatCurrency(hourlyResult.totalAnnual)}
                    </td>
                  </>
                )}
              </tr>
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[360px] border-collapse text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
              <tr>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5">Pay period</th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                  Equivalent gross pay
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
              <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                <td className="px-4 py-2.5">
                  Hourly rate ({formatHours(salaryResult.annualPaidHours)} hrs/yr)
                </td>
                <td className="px-4 py-2.5 text-right text-[#006B4E]">
                  {formatHourlyRate(salaryResult.hourlyRate)}/hr
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Daily ({salaryResult.daysPerWeek} days/wk)
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(salaryResult.dailyPay)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Weekly</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(salaryResult.weeklyPay)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">4-weekly</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(salaryResult.fourWeeklyPay)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Monthly</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(salaryResult.monthlyPay)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium text-[#172033]">Annual salary</td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                  {formatCurrency(salaryResult.annualSalary)}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {/* Extra Breakdown Notes */}
      {(hourlyResult.unpaidBreakHoursPerWeek > 0 || hasHolidayAccrual) &&
        mode === 'hourly-to-earnings' && (
          <p className="text-xs leading-relaxed text-[#475569] tabular-nums">
            {hourlyResult.unpaidBreakHoursPerWeek > 0 && (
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
                {formatHourlyRate(hourlyResult.baseHourlyRate)}/hr base pay).
              </span>
            )}
          </p>
        )}

      {/* Next Step: Estimate Take Home Pay */}
      <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
        <p className="text-xs font-medium text-[#475569]">
          All figures above are gross earnings before Income Tax, National Insurance, workplace pension and student loan deductions.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Link
            href={`/take-home-pay-calculator/?salary=${roundedAnnualForTax}`}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#007958] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#005941] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            <span>
              Check take-home pay after tax on {formatCurrencyWhole(roundedAnnualForTax)}
            </span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
