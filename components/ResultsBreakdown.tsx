'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  Printer,
  RotateCcw,
  Share2,
} from 'lucide-react';
import { TAX_YEARS, type PayPeriod } from '@/lib/tax/config';
import type { TakeHomeResult } from '@/lib/tax/calc';
import { formatGBP, formatGBPWhole, formatPercent } from '@/lib/tax/format';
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
  const [showMethodDetails, setShowMethodDetails] = useState(true);

  const cfg = TAX_YEARS[result.taxYear];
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
      share: result.totalGrossPay > 0 ? 1 : 0,
      tone: 'neutral' as const,
    },
    ...(result.otherPreTaxDeductionsAnnual > 0
      ? [
          {
            label: 'Other pre-tax deductions',
            annual: result.otherPreTaxDeductionsAnnual,
            selected:
              displayPeriod === 'annual'
                ? result.otherPreTaxDeductionsAnnual
                : result.otherPreTaxDeductionsAnnual *
                  (result.periods.gross[displayPeriod] / safeGross),
            share: result.totalGrossPay > 0 ? result.otherPreTaxDeductionsAnnual / safeGross : 0,
            tone: 'deduction' as const,
          },
        ]
      : []),
    {
      label: 'Tax-free Personal Allowance',
      annual: result.personalAllowance,
      selected:
        displayPeriod === 'annual'
          ? result.personalAllowance
          : result.totalGrossPay > 0
            ? result.personalAllowance * (result.periods.gross[displayPeriod] / safeGross)
            : 0,
      share: result.totalGrossPay > 0 ? result.personalAllowance / safeGross : 0,
      tone: 'muted' as const,
    },
    {
      label: 'Taxable income',
      annual: result.periods.taxableIncome.annual,
      selected: result.periods.taxableIncome[displayPeriod],
      share: result.totalGrossPay > 0 ? result.taxableIncome / safeGross : 0,
      tone: 'muted' as const,
    },
    {
      label: 'Income Tax',
      annual: result.periods.incomeTax.annual,
      selected: result.periods.incomeTax[displayPeriod],
      share: result.totalGrossPay > 0 ? result.incomeTax / safeGross : 0,
      tone: 'deduction' as const,
    },
    {
      label: 'National Insurance',
      annual: result.periods.nationalInsurance.annual,
      selected: result.periods.nationalInsurance[displayPeriod],
      share: result.totalGrossPay > 0 ? result.nationalInsurance / safeGross : 0,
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
            share: result.totalGrossPay > 0 ? result.pension.employeeCashDeduction / safeGross : 0,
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
            share: result.totalGrossPay > 0 ? result.totalStudentLoan / safeGross : 0,
            tone: 'deduction' as const,
          },
        ]
      : []),
    {
      label: 'Take home pay',
      annual: result.periods.takeHome.annual,
      selected: result.periods.takeHome[displayPeriod],
      share: result.totalGrossPay > 0 ? result.takeHomePay / safeGross : 0,
      tone: 'net' as const,
    },
  ];

  const activeLoanCfg =
    result.studentLoanPlan !== 'none' ? cfg.studentLoans[result.studentLoanPlan] : null;
  const postgradCfg = result.postgradLoanEnabled ? cfg.studentLoans.postgrad : null;

  async function handleCopySummary() {
    const text = [
      `2026/27 UK Take Home Pay Estimate (${result.region === 'scotland' ? 'Scotland' : 'England, Wales & NI'})`,
      `Gross Annual Pay: ${formatGBP(result.totalGrossPay)}`,
      `Take Home Pay: ${formatGBP(monthlyTakeHome)} per month (${formatGBP(result.takeHomePay)} per year)`,
      `Income Tax: ${formatGBP(result.incomeTax)}/yr`,
      `National Insurance: ${formatGBP(result.nationalInsurance)}/yr`,
      result.pension.grossContribution > 0
        ? `Employee Pension Pot Contribution: ${formatGBP(result.pension.grossContribution)}/yr`
        : null,
      result.pension.employerContribution > 0
        ? `Employer Pension Contribution: ${formatGBP(result.pension.employerContribution)}/yr`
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
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#006B4E] uppercase">
            2026/27 Take-Home Estimate ({result.effectiveTaxCode} ·{' '}
            {result.region === 'scotland' ? 'Scotland' : 'Eng / Wales / NI'})
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[#172033] tabular-nums sm:text-3xl">
            Your take home pay: {formatGBP(headlineTakeHome)}{' '}
            <span className="text-base font-medium text-[#475569] sm:text-lg">
              {periodFactorLabel}
            </span>
          </p>
          {displayPeriod !== 'monthly' ? (
            <p className="mt-1 text-xs text-[#475569] tabular-nums">
              Equivalent to {formatGBP(monthlyTakeHome)} per month · {formatGBP(result.takeHomePay)}{' '}
              per year
            </p>
          ) : (
            <p className="mt-1 text-xs text-[#475569] tabular-nums">
              {formatGBP(result.takeHomePay)} per year · {formatGBP(result.periods.takeHome.weekly)}{' '}
              per week
            </p>
          )}
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center print:hidden">
          <button
            type="button"
            onClick={handleCopySummary}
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

      {/* Period Toggle */}
      <div className="print:hidden">
        <span className="sr-only">Display results by pay period</span>
        <div
          role="group"
          aria-label="Pay period view"
          className="grid grid-cols-2 gap-1.5 rounded-lg border border-white/80 bg-[#F4F7FA]/75 p-1 ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm sm:flex sm:flex-wrap"
        >
          {PERIOD_OPTIONS.map((opt) => {
            const active = displayPeriod === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDisplayPeriod(opt.id)}
                className={`min-h-[44px] rounded-md px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] sm:flex-1 ${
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
            <strong>60% Income Tax Taper Zone (£100,000–£125,140):</strong> Your Personal Allowance
            has dropped to{' '}
            <span className="font-semibold tabular-nums">
              {formatGBP(result.personalAllowance)}
            </span>
            , creating a{' '}
            <span className="font-semibold tabular-nums">
              {formatPercent(result.marginalRate, 0)}
            </span>{' '}
            combined marginal rate on your next £1 earned. Contributing to a pension reduces your
            adjusted net income and can restore lost Personal Allowance.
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

      <p className="text-[11px] text-[#475569]">
        Period conversions: Monthly = annual ÷ 12 · Four-weekly = annual ÷ 13 · Weekly = annual ÷ 52.
      </p>

      {/* Effective & Marginal Rates */}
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

      {/* Pension Pot Visibility (Employee + Employer) */}
      {(result.pension.grossContribution > 0 || result.pension.employerContribution > 0) && (
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3.5 text-xs leading-relaxed text-[#475569] tabular-nums">
          <p className="font-semibold text-[#172033]">
            Workplace pension summary ({formatGBP(result.pension.totalPotContribution)}/yr added to
            pot)
          </p>
          <p className="mt-1">
            Employee gross contribution:{' '}
            <strong className="text-[#172033]">
              {formatGBP(result.pension.grossContribution)}/yr
            </strong>
            {result.pension.reliefAtSourceTopUp > 0 && (
              <>
                {' '}
                ({formatGBP(result.pension.employeeCashDeduction)} from net pay +{' '}
                {formatGBP(result.pension.reliefAtSourceTopUp)} HMRC basic-rate relief at source)
              </>
            )}
            {result.pension.employerContribution > 0 && (
              <>
                {' '}
                · Employer contribution:{' '}
                <strong className="text-[#006B4E]">
                  {formatGBP(result.pension.employerContribution)}/yr
                </strong>{' '}
                (paid in addition to your salary)
              </>
            )}
            .
          </p>
        </div>
      )}

      {/* Itemised Band-by-Band Calculation Details */}
      <div className="border-t border-[#E2E8F0] pt-4">
        <button
          type="button"
          aria-expanded={showMethodDetails}
          onClick={() => setShowMethodDetails((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between text-left text-xs font-semibold tracking-wide text-[#172033] uppercase hover:text-[#005EB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005EB8] print:hidden"
        >
          <span>Itemised Tax, NI &amp; Student Loan Calculation</span>
          <ChevronDown
            className={`h-4 w-4 text-[#475569] transition-transform duration-150 ${
              showMethodDetails ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showMethodDetails && (
          <div className="mt-3 space-y-4">
            {/* Step-by-step plain English explanation */}
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/85 p-3.5 text-xs leading-relaxed text-[#475569] tabular-nums">
              <p className="font-semibold text-[#172033]">How this estimate was calculated</p>
              <p className="mt-1">
                From{' '}
                <strong className="text-[#172033]">{formatGBP(result.totalGrossPay)}/yr</strong>{' '}
                gross pay
                {result.pension.reducesTaxablePayBy > 0
                  ? `, subtracting ${formatGBP(result.pension.reducesTaxablePayBy)} pre-tax pension`
                  : ''}
                {result.otherPreTaxDeductionsAnnual > 0
                  ? ` and ${formatGBP(result.otherPreTaxDeductionsAnnual)} other pre-tax deductions`
                  : ''}
                {result.taxableBenefitsAnnual > 0
                  ? ` plus ${formatGBP(result.taxableBenefitsAnnual)} taxable benefits`
                  : ''}
                , you receive a{' '}
                <strong className="text-[#172033]">
                  {formatGBP(result.personalAllowance)} Personal Allowance
                </strong>
                , leaving{' '}
                <strong className="text-[#172033]">
                  {formatGBP(result.taxableIncome)} taxable income
                </strong>
                . Deducting{' '}
                <strong className="text-[#172033]">{formatGBP(result.incomeTax)}</strong> Income Tax
                and{' '}
                <strong className="text-[#172033]">{formatGBP(result.nationalInsurance)}</strong>{' '}
                Employee NI
                {result.totalStudentLoan > 0
                  ? ` plus ${formatGBP(result.totalStudentLoan)} student loan`
                  : ''}
                {result.pension.type === 'relief-at-source' &&
                result.pension.employeeCashDeduction > 0
                  ? ` and ${formatGBP(result.pension.employeeCashDeduction)} net pension`
                  : ''}{' '}
                gives{' '}
                <strong className="text-[#006B4E]">
                  {formatGBP(result.takeHomePay)}/yr ({formatGBP(monthlyTakeHome)}/mo)
                </strong>{' '}
                take-home pay.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Income Tax by band */}
              <div className="min-w-0 overflow-x-auto rounded-lg border border-[#E2E8F0]">
                <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#172033]">
                  Income Tax by band ({result.region === 'scotland' ? 'Scotland' : 'Eng / Wales / NI'})
                </div>
                <table className="w-full border-collapse text-left text-xs tabular-nums">
                  <thead className="bg-white/70 text-[#475569]">
                    <tr>
                      <th className="border-b border-[#E2E8F0] px-3 py-2">Band</th>
                      <th className="border-b border-[#E2E8F0] px-3 py-2 text-right">Taxable</th>
                      <th className="border-b border-[#E2E8F0] px-3 py-2 text-right">Tax</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    <tr>
                      <td className="px-3 py-2 text-[#475569]">Personal Allowance (0%)</td>
                      <td className="px-3 py-2 text-right text-[#475569]">
                        {formatGBP(result.personalAllowance)}
                      </td>
                      <td className="px-3 py-2 text-right text-[#006B4E]">£0.00</td>
                    </tr>
                    {result.incomeTaxBands.map((band) => (
                      <tr key={band.id}>
                        <td className="px-3 py-2 text-[#172033]">
                          {band.name} ({Math.round(band.rate * 100)}%)
                        </td>
                        <td className="px-3 py-2 text-right text-[#475569]">
                          {formatGBP(band.taxableAmount)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-[#172033]">
                          {formatGBP(band.taxAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* National Insurance & Student Loan Split */}
              <div className="min-w-0 space-y-3">
                <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
                  <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#172033]">
                    Class 1 National Insurance (Category A)
                  </div>
                  <table className="w-full border-collapse text-left text-xs tabular-nums">
                    <tbody className="divide-y divide-[#E2E8F0]">
                      <tr>
                        <td className="px-3 py-2 text-[#475569]">
                          0% up to {formatGBPWhole(cfg.nationalInsurance.primaryThresholdAnnual)}
                        </td>
                        <td className="px-3 py-2 text-right text-[#006B4E]">£0.00</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-[#172033]">
                          8% on {formatGBP(result.niDetails.mainBandEarnings)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-[#172033]">
                          {formatGBP(result.niDetails.mainBandNi)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-[#172033]">
                          2% above {formatGBPWhole(cfg.nationalInsurance.upperEarningsLimitAnnual)} (
                          {formatGBP(result.niDetails.upperBandEarnings)})
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-[#172033]">
                          {formatGBP(result.niDetails.upperBandNi)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {(activeLoanCfg || postgradCfg) && (
                  <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
                    <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#172033]">
                      Student Loan Repayments (NI-able pay {formatGBP(result.niableIncome)})
                    </div>
                    <table className="w-full border-collapse text-left text-xs tabular-nums">
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {activeLoanCfg && (
                          <tr>
                            <td className="px-3 py-2 text-[#172033]">
                              {activeLoanCfg.name} (9% over{' '}
                              {formatGBPWhole(activeLoanCfg.annualThreshold)})
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-[#172033]">
                              {formatGBP(result.studentLoan)}/yr
                            </td>
                          </tr>
                        )}
                        {postgradCfg && (
                          <tr>
                            <td className="px-3 py-2 text-[#172033]">
                              Postgraduate (6% over {formatGBPWhole(postgradCfg.annualThreshold)})
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-[#172033]">
                              {formatGBP(result.postgradLoan)}/yr
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/85 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#475569]">
        <strong className="text-[#172033]">Disclaimer &amp; assumptions:</strong> Estimate only for
        the 2026/27 UK tax year (6 April 2026 – 5 April 2027) using HMRC &amp; Scottish Income Tax
        rates, Category A Employee NI, and cumulative PAYE rules — not tax or financial advice.
      </div>
    </div>
  );
}
