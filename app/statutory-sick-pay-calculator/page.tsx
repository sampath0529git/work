import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { StatutorySickPayCalculator } from '@/components/calculators/StatutorySickPayCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateStatutorySickPay,
  type SspResult,
} from '@/lib/calculations/statutoryPay';
import { formatPenceAsGbp } from '@/lib/formatting/money';
import { buildPageMetadata } from '@/lib/seo/metadata';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  type FaqItem,
} from '@/lib/seo/schema';

const spec = KEYWORD_MAP['statutory-sick-pay'];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

// Engine-computed 2026/27 SSP worked examples for SSR content, tables, and fallback rendering
const WORKED_STANDARD = calculateStatutorySickPay({
  averageWeeklyEarningsPence: 450_00,
  qualifyingDaysPerWeek: 5,
  sickDaysInPeriod: 5,
});

const WORKED_LOW_EARNER = calculateStatutorySickPay({
  averageWeeklyEarningsPence: 100_00,
  qualifyingDaysPerWeek: 5,
  sickDaysInPeriod: 5,
});

const WORKED_PART_TIME_3D = calculateStatutorySickPay({
  averageWeeklyEarningsPence: 185_00,
  qualifyingDaysPerWeek: 3,
  sickDaysInPeriod: 3,
});

const WORKED_8_WEEK_TOTAL = calculateStatutorySickPay({
  averageWeeklyEarningsPence: 2_400_00,
  earningsInputMode: 'eight-week-total',
  qualifyingDaysPerWeek: 5,
  sickDaysInPeriod: 10,
});

const WORKED_LINKED_SPELL = calculateStatutorySickPay({
  averageWeeklyEarningsPence: 450_00,
  qualifyingDaysPerWeek: 5,
  sickDaysInPeriod: 20,
  isLinkedPeriod: true,
  priorLinkedSspWeeksUsed: 10,
});

const WORKED_MAX_28_WEEKS = calculateStatutorySickPay({
  averageWeeklyEarningsPence: 450_00,
  qualifyingDaysPerWeek: 5,
  sickDaysInPeriod: 140,
});

// Strictly uses ONLY the 2 supplied question keywords in the FAQ section
const SSP_FAQS: FaqItem[] = [
  {
    question: 'How is statutory sick pay calculated?',
    answer:
      'Under UK 2026/27 rules effective 6 April 2026, Statutory Sick Pay (SSP) equals the lower of £123.25 per week or 80% of your average weekly earnings (AWE). The Lower Earnings Limit and 3-day waiting period have both been removed, so eligible employees receive SSP from Day 1 across qualifying work days for up to 28 weeks.',
  },
  {
    question: 'How to calculate statutory sick pay?',
    answer:
      'First divide your gross earnings from the 8 weeks before sickness by 8 to find your AWE, then take 80% of that figure or £123.25 per week, whichever is lower. Divide your weekly SSP rate by the number of qualifying days you normally work each week, and multiply by the qualifying sick days missed.',
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Employment Calculators', url: '/employment-calculators/' as const },
  { name: 'Statutory Sick Pay Calculator', url: '/statutory-sick-pay-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    title: 'Take Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Check how weekly earnings and SSP affect PAYE Income Tax and National Insurance.',
  },
  {
    title: 'Maternity Pay Calculator',
    href: '/maternity-pay-calculator/' as const,
    summary: 'Estimate 2026/27 Statutory Maternity Pay (90% AWE for 6 weeks, then £194.32/wk).',
  },
  {
    title: 'Annual Leave Calculator',
    href: '/annual-leave-calculator/' as const,
    summary: 'Check how 5.6 weeks statutory holiday accrues alongside sickness absence.',
  },
  {
    title: 'National Insurance Calculator',
    href: '/national-insurance-calculator/' as const,
    summary: 'Calculate Class 1 employee and secondary employer NI thresholds for 2026/27.',
  },
];

const OFFICIAL_SSP_SOURCES = [
  {
    label: 'GOV.UK: Statutory Sick Pay (SSP) overview & April 2026 rules',
    url: 'https://www.gov.uk/statutory-sick-pay',
  },
  {
    label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027',
    url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
  },
  {
    label: 'GOV.UK: Manually calculate your employee’s SSP payments',
    url: 'https://www.gov.uk/guidance/statutory-sick-pay-manually-calculate-your-employees-payments',
  },
  {
    label: 'ACAS: Checking sick pay & Statutory Sick Pay (SSP)',
    url: 'https://www.acas.org.uk/checking-sick-pay/statutory-sick-pay-ssp',
  },
];

const UK_SSP_RULES_2026_27 = [
  {
    rule: '2026/27 Flat Weekly SSP Maximum',
    figure: '£123.25 / week',
    detail: 'Applies from 6 April 2026 to 5 April 2027 where 80% of AWE equals or exceeds £123.25',
  },
  {
    rule: '80% Earnings Cap (Lower Earners)',
    figure: '80% of AWE',
    detail: 'Paid when 80% of average weekly earnings is below £123.25 (e.g. £100/wk AWE → £80/wk)',
  },
  {
    rule: 'Lower Earnings Limit (LEL)',
    figure: 'Removed (6 Apr 2026)',
    detail: 'All eligible employees now qualify regardless of how low their weekly earnings are',
  },
  {
    rule: 'Waiting Days Before SSP Starts',
    figure: '0 days (Day-1 pay)',
    detail: 'Previous 3-day unpaid waiting period abolished on 6 April 2026',
  },
  {
    rule: 'Maximum SSP Duration',
    figure: '28 weeks (£3,451 max)',
    detail: '28 × £123.25 = £3,451.00 across one spell or linked spells separated by ≤ 8 weeks',
  },
  {
    rule: 'Daily SSP Formula',
    figure: 'Weekly SSP ÷ Q-Days',
    detail: 'Example: £123.25 ÷ 5 qualifying days = £24.65 per qualifying sick day',
  },
  {
    rule: 'Employer Recovery from HMRC',
    figure: 'Not reclaimable',
    detail: 'Employers fund SSP directly (Employment Allowance offsets Employer NI, not SSP)',
  },
];

function DefaultSspFallback({ result }: { result: SspResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 UK Statutory Sick Pay illustration (£450/wk AWE, 5 qualifying days/wk, 5
        sick days)
      </p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">Total SSP payable</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatPenceAsGbp(result.totalSspPayablePence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Weekly SSP rate</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.weeklySspPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Daily SSP rate</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.dailySspPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-3">
          <dt className="text-xs text-[#475569]">Waiting days</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {result.waitingDaysApplied} days
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function StatutorySickPayCalculatorPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
      <JsonLd
        data={[
          buildWebApplicationSchema({
            name: spec.h1,
            description: spec.metaDescription,
            url: spec.url,
          }),
          buildBreadcrumbSchema(BREADCRUMB_ITEMS),
          buildFaqSchema(SSP_FAQS),
        ]}
      />

      {/* Visible Breadcrumb Trail */}
      <nav aria-label="Breadcrumb" className="mb-3 sm:mb-5">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[#475569] sm:text-sm">
          {BREADCRUMB_ITEMS.map((item, index) => {
            const isLast = index === BREADCRUMB_ITEMS.length - 1;
            return (
              <li key={item.url} className="inline-flex items-center gap-1.5">
                {index > 0 && (
                  <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-[#475569]" />
                )}
                {isLast ? (
                  <span aria-current="page" className="font-semibold text-[#172033]">
                    {item.name}
                  </span>
                ) : (
                  <Link
                    href={item.url}
                    className="rounded-sm underline-offset-4 hover:text-[#005EB8] hover:underline focus-visible:outline-2 focus-visible:outline-[#005EB8]"
                  >
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Header, H1 & >300 Words Pre-Calculator UK SSP Guidance */}
      <header className="mb-4 sm:mb-6">
        <div>
          <p className="text-xs font-semibold text-[#006B4E] sm:text-sm">
            Last reviewed: 6 April 2026 · UK Tax Year 2026/27 (Employment Rights Act Day-1 SSP Rules)
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172033] sm:mt-2 sm:text-4xl">
            {spec.h1}
          </h1>
          <CollapsibleIntro className="mt-2.5 max-w-4xl text-sm leading-relaxed text-[#475569] sm:mt-3 sm:text-base">
            <p>
              Use our free <strong className="font-semibold text-[#172033]">sick pay calculator</strong>{' '}
              to check 2026/27 UK Statutory Sick Pay (SSP) eligibility, weekly and daily rates, and
              total payable amounts from Day 1 of illness. Designed as an up-to-date{' '}
              <strong className="font-semibold text-[#172033]">statutory sick pay calculator</strong>{' '}
              for employees, agency workers, zero-hours staff, and payroll teams, it applies the 6
              April 2026 reforms—paying the lower of £123.25 per week or 80% of average weekly
              earnings (AWE) with zero waiting days and no Lower Earnings Limit.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm leading-relaxed text-[#475569] backdrop-blur-md">
                <p className="font-semibold text-[#172033]">
                  How to use this sick pay calculator UK tool
                </p>
                <p className="mt-1.5">
                  Start by entering your Average Weekly Earnings (AWE), your total gross pay over the 8
                  weeks prior to sickness, or your annual salary so our{' '}
                  <strong className="font-medium text-[#172033]">sick pay calculator uk</strong> engine
                  computes your exact 80% benchmark. Next, select your employment status and enter your
                  contracted qualifying days per week (1–7) along with total qualifying sick days missed
                  to <strong className="font-medium text-[#172033]">calculate statutory sick pay</strong>{' '}
                  accurate to the penny.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm leading-relaxed text-[#475569] backdrop-blur-md">
                <p className="font-semibold text-[#172033]">
                  Linked 8-week spells, 28-week limits &amp; company sick pay
                </p>
                <p className="mt-1.5">
                  When <strong className="font-medium text-[#172033]">calculating statutory sick pay</strong>{' '}
                  for repeat absences, tick the linked-spell option if an earlier SSP spell ended within
                  8 weeks so prior paid weeks are deducted from your 28-week statutory cap. You can
                  also add contractual daily sick pay to compare employer top-ups, and read our{' '}
                  <Link
                    href="/blog/uk-holiday-entitlement-and-ssp-rules-2026-27/"
                    className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
                  >
                    2026/27 UK Holiday Entitlement &amp; SSP Rules Guide
                  </Link>
                  .
                </p>
              </div>
            </div>
          </CollapsibleIntro>
        </div>
      </header>

      {/* Interactive Statutory Sick Pay Calculator Above the Fold */}
      <section aria-label="Statutory sick pay calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[540px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md sm:p-5">
            <p className="font-semibold">
              JavaScript is required to edit inputs live. Default 2026/27 SSP illustration (£450/wk
              AWE, 5 qualifying days/wk, 5 sick days):
            </p>
            <p className="mt-1 text-[#475569]">
              Weekly SSP rate: {formatPenceAsGbp(WORKED_STANDARD.weeklySspPence)} · Daily SSP rate:{' '}
              {formatPenceAsGbp(WORKED_STANDARD.dailySspPence)} · Waiting days:{' '}
              {WORKED_STANDARD.waitingDaysApplied} · Total SSP payable:{' '}
              {formatPenceAsGbp(WORKED_STANDARD.totalSspPayablePence)}.
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultSspFallback result={WORKED_STANDARD} />}>
          <StatutorySickPayCalculator />
        </Suspense>
      </section>

      {/* Overview Cards */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="ssp-calculation-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="ssp-calculation-heading" className="text-xl font-bold text-[#172033]">
            How Statutory Sick Pay Is Calculated in 2026/27
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              For the 2026/27 tax year (6 April 2026 – 5 April 2027), our{' '}
              <strong className="text-[#172033]">statutory sick pay calculator</strong> computes
              your weekly rate as the lower of <strong className="text-[#172033]">£123.25</strong>{' '}
              or <strong className="text-[#172033]">80% of Average Weekly Earnings (AWE)</strong>.
              Because the previous 3-day waiting rule and Lower Earnings Limit have been removed,
              even low-paid part-time staff qualify immediately from Day 1.
            </p>
            <p>
              Every currency calculation runs in integer pence using Decimal.js with nearest-penny
              half-up rounding. Your weekly rate is divided by your contracted qualifying days per
              week (for example, 5 days gives £24.65/day at full rate, or 3 days gives £41.08/day).
            </p>
          </div>
        </section>

        <section
          aria-labelledby="ssp-eligibility-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="ssp-eligibility-heading" className="text-xl font-bold text-[#172033]">
            Eligibility Criteria, Qualifying Days &amp; Employment Status
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            Employees, PAYE workers, agency workers, and zero-hours staff whose employer deducts
            Class 1 National Insurance qualify for SSP from the first qualifying day of illness,
            provided they notify their employer within the company deadline and provide a fit note
            after 7 calendar days off.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#172033]">
            Self-employed workers &amp; contractual occupational sick pay
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
            Strictly self-employed sole traders do not have an employer and cannot claim SSP;
            check Employment and Support Allowance (ESA) on GOV.UK instead. Many employers also
            provide occupational (company) sick pay above statutory SSP—where contractual pay
            applies, SSP is included within that total rather than paid on top.
          </p>
        </section>
      </div>

      {/* Section: 2026/27 Verified UK SSP Rules Table */}
      <section aria-labelledby="ssp-table-heading" className="mt-12">
        <h2 id="ssp-table-heading" className="text-2xl font-bold text-[#172033]">
          Weekly Rate, 28-Week Payment Period &amp; Employer Rules (2026/27)
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Verified GOV.UK and ACAS Statutory Sick Pay thresholds effective 6 April 2026:
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              2026/27 UK Statutory Sick Pay Rates, Thresholds &amp; Employer Rules
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  SSP Rule / Threshold
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-2.5 text-right">
                  2026/27 Figure
                </th>
                <th scope="col" className="px-4 py-2.5">
                  How It Applies
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {UK_SSP_RULES_2026_27.map((row) => (
                <tr key={row.rule}>
                  <td className="px-4 py-2.5 font-semibold">{row.rule}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-[#006B4E]">
                    {row.figure}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[#475569]">{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section: Linked Spells & Employer Funding */}
      <section aria-labelledby="ssp-linked-heading" className="mt-12">
        <h2 id="ssp-linked-heading" className="text-2xl font-bold text-[#172033]">
          Linked Sickness Periods, Average Weekly Earnings &amp; Employer Costs
        </h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6">
            <h3 className="text-lg font-bold text-[#172033]">
              How 8-week linked sickness spells &amp; 28-week limits work
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Separate spells of sickness that last at least one qualifying day and are separated by
              8 weeks (56 calendar days) or less count as linked periods of incapacity for work.
              Linked periods share one cumulative 28-week statutory cap (up to a 3-year overall
              chain), after which employees transition to the SSP1 form and Employment and Support
              Allowance (ESA).
            </p>
            <ul className="mt-3 space-y-2 text-xs text-[#172033]">
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                AWE = Gross Earnings in 8-Week Relevant Period ÷ 8
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Weekly SSP = min(£123.25, 80% × AWE)
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Total SSP = (Weekly SSP × Payable Qualifying Days) ÷ Q-Days/Wk
              </li>
            </ul>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6">
            <h3 className="text-lg font-bold text-[#172033]">
              Employer responsibility, PAYE deductions &amp; HMRC non-recovery
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Employers pay SSP directly through payroll and cannot reclaim SSP from HMRC. While
              eligible employers can reduce their annual Class 1 Employer National Insurance bill
              by up to £10,500 using Employment Allowance, that allowance offsets Employer NI
              rather than reimbursing individual SSP payouts. SSP itself is treated as taxable
              pay subject to PAYE Income Tax and NI where earnings exceed thresholds.
            </p>
          </div>
        </div>
      </section>

      {/* Section: Engine-Computed Worked Examples */}
      <section aria-labelledby="ssp-examples-heading" className="mt-12">
        <h2 id="ssp-examples-heading" className="text-2xl font-bold text-[#172033]">
          Step-by-Step 2026/27 Worked Statutory Sick Pay Examples
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Live outputs generated directly by our 2026/27 UK Statutory Sick Pay engine:
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Standard Full-Time (£450/wk)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              £450/wk AWE (~£23.4k/yr), 5 qualifying days/wk, 5 sick days
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Weekly SSP (flat cap)</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_STANDARD.weeklySspPence)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Daily SSP (5 q-days)</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_STANDARD.dailySspPence)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Total SSP (0 waiting)</dt>
                <dd className="font-mono text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_STANDARD.totalSspPayablePence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Lower Earner (£100/wk AWE)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              No LEL floor post-April 2026: paid at 80% of AWE from Day 1
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">80% of £100 AWE</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_LOW_EARNER.weeklySspPence)}/wk
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Daily rate (5 q-days)</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_LOW_EARNER.dailySspPence)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Total SSP (5 sick days)</dt>
                <dd className="font-mono text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_LOW_EARNER.totalSspPayablePence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">3-Day Part-Time (£185/wk)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              80% AWE (£148) exceeds £123.25; divided across 3 qualifying days
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Weekly SSP rate</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_PART_TIME_3D.weeklySspPence)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Daily SSP (3 q-days)</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_PART_TIME_3D.dailySspPence)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Total for 3 sick days</dt>
                <dd className="font-mono text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_PART_TIME_3D.totalSspPayablePence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">8-Week Total (£2,400 / 10 Days)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              £2,400 ÷ 8 weeks = £300/wk AWE across 2 working weeks off
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Derived AWE</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_8_WEEK_TOTAL.effectiveAwePence)}/wk
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Weekly SSP rate</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_8_WEEK_TOTAL.weeklySspPence)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Total for 10 days</dt>
                <dd className="font-mono text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_8_WEEK_TOTAL.totalSspPayablePence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Linked Spell (10 Wks Prior)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              10 weeks already used within 8 weeks + 20 new sick days (4 weeks)
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Payable sick days</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {WORKED_LINKED_SPELL.payableDays} days
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Remaining 28-wk cap</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {WORKED_LINKED_SPELL.remainingLinkedWeeksAfterSpell} weeks
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Total SSP this spell</dt>
                <dd className="font-mono text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_LINKED_SPELL.totalSspPayablePence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Maximum 28 Weeks (140 Days)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              Full statutory 28-week ceiling on a 5-day full-time schedule
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Weekly rate × 28 wks</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_MAX_28_WEEKS.weeklySspPence)} × 28
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Remaining SSP balance</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {WORKED_MAX_28_WEEKS.remainingLinkedWeeksAfterSpell} weeks
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Max 28-week SSP</dt>
                <dd className="font-mono text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_MAX_28_WEEKS.totalSspPayablePence)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* FAQs (Strictly 2 supplied question keywords; single FAQPage schema emitted in top JsonLd) */}
      <div className="mt-12">
        <FaqSection
          title="Frequently Asked Statutory Sick Pay Questions (2026/27)"
          faqs={SSP_FAQS}
          includeSchema={false}
        />
      </div>

      {/* Related Calculators */}
      <RelatedCalculatorsSection items={RELATED_TOOLS} columns={2} className="mt-12" />

      {/* Official GOV.UK & ACAS Sources + Prominent Non-Advice Disclaimer */}
      <section
        aria-labelledby="ssp-sources-heading"
        className="mt-12 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 sm:p-6"
      >
        <h2 id="ssp-sources-heading" className="text-lg font-bold text-[#172033]">
          Official GOV.UK &amp; ACAS Sources (2026/27)
        </h2>
        <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {OFFICIAL_SSP_SOURCES.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
              >
                <span>{source.label}</span>
                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 text-xs leading-relaxed text-[#475569]">
          <strong className="font-semibold text-[#172033]">
            Informational estimate only — not legal, payroll, or tax advice:
          </strong>{' '}
          All SSP calculations on this page reflect the statutory 2026/27 UK rules effective 6 April
          2026 (Day-1 payment, no Lower Earnings Limit, lower of £123.25/week or 80% of AWE,
          maximum 28 weeks). Check your written employment contract for occupational sick pay rules
          and refer to GOV.UK or ACAS for complex agency or linked-period payroll queries.
        </p>
      </section>
    </main>
  );
}
