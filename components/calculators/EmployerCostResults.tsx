'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Info,
  PiggyBank,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import type { EmploymentCostPayrollResult } from '@/lib/calculations/employmentCost';
import { NI_CATEGORY_METADATA, type NiPayPeriod } from '@/lib/calculations/nationalInsurance';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';

interface EmployerCostResultsProps {
  result: EmploymentCostPayrollResult | null;
}

function periodLabel(period: NiPayPeriod): string {
  if (period === 'monthly') return 'Monthly';
  if (period === 'fortnightly') return '2-Weekly';
  if (period === 'weekly') return 'Weekly';
  return 'Annual';
}

export function EmployerCostResults({ result }: EmployerCostResultsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!result) {
    return (
      <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
        <p className="text-sm font-medium text-[#475569]">
          Enter valid salary, pension percentage (0%–100%), headcount (1–500), and overhead figures
          to calculate total 2026/27 UK employment cost.
        </p>
      </div>
    );
  }

  const pLabel = periodLabel(result.period);
  const isSingleEmployee = result.totalEmployees === 1 && result.staffGroups.length === 1;
  const primaryGroup = result.staffGroups[0];
  const hasSacrifice = result.totalAnnualEmployeePensionSacrificePence > 0;

  async function handleCopySummary() {
    if (!result || typeof navigator === 'undefined') return;
    const lines = [
      `2026/27 UK Total Cost to Employer Summary (${result.totalEmployees} ${result.totalEmployees === 1 ? 'employee' : 'employees'}, ${pLabel} input)`,
      `Gross annual payroll: ${formatPenceAsGbp(result.totalAnnualGrossPayBeforeSacrificePence)}`,
      `Net Employer Class 1 NI (15%): ${formatPenceAsGbp(result.totalAnnualNetEmployerClass1NiPence)} (EA offset: -${formatPenceAsGbp(result.employmentAllowanceUsedPence)})`,
      ...(result.totalAnnualClass1ANiOnBenefitsPence > 0
        ? [`Class 1A NI on benefits (15%): ${formatPenceAsGbp(result.totalAnnualClass1ANiOnBenefitsPence)}`]
        : []),
      `Employer workplace pension: ${formatPenceAsGbp(result.totalAnnualEmployerPensionPence)} (Combined ER+EE pot: ${formatPenceAsGbp(result.totalAnnualCombinedPensionPotPence)})`,
      ...(result.totalAnnualTaxableBenefitsPence > 0
        ? [`Taxable benefits in kind: ${formatPenceAsGbp(result.totalAnnualTaxableBenefitsPence)}`]
        : []),
      ...(result.totalAnnualNonTaxableOverheadsPence > 0
        ? [`Overheads / equipment / training: ${formatPenceAsGbp(result.totalAnnualNonTaxableOverheadsPence)}`]
        : []),
      ...(result.apprenticeshipLevyAnnualPence > 0
        ? [`Apprenticeship Levy (0.5% over £3m): ${formatPenceAsGbp(result.apprenticeshipLevyAnnualPence)}`]
        : []),
      `Total annual cost to employer: ${formatPenceAsGbp(result.totalAnnualCostToEmployerPence)} (${formatPenceAsGbp(result.monthlyTotalCostPence)}/month · ${formatPenceAsGbp(result.costPerEmployeeAnnualPence)} per employee)`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Clipboard blocked in sandboxed iframe
    }
  }

  const warnings: string[] = [];
  if (result.applyEmploymentAllowanceRequested && !result.employmentAllowanceEligible) {
    warnings.push(
      result.employmentAllowanceIneligibleReason ??
        'Employment Allowance (£10,500) cannot be claimed by single-director companies with no other staff earning over £5,000.',
    );
  }
  if (result.anyBelowNlwSacrificeFloor) {
    warnings.push(
      'Post-sacrifice salary falls below £24,784.50/year (37.5 hrs/wk at £12.71/hr April 2026 National Living Wage). Check hourly pay compliance before using salary exchange.',
    );
  }
  if (result.anyBelowAutoEnrolmentTrigger) {
    warnings.push(
      'Earnings are below the 2026/27 £10,000 auto-enrolment trigger (and qualifying earnings start at £6,240). Mandatory employer pension only applies if an eligible worker opts in above £6,240.',
    );
  }

  return (
    <div aria-live="polite" className="space-y-6">
      <div className="space-y-6 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              2026/27 Total Employment Cost ({result.totalEmployees}{' '}
              {result.totalEmployees === 1 ? 'Employee' : 'Employees'})
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              {isSingleEmployee && primaryGroup
                ? `${NI_CATEGORY_METADATA[primaryGroup.category].label} · ${primaryGroup.pensionBasis === 'qualifying-earnings' ? 'Qualifying earnings pension (£6,240–£50,270)' : 'Total salary pension'}`
                : `${result.staffGroups.length} role ${result.staffGroups.length === 1 ? 'group' : 'groups'} · ${pLabel} pay input · No double counting`}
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
              <strong>Director NI Rules Applied:</strong> Company directors use HMRC’s annual £5,000
              Secondary Threshold rather than monthly/weekly thresholds.
            </span>
          </div>
        )}

        {result.exceedsApprenticeshipLevyThreshold && !result.includeApprenticeshipLevy && (
          <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-[#F4F7FA] p-3.5 text-xs leading-relaxed text-[#172033]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#005EB8]" aria-hidden="true" />
            <span>
              Total NI-able pay bill ({formatPenceAsGbp(result.totalAnnualNiAblePayrollPence)})
              exceeds £3,000,000. Tick <strong>Include Apprenticeship Levy</strong> to add{' '}
              <strong>{formatPenceAsGbp(result.apprenticeshipLevyIfApplicableAnnualPence)}/year</strong>{' '}
              (0.5% above £3m).
            </span>
          </div>
        )}

        {hasSacrifice && result.totalAnnualEmployerNiSavedBySacrificePence > 0 && (
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs leading-relaxed text-[#065F46]">
            <PiggyBank className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Pension salary sacrifice ({formatPenceAsGbp(result.totalAnnualEmployeePensionSacrificePence)}
              /yr) reduces Employer Class 1 NI by{' '}
              <strong>{formatPenceAsGbp(result.totalAnnualEmployerNiSavedBySacrificePence)}/year</strong>{' '}
              (15% saving) without double counting sacrificed pay.
            </span>
          </div>
        )}

        {/* 3 Headline KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#007958] bg-[#007958] p-4 text-white">
            <p className="text-xs font-medium text-white/90">Total Annual Cost to Employer</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
              {formatPenceAsGbp(result.totalAnnualCostToEmployerPence)}
            </p>
            <p className="mt-1.5 text-xs text-white/90">
              {formatPenceAsGbp(result.monthlyTotalCostPence)}/mo ·{' '}
              {formatPenceAsGbp(result.weeklyTotalCostPence)}/wk
              {result.totalEmployees > 1
                ? ` · ${formatPenceAsGbp(result.costPerEmployeeAnnualPence)}/staff`
                : ''}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4">
            <p className="text-xs font-medium text-[#475569]">Employer On-Costs Over Salary</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              +{formatPenceAsGbp(result.totalEmployerOnCostsAnnualPence)}
            </p>
            <p className="mt-1.5 text-xs text-[#475569]">
              <span className="font-semibold text-[#006B4E]">
                +{formatPercent(result.onCostPercentageOverGross)}
              </span>{' '}
              on-cost rate · Net NI: {formatPenceAsGbp(result.totalAnnualEmployerNiCombinedPence)}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] p-4">
            <p className="text-xs font-medium text-[#475569]">Workplace Pension Pot (ER + EE)</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(result.totalAnnualCombinedPensionPotPence)}
            </p>
            <p className="mt-1.5 text-xs text-[#475569]">
              Employer: {formatPenceAsGbp(result.totalAnnualEmployerPensionPence)} · Employee:{' '}
              {formatPenceAsGbp(result.totalAnnualEmployeePensionPence)}
            </p>
          </div>
        </div>

        {/* Multi-Group Breakdown Table */}
        {(result.staffGroups.length > 1 || result.totalEmployees > 1) && (
          <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full text-left text-xs sm:text-sm">
              <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Per-Group Employment Cost Breakdown (Before EA &amp; Levy)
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
                    Gross Pay
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    ER NI + 1A
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    ER Pension
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Group Total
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
                      {formatPenceAsGbp(grp.groupAnnualGrossPayPence)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(
                        grp.groupAnnualEmployerClass1NiBeforeAllowancePence +
                          grp.groupAnnualClass1ANiPence,
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(grp.groupAnnualEmployerPensionPence)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                      {formatPenceAsGbp(grp.groupAnnualTotalCostBeforeEaAndLevyPence)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Complete Cost Breakdown Table */}
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Detailed 2026/27 Cost to Employer Breakdown (Annualised)
            </caption>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Base gross annual salaries</td>
                <td className="px-4 py-2.5 text-right font-mono font-medium tabular-nums">
                  {formatPenceAsGbp(result.totalAnnualBaseSalariesPence)}
                </td>
              </tr>
              {result.totalAnnualBonusesPence > 0 && (
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">Annual bonuses / commission</td>
                  <td className="px-4 py-2.5 text-right font-mono font-medium tabular-nums">
                    {formatPenceAsGbp(result.totalAnnualBonusesPence)}
                  </td>
                </tr>
              )}
              {hasSacrifice && (
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">
                    NI-able payroll after employee pension sacrifice
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.totalAnnualNiAblePayrollPence)}{' '}
                    <span className="text-xs text-[#006B4E]">
                      (-{formatPenceAsGbp(result.totalAnnualEmployeePensionSacrificePence)} sacrificed)
                    </span>
                  </td>
                </tr>
              )}
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Gross Employer Class 1 NI (15% over £5,000 ST
                  {isSingleEmployee && primaryGroup ? `, Cat ${primaryGroup.category}` : ''})
                </td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(result.totalAnnualEmployerClass1NiBeforeAllowancePence)}
                </td>
              </tr>
              {(result.employmentAllowanceUsedPence > 0 || result.applyEmploymentAllowanceRequested) && (
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">
                    Employment Allowance offset (up to £10,500/yr)
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#006B4E]">
                    -{formatPenceAsGbp(result.employmentAllowanceUsedPence)}
                  </td>
                </tr>
              )}
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">Net Employer Class 1 NI payable</td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                  {formatPenceAsGbp(result.totalAnnualNetEmployerClass1NiPence)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Employer workplace pension contribution
                  {isSingleEmployee && primaryGroup
                    ? ` (on ${formatPenceAsGbp(primaryGroup.pensionableEarningsPerEmployeePence)} ${primaryGroup.pensionBasis === 'qualifying-earnings' ? 'qualifying earnings' : 'salary'})`
                    : ''}
                </td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                  {formatPenceAsGbp(result.totalAnnualEmployerPensionPence)}
                </td>
              </tr>
              {result.totalAnnualTaxableBenefitsPence > 0 && (
                <>
                  <tr>
                    <td className="px-4 py-2.5 text-[#475569]">
                      Taxable Benefits in Kind (cars, medical, etc.)
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(result.totalAnnualTaxableBenefitsPence)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-[#475569]">
                      Class 1A Employer NI on Benefits (15%)
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {formatPenceAsGbp(result.totalAnnualClass1ANiOnBenefitsPence)}
                    </td>
                  </tr>
                </>
              )}
              {result.totalAnnualNonTaxableOverheadsPence > 0 && (
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">
                    Non-NI overheads (equipment, software, workspace, training)
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.totalAnnualNonTaxableOverheadsPence)}
                  </td>
                </tr>
              )}
              {result.includeApprenticeshipLevy && (
                <tr>
                  <td className="px-4 py-2.5 text-[#475569]">
                    Apprenticeship Levy (0.5% on payroll above £3,000,000)
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(result.apprenticeshipLevyAnnualPence)}
                  </td>
                </tr>
              )}
              <tr className="bg-[#FAFBFD]">
                <td className="px-4 py-2.5 font-semibold text-[#172033]">
                  Total Annual Cost to Employer
                </td>
                <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-[#006B4E]">
                  {formatPenceAsGbp(result.totalAnnualCostToEmployerPence)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Period cost equivalents (monthly / 2-weekly / weekly)
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-xs sm:text-sm tabular-nums text-[#475569]">
                  {formatPenceAsGbp(result.monthlyTotalCostPence)} /{' '}
                  {formatPenceAsGbp(result.fortnightlyTotalCostPence)} /{' '}
                  {formatPenceAsGbp(result.weeklyTotalCostPence)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[#475569]">
                  Employee pension contribution (deducted from employee pay)
                </td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#475569]">
                  {formatPenceAsGbp(result.totalAnnualEmployeePensionPence)} (Total pot:{' '}
                  {formatPenceAsGbp(result.totalAnnualCombinedPensionPotPence)})
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Employment Allowance Status Summary */}
        <div className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4 text-xs leading-relaxed text-[#475569]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#006B4E]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#172033]">
              2026/27 Auto-Enrolment &amp; Employment Allowance Summary
            </p>
            <p className="mt-1">
              Qualifying earnings span £6,240 to £50,270/year (£120–£967/week), with statutory
              minimum contributions of 3% employer and 5% employee (8% total).{' '}
              {result.employmentAllowanceEligible ? (
                result.applyEmploymentAllowanceRequested ? (
                  <>
                    Employment Allowance reduces Class 1 Employer NI by{' '}
                    <strong className="text-[#172033]">
                      {formatPenceAsGbp(result.employmentAllowanceUsedPence)}
                    </strong>{' '}
                    ({formatPenceAsGbp(result.employmentAllowanceRemainingPence)} of £10,500
                    remaining for other payroll liabilities).
                  </>
                ) : (
                  'Eligible businesses can claim up to £10,500/year Employment Allowance once across total payroll.'
                )
              ) : (
                result.employmentAllowanceIneligibleReason
              )}
            </p>
          </div>
        </div>

        {/* Legal / Advice Disclaimer */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F4F7FA]/80 px-4 py-3 text-xs text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#006B4E]" aria-hidden="true" />
            <span>
              Illustrative payroll budget estimate using 2026/27 HMRC rules — not legal, tax, or
              employment advice.
            </span>
          </span>
        </div>

        {/* Contextual Next-Step Links */}
        <div className="grid gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/take-home-pay-calculator/"
            className="group flex min-h-[44px] items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-xs font-semibold text-[#172033] hover:border-[#005EB8] hover:text-[#005EB8]"
          >
            <span>Employee Take-Home Pay</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
          <Link
            href="/employer-ni-calculator/"
            className="group flex min-h-[44px] items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-xs font-semibold text-[#172033] hover:border-[#005EB8] hover:text-[#005EB8]"
          >
            <span>Dedicated Employer NI</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
          <Link
            href="/salary-sacrifice-calculator/"
            className="group flex min-h-[44px] items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-xs font-semibold text-[#172033] hover:border-[#005EB8] hover:text-[#005EB8]"
          >
            <span>Salary Sacrifice Savings</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
          <Link
            href="/national-insurance-calculator/"
            className="group flex min-h-[44px] items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-xs font-semibold text-[#172033] hover:border-[#005EB8] hover:text-[#005EB8]"
          >
            <span>National Insurance Rates</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
