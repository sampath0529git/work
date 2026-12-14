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
  type EmployerNiPayrollResult,
  type NiPayPeriod,
} from '@/lib/calculations/nationalInsurance';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';

interface EmployerNiResultsProps {
  result: EmployerNiPayrollResult | null;
}

function periodLabel(period: NiPayPeriod): string {
  if (period === 'monthly') return 'Monthly';
  if (period === 'fortnightly') return '2-Weekly';
  if (period === 'weekly') return 'Weekly';
  return 'Annual';
}

export function EmployerNiResults({ result }: EmployerNiResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid payroll figures (£0 to £10,000,000 per employee, 1 to 500 staff per row) to
          calculate 2026/27 UK Employer Class 1 National Insurance contributions.
        </p>
      </div>
    );
  }

  const pLabel = periodLabel(result.period);
  const hasSacrifice = result.totalAnnualSalarySacrificePence > 0;
  const isSingleEmployee = result.totalEmployees === 1 && result.staffGroups.length === 1;
  const primaryGroup = result.staffGroups[0];

  async function handleCopySummary() {
    if (!result || typeof navigator === 'undefined') return;
    const lines = [
      `2026/27 UK Employer Class 1 NI Summary (${result.totalEmployees} ${result.totalEmployees === 1 ? 'employee' : 'employees'}, ${pLabel} input)`,
      `Total annual NI-able payroll: ${formatPenceAsGbp(result.totalAnnualNiAblePayrollPence)}`,
      ...(hasSacrifice
        ? [
            `Annual salary sacrifice: -${formatPenceAsGbp(result.totalAnnualSalarySacrificePence)}`,
            `Employer NI saved via salary sacrifice (15%): ${formatPenceAsGbp(result.totalAnnualEmployerNiSavedBySacrificePence)}`,
          ]
        : []),
      `Gross annual Employer NI (before allowance): ${formatPenceAsGbp(result.totalAnnualEmployerNiBeforeAllowancePence)}`,
      `Employment Allowance offset: -${formatPenceAsGbp(result.employmentAllowanceUsedPence)}`,
      `Net annual Employer NI payable: ${formatPenceAsGbp(result.totalAnnualEmployerNiAfterAllowancePence)} (${formatPenceAsGbp(result.monthlyEmployerNiDuePence)}/month)`,
      ...(result.apprenticeshipLevyAnnualPence > 0
        ? [`Apprenticeship Levy (0.5% over £3m): ${formatPenceAsGbp(result.apprenticeshipLevyAnnualPence)}`]
        : []),
      `Corresponding Employee Class 1 NI (annual): ${formatPenceAsGbp(result.totalAnnualEmployeeNiPence)}`,
      `Total annual employer payroll cost (excl. pension): ${formatPenceAsGbp(result.totalAnnualPayrollPlusEmployerNiPence)}`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Clipboard blocked in sandboxed preview
    }
  }

  const warnings: string[] = [];
  if (result.applyEmploymentAllowanceRequested && !result.employmentAllowanceEligible) {
    warnings.push(
      result.employmentAllowanceIneligibleReason ??
        'Employment Allowance (£10,500) cannot be claimed by single-director companies with no other employees earning above £5,000.',
    );
  }
  if (result.anyBelowNlwSacrificeFloor) {
    warnings.push(
      'Post-sacrifice pay in at least one group falls below £24,784.50/year (37.5 hrs/wk at £12.71/hr April 2026 National Living Wage). HMRC salary sacrifice agreements must not take hourly pay below statutory NMW/NLW.',
    );
  }

  return (
    <div aria-live="polite" className="space-y-6">
      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              2026/27 Employer Class 1 NI Summary ({result.totalEmployees}{' '}
              {result.totalEmployees === 1 ? 'Employee' : 'Employees'})
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              {isSingleEmployee && primaryGroup
                ? `${NI_CATEGORY_METADATA[primaryGroup.category].label} · ${NI_CATEGORY_METADATA[primaryGroup.category].employerSummary}`
                : `${result.staffGroups.length} staff ${result.staffGroups.length === 1 ? 'group' : 'groups'} · ${pLabel} pay input · 2026/27 UK HMRC secondary rates`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              {copiedSummary ? (
                <Check className="h-3.5 w-3.5 text-[#006B4E]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
              )}
              {copiedSummary ? 'Copied' : 'Copy summary'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-[#005EB8]"
            >
              <Printer className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
              Print
            </button>
          </div>
        </div>

        {/* Alerts & Regulatory Notes */}
        {warnings.length > 0 && (
          <div className="space-y-2">
            {warnings.map((warn) => (
              <div
                key={warn}
                className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-[#92400E]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{warn}</span>
              </div>
            ))}
          </div>
        )}

        {result.hasAnyDirector && (
          <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-[#F4F7FA] p-3.5 text-xs leading-relaxed text-[#172033]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" aria-hidden="true" />
            <span>
              <strong>Director NI Annual Earnings Period:</strong> Company directors are assessed
              against the full annual £5,000 Secondary Threshold (or £50,270 UST for relieved
              categories) rather than monthly or weekly thresholds.
            </span>
          </div>
        )}

        {result.exceedsApprenticeshipLevyThreshold && !result.includeApprenticeshipLevy && (
          <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-[#F4F7FA] p-3.5 text-xs leading-relaxed text-[#172033]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" aria-hidden="true" />
            <span>
              Your annual NI-able pay bill ({formatPenceAsGbp(result.totalAnnualNiAblePayrollPence)}
              ) exceeds the <strong>£3,000,000</strong> Apprenticeship Levy threshold. Tick{' '}
              <strong>Include Apprenticeship Levy</strong> to add{' '}
              <strong>{formatPenceAsGbp(result.apprenticeshipLevyIfApplicableAnnualPence)}/year</strong>{' '}
              (0.5% above £3m).
            </span>
          </div>
        )}

        {hasSacrifice && result.totalAnnualEmployerNiSavedBySacrificePence > 0 && (
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs leading-relaxed text-[#065F46]">
            <PiggyBank className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Contractual salary sacrifice of{' '}
              <strong>{formatPenceAsGbp(result.totalAnnualSalarySacrificePence)}/year</strong>{' '}
              reduces gross Employer Class 1 NI by{' '}
              <strong>{formatPenceAsGbp(result.totalAnnualEmployerNiSavedBySacrificePence)}/year</strong>{' '}
              (15% secondary NI saving).
            </span>
          </div>
        )}

        {/* 3 Primary KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#007958] bg-[#007958] p-4 text-white">
            <p className="text-xs font-medium text-white/90">Net Annual Employer NI Payable</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
              {formatPenceAsGbp(result.totalAnnualEmployerNiAfterAllowancePence)}
            </p>
            <p className="mt-1.5 text-xs text-white/90">
              {formatPenceAsGbp(result.monthlyEmployerNiDuePence)}/mo ·{' '}
              {formatPenceAsGbp(result.weeklyEmployerNiDuePence)}/wk ·{' '}
              {formatPercent(result.effectiveEmployerNiAfterAllowanceRate)} eff.
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4">
            <p className="text-xs font-medium text-[#475569]">Gross ER NI &amp; Allowance</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(result.totalAnnualEmployerNiBeforeAllowancePence)}
            </p>
            <p className="mt-1.5 text-xs text-[#475569]">
              {result.employmentAllowanceUsedPence > 0 ? (
                <span className="font-semibold text-[#006B4E]">
                  EA offset: -{formatPenceAsGbp(result.employmentAllowanceUsedPence)} (
                  {formatPenceAsGbp(result.employmentAllowanceRemainingPence)} left)
                </span>
              ) : result.applyEmploymentAllowanceRequested && !result.employmentAllowanceEligible ? (
                <span className="font-semibold text-[#92400E]">EA ineligible (sole director)</span>
              ) : (
                <span>No Employment Allowance applied</span>
              )}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] p-4">
            <p className="text-xs font-medium text-[#475569]">
              {result.apprenticeshipLevyAnnualPence > 0
                ? 'Total Statutory Due (NI + Levy)'
                : 'Employee NI & Total Cost'}
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {result.apprenticeshipLevyAnnualPence > 0
                ? formatPenceAsGbp(result.totalAnnualEmployerStatutoryPayablePence)
                : formatPenceAsGbp(result.totalAnnualEmployeeNiPence)}
            </p>
            <p className="mt-1.5 text-xs text-[#475569]">
              {result.apprenticeshipLevyAnnualPence > 0
                ? `Levy: ${formatPenceAsGbp(result.apprenticeshipLevyAnnualPence)} · EE NI: ${formatPenceAsGbp(result.totalAnnualEmployeeNiPence)}`
                : `Total cost: ${formatPenceAsGbp(result.totalAnnualPayrollPlusEmployerNiPence)}/yr`}
            </p>
          </div>
        </div>

        {/* Multi-group Breakdown Table when multiple rows or headcount > 1 */}
        {(result.staffGroups.length > 1 || result.totalEmployees > 1) && (
          <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full text-left text-xs sm:text-sm">
              <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Per-Group Employer &amp; Employee Class 1 NI Breakdown (Before EA)
              </caption>
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">
                    Role / Group
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Staff
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Cat
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Per-Staff ER NI
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Group ER NI
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Group EE NI
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                {result.staffGroups.map((grp) => (
                  <tr key={grp.id}>
                    <td className="px-4 py-2.5 font-medium">
                      {grp.label}
                      {grp.isDirector && (
                        <span className="ml-1.5 text-[11px] font-semibold text-[#005EB8]">
                          (Director)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {grp.employeeCount}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#006B4E]">
                      {grp.category}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(grp.employerNiPerEmployeeAnnualPence)}/yr
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                      {formatPenceAsGbp(grp.groupAnnualEmployerNiBeforeAllowancePence)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#475569]">
                      {formatPenceAsGbp(grp.groupAnnualEmployeeNiPence)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Full Calculation Breakdown Table */}
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Detailed 2026/27 Employer NI &amp; Payroll Cost Breakdown (Annualised)
            </caption>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Total gross annual payroll</td>
                <td className="px-4 py-2.5 text-right font-mono font-medium tabular-nums">
                  {formatPenceAsGbp(result.totalAnnualGrossPayrollBeforeSacrificePence)}
                </td>
              </tr>
              {hasSacrifice && (
                <>
                  <tr>
                    <td className="px-4 py-2.5 text-[#475569]">
                      Less contractual salary sacrifice
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-medium tabular-nums text-[#006B4E]">
                      -{formatPenceAsGbp(result.totalAnnualSalarySacrificePence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-[#475569]">NI-able annual payroll</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                      {formatPenceAsGbp(result.totalAnnualNiAblePayrollPence)}
                    </td>
                  </tr>
                </>
              )}
              {isSingleEmployee && primaryGroup && (
                <>
                  <tr>
                    <td className="px-4 py-2.5 text-[#475569]">
                      Employer NI-free threshold ({primaryGroup.category})
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(primaryGroup.effectiveAnnualThresholdPence)}/year
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-[#475569]">
                      Chargeable earnings (at 15% secondary rate)
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(primaryGroup.annualChargeablePerEmployeePence)}
                    </td>
                  </tr>
                </>
              )}
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Gross Employer Class 1 NI (15% before allowance)
                </td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                  {formatPenceAsGbp(result.totalAnnualEmployerNiBeforeAllowancePence)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Employment Allowance offset (up to £10,500/yr)
                </td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#006B4E]">
                  -{formatPenceAsGbp(result.employmentAllowanceUsedPence)}
                </td>
              </tr>
              <tr className="bg-[#FAFBFD]">
                <td className="px-4 py-2.5 font-semibold text-[#172033]">
                  Net Annual Employer Class 1 NI Payable
                </td>
                <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-[#006B4E]">
                  {formatPenceAsGbp(result.totalAnnualEmployerNiAfterAllowancePence)}
                </td>
              </tr>
              {result.includeApprenticeshipLevy && (
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">
                    Apprenticeship Levy (0.5% on pay bill above £3,000,000)
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-medium tabular-nums">
                    {formatPenceAsGbp(result.apprenticeshipLevyAnnualPence)}
                  </td>
                </tr>
              )}
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Equivalent Employer NI by pay period (monthly / 2-wk / wk)
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-xs sm:text-sm tabular-nums text-[#475569]">
                  {formatPenceAsGbp(result.monthlyEmployerNiDuePence)} /{' '}
                  {formatPenceAsGbp(result.fortnightlyEmployerNiDuePence)} /{' '}
                  {formatPenceAsGbp(result.weeklyEmployerNiDuePence)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Corresponding Employee Class 1 NI (payroll comparison)
                </td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.totalAnnualEmployeeNiPence)} (
                  {formatPenceAsGbp(result.monthlyEmployeeNiPence)}/mo)
                </td>
              </tr>
              <tr className="bg-[#F4F7FA]">
                <td className="px-4 py-2.5 font-semibold text-[#172033]">
                  Total Annual Employer Payroll Cost (Gross + Net ER NI
                  {result.apprenticeshipLevyAnnualPence > 0 ? ' + Levy' : ''})
                </td>
                <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(result.totalAnnualPayrollPlusEmployerNiPence)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Employment Allowance Status Box */}
        <div className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4 text-xs leading-relaxed text-[#475569]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#006B4E]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#172033]">
              Employment Allowance (£10,500) &amp; PAYE Remittance Schedule
            </p>
            <p className="mt-1">
              {result.employmentAllowanceEligible ? (
                result.applyEmploymentAllowanceRequested ? (
                  <>
                    Your £10,500 allowance offsets{' '}
                    <strong className="text-[#172033]">
                      {formatPenceAsGbp(result.employmentAllowanceUsedPence)}
                    </strong>{' '}
                    of Employer Class 1 NI across this payroll, leaving{' '}
                    <strong className="text-[#172033]">
                      {formatPenceAsGbp(result.employmentAllowanceRemainingPence)}
                    </strong>{' '}
                    unused against other eligible Class 1 liabilities in 2026/27.
                  </>
                ) : (
                  'Eligible UK businesses can claim up to £10,500/year Employment Allowance once across their entire PAYE payroll (and connected companies). Tick the Employment Allowance box to model the reduction.'
                )
              ) : (
                result.employmentAllowanceIneligibleReason
              )}{' '}
              HMRC PAYE/NI remittances are normally due by the 22nd of the following tax month
              (19th if paying by post).
            </p>
          </div>
        </div>

        {/* Compliance Disclaimer & Privacy Note */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F4F7FA]/80 px-4 py-3 text-xs text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#006B4E]" aria-hidden="true" />
            <span>
              Informational payroll estimate only using 2026/27 HMRC rules — not tax, legal, or
              accountancy advice.
            </span>
          </span>
        </div>

        {/* Contextual Next-Step Links */}
        <div className="grid gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/employment-cost-calculator/"
            className="group flex min-h-[44px] items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-xs font-semibold text-[#172033] hover:border-[#005EB8] hover:text-[#005EB8]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-[#006B4E]" aria-hidden="true" />
              Full Hiring Cost (+ Pension)
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
          <Link
            href="/salary-sacrifice-calculator/"
            className="group flex min-h-[44px] items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-xs font-semibold text-[#172033] hover:border-[#005EB8] hover:text-[#005EB8]"
          >
            <span>Salary Sacrifice NI Savings</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
          <Link
            href="/national-insurance-calculator/"
            className="group flex min-h-[44px] items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-xs font-semibold text-[#172033] hover:border-[#005EB8] hover:text-[#005EB8]"
          >
            <span>All NI Classes (1, 2, 3 &amp; 4)</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
          <Link
            href="/take-home-pay-calculator/"
            className="group flex min-h-[44px] items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-xs font-semibold text-[#172033] hover:border-[#005EB8] hover:text-[#005EB8]"
          >
            <span>Employee Take-Home Pay</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
