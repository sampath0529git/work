'use client';

import { useState } from 'react';
import { AlertTriangle, Check, Copy, RotateCcw, Share2 } from 'lucide-react';
import type { PayPeriod } from '@/lib/tax/config';
import type { TakeHomeResult } from '@/lib/tax/calc';
import { formatGBP, formatPercent } from '@/lib/tax/format';
import { PayChart } from './PayChart';

interface ResultsBreakdownProps {
  result: TakeHomeResult;
  onReset: () => void;
}

const PERIOD_OPTIONS: Array<{ id: PayPeriod; label: string; unit: string }> = [
  { id: 'annual', label: 'Yearly', unit: 'per year' },
  { id: 'monthly', label: 'Monthly', unit: 'per month' },
  { id: 'fourWeekly', label: '4-weekly', unit: 'every 4 weeks' },
  { id: 'weekly', label: 'Weekly', unit: 'per week' },
  { id: 'daily', label: 'Daily', unit: 'per day' },
  { id: 'hourly', label: 'Hourly', unit: 'per hour' },
];

export function ResultsBreakdown({ result, onReset }: ResultsBreakdownProps) {
  const [displayPeriod, setDisplayPeriod] = useState<PayPeriod>('monthly');
  const [copied, setCopied] = useState(false);
  const [sharedStatus, setSharedStatus] = useState<'idle' | 'shared' | 'copied'>('idle');

  const activePeriodMeta =
    PERIOD_OPTIONS.find((opt) => opt.id === displayPeriod) ?? PERIOD_OPTIONS[1];

  const periodFactorLabel = activePeriodMeta.unit;
  const headlineTakeHome = result.periods.takeHome[displayPeriod];
  const monthlyTakeHome = result.periods.takeHome.monthly;
  const safeGross = result.totalGrossPay > 0 ? result.totalGrossPay : 1;

  const summaryRows = [
    {
      label: 'Gross pay',
      annual: result.periods.gross.annual,
      selected: result.periods.gross[displayPeriod],
      share: 1,
      tone: 'neutral' as const,
    },
    {
      label: 'Tax-free Personal Allowance',
      annual: result.personalAllowance,
      selected:
        displayPeriod === 'annual'
          ? result.personalAllowance
          : result.personalAllowance *
            (result.periods.gross[displayPeriod] / safeGross),
      share: result.personalAllowance / safeGross,
      tone: 'muted' as const,
    },
    {
      label: 'Taxable income',
      annual: result.periods.taxableIncome.annual,
      selected: result.periods.taxableIncome[displayPeriod],
      share: result.taxableIncome / safeGross,
      tone: 'muted' as const,
    },
    {
      label: 'Income Tax',
      annual: result.periods.incomeTax.annual,
      selected: result.periods.incomeTax[displayPeriod],
      share: result.incomeTax / safeGross,
      tone: 'deduction' as const,
    },
    {
      label: 'National Insurance',
      annual: result.periods.nationalInsurance.annual,
      selected: result.periods.nationalInsurance[displayPeriod],
      share: result.nationalInsurance / safeGross,
      tone: 'deduction' as const,
    },
    ...(result.pension.employeeCashDeduction > 0
      ? [
          {
            label:
              result.pension.type === 'relief-at-source'
                ? 'Pension (net cash paid)'
                : 'Pension contribution',
            annual: result.periods.pensionEmployee.annual,
            selected: result.periods.pensionEmployee[displayPeriod],
            share: result.pension.employeeCashDeduction / safeGross,
            tone: 'deduction' as const,
          },
        ]
      : []),
    ...(result.totalStudentLoan > 0
      ? [
          {
            label: 'Student loan repayments',
            annual: result.periods.studentLoan.annual,
            selected: result.periods.studentLoan[displayPeriod],
            share: result.totalStudentLoan / safeGross,
            tone: 'deduction' as const,
          },
        ]
      : []),
    {
      label: 'Take home pay',
      annual: result.periods.takeHome.annual,
      selected: result.periods.takeHome[displayPeriod],
      share: result.takeHomePay / safeGross,
      tone: 'net' as const,
    },
  ];

  async function handleCopySummary() {
    const text = [
      `2026/27 UK Take Home Pay Estimate (${result.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'})`,
      `Gross Annual Pay: ${formatGBP(result.totalGrossPay)}`,
      `Take Home Pay: ${formatGBP(monthlyTakeHome)} per month (${formatGBP(result.takeHomePay)} per year)`,
      `Income Tax: ${formatGBP(result.incomeTax)}/yr`,
      `National Insurance: ${formatGBP(result.nationalInsurance)}/yr`,
      result.pension.grossContribution > 0
        ? `Pension Pot Contribution: ${formatGBP(result.pension.grossContribution)}/yr`
        : null,
      result.totalStudentLoan > 0
        ? `Student Loan: ${formatGBP(result.totalStudentLoan)}/yr`
        : null,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleShare() {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const title = `Take Home Pay: ${formatGBP(monthlyTakeHome)}/month`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: `My 2026/27 UK take-home pay on ${formatGBP(result.totalGrossPay)} is ${formatGBP(monthlyTakeHome)} per month.`,
          url: shareUrl,
        });
        setSharedStatus('shared');
        setTimeout(() => setSharedStatus('idle'), 2000);
        return;
      } catch {
        // Fallback to URL copy below if share sheet dismissed/unsupported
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
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
            2026/27 Take-Home Estimate ({result.effectiveTaxCode})
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[#172033] tabular-nums sm:text-3xl">
            Your take home pay: {formatGBP(headlineTakeHome)}{' '}
            <span className="text-base font-medium text-[#475569] sm:text-lg">
              {periodFactorLabel}
            </span>
          </p>
          {displayPeriod !== 'monthly' ? (
            <p className="mt-1 text-xs text-[#475569] tabular-nums">
              Equivalent to {formatGBP(monthlyTakeHome)} per month · {formatGBP(result.takeHomePay)} per year
            </p>
          ) : (
            <p className="mt-1 text-xs text-[#475569] tabular-nums">
              {formatGBP(result.takeHomePay)} per year · {formatGBP(result.periods.takeHome.weekly)} per week
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CBD5E1]/90 bg-white/85 px-3 py-1.5 text-xs font-semibold text-[#172033] backdrop-blur-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#006B4E]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{copied ? 'Copied' : 'Copy result'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CBD5E1]/90 bg-white/85 px-3 py-1.5 text-xs font-semibold text-[#172033] backdrop-blur-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8]"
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

      {/* Period Toggle */}
      <div>
        <span className="sr-only">Display results by pay period</span>
        <div
          role="group"
          aria-label="Pay period view"
          className="flex flex-wrap gap-1.5 rounded-lg border border-white/80 bg-[#F4F7FA]/75 p-1 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm"
        >
          {PERIOD_OPTIONS.map((opt) => {
            const active = displayPeriod === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDisplayPeriod(opt.id)}
                className={`min-h-[38px] flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] ${
                  active
                    ? 'bg-[#007958] text-white shadow-xs'
                    : 'text-[#475569] hover:bg-white hover:text-[#172033]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Warnings & 60% Tax Trap Notice */}
      {result.warnings.map((msg) => (
        <div
          key={msg}
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-[#92400E]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{msg}</p>
        </div>
      ))}

      {result.inPersonalAllowanceTaperZone && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-[#92400E]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>60% Income Tax Taper Zone (£100,000–£125,140):</strong> Your Personal Allowance has dropped to{' '}
            <span className="font-semibold tabular-nums">{formatGBP(result.personalAllowance)}</span>, creating a{' '}
            <span className="font-semibold tabular-nums">{formatPercent(result.marginalRate, 0)}</span> combined marginal rate on your next £1 earned. Contributing to a pension reduces your adjusted net income and can restore lost Personal Allowance.
          </p>
        </div>
      )}

      {/* Stacked SVG Chart */}
      <PayChart
        grossPay={result.totalGrossPay}
        takeHomePay={result.takeHomePay}
        incomeTax={result.incomeTax}
        nationalInsurance={result.nationalInsurance}
        pensionEmployee={result.pension.employeeCashDeduction}
        studentLoan={result.totalStudentLoan}
      />

      {/* Full Breakdown Table */}
      <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
        <table className="w-full min-w-[440px] border-collapse text-left text-sm">
          <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
            <tr>
              <th className="border-b border-[#E2E8F0] px-4 py-2.5">Component</th>
              <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">
                {activePeriodMeta.label}
              </th>
              <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">Annual</th>
              <th className="border-b border-[#E2E8F0] px-4 py-2.5 text-right">% of gross</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
            {summaryRows.map((row) => {
              const isNet = row.tone === 'net';
              return (
                <tr
                  key={row.label}
                  className={isNet ? 'bg-[#ECFDF5]/60 font-bold text-[#172033]' : ''}
                >
                  <td className="px-4 py-2.5 text-[#172033]">{row.label}</td>
                  <td
                    className={`px-4 py-2.5 text-right ${
                      isNet ? 'text-[#006B4E]' : 'text-[#172033]'
                    }`}
                  >
                    {formatGBP(row.selected)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[#475569]">
                    {formatGBP(row.annual)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[#475569]">
                    {formatPercent(row.share)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Effective & Marginal Rates + Tax Band Mini-Details */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-3 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
          <p className="text-xs text-[#475569]">Effective Tax &amp; NI rate</p>
          <p className="mt-1 text-lg font-bold text-[#172033] tabular-nums">
            {formatPercent(result.effectiveTaxAndNiRate)}
          </p>
        </div>
        <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-3 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
          <p className="text-xs text-[#475569]">Marginal deduction rate</p>
          <p className="mt-1 text-lg font-bold text-[#172033] tabular-nums">
            {formatPercent(result.marginalRate)}
          </p>
        </div>
        <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-3 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm">
          <p className="text-xs text-[#475569]">Total deduction rate</p>
          <p className="mt-1 text-lg font-bold text-[#172033] tabular-nums">
            {formatPercent(result.effectiveTotalDeductionRate)}
          </p>
        </div>
      </div>

      {result.pension.grossContribution > 0 && (
        <p className="text-xs leading-relaxed text-[#475569] tabular-nums">
          Total pension pot contribution: <strong>{formatGBP(result.pension.grossContribution)}/yr</strong>
          {result.pension.reliefAtSourceTopUp > 0
            ? ` (you pay ${formatGBP(result.pension.employeeCashDeduction)} from net pay and HMRC adds ${formatGBP(result.pension.reliefAtSourceTopUp)} basic-rate relief at source).`
            : '.'}
        </p>
      )}
    </div>
  );
}
