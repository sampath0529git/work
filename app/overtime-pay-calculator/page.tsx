import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ExternalLink } from 'lucide-react';
import { OvertimePayCalculator } from '@/components/OvertimePayCalculator';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { JsonLd } from '@/components/seo/JsonLd';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { getCalculatorById, getCategoryBySlug, type CalculatorDefinition } from '@/data/routes';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { calculateOvertimePay } from '@/lib/calculations/hourly';
import { formatPenceAsGbp } from '@/lib/formatting/money';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { buildWebApplicationSchema, type FaqItem } from '@/lib/seo/schema';
import { MINIMUM_WAGE } from '@/lib/wage/config';

const id = 'overtime-pay';
const spec = KEYWORD_MAP[id];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

const OVERTIME_FAQS: FaqItem[] = [
  {
    question: 'How do you calculate overtime pay?',
    answer:
      'Multiply your base hourly pay rate by your contractual overtime multiplier (such as 1.5 for time-and-a-half or 2.0 for double-time) and then by the overtime hours worked. For example, £15.00/hr × 1.5 × 10 hours equals £225.00 gross overtime pay. UK law does not set a mandatory overtime rate above normal pay, so enhanced multipliers depend on your employment contract, while your average hourly rate across all hours worked must never fall below the National Minimum Wage.',
  },
  {
    question: 'How do I calculate overtime pay?',
    answer:
      'Enter your standard hourly rate (or annual salary and normal weekly hours), select your pay period, and add one or more overtime rows with hours and multipliers such as 1.25x, 1.33x, 1.5x, 2.0x, or a custom shift rate. Switch on 2026/27 tax deductions to see your net overtime kept after Income Tax, Class 1 National Insurance, pension, and student loan repayments, plus an automatic National Minimum Wage compliance check.',
  },
  {
    question: 'Is overtime taxed at a higher rate or affect my tax code?',
    answer:
      'Overtime is not subject to a special punitive tax rate — HMRC treats it as ordinary PAYE earnings alongside your normal wages using your existing tax code (typically 1257L in England, Wales and NI, or S1257L in Scotland). However, extra overtime earnings can push the top slice of your pay into the 40% higher rate band (above £50,270 in rUK) or trigger higher student loan deductions for that pay period.',
  },
  {
    question: 'What is the National Minimum Wage per hour for overtime in 2026/27?',
    answer:
      'Effective from 1 April 2026, UK statutory minimum hourly pay is £12.71/hr for workers aged 21 and over (National Living Wage), £10.85/hr for ages 18 to 20, £8.00/hr for under-18s above school leaving age, and £8.00/hr for eligible apprentices. Under HMRC minimum wage rules, your total pay divided by total hours worked (including unpaid or lower-paid overtime) in a pay reference period must stay at or above the statutory rate for your age.',
  },
  {
    question: 'How do student loan repayments apply to overtime pay in 2026/27?',
    answer:
      'Overtime pay increases your gross earnings assessed for student loans in the pay period you receive it. In 2026/27, repayments apply at 9% above the annual plan thresholds — Plan 1 (£26,900), Plan 2 (£29,385), Plan 4 Scotland (£33,795), and Plan 5 (£25,000) — plus 6% above £21,000 for Postgraduate Loans.',
  },
  {
    question: 'What are time-and-a-half and double-time overtime rates?',
    answer:
      'Time-and-a-half (1.5x) pays 150% of your standard hourly rate (for example, £18.00/hr becomes £27.00/hr), whereas double-time (2.0x) pays 200% (£36.00/hr). Other common UK contractual rates include time-and-a-quarter (1.25x) and time-and-a-third (1.33x) for evening, weekend, or bank holiday shifts.',
  },
  {
    question: 'Does regular overtime count towards UK holiday pay?',
    answer:
      'Yes. Under the Working Time Regulations and UK employment law, regular guaranteed or non-guaranteed overtime must generally be included in your normal remuneration when calculating holiday pay for the first 4 weeks of statutory annual leave. For irregular-hours and part-year workers, employers may calculate rolled-up holiday pay at 12.07% of qualifying earnings including overtime.',
  },
  {
    question: 'Can part-time or shift workers calculate overtime pay with custom rates?',
    answer:
      'Yes. Enter your part-time contracted weekly hours (for example, 20 or 22.5 hours/week) and add multiple rows to combine standard overtime with unsocial shift, night, or weekend multipliers. Depending on your contract, extra hours worked by a part-time employee may be paid at flat 1.0x until reaching full-time hours, or at an enhanced multiplier.',
  },
  {
    question: 'Do workplace pension contributions apply to overtime earnings?',
    answer:
      'That depends on whether your pension uses qualifying earnings or basic-pay pensionable pay under your employer scheme. Under UK auto-enrolment rules (8% minimum total: 5% employee including relief plus 3% employer), qualifying-earnings schemes deduct contributions from total gross pay including overtime within the qualifying band, and salary sacrifice saves both Income Tax and Class 1 NI.',
  },
  {
    question: 'Does overtime affect Statutory Sick Pay (SSP) or Maternity Pay (SMP)?',
    answer:
      'Regular overtime earned during the 8-week relevant calculation period increases your Average Weekly Earnings (AWE) used to determine eligibility and the initial 90% pay tier for Statutory Maternity Pay (SMP). From April 2026, SSP pays £123.25/week or 80% of AWE if lower from day one of sickness.',
  },
];

const SAMPLE_HOURLY_RATES = [12.71, 15, 18, 20, 25, 30];

function DefaultServerFallback({
  sampleGross,
  sampleNet,
  sampleRate,
}: {
  sampleGross: number;
  sampleNet: number;
  sampleRate: number;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09)] sm:p-6 lg:col-span-5">
        <p className="text-sm font-semibold text-[#172033]">
          Default illustration: £18.00/hr · 12 hrs at 1.5x
        </p>
        <p className="mt-2 text-sm text-[#475569]">
          Enter your hourly pay rate or annual salary, add one or more overtime shift multipliers, and review 2026/27 PAYE tax, NI, student loan, and minimum wage checks.
        </p>
      </div>
      <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09)] sm:p-6 lg:col-span-7">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#006B4E]">
          2026/27 Gross &amp; Net Overtime Estimate
        </p>
        <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#172033] sm:text-3xl">
          {formatPenceAsGbp(sampleGross)}{' '}
          <span className="font-sans text-base font-medium text-[#475569]">gross overtime</span>
        </p>
        <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#006B4E]">
          Estimated net kept: {formatPenceAsGbp(sampleNet)} · Overtime rate:{' '}
          {formatPenceAsGbp(sampleRate)}/hr
        </p>
      </div>
    </div>
  );
}

export default function OvertimePayCalculatorPage() {
  const calc = getCalculatorById(id);
  const primaryCat = calc ? getCategoryBySlug(calc.primaryCategory) : undefined;
  const relatedCalculators = (calc?.relatedIds ?? [])
    .map((relId) => getCalculatorById(relId))
    .filter((item): item is CalculatorDefinition => Boolean(item));

  // Engine-computed worked examples for 2026/27
  const exDefault = calculateOvertimePay({
    baseHourlyRatePence: 18_00,
    normalHoursPerWeek: 37.5,
    overtimeHours: 12,
    multiplier: 1.5,
    regularAnnualSalaryPence: 35_100_00,
    includeEstimatedTaxImpact: true,
    region: 'rUK',
  });

  const exStandard10h = calculateOvertimePay({
    baseHourlyRatePence: 18_00,
    normalHoursPerWeek: 37.5,
    overtimeHours: 10,
    multiplier: 1.5,
    regularAnnualSalaryPence: 35_000_00,
    includeEstimatedTaxImpact: true,
    region: 'rUK',
  });

  const exMixedShifts = calculateOvertimePay({
    baseHourlyRatePence: 18_00,
    basePayMode: 'salary',
    regularAnnualSalaryPence: 35_000_00,
    normalHoursPerWeek: 37.5,
    overtimeHours: 12,
    multiplier: 1.5,
    entries: [
      { label: 'Weekday 1.5x', hours: 8, multiplier: 1.5 },
      { label: 'Sunday 2.0x', hours: 4, multiplier: 2.0 },
    ],
    period: 'monthly',
    includeEstimatedTaxImpact: true,
    region: 'rUK',
  });

  const exHigherRate = calculateOvertimePay({
    baseHourlyRatePence: 28_00,
    normalHoursPerWeek: 37.5,
    overtimeHours: 10,
    multiplier: 1.5,
    regularAnnualSalaryPence: 54_600_00,
    includeEstimatedTaxImpact: true,
    region: 'rUK',
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
      <JsonLd
        data={buildWebApplicationSchema({
          name: calc?.name ?? 'Overtime Pay Calculator',
          description: spec.metaDescription,
          url: spec.url,
        })}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', url: '/' },
          { name: 'Calculators', url: '/calculators/' },
          { name: primaryCat?.name ?? 'Salary & Pay Calculators', url: primaryCat?.url ?? '/salary-pay-calculators/' },
          { name: calc?.name ?? 'Overtime Pay Calculator', url: spec.url },
        ]}
      />

      {/* Page Header */}
      <header className="mb-4 sm:mb-6">
        <p className="text-xs font-semibold text-[#006B4E] sm:text-sm">
          {primaryCat?.name ?? 'Salary & Pay Calculators'} · 2026/27 UK Tax Year (6 April 2026 – 5 April 2027)
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172033] sm:mt-2 sm:text-4xl">
          {spec.h1}
        </h1>
        <CollapsibleIntro className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#475569] sm:mt-3 sm:text-base">
          <p>
            Use our free 2026/27 <strong className="font-semibold text-[#172033]">overtime pay calculator</strong> to work out gross overtime earnings and estimated take-home pay after UK Income Tax, Class 1 National Insurance, pension deductions, and student loans. Built as a dedicated <strong className="font-semibold text-[#172033]">overtime pay calculator UK</strong> employees, shift workers, and payroll teams can use with hourly rates or annual salaries, multiple custom multipliers, holiday pay accrual, and age-banded National Minimum Wage checks.
          </p>
        </CollapsibleIntro>
      </header>

      {/* Interactive Overtime Calculator */}
      <div className="mb-10 sm:mb-12">
        <Suspense
          fallback={
            <DefaultServerFallback
              sampleGross={exDefault.grossOvertimePayPence}
              sampleNet={exDefault.estimatedNetOvertimePayPence}
              sampleRate={exDefault.overtimeHourlyRatePence}
            />
          }
        >
          <OvertimePayCalculator />
        </Suspense>
      </div>

      {/* Editorial Guide Sections (Strict H1 -> H2 -> H3 Hierarchy) */}
      <div className="space-y-8">
        <section
          aria-labelledby="how-to-calculate-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09)] sm:p-8"
        >
          <h2 id="how-to-calculate-heading" className="text-2xl font-bold text-[#172033]">
            How to Calculate Overtime Pay in the UK (2026/27)
          </h2>
          <p className="mt-3 max-w-4xl text-sm leading-relaxed text-[#172033]">
            The core formula used by any <strong className="font-semibold">overtime pay rate calculator</strong> is straightforward: multiply your standard base hourly rate by your contractual multiplier, then multiply by the number of overtime hours worked:
          </p>
          <p className="mt-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 font-mono text-sm font-semibold text-[#006B4E]">
            Overtime Pay = Base Hourly Rate × Overtime Multiplier × Overtime Hours
          </p>
          <p className="mt-3 max-w-4xl text-sm leading-relaxed text-[#475569]">
            Under UK employment law, there is no statutory right to be paid extra for overtime or to receive an enhanced multiplier — overtime pay depends entirely on your employment contract or staff handbook. However, your average pay across all hours worked in a pay reference period must always meet the statutory National Minimum Wage for your age group.
          </p>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-base font-bold text-[#172033]">
                Overtime Rate Multipliers &amp; Unsocial Shift Premiums
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                Contracts typically specify tiered rates depending on when extra hours are worked: flat rate (1.0x) for additional daytime hours, time-and-a-quarter (1.25x) or time-and-a-third (1.33x) for early/late unsocial shifts, time-and-a-half (1.5x) for weekday or Saturday overtime, and double-time (2.0x) for Sundays or bank holidays. You can combine up to 6 rows in our <strong className="font-semibold text-[#172033]">pay overtime calculator</strong> using custom multipliers.
              </p>
            </div>
            <div>
              <h3 className="text-base font-bold text-[#172033]">
                Converting an Annual Salary to an Overtime Hourly Rate
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                If you are salaried rather than paid by the hour, switch the base pay toggle above to Annual salary and enter your contracted weekly hours (typically 35, 37.5, 39, or 40). Your standard hourly rate is derived as{' '}
                <span className="font-mono text-xs font-semibold text-[#172033]">
                  Annual Salary ÷ (Weekly Hours × 52)
                </span>
                . Need a full breakdown excluding paid holiday weeks? Try our{' '}
                <Link
                  href="/salary-to-hourly-rate-calculator/"
                  className="font-semibold text-[#005EB8] hover:underline"
                >
                  Salary to Hourly Rate Calculator
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

        {/* Common Contractual Rates Reference Table */}
        <section
          aria-labelledby="common-rates-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09)] sm:p-8"
        >
          <h2 id="common-rates-heading" className="text-2xl font-bold text-[#172033]">
            Common Contractual Overtime Rates per Hour (2026/27)
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-[#475569]">
            Quick reference showing hourly overtime pay from the April 2026 National Living Wage (£{MINIMUM_WAGE.current.nlw21Plus.toFixed(2)}/hr) up to £30.00/hr across standard UK multipliers.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="py-2.5 pr-4">Base Hourly Rate (1.0x)</th>
                  <th scope="col" className="py-2.5 px-3 text-right">1.25x (Quarter)</th>
                  <th scope="col" className="py-2.5 px-3 text-right">1.33x (Third)</th>
                  <th scope="col" className="py-2.5 px-3 text-right">1.5x (Time &amp; a Half)</th>
                  <th scope="col" className="py-2.5 pl-3 text-right">2.0x (Double Time)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] font-mono tabular-nums">
                {SAMPLE_HOURLY_RATES.map((rate) => {
                  const pence = Math.round(rate * 100);
                  return (
                    <tr key={rate}>
                      <td className="py-2.5 pr-4 font-semibold text-[#172033]">
                        {formatPenceAsGbp(pence)}/hr
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#475569]">
                        {formatPenceAsGbp(Math.round(pence * 1.25))}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#475569]">
                        {formatPenceAsGbp(Math.round(pence * 1.33))}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-[#006B4E]">
                        {formatPenceAsGbp(Math.round(pence * 1.5))}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-semibold text-[#172033]">
                        {formatPenceAsGbp(pence * 2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Engine-Computed Worked Examples */}
        <section
          aria-labelledby="worked-examples-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09)] sm:p-8"
        >
          <h2 id="worked-examples-heading" className="text-2xl font-bold text-[#172033]">
            2026/27 Worked Overtime Examples (Gross &amp; Net Pay)
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-[#475569]">
            All worked examples below are computed directly by our 2026/27 UK payroll engine on standard tax code 1257L (England, Wales &amp; Northern Ireland).
          </p>

          <div className="mt-5 grid gap-6 lg:grid-cols-3">
            <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 p-4 sm:p-5">
              <p className="text-xs font-semibold text-[#006B4E]">Basic Rate Earner (20% + 8% NI)</p>
              <h3 className="mt-1 text-base font-bold text-[#172033]">
                10 hrs at 1.5x on £18.00/hr (£35k salary)
              </h3>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#475569]">Overtime hourly rate</dt>
                  <dd className="font-mono font-semibold text-[#172033]">
                    {formatPenceAsGbp(exStandard10h.overtimeHourlyRatePence)}/hr
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#475569]">Gross overtime pay</dt>
                  <dd className="font-mono font-semibold text-[#172033]">
                    {formatPenceAsGbp(exStandard10h.grossOvertimePayPence)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#475569]">Marginal Tax (20%) &amp; NI (8%)</dt>
                  <dd className="font-mono text-[#DC2626]">
                    -{formatPenceAsGbp(exStandard10h.estimatedExtraTaxPence + exStandard10h.estimatedExtraNiPence)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold text-[#006B4E]">
                  <dt>Net overtime kept</dt>
                  <dd className="font-mono">
                    {formatPenceAsGbp(exStandard10h.estimatedNetOvertimePayPence)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 p-4 sm:p-5">
              <p className="text-xs font-semibold text-[#006B4E]">Multi-Rate Monthly Shift Overtime</p>
              <h3 className="mt-1 text-base font-bold text-[#172033]">
                8h at 1.5x + 4h at 2.0x (£35k salary)
              </h3>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#475569]">Derived base rate (37.5h)</dt>
                  <dd className="font-mono font-semibold text-[#172033]">
                    {formatPenceAsGbp(exMixedShifts.effectiveBaseHourlyRatePence)}/hr
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#475569]">Gross monthly overtime</dt>
                  <dd className="font-mono font-semibold text-[#172033]">
                    {formatPenceAsGbp(exMixedShifts.grossOvertimePayPence)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#475569]">Monthly marginal Tax &amp; NI</dt>
                  <dd className="font-mono text-[#DC2626]">
                    -{formatPenceAsGbp(exMixedShifts.estimatedExtraTaxPence + exMixedShifts.estimatedExtraNiPence)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold text-[#006B4E]">
                  <dt>Monthly net overtime kept</dt>
                  <dd className="font-mono">
                    {formatPenceAsGbp(exMixedShifts.estimatedNetOvertimePayPence)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 p-4 sm:p-5">
              <p className="text-xs font-semibold text-[#006B4E]">Higher Rate Earner (40% + 2% NI)</p>
              <h3 className="mt-1 text-base font-bold text-[#172033]">
                10 hrs at 1.5x on £28.00/hr (£54.6k base)
              </h3>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#475569]">Overtime hourly rate</dt>
                  <dd className="font-mono font-semibold text-[#172033]">
                    {formatPenceAsGbp(exHigherRate.overtimeHourlyRatePence)}/hr
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#475569]">Gross overtime pay</dt>
                  <dd className="font-mono font-semibold text-[#172033]">
                    {formatPenceAsGbp(exHigherRate.grossOvertimePayPence)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#475569]">Marginal Tax (40%) &amp; NI (2%)</dt>
                  <dd className="font-mono text-[#DC2626]">
                    -{formatPenceAsGbp(exHigherRate.estimatedExtraTaxPence + exHigherRate.estimatedExtraNiPence)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold text-[#006B4E]">
                  <dt>Net overtime kept</dt>
                  <dd className="font-mono">
                    {formatPenceAsGbp(exHigherRate.estimatedNetOvertimePayPence)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* Tax, NI, Student Loan & Pension Section */}
        <section
          aria-labelledby="tax-ni-heading"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09)] sm:p-8"
        >
          <h2 id="tax-ni-heading" className="text-2xl font-bold text-[#172033]">
            Tax, National Insurance, Pension &amp; Student Loans on Overtime (2026/27)
          </h2>
          <p className="mt-2 max-w-4xl text-sm leading-relaxed text-[#475569]">
            When used as an <strong className="font-semibold text-[#172033]">overtime pay calculator with taxes</strong>, this tool stacks your overtime on top of your regular earnings so you see the exact marginal deduction slice — rather than estimating tax on overtime in isolation.
          </p>

          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <div>
              <h3 className="text-base font-bold text-[#172033]">
                Income Tax &amp; PAYE Tax Codes
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                For 2026/27, the standard Personal Allowance is £12,570 (code 1257L). In England, Wales and Northern Ireland, basic rate is 20% (£12,571–£50,270), higher rate is 40% (£50,271–£125,140), and additional rate is 45% over £125,140, with Personal Allowance tapering by £1 per £2 earned above £100,000. Scottish taxpayers (code S1257L) pay progressive rates from 19% up to 48%.
              </p>
            </div>

            <div>
              <h3 className="text-base font-bold text-[#172033]">
                Class 1 Employee National Insurance
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                Class 1 Employee NI is assessed per pay period at 8% on earnings between the Primary Threshold (£12,570/yr, £1,048/mo, £242/wk) and Upper Earnings Limit (£50,270/yr, £4,189/mo, £967/wk), dropping to 2% above the Upper Earnings Limit. Because NI does not roll over cumulatively across pay periods, a large one-off overtime month can temporarily fall partly in the 2% upper band.
              </p>
            </div>

            <div>
              <h3 className="text-base font-bold text-[#172033]">
                Student Loans &amp; Workplace Pensions
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                Our <strong className="font-semibold text-[#172033]">overtime pay tax calculator</strong> models 2026/27 repayments at 9% above Plan 1 (£26,900), Plan 2 (£29,385), Plan 4 (£33,795), and Plan 5 (£25,000), plus 6% above £21,000 for Postgraduate Loans. You can also test Net Pay, Relief at Source, or Salary Sacrifice pensions — salary sacrifice lowers taxable pay, NI, and student loan deductions on your overtime.
              </p>
            </div>
          </div>
        </section>

        {/* Holiday Pay & NMW Section */}
        <div className="grid gap-8 lg:grid-cols-2">
          <section
            aria-labelledby="holiday-pay-heading"
            className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09)] sm:p-8"
          >
            <h2 id="holiday-pay-heading" className="text-xl font-bold text-[#172033]">
              Overtime Holiday Pay Calculator UK &amp; Statutory Rules
            </h2>
            <h3 className="mt-4 text-sm font-bold text-[#172033]">
              Regular Overtime in Holiday Pay (Working Time Regulations)
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
              If you work regular guaranteed or non-guaranteed overtime, UK employment regulations generally require employers to include that overtime when calculating normal remuneration for your first 4 weeks of statutory annual leave (typically averaged over a 52-week reference period).
            </p>
            <h3 className="mt-4 text-sm font-bold text-[#172033]">
              12.07% Rolled-Up Holiday Pay &amp; SSP / SMP Impact
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
              Acting as an <strong className="font-semibold text-[#172033]">overtime holiday pay calculator UK</strong> reference, our results show the 12.07% statutory accrual equivalent (5.6 ÷ 46.4 weeks) applicable to irregular-hours and part-year workers. Regular overtime in the 8-week qualifying window also boosts Average Weekly Earnings for Statutory Sick Pay (£123.25/wk or 80% of AWE from April 2026) and Statutory Maternity Pay (90% for the first 6 weeks). Check your full leave entitlement in the{' '}
              <Link
                href="/annual-leave-calculator/"
                className="font-semibold text-[#005EB8] hover:underline"
              >
                Annual Leave Calculator
              </Link>
              .
            </p>
          </section>

          <section
            aria-labelledby="nmw-heading"
            className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09)] sm:p-8"
          >
            <h2 id="nmw-heading" className="text-xl font-bold text-[#172033]">
              National Minimum Wage Compliance (Effective 1 April 2026)
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Even if overtime is unpaid or paid at a flat rate, your total pay divided by total hours worked in the pay reference period must at least equal your 2026/27 statutory minimum hourly rate:
            </p>

            <dl className="mt-4 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-medium text-[#172033]">Aged 21 and over (National Living Wage)</dt>
                <dd className="font-mono font-bold text-[#006B4E]">
                  £{MINIMUM_WAGE.current.nlw21Plus.toFixed(2)}/hr
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-medium text-[#172033]">Aged 18 to 20</dt>
                <dd className="font-mono font-bold text-[#172033]">
                  £{MINIMUM_WAGE.current.age18to20.toFixed(2)}/hr
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-medium text-[#172033]">Under 18 (above school leaving age)</dt>
                <dd className="font-mono font-bold text-[#172033]">
                  £{MINIMUM_WAGE.current.under18.toFixed(2)}/hr
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-medium text-[#172033]">Apprentice (under 19 or first year)</dt>
                <dd className="font-mono font-bold text-[#172033]">
                  £{MINIMUM_WAGE.current.apprentice.toFixed(2)}/hr
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-xs leading-relaxed text-[#475569]">
              Compare full-time and part-time hourly rates across our{' '}
              <Link
                href="/hourly-wage-calculator/"
                className="font-semibold text-[#005EB8] hover:underline"
              >
                Hourly Wage Calculator
              </Link>
              ,{' '}
              <Link
                href="/part-time-salary-calculator/"
                className="font-semibold text-[#005EB8] hover:underline"
              >
                Part-Time Salary Calculator
              </Link>
              , and{' '}
              <Link
                href="/student-loan-repayment-calculator/"
                className="font-semibold text-[#005EB8] hover:underline"
              >
                Student Loan Calculator
              </Link>
              .
            </p>
          </section>
        </div>

        {/* FAQs with FAQPage JSON-LD */}
        <FaqSection faqs={OVERTIME_FAQS} />

        {/* Related Calculators & Official GOV.UK Sources */}
        <div className="grid gap-8 border-t border-[#E2E8F0] pt-10 lg:grid-cols-12">
          <RelatedCalculatorsSection
            items={relatedCalculators.map((rel) => ({
              id: rel.id,
              href: rel.url,
              title: rel.name,
              summary: rel.summary,
              categorySlug: rel.primaryCategory,
            }))}
            columns={2}
            className="min-w-0 lg:col-span-7"
          />

          <section aria-labelledby="sources-heading" className="min-w-0 lg:col-span-5">
            <h2 id="sources-heading" className="text-xl font-bold text-[#172033]">
              Official UK Sources (2026/27)
            </h2>
            <ul className="mt-4 space-y-2.5 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(23,32,51,0.08)] sm:p-5">
              {[
                {
                  label: 'GOV.UK: Overtime — your rights',
                  url: 'https://www.gov.uk/overtime-your-rights',
                },
                {
                  label: 'GOV.UK: National Minimum Wage and Living Wage rates',
                  url: 'https://www.gov.uk/national-minimum-wage-rates',
                },
                {
                  label: 'GOV.UK: Income Tax rates and Personal Allowances',
                  url: 'https://www.gov.uk/income-tax-rates',
                },
                {
                  label: 'GOV.UK: Repaying your student loan — thresholds',
                  url: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay',
                },
                {
                  label: 'GOV.UK: Holiday entitlement and overtime pay',
                  url: 'https://www.gov.uk/holiday-entitlement-rights',
                },
              ].map((src) => (
                <li key={src.url}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-[#005EB8] hover:underline underline-offset-4"
                  >
                    <span>{src.label}</span>
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Standard Disclaimer */}
        <aside
          aria-label="Calculator disclaimer"
          className="rounded-xl border border-[#E2E8F0]/90 bg-white/75 p-4 text-xs leading-relaxed text-[#475569] backdrop-blur-md sm:p-5"
        >
          <p>
            <strong className="text-[#172033]">Estimate Disclaimer:</strong> This overtime pay calculator provides estimates for the 2026/27 UK tax year for general informational purposes only. Actual take-home pay may differ depending on employer payroll software, non-cumulative NI timing, pensionable pay definitions, or HMRC notices of coding. It is not tax, payroll, financial, or legal advice.
          </p>
        </aside>
      </div>
    </main>
  );
}
