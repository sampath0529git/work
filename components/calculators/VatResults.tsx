'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Printer,
} from 'lucide-react';
import { useState } from 'react';
import type {
  BulkVatResult,
  FlatRateVatResult,
  VatCalculatorMode,
  VatCalculationResult,
  VatMarginSchemeResult,
} from '@/lib/calculations/vat';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';

interface VatResultsProps {
  mode: VatCalculatorMode;
  standardResult: VatCalculationResult | null;
  flatRateResult: FlatRateVatResult | null;
  marginResult: VatMarginSchemeResult | null;
  bulkResult: BulkVatResult | null;
  selectedSectorLabel?: string;
}

export function VatResults({
  mode,
  standardResult,
  flatRateResult,
  marginResult,
  bulkResult,
  selectedSectorLabel,
}: VatResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  const activeResult =
    mode === 'standard'
      ? standardResult
      : mode === 'flat-rate'
        ? flatRateResult
        : mode === 'margin'
          ? marginResult
          : bulkResult && bulkResult.lines.length > 0
            ? bulkResult
            : null;

  if (!activeResult) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid non-negative figures (£0 to £999,999,999.99) and a VAT rate between 0% and
          100% to calculate your 2026/27 UK VAT breakdown.
        </p>
      </div>
    );
  }

  async function handleCopySummary() {
    if (typeof navigator === 'undefined') return;
    let lines: string[] = [];

    if (mode === 'standard' && standardResult) {
      lines = [
        `UK Online VAT Calculator (2026/27) — ${standardResult.operation === 'add' ? 'Add VAT (Net → Gross)' : 'Remove VAT (Gross → Net)'}`,
        `VAT Rate: ${standardResult.vatRatePercent}% (${standardResult.vatFractionGrossLabel})`,
        `Net Amount (Ex. VAT): ${formatPenceAsGbp(standardResult.netAmountPence)}`,
        `VAT Amount: ${formatPenceAsGbp(standardResult.vatAmountPence)}`,
        `Gross Total (Inc. VAT): ${formatPenceAsGbp(standardResult.grossAmountPence)}`,
      ];
    } else if (mode === 'flat-rate' && flatRateResult) {
      lines = [
        `UK VAT Flat Rate Scheme Summary (2026/27)`,
        ...(selectedSectorLabel ? [`Sector: ${selectedSectorLabel}`] : []),
        `Net Turnover (Ex. VAT): ${formatPenceAsGbp(flatRateResult.netTurnoverExVatPence)}`,
        `Gross Turnover (Inc. VAT): ${formatPenceAsGbp(flatRateResult.grossTurnoverIncVatPence)}`,
        `Effective FRS Rate: ${formatPercent(flatRateResult.effectiveFlatRatePercent)}`,
        `VAT Payable to HMRC: ${formatPenceAsGbp(flatRateResult.hmrcFlatRateVatPayablePence)}`,
        `Retained VAT Margin: ${formatPenceAsGbp(flatRateResult.vatMarginRetainedPence)}`,
      ];
    } else if (mode === 'margin' && marginResult) {
      lines = [
        `UK VAT Margin Scheme Summary (2026/27)`,
        `Selling Price: ${formatPenceAsGbp(marginResult.sellingPricePence)}`,
        `Purchase Price: ${formatPenceAsGbp(marginResult.purchasePricePence)}`,
        `Gross Margin: ${formatPenceAsGbp(marginResult.grossMarginPence)}`,
        `Margin VAT Due (${marginResult.vatRatePercent}%, ${marginResult.vatFractionLabel}): ${formatPenceAsGbp(marginResult.vatDuePence)}`,
        `Net Margin After VAT: ${formatPenceAsGbp(marginResult.netMarginExVatPence)}`,
      ];
    } else if (mode === 'bulk' && bulkResult) {
      lines = [
        `UK Bulk VAT Summary (2026/27) — ${bulkResult.lines.length} items`,
        `Total Net (Ex. VAT): ${formatPenceAsGbp(bulkResult.totalNetPence)}`,
        `Total VAT: ${formatPenceAsGbp(bulkResult.totalVatPence)}`,
        `Total Gross (Inc. VAT): ${formatPenceAsGbp(bulkResult.totalGrossPence)}`,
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

  return (
    <div aria-live="polite" className="space-y-6">
      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7">
        {/* Header + Copy / Print Actions */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              {mode === 'standard' &&
                standardResult &&
                (standardResult.operation === 'add'
                  ? `2026/27 Add ${standardResult.vatRatePercent}% VAT Breakdown`
                  : `2026/27 Remove ${standardResult.vatRatePercent}% VAT Breakdown`)}
              {mode === 'flat-rate' && '2026/27 VAT Flat Rate Scheme Breakdown'}
              {mode === 'margin' && '2026/27 VAT Margin Scheme Breakdown'}
              {mode === 'bulk' && '2026/27 Bulk / Multi-Item VAT Totals'}
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              {mode === 'standard' &&
                standardResult &&
                `VAT fraction: ${standardResult.vatFractionGrossLabel} · ${standardResult.vatFractionNetLabel}`}
              {mode === 'flat-rate' &&
                flatRateResult &&
                `Effective HMRC Flat Rate: ${formatPercent(flatRateResult.effectiveFlatRatePercent)}${flatRateResult.firstYearDiscountApplied ? ' (includes 1% year-1 discount)' : ''}`}
              {mode === 'margin' &&
                marginResult &&
                `Assessed on positive gross profit margin using ${marginResult.vatFractionLabel}`}
              {mode === 'bulk' &&
                bulkResult &&
                `${bulkResult.lines.length} ${bulkResult.lines.length === 1 ? 'line item' : 'line items'} combined using nearest-penny half-up rounding`}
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

        {/* Standard VAT Mode View */}
        {mode === 'standard' && standardResult && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
                <p className="text-xs font-medium text-[#475569]">Net Amount (Ex. VAT)</p>
                <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
                  {formatPenceAsGbp(standardResult.netAmountPence)}
                </p>
                <p className="mt-1 text-xs text-[#475569]">Price before VAT</p>
              </div>

              <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
                <p className="text-xs font-medium text-white/90">
                  VAT Amount ({standardResult.vatRatePercent}%)
                </p>
                <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
                  {formatPenceAsGbp(standardResult.vatAmountPence)}
                </p>
                <p className="mt-1 text-xs text-white/90">
                  {standardResult.vatFractionGrossLabel}
                </p>
              </div>

              <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
                <p className="text-xs font-medium text-[#475569]">Gross Total (Inc. VAT)</p>
                <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
                  {formatPenceAsGbp(standardResult.grossAmountPence)}
                </p>
                <p className="mt-1 text-xs text-[#475569]">Customer invoice total</p>
              </div>
            </div>

            {/* Step-by-step formula box */}
            <div className="rounded-xl border border-[#005EB8]/20 bg-[#EFF6FF]/60 p-4 text-xs text-[#172033]">
              <p className="font-semibold text-[#005EB8]">Formula Applied (2026/27 UK Rules)</p>
              <p className="mt-1 break-words font-mono text-xs text-[#172033]">
                {standardResult.operation === 'add'
                  ? `VAT = ${formatPenceAsGbp(standardResult.netAmountPence)} × ${(standardResult.vatRatePercent / 100).toFixed(2)} = ${formatPenceAsGbp(standardResult.vatAmountPence)} · Gross = ${formatPenceAsGbp(standardResult.netAmountPence)} + ${formatPenceAsGbp(standardResult.vatAmountPence)} = ${formatPenceAsGbp(standardResult.grossAmountPence)}`
                  : `Net = ${formatPenceAsGbp(standardResult.grossAmountPence)} ÷ ${(1 + standardResult.vatRatePercent / 100).toFixed(2)} = ${formatPenceAsGbp(standardResult.netAmountPence)} · VAT = ${formatPenceAsGbp(standardResult.grossAmountPence)} − ${formatPenceAsGbp(standardResult.netAmountPence)} = ${formatPenceAsGbp(standardResult.vatAmountPence)}`}
              </p>
            </div>

            {standardResult.vatRatePercent === 0 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 text-xs text-[#475569]">
                <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#006B4E]" />
                <span>
                  At the 0% zero-rated VAT band, Net equals Gross ({formatPenceAsGbp(standardResult.netAmountPence)})
                  and VAT due is £0.00. Zero-rated sales still count toward the £90,000 UK VAT
                  registration turnover limit (unlike VAT-exempt supplies).
                </span>
              </div>
            )}

            {standardResult.exceedsRegistrationThreshold ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
              >
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>£90,000 VAT Registration Threshold Reached:</strong> If{' '}
                  {formatPenceAsGbp(standardResult.netAmountPence)} represents your rolling 12-month
                  taxable turnover (or expected turnover in the next 30 days alone), HMRC requires
                  mandatory VAT registration. Deregistration only applies once taxable turnover falls
                  below £88,000.
                </span>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#007958]/25 bg-[#ECFDF5]/65 p-4 text-xs text-[#172033]">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#007958]" />
                <span>
                  Below the £90,000 2026/27 mandatory VAT registration threshold. Businesses under
                  £90,000 can still register voluntarily if reclaiming input VAT on purchases helps
                  margins.
                </span>
              </div>
            )}

            <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                    <th scope="col" className="py-2.5 pr-4">
                      Breakdown Item
                    </th>
                    <th scope="col" className="whitespace-nowrap py-2.5 pl-4 text-right">
                      Figure / Rule
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                  <tr>
                    <td className="py-2.5 pr-4">Net amount (excluding VAT)</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(standardResult.netAmountPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">
                      VAT element ({standardResult.vatRatePercent}%)
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(standardResult.vatAmountPence)}
                    </td>
                  </tr>
                  <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                    <td className="py-2.5 pr-4">Gross total (including VAT)</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(standardResult.grossAmountPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Gross VAT fraction</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono text-xs tabular-nums">
                      {standardResult.vatFractionGrossLabel}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Quarterly VAT return equivalent (÷ 4)</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(standardResult.quarterlyEquivalentVatPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">2026/27 HMRC registration / deregistration limit</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono text-xs tabular-nums">
                      {formatPenceAsGbp(standardResult.registrationThresholdPence)} /{' '}
                      {formatPenceAsGbp(standardResult.deregistrationThresholdPence)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Flat Rate Scheme Mode View */}
        {mode === 'flat-rate' && flatRateResult && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
                <p className="text-xs font-medium text-white/90">
                  HMRC Flat Rate VAT Payable ({formatPercent(flatRateResult.effectiveFlatRatePercent)})
                </p>
                <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                  {formatPenceAsGbp(flatRateResult.hmrcFlatRateVatPayablePence)}
                </p>
                <p className="mt-1 text-xs text-white/90">
                  Quarterly equivalent: {formatPenceAsGbp(flatRateResult.quarterlyHmrcPayablePence)}
                </p>
              </div>

              <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
                <p className="text-xs font-medium text-[#475569]">Retained VAT Margin</p>
                <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                  {formatPenceAsGbp(flatRateResult.vatMarginRetainedPence)}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Charged {formatPenceAsGbp(flatRateResult.customerVatChargedPence)} minus HMRC
                  payable
                </p>
              </div>
            </div>

            {flatRateResult.exceedsLeaveLimit ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
              >
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>Exceeds £230,000 Flat Rate Leaving Limit:</strong> VAT-inclusive turnover
                  above £230,000 requires leaving the HMRC Flat Rate Scheme and switching to
                  standard VAT accounting.
                </span>
              </div>
            ) : flatRateResult.exceedsJoinLimit ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[#FACC15] bg-[#FEF3C7]/60 p-4 text-xs text-[#92400E]"
              >
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>Exceeds £150,000 Flat Rate Joining Limit:</strong> Businesses with taxable
                  turnover (excl. VAT) above £150,000 cannot join the Flat Rate Scheme (existing
                  members can remain until VAT-inclusive turnover exceeds £230,000).
                </span>
              </div>
            ) : null}

            <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                    <th scope="col" className="py-2.5 pr-4">
                      Flat Rate Scheme Item
                    </th>
                    <th scope="col" className="whitespace-nowrap py-2.5 pl-4 text-right">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                  <tr>
                    <td className="py-2.5 pr-4">Net turnover (excluding VAT)</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(flatRateResult.netTurnoverExVatPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">VAT charged to customers</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(flatRateResult.customerVatChargedPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">VAT-inclusive gross turnover</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(flatRateResult.grossTurnoverIncVatPence)}
                    </td>
                  </tr>
                  <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                    <td className="py-2.5 pr-4">
                      VAT payable to HMRC ({formatPercent(flatRateResult.effectiveFlatRatePercent)} of
                      gross)
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(flatRateResult.hmrcFlatRateVatPayablePence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Retained business income after HMRC VAT</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(flatRateResult.netSalesRetainedPence)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Margin Scheme Mode View */}
        {mode === 'margin' && marginResult && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
                <p className="text-xs font-medium text-white/90">
                  Margin Scheme VAT Due ({marginResult.vatRatePercent}%)
                </p>
                <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                  {formatPenceAsGbp(marginResult.vatDuePence)}
                </p>
                <p className="mt-1 text-xs text-white/90">{marginResult.vatFractionLabel}</p>
              </div>

              <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
                <p className="text-xs font-medium text-[#475569]">Gross Profit Margin</p>
                <p className="mt-1 break-words font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                  {formatPenceAsGbp(marginResult.grossMarginPence)}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Net margin after VAT: {formatPenceAsGbp(marginResult.netMarginExVatPence)}
                </p>
              </div>
            </div>

            {marginResult.hasLossOrZeroMargin && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 text-xs text-[#475569]">
                <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#006B4E]" />
                <span>
                  Because the selling price does not exceed the purchase price, gross margin is
                  £0.00 and no VAT is payable under the HMRC VAT Margin Scheme (losses on one item
                  cannot offset profits on another).
                </span>
              </div>
            )}

            <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                    <th scope="col" className="py-2.5 pr-4">
                      Margin Scheme Line
                    </th>
                    <th scope="col" className="whitespace-nowrap py-2.5 pl-4 text-right">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                  <tr>
                    <td className="py-2.5 pr-4">Selling price</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(marginResult.sellingPricePence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Purchase price</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      -{formatPenceAsGbp(marginResult.purchasePricePence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Gross margin (VAT-inclusive)</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(marginResult.grossMarginPence)}
                    </td>
                  </tr>
                  <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                    <td className="py-2.5 pr-4">
                      Margin VAT due ({marginResult.vatFractionLabel})
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(marginResult.vatDuePence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Proceeds retained after VAT</td>
                    <td className="whitespace-nowrap py-2.5 pl-4 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(marginResult.proceedsAfterVatPence)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Bulk / Multi-Item Mode View */}
        {mode === 'bulk' && bulkResult && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
                <p className="text-xs font-medium text-[#475569]">Combined Net</p>
                <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
                  {formatPenceAsGbp(bulkResult.totalNetPence)}
                </p>
              </div>
              <div className="rounded-xl border border-white/25 bg-[#007958]/92 p-4 text-white backdrop-blur-md shadow-[0_12px_28px_-12px_rgba(0,89,65,0.45),inset_0_1px_0_0_rgba(255,255,255,0.22)]">
                <p className="text-xs font-medium text-white/90">Combined VAT</p>
                <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
                  {formatPenceAsGbp(bulkResult.totalVatPence)}
                </p>
              </div>
              <div className="rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-[#172033] ring-1 ring-[#E2E8F0]/80">
                <p className="text-xs font-medium text-[#475569]">Combined Gross</p>
                <p className="mt-1 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">
                  {formatPenceAsGbp(bulkResult.totalGrossPence)}
                </p>
              </div>
            </div>

            <div className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                    <th scope="col" className="py-2.5 pr-3">
                      Line Item
                    </th>
                    <th scope="col" className="py-2.5 px-2 text-right">
                      Rate
                    </th>
                    <th scope="col" className="py-2.5 px-2 text-right">
                      Net
                    </th>
                    <th scope="col" className="py-2.5 px-2 text-right">
                      VAT
                    </th>
                    <th scope="col" className="py-2.5 pl-2 text-right">
                      Gross
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                  {bulkResult.lines.map((item, idx) => (
                    <tr key={`${item.label}-${idx}`}>
                      <td className="py-2.5 pr-3 font-medium">
                        {item.label || `Item ${idx + 1}`}{' '}
                        <span className="text-xs font-normal text-[#475569]">
                          ({item.operation === 'add' ? '+VAT' : '−VAT'})
                        </span>
                      </td>
                      <td className="whitespace-nowrap py-2.5 px-2 text-right font-mono text-xs tabular-nums">
                        {item.vatRatePercent}%
                      </td>
                      <td className="whitespace-nowrap py-2.5 px-2 text-right font-mono tabular-nums">
                        {formatPenceAsGbp(item.netAmountPence)}
                      </td>
                      <td className="whitespace-nowrap py-2.5 px-2 text-right font-mono tabular-nums">
                        {formatPenceAsGbp(item.vatAmountPence)}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-2 text-right font-mono tabular-nums">
                        {formatPenceAsGbp(item.grossAmountPence)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#F4F7FA] font-bold text-[#006B4E]">
                    <td className="py-2.5 pr-3" colSpan={2}>
                      Total ({bulkResult.lines.length} items)
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-2 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(bulkResult.totalNetPence)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-2 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(bulkResult.totalVatPence)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-2 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(bulkResult.totalGrossPence)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Prominent Not Tax Advice Disclaimer & Contextual Next Step */}
        <div className="space-y-3 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
          <p className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-[#172033]">
            <strong className="font-semibold">Estimate only — not tax or VAT advice:</strong>{' '}
            Calculations follow verified 2026/27 UK HMRC VAT rules and nearest-penny half-up
            rounding. Check specific product liability (exempt vs zero-rated) or consult a qualified
            accountant before submitting statutory VAT returns.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Estimating sole trader profit and Income Tax alongside VAT?</span>
            <Link
              href="/sole-trader-tax-calculator/"
              className="inline-flex items-center gap-1 font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              <span>Open Sole Trader Tax Calculator</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
