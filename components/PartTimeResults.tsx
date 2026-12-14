'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Info,
  Printer,
  RotateCcw,
  Share2,
} from 'lucide-react';
import type {
  FteFromPartTimeResult,
  PartTimeFromHourlyResult,
  ProRataSalaryResult,
  WageTaxNetBreakdown,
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
export type PartTimePayView = 'gross' | 'net';

interface PartTimeResultsProps {
  tab: PartTimeCalculatorTab;
  payView: PartTimePayView;
  onPayViewChange: (view: PartTimePayView) => void;
  proRataResult: ProRataSalaryResult;
  fteResult: FteFromPartTimeResult;
  hourlyResult: PartTimeFromHourlyResult;
  netBreakdown: WageTaxNetBreakdown;
  pensionTaxNiSaved: number;
  onReset: () => void;
}

export function PartTimeResults({
  tab,
  payView,
  onPayViewChange,
  proRataResult,
  fteResult,
  hourlyResult,
  netBreakdown,
  pensionTaxNiSaved,
  onReset,
}: PartTimeResultsProps) {
  const [copied, setCopied] = useState(false);
  const [sharedStatus, setSharedStatus] = useState<'idle' | 'shared' | 'copied'>('idle');
  const [showMethodDetails, setShowMethodDetails] = useState(true);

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

  const activeHours =
    tab === 'fte-to-pt'
      ? proRataResult.partTimeHours
      : tab === 'pt-to-fte'
        ? fteResult.partTimeHours
        : hourlyResult.hoursPerWeek;

  const activeBonus =
    tab === 'fte-to-pt'
      ? proRataResult.bonusAnnual
      : tab === 'pt-to-fte'
        ? fteResult.bonusAnnual
        : hourlyResult.bonusAnnual;

  const isZeroInput = annualForTax === 0 || activeHours === 0;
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
  const regionLabel =
    netBreakdown.region === 'scotland' ? 'Scotland' : 'England, Wales & NI';

  async function handleCopy() {
    const lines =
      tab === 'fte-to-pt'
        ? [
            `2026/27 Part-Time Pro Rata Salary (${formatFteFraction(proRataResult.fteFraction)} FTE · ${formatFtePercent(proRataResult.fteFraction)} · ${netBreakdown.effectiveTaxCode})`,
            `Full-Time Salary (1.0 FTE): ${formatCurrency(proRataResult.fullTimeAnnualSalary)}/yr`,
            `Part-Time Gross: ${formatCurrency(proRataResult.annualSalary)}/yr · ${formatCurrency(proRataResult.monthlyPay)}/mo · ${formatHourlyRate(proRataResult.hourlyRate)}/hr`,
            `Part-Time Net Take-Home: ${formatCurrency(netBreakdown.netAnnual)}/yr · ${formatCurrency(netBreakdown.netMonthly)}/mo · ${formatHourlyRate(netBreakdown.netHourly)}/hr`,
            `Income Tax: ${formatCurrency(netBreakdown.incomeTax)}/yr · ${netBreakdown.niLabel}: ${formatCurrency(netBreakdown.nationalInsurance)}/yr`,
            netBreakdown.studentLoan > 0
              ? `Student Loan: ${formatCurrency(netBreakdown.studentLoan)}/yr`
              : null,
            `Statutory holiday: ${formatDays(holiday.days)} days (${formatHours(holiday.hours)} hours)`,
          ].filter(Boolean)
        : tab === 'pt-to-fte'
          ? [
              `2026/27 Full-Time Equivalent (FTE) Salary (${formatFteFraction(fteResult.fteFraction)} FTE · ${formatFtePercent(fteResult.fteFraction)} · ${netBreakdown.effectiveTaxCode})`,
              `FTE Annual Gross Salary: ${formatCurrency(fteResult.fteAnnualSalary)}/yr`,
              `Part-Time Gross Salary: ${formatCurrency(fteResult.partTimeAnnualSalary)}/yr · Hourly: ${formatHourlyRate(fteResult.hourlyRate)}/hr`,
              `Part-Time Net Take-Home: ${formatCurrency(netBreakdown.netAnnual)}/yr · ${formatCurrency(netBreakdown.netMonthly)}/mo`,
              `Income Tax: ${formatCurrency(netBreakdown.incomeTax)}/yr · ${netBreakdown.niLabel}: ${formatCurrency(netBreakdown.nationalInsurance)}/yr`,
              `Statutory holiday: ${formatDays(holiday.days)} days (${formatHours(holiday.hours)} hours)`,
            ]
          : [
              `2026/27 Part-Time Earnings from Hourly Rate (${formatHourlyRate(hourlyResult.hourlyRate)}/hr, ${formatHours(hourlyResult.hoursPerWeek)} hrs/wk, ${netBreakdown.effectiveTaxCode})`,
              `Gross Annual: ${formatCurrency(hourlyResult.annualSalary)} · Monthly: ${formatCurrency(hourlyResult.monthlyPay)} · Weekly: ${formatCurrency(hourlyResult.weeklyPay)}`,
              `Net Take-Home Annual: ${formatCurrency(netBreakdown.netAnnual)} · Monthly: ${formatCurrency(netBreakdown.netMonthly)} · Hourly: ${formatHourlyRate(netBreakdown.netHourly)}/hr`,
              `Income Tax: ${formatCurrency(netBreakdown.incomeTax)}/yr · ${netBreakdown.niLabel}: ${formatCurrency(netBreakdown.nationalInsurance)}/yr`,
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
        : `${formatCurrency(annualForTax)}/yr gross (${formatCurrency(netBreakdown.netMonthly)}/mo net)`;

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

  function handlePrint() {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }

  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-5 rounded-xl border border-[#E2E8F0]/90 bg-white/82 p-4 backdrop-blur-md shadow-[0_8px_30px_-14px_rgba(23,32,51,0.10),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6"
    >
      {/* Headline Summary */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div className="min-w-0">
          {tab === 'fte-to-pt' ? (
            <>
              <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
                2026/27 Pro Rata Salary ({formatFteFraction(proRataResult.fteFraction)} FTE ·{' '}
                {formatFtePercent(proRataResult.fteFraction)} · {netBreakdown.effectiveTaxCode})
              </p>
              {payView === 'gross' ? (
                <>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#172033] tabular-nums sm:text-3xl">
                    {formatCurrency(proRataResult.annualSalary)}{' '}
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
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#006B4E] tabular-nums sm:text-3xl">
                    {formatCurrency(netBreakdown.netAnnual)}{' '}
                    <span className="text-base font-medium text-[#475569] sm:text-lg">
                      net per year
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[#475569] tabular-nums">
                    Gross pro rata: {formatCurrency(proRataResult.annualSalary)}/yr ·{' '}
                    Net monthly: {formatCurrency(netBreakdown.netMonthly)} ·{' '}
                    Net hourly: {formatHourlyRate(netBreakdown.netHourly)}/hr
                  </p>
                </>
              )}
            </>
          ) : tab === 'pt-to-fte' ? (
            <>
              <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
                Full-Time Equivalent (FTE) ({formatFteFraction(fteResult.fteFraction)} FTE ·{' '}
                {formatFtePercent(fteResult.fteFraction)} · {netBreakdown.effectiveTaxCode})
              </p>
              {payView === 'gross' ? (
                <>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#172033] tabular-nums sm:text-3xl">
                    {formatCurrency(fteResult.fteAnnualSalary)}{' '}
                    <span className="text-base font-medium text-[#475569] sm:text-lg">
                      FTE / year
                    </span>
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#006B4E] tabular-nums">
                    Part-time net: {formatCurrency(netBreakdown.netAnnual)}/yr (
                    {formatCurrency(netBreakdown.netMonthly)}/mo) · Hourly:{' '}
                    {formatHourlyRate(fteResult.hourlyRate)}/hr gross
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#006B4E] tabular-nums sm:text-3xl">
                    {formatCurrency(netBreakdown.netAnnual)}{' '}
                    <span className="text-base font-medium text-[#475569] sm:text-lg">
                      part-time net / year
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[#475569] tabular-nums">
                    FTE gross salary: {formatCurrency(fteResult.fteAnnualSalary)}/yr ·{' '}
                    Part-time gross: {formatCurrency(fteResult.partTimeAnnualSalary)}/yr
                  </p>
                </>
              )}
            </>
          ) : (
            <>
              <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
                2026/27 Part-Time Pay ({formatHours(hourlyResult.hoursPerWeek)} hrs/wk ·{' '}
                {formatFtePercent(hourlyResult.fteFraction)} FTE · {netBreakdown.effectiveTaxCode})
              </p>
              {payView === 'gross' ? (
                <>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#172033] tabular-nums sm:text-3xl">
                    {formatCurrency(hourlyResult.annualSalary)}{' '}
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
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#006B4E] tabular-nums sm:text-3xl">
                    {formatCurrency(netBreakdown.netAnnual)}{' '}
                    <span className="text-base font-medium text-[#475569] sm:text-lg">
                      net per year
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[#475569] tabular-nums">
                    Gross annual: {formatCurrency(hourlyResult.annualSalary)}/yr ·{' '}
                    Net monthly: {formatCurrency(netBreakdown.netMonthly)} ·{' '}
                    Gross hourly: {formatHourlyRate(hourlyResult.hourlyRate)}/hr
                  </p>
                </>
              )}
            </>
          )}
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center print:hidden">
          <div
            role="group"
            aria-label="Quick gross or net display switch"
            className="grid w-full grid-cols-2 rounded-lg bg-[#F4F7FA] p-0.5 sm:inline-flex sm:w-auto"
          >
            <button
              type="button"
              aria-pressed={payView === 'gross'}
              onClick={() => onPayViewChange('gross')}
              className={`min-h-[44px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                payView === 'gross'
                  ? 'bg-[#007958] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#172033]'
              }`}
            >
              Gross
            </button>
            <button
              type="button"
              aria-pressed={payView === 'net'}
              onClick={() => onPayViewChange('net')}
              className={`min-h-[44px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                payView === 'net'
                  ? 'bg-[#007958] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#172033]'
              }`}
            >
              Net
            </button>
          </div>

          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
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
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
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
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#172033] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Warnings for tax code edge cases */}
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

      {/* Minimum Wage Compliance Check (or Zero-Value Info Notice) */}
      {isZeroInput ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs leading-relaxed text-[#475569]"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" aria-hidden="true" />
          <p>
            Zero salary or zero working hours entered — pro-rata earnings, Income Tax, National Insurance and student loan deductions are all £0.00.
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
              Equivalent base rate of {formatHourlyRate(activeCheck.effectiveHourlyRate)}/hr is{' '}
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
              Your equivalent base rate of {formatHourlyRate(activeCheck.effectiveHourlyRate)}/hr is{' '}
              {formatHourlyRate(Math.abs(activeCheck.differencePerHour))}/hr below the legal minimum of{' '}
              {formatHourlyRate(activeCheck.statutoryRate)}/hr (from 1 April 2026).
            </p>
          </div>
        </div>
      )}

      {/* Detailed Gross vs Net Breakdown Table */}
      <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
        {tab === 'fte-to-pt' ? (
          <table className="w-full min-w-[460px] border-collapse text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
              <tr>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5">Pay period &amp; comparison</th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                  Pro rata gross
                </th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                  Net take-home
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
              <tr className="bg-[#F8FAFC]/70">
                <td className="px-4 py-2 text-xs font-medium text-[#475569]">
                  Full-time equivalent (1.0 FTE base)
                </td>
                <td className="px-4 py-2 text-right text-xs font-semibold text-[#475569]">
                  {formatCurrency(proRataResult.fullTimeAnnualSalary)}/yr
                </td>
                <td className="px-4 py-2 text-right text-xs text-[#475569]">
                  {formatFtePercent(proRataResult.fteFraction)} worked
                </td>
              </tr>
              <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                <td className="px-4 py-2.5">
                  Part-time annual salary
                  {isPartYear ? ` (${formatHours(proRataResult.weeksWorked)} wks/yr)` : ''}
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(proRataResult.annualSalary)}
                </td>
                <td className="px-4 py-2.5 text-right text-[#006B4E]">
                  {formatCurrency(netBreakdown.netAnnual)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Monthly (annual ÷ 12)
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(proRataResult.monthlyPay)}
                </td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                  {formatCurrency(netBreakdown.netMonthly)}
                </td>
              </tr>
              {isPartYear && proRataResult.partYearSchedule === 'worked-only' ? (
                <>
                  <tr>
                    <td className="px-4 py-2.5 text-[#475569]">
                      Weekly pay (during {formatHours(proRataResult.weeksWorked)} worked wks)
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                      {formatCurrency(proRataResult.weeklyPayDuringWorkedWeeks)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                      {formatCurrency(netBreakdown.netWeekly)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-[#475569]">
                      Weekly average (across 52 weeks)
                    </td>
                    <td className="px-4 py-2.5 text-right text-[#475569]">
                      {formatCurrency(proRataResult.weeklyPay)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-[#475569]">
                      {formatCurrency(netBreakdown.netAnnual / 52)}
                    </td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Weekly (annual ÷ 52)</td>
                  <td className="px-4 py-2.5 text-right text-[#172033]">
                    {formatCurrency(proRataResult.weeklyPay)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-[#006B4E]">
                    {formatCurrency(netBreakdown.netWeekly)}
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
                <td className="px-4 py-2.5 text-right font-medium text-[#006B4E]">
                  {formatCurrency(netBreakdown.netDaily)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Daily (253 UK working days/yr)
                </td>
                <td className="px-4 py-2.5 text-right text-[#475569]">
                  {formatCurrency(proRataResult.dailyPay253)}
                </td>
                <td className="px-4 py-2.5 text-right text-[#475569]">
                  {formatCurrency(netBreakdown.netDaily253)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Equivalent hourly rate</td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                  {formatHourlyRate(proRataResult.hourlyRate)}/hr
                </td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                  {formatHourlyRate(netBreakdown.netHourly)}/hr
                </td>
              </tr>
            </tbody>
          </table>
        ) : tab === 'pt-to-fte' ? (
          <table className="w-full min-w-[460px] border-collapse text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
              <tr>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5">Conversion breakdown</th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Gross pay</th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Net take-home</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
              <tr className="bg-[#F8FAFC]/70 font-semibold text-[#172033]">
                <td className="px-4 py-2.5">Full-time equivalent (1.0 FTE annual)</td>
                <td className="px-4 py-2.5 text-right text-[#006B4E]">
                  {formatCurrency(fteResult.fteAnnualSalary)}
                </td>
                <td className="px-4 py-2.5 text-right text-xs font-medium text-[#475569]">
                  {formatFteFraction(fteResult.fteFraction)} FTE ({formatFtePercent(fteResult.fteFraction)})
                </td>
              </tr>
              <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                <td className="px-4 py-2.5">Your part-time annual salary</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(fteResult.partTimeAnnualSalary)}
                </td>
                <td className="px-4 py-2.5 text-right text-[#006B4E]">
                  {formatCurrency(netBreakdown.netAnnual)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Part-time monthly (annual ÷ 12)</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(fteResult.partTimeAnnualSalary / 12)}
                </td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                  {formatCurrency(netBreakdown.netMonthly)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Part-time weekly (annual ÷ 52)</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(fteResult.partTimeAnnualSalary / 52)}
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-[#006B4E]">
                  {formatCurrency(netBreakdown.netWeekly)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Equivalent hourly rate</td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                  {formatHourlyRate(fteResult.hourlyRate)}/hr
                </td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                  {formatHourlyRate(netBreakdown.netHourly)}/hr
                </td>
              </tr>
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[460px] border-collapse text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
              <tr>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5">Pay period</th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                  Part-time gross
                </th>
                <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                  Net take-home
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
              <tr className="bg-[#ECFDF5]/60 font-bold text-[#172033]">
                <td className="px-4 py-2.5">
                  Annual ({formatHours(hourlyResult.weeksPerYear)} wks)
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.annualSalary)}
                </td>
                <td className="px-4 py-2.5 text-right text-[#006B4E]">
                  {formatCurrency(netBreakdown.netAnnual)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Monthly (annual ÷ 12)</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.monthlyPay)}
                </td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                  {formatCurrency(netBreakdown.netMonthly)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Weekly ({formatHours(hourlyResult.hoursPerWeek)} hrs)
                </td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.weeklyPay)}
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-[#006B4E]">
                  {formatCurrency(netBreakdown.netWeekly)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Daily average</td>
                <td className="px-4 py-2.5 text-right text-[#172033]">
                  {formatCurrency(hourlyResult.dailyPay)}
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-[#006B4E]">
                  {formatCurrency(netBreakdown.netDaily)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Hourly rate</td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#172033]">
                  {formatHourlyRate(hourlyResult.hourlyRate)}/hr
                </td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#006B4E]">
                  {formatHourlyRate(netBreakdown.netHourly)}/hr
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {/* Annual Tax, NI, Student Loan & Pension Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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

      {(activeBonus > 0 || pensionTaxNiSaved > 0) && (
        <p className="text-xs leading-relaxed text-[#475569] tabular-nums">
          {activeBonus > 0 && (
            <span>
              Includes{' '}
              <strong className="text-[#172033]">{formatCurrency(activeBonus)}/yr</strong>{' '}
              bonus/commission subject to Income Tax, NI and student loans.{' '}
            </span>
          )}
          {pensionTaxNiSaved > 0 && (
            <span className="font-medium text-[#006B4E]">
              Your pension setup saves {formatCurrency(pensionTaxNiSaved)}/yr in Income Tax, NI &amp; loan deductions while adding{' '}
              {formatCurrency(netBreakdown.pensionGrossContribution)}/yr to your pension pot.
            </span>
          )}
        </p>
      )}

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

      {/* How this part-time salary was calculated & assumptions */}
      <div className="border-t border-[#E2E8F0] pt-4">
        <button
          type="button"
          aria-expanded={showMethodDetails}
          onClick={() => setShowMethodDetails((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between text-left text-xs font-semibold tracking-wide text-[#172033] uppercase hover:text-[#005EB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] print:hidden"
        >
          <span>How this part-time salary was calculated</span>
          <ChevronDown
            className={`h-4 w-4 text-[#475569] transition-transform duration-150 ${
              showMethodDetails ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showMethodDetails && (
          <div className="mt-2.5 space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/85 p-3.5 text-xs leading-relaxed text-[#475569] tabular-nums">
            {tab === 'fte-to-pt' ? (
              <p>
                Your FTE ratio is{' '}
                <strong className="text-[#172033]">
                  {formatFteFraction(proRataResult.fteFraction)} ({formatFtePercent(proRataResult.fteFraction)})
                </strong>
                {proRataResult.basis === 'hours'
                  ? ` (${formatHours(proRataResult.partTimeHours)} ÷ ${formatHours(proRataResult.fullTimeHours)} full-time hrs)`
                  : ` (${formatDays(proRataResult.partTimeDays)} ÷ ${formatDays(proRataResult.fullTimeDays)} full-time days)`}
                . Multiplying{' '}
                <strong className="text-[#172033]">
                  {formatCurrency(proRataResult.fullTimeAnnualSalary)}
                </strong>{' '}
                by this ratio
                {isPartYear ? ` and ${formatHours(proRataResult.weeksWorked)}/52 weeks` : ''}
                {proRataResult.bonusAnnual > 0
                  ? ` plus ${formatCurrency(proRataResult.bonusAnnual)} bonus`
                  : ''}{' '}
                gives{' '}
                <strong className="text-[#172033]">
                  {formatCurrency(proRataResult.annualSalary)}/yr
                </strong>{' '}
                gross. After 2026/27 {regionLabel} Income Tax ({formatCurrency(netBreakdown.incomeTax)}),{' '}
                {netBreakdown.niLabel} ({formatCurrency(netBreakdown.nationalInsurance)}), student loan (
                {formatCurrency(netBreakdown.studentLoan)}), and pension (
                {formatCurrency(netBreakdown.pensionCashDeduction)}), net take-home pay is{' '}
                <strong className="text-[#006B4E]">
                  {formatCurrency(netBreakdown.netAnnual)}/yr ({formatCurrency(netBreakdown.netMonthly)}/mo)
                </strong>
                .
              </p>
            ) : tab === 'pt-to-fte' ? (
              <p>
                Your part-time schedule equals{' '}
                <strong className="text-[#172033]">
                  {formatFteFraction(fteResult.fteFraction)} FTE ({formatFtePercent(fteResult.fteFraction)})
                </strong>
                . Dividing your base part-time salary (
                {formatCurrency(fteResult.basePartTimeAnnualSalary)}) by{' '}
                {formatFteFraction(fteResult.fteFraction)} scales to{' '}
                <strong className="text-[#172033]">
                  {formatCurrency(fteResult.fteAnnualSalary)}/yr FTE
                </strong>
                . On your actual {formatCurrency(fteResult.partTimeAnnualSalary)}/yr gross pay, 2026/27{' '}
                {regionLabel} deductions leave{' '}
                <strong className="text-[#006B4E]">
                  {formatCurrency(netBreakdown.netAnnual)}/yr ({formatCurrency(netBreakdown.netMonthly)}/mo)
                </strong>{' '}
                take-home.
              </p>
            ) : (
              <p>
                Earning{' '}
                <strong className="text-[#172033]">
                  {formatHourlyRate(hourlyResult.hourlyRate)}/hr
                </strong>{' '}
                for {formatHours(hourlyResult.hoursPerWeek)} hours/week across{' '}
                {formatHours(hourlyResult.weeksPerYear)} weeks
                {hourlyResult.bonusAnnual > 0
                  ? ` plus ${formatCurrency(hourlyResult.bonusAnnual)} bonus`
                  : ''}{' '}
                equals{' '}
                <strong className="text-[#172033]">
                  {formatCurrency(hourlyResult.annualSalary)}/yr
                </strong>{' '}
                gross. After 2026/27 {regionLabel} Income Tax ({formatCurrency(netBreakdown.incomeTax)}) and{' '}
                {netBreakdown.niLabel} ({formatCurrency(netBreakdown.nationalInsurance)}), net take-home is{' '}
                <strong className="text-[#006B4E]">
                  {formatCurrency(netBreakdown.netAnnual)}/yr ({formatHourlyRate(netBreakdown.netHourly)}/hr)
                </strong>
                .
              </p>
            )}
            <p className="text-[11px] text-[#475569]">
              Assumptions: 2026/27 UK tax year (6 April 2026 – 5 April 2027), tax region {regionLabel}, PAYE tax code {netBreakdown.effectiveTaxCode}, monthly = annual ÷ 12, weekly = annual ÷ 52 (or worked weeks if selected), and 8% statutory minimum benchmark for workplace pension auto-enrolment (5% employee incl. relief / 3% employer).
            </p>
          </div>
        )}
      </div>

      {/* Next Step: Full Take-Home Breakdown */}
      <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm print:hidden">
        <p className="text-xs font-medium text-[#475569]">
          Want a full band-by-band payslip tax chart or side-by-side salary comparison on{' '}
          <strong className="text-[#172033]">{formatCurrencyWhole(roundedAnnualForTax)}/yr</strong>?
          {tab === 'hourly-to-pt' && (
            <>
              {' '}
              Or calculate overtime multipliers and 12.07% holiday accrual with our{' '}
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
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#007958] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#005941] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            <span>
              Open full Take Home Pay breakdown for {formatCurrencyWhole(roundedAnnualForTax)}
            </span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <p className="text-[11px] text-[#475569]">
        Estimate only based on verified 2026/27 HMRC, GOV.UK and April 2026 minimum wage rules — not tax, payroll, or financial advice.
      </p>
    </div>
  );
}
