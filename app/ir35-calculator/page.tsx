import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { Ir35Calculator } from '@/components/calculators/Ir35Calculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateIr35Comparison,
  type Ir35ComparisonResult,
} from '@/lib/calculations/ir35Engine';
import { SELF_EMPLOYED_TAX_YEAR_2026_27 } from '@/lib/calculations/selfEmployedRates2026_27';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';
import { buildPageMetadata } from '@/lib/seo/metadata';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  type FaqItem,
} from '@/lib/seo/schema';
import { getTaxYearConfig } from '@/lib/tax/registry';

const spec = KEYWORD_MAP['ir35'];
const rules = SELF_EMPLOYED_TAX_YEAR_2026_27;
const taxYearConfig = getTaxYearConfig('2026-27');

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

const WORKED_400 = calculateIr35Comparison({
  taxYearId: '2026-27',
  rateMode: 'day-rate',
  dayRatePence: 400_00,
  daysPerWeek: 5,
  weeksPerYear: 46,
  region: 'rUK',
  arrangement: 'umbrella-off-payroll',
  umbrellaMarginWeeklyPence: 25_00,
  outsideExpensesAnnualPence: 2_000_00,
});

const WORKED_500 = calculateIr35Comparison({
  taxYearId: '2026-27',
  rateMode: 'day-rate',
  dayRatePence: 500_00,
  daysPerWeek: 5,
  weeksPerYear: 46,
  region: 'rUK',
  arrangement: 'umbrella-off-payroll',
  umbrellaMarginWeeklyPence: 25_00,
  outsideExpensesAnnualPence: 2_500_00,
});

const WORKED_650 = calculateIr35Comparison({
  taxYearId: '2026-27',
  rateMode: 'day-rate',
  dayRatePence: 650_00,
  daysPerWeek: 5,
  weeksPerYear: 46,
  region: 'rUK',
  arrangement: 'umbrella-off-payroll',
  umbrellaMarginWeeklyPence: 25_00,
  outsideExpensesAnnualPence: 3_000_00,
});

const DAY_RATE_MATRIX = [300, 400, 500, 600, 700, 800, 900].map((dayRatePounds) => ({
  dayRatePounds,
  result: calculateIr35Comparison({
    taxYearId: '2026-27',
    rateMode: 'day-rate',
    dayRatePence: dayRatePounds * 100,
    daysPerWeek: 5,
    weeksPerYear: 46,
    region: 'rUK',
    arrangement: 'umbrella-off-payroll',
    umbrellaMarginWeeklyPence: 25_00,
    outsideExpensesAnnualPence: 2_500_00,
  }),
}));

const IR35_CRITERIA_ROWS = [
  {
    factor: 'Control (What, How, When, Where)',
    inside: 'Client dictates working hours, methods, supervision, and location.',
    outside: 'Contractor retains genuine autonomy over how and when deliverables are completed.',
  },
  {
    factor: 'Right of Substitution',
    inside: 'Personal service is required; client would reject an equally skilled substitute.',
    outside: 'Genuine, unfettered contractual and practical right to send a qualified substitute.',
  },
  {
    factor: 'Mutuality of Obligation (MOO)',
    inside: 'Rolling obligation to offer and accept ongoing work similar to an employee.',
    outside: 'Project-based engagement with no obligation on either party once deliverables end.',
  },
  {
    factor: 'Financial Risk & In Business on Own Account',
    inside: 'Paid purely for time worked with no commercial liability or business overheads.',
    outside: 'Bears financial risk, rectifies defects at own cost, carries indemnity cover and multiple clients.',
  },
];

// Question keywords live exclusively inside the FAQ section
const IR35_FAQS: FaqItem[] = [
  {
    question: 'How is inside IR35 take home pay calculated?',
    answer: `Under 2026/27 Off-Payroll Working rules, an Inside IR35 assignment rate must cover employer employment costs before your personal PAYE salary is taxed. First deduct any umbrella company margin (typically £15–£30/week) and salary-sacrifice pension contributions, then solve for Deemed Gross Salary after 15% Employer Class 1 National Insurance above £5,000 (and 0.5% Apprenticeship Levy where charged by a large umbrella). Finally, apply 2026/27 Income Tax (above the £12,570 Personal Allowance), 8%/2% Employee Class 1 NI, and any Student Loan deductions. On £500/day across 46 weeks (£115,000 gross, £25/week umbrella margin), Deemed Gross Salary is ${formatPenceAsGbp(WORKED_500.inside.deemedGrossSalaryPence)} and net take-home pay is ${formatPenceAsGbp(WORKED_500.inside.netTakeHomeAnnualPence)}/year.`,
  },
  {
    question: 'What is the difference between inside and outside IR35 take home pay?',
    answer: `The core difference comes down to Employer National Insurance and tax-efficient profit extraction. Inside IR35 contractors effectively fund 15% Employer NI above £5,000 out of their contract pot and pay full PAYE Income Tax and 8%/2% Employee NI on the remaining deemed salary. Outside IR35 Limited Company directors deduct genuine business expenses and employer pension contributions before Corporation Tax (19% small profits rate up to £50,000, marginal relief up to £250,000, and 25% above), then extract cash via a £12,570 salary and dividends taxed at 10.75%, 35.75%, or 39.35% above the £500 Dividend Allowance. At £500/day (46 weeks, £2,500 expenses), Outside IR35 delivers ${formatPenceAsGbp(WORKED_500.outside.netTakeHomeAnnualPence)}/year versus ${formatPenceAsGbp(WORKED_500.inside.netTakeHomeAnnualPence)} Inside IR35 — a ${formatPenceAsGbp(WORKED_500.outsideAdvantageAnnualPence)}/year difference.`,
  },
  {
    question: 'How much extra day rate do you need inside IR35?',
    answer: `To match the exact net take-home cash of an Outside IR35 Limited Company contract in 2026/27, an Inside IR35 umbrella contractor typically needs a ${formatPercent(WORKED_500.requiredDayRateUpliftPercent)} to 25% higher day rate depending on expenses and tax bands. For example, matching a £500/day Outside IR35 engagement (£${(500 * 5 * 46).toLocaleString('en-GB')} annual contract, £2,500 Ltd expenses) requires an Inside IR35 rate of roughly ${formatPenceAsGbp(WORKED_500.equivalentInsideDayRatePence)}/day (${formatPercent(WORKED_500.requiredDayRateUpliftPercent)} uplift) to cover the extra 15% Employer NI and higher marginal Income Tax.`,
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'IR35 Take Home Pay Calculator', url: '/ir35-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    name: 'Freelance Tax Calculator',
    href: '/freelance-tax-calculator/' as const,
    summary: 'Model sole trader freelance profit, £1,000 Trading Allowance, and Ltd vs IR35 estimates.',
  },
  {
    name: 'Sole Trader Tax Calculator',
    href: '/sole-trader-tax-calculator/' as const,
    summary: 'Compare sole trader Class 4 NI and Income Tax against Limited Company extraction.',
  },
  {
    name: 'Take-Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Check permanent UK PAYE salary take-home pay, pension sacrifice, and student loans.',
  },
  {
    name: 'Employer NI Calculator',
    href: '/employer-ni-calculator/' as const,
    summary: 'Inspect how 2026/27 15% Employer Class 1 NI above £5,000 affects payroll budgets.',
  },
];

const OFFICIAL_IR35_SOURCES = [
  {
    label: 'GOV.UK: Understanding off-payroll working (IR35)',
    url: 'https://www.gov.uk/guidance/understanding-off-payroll-working-ir35',
  },
  {
    label: 'GOV.UK: Check employment status for tax (CEST)',
    url: 'https://www.gov.uk/guidance/check-employment-status-for-tax',
  },
  {
    label: 'GOV.UK: Working through an umbrella company',
    url: 'https://www.gov.uk/guidance/working-through-an-umbrella-company',
  },
  {
    label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027',
    url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
  },
  {
    label: 'GOV.UK: Corporation Tax rates and reliefs',
    url: 'https://www.gov.uk/corporation-tax-rates',
  },
  {
    label: 'GOV.UK: Tax on dividends',
    url: 'https://www.gov.uk/tax-on-dividends',
  },
  {
    label: 'GOV.UK: Income Tax rates and Personal Allowances',
    url: 'https://www.gov.uk/income-tax-rates',
  },
  {
    label: 'GOV.UK: Repaying your student loan',
    url: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay',
  },
];

function DefaultIr35Fallback({ result }: { result: Ir35ComparisonResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 IR35 estimate (£500/day × 46 weeks = £115,000 gross, England/Wales/NI)
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Inside IR35 Net</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.inside.netTakeHomeAnnualPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">Outside IR35 Net</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatPenceAsGbp(result.outside.netTakeHomeAnnualPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Annual Difference</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#005EB8]">
            +{formatPenceAsGbp(result.outsideAdvantageAnnualPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-3">
          <dt className="text-xs text-[#475569]">Equivalent Inside Day Rate</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#006B4E]">
            {formatPenceAsGbp(result.equivalentInsideDayRatePence)}/day
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function Ir35CalculatorPage() {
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
          buildFaqSchema(IR35_FAQS),
        ]}
      />

      {/* Breadcrumbs */}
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

      {/* Header & H1 */}
      <header className="mb-4 sm:mb-6">
        <p className="text-xs font-semibold text-[#006B4E] sm:text-sm">
          Last reviewed: {rules.lastReviewedLabel} · Tax year {rules.taxYearLabel} ({rules.startsOn}{' '}
          – {rules.endsOn})
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172033] sm:mt-2 sm:text-4xl">
          {spec.h1}
        </h1>
        <CollapsibleIntro className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#475569] sm:mt-3 sm:text-base">
          <p>
            Use this free{' '}
            <strong className="font-semibold text-[#172033]">IR35 take home pay calculator</strong> to
            compare <strong className="font-semibold text-[#172033]">Inside IR35</strong> umbrella or
            deemed PAYE earnings against{' '}
            <strong className="font-semibold text-[#172033]">Outside IR35</strong> Limited Company
            salary and dividends for the {rules.taxYearLabel} UK tax year. Model 15% Employer Class 1
            NI above £5,000, umbrella margins, Apprenticeship Levy, salary-sacrifice pensions,
            19%–25% Corporation Tax, 10.75%/35.75%/39.35% dividend tax, Student Loans, and your exact
            equivalent Inside IR35 day rate.
          </p>
        </CollapsibleIntro>
      </header>

      {/* Interactive Calculator Above the Fold */}
      <section aria-label="IR35 take home pay calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[540px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            <p className="font-semibold">
              JavaScript is required for interactive updates. Default {rules.taxYearLabel} UK IR35
              estimate (£500/day × 46 weeks = £115,000 contract pot, rUK):
            </p>
            <p className="mt-1 text-[#475569]">
              Inside IR35 net pay: {formatPenceAsGbp(WORKED_500.inside.netTakeHomeAnnualPence)}/yr ·
              Outside IR35 net pay: {formatPenceAsGbp(WORKED_500.outside.netTakeHomeAnnualPence)}
              /yr · Difference: +{formatPenceAsGbp(WORKED_500.outsideAdvantageAnnualPence)}/yr ·
              Equivalent Inside IR35 day rate:{' '}
              {formatPenceAsGbp(WORKED_500.equivalentInsideDayRatePence)}/day.
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultIr35Fallback result={WORKED_500} />}>
          <Ir35Calculator />
        </Suspense>
      </section>

      {/* Section 1 & 2: Overview & Key Assumptions */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="ir35-overview-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="ir35-overview-heading" className="text-xl font-bold text-[#172033]">
            Inside IR35 vs Outside IR35 in 2026/27
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              Built specifically as an{' '}
              <strong className="text-[#172033]">IR35 calculator UK</strong> contractors can rely on
              for {rules.taxYearLabel}, this tool models the real commercial impact of the 15%
              Employer National Insurance rate above £5,000 alongside the 2026/27 dividend tax
              rates of 10.75% (basic), 35.75% (higher), and 39.35% (additional) above the £500
              Dividend Allowance.
            </p>
            <p>
              Whether you work through an umbrella company on a medium/large client assignment
              (Chapter 10 Off-Payroll rules) or contract for a small private client (Chapter 8 with
              the 5% statutory allowance), you can immediately see your net cash, pension pot, and
              target day rate to negotiate when a role switches Inside IR35.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="ir35-assumptions-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="ir35-assumptions-heading" className="text-xl font-bold text-[#172033]">
            Calculation Methodology &amp; Assumptions
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            Switch between Day rate, Hourly rate, or Annual contract revenue, select England/Wales/NI
            or Scotland, and adjust umbrella margin, Apprenticeship Levy, salary-sacrifice pensions,
            Ltd expenses, director salary, and Student Loan plans at exact pence precision.
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#475569]">
            <li>
              Inside IR35 solves Deemed Gross Salary after umbrella fees, pension sacrifice, and{' '}
              {Math.round(taxYearConfig.employerNi.rate * 100)}% Employer NI above £
              {(taxYearConfig.employerNi.secondaryThresholdAnnualPence / 100).toLocaleString('en-GB')}.
            </li>
            <li>
              Outside IR35 assumes 100% extraction of post-Corporation Tax company profit as
              dividends on top of the selected director salary.
            </li>
            <li>
              Single-director Limited Companies without another employee earning over £5,000 do
              not qualify for the £10,500 Employment Allowance (unselected by default).
            </li>
            <li>
              Retaining profits inside your Limited Company instead of extracting them reduces
              short-term personal dividend tax further.
            </li>
          </ul>
        </section>
      </div>

      {/* Section 3: Worked Scenarios (£400/day, £500/day, £650/day) */}
      <section aria-labelledby="ir35-worked-heading" className="mt-10">
        <h2 id="ir35-worked-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 IR35 Worked Examples (£400, £500 &amp; £650/Day)
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Side-by-side comparison for England, Wales and Northern Ireland contractors working 5 days
          a week for 46 billable weeks (£25/week umbrella margin Inside IR35; £12,570 director
          salary and £2,000–£3,000 business expenses Outside IR35, no Student Loan):
        </p>

        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          {[
            {
              title: '£400/day (£92,000/yr)',
              subtitle: '£2,000 Ltd expenses · £25/wk umbrella margin',
              data: WORKED_400,
              featured: false,
            },
            {
              title: '£500/day (£115,000/yr — Default)',
              subtitle: '£2,500 Ltd expenses · £25/wk umbrella margin',
              data: WORKED_500,
              featured: true,
            },
            {
              title: '£650/day (£149,500/yr)',
              subtitle: 'Crosses £100k PA taper · £3,000 Ltd expenses',
              data: WORKED_650,
              featured: false,
            },
          ].map((card) => (
            <div
              key={card.title}
              className={`min-w-0 rounded-xl border p-4 sm:p-5 ${
                card.featured
                  ? 'border-[#007958] bg-[#ECFDF5]/45'
                  : 'border-[#E2E8F0] bg-white'
              }`}
            >
              <h3 className="text-base font-bold text-[#172033]">{card.title}</h3>
              <p className="mt-1 text-xs text-[#475569]">{card.subtitle}</p>
              <dl className="mt-4 divide-y divide-[#E2E8F0] text-xs">
                <div className="flex items-start justify-between gap-3 py-2">
                  <dt className="min-w-0 text-[#475569]">Inside IR35 net take-home</dt>
                  <dd className="shrink-0 text-right font-mono font-semibold tabular-nums text-[#172033]">
                    {formatPenceAsGbp(card.data.inside.netTakeHomeAnnualPence)} (
                    {formatPercent(card.data.inside.effectiveKeepPercent)})
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 py-2">
                  <dt className="min-w-0 text-[#475569]">Inside Employer NI (15%)</dt>
                  <dd className="shrink-0 text-right font-mono font-semibold tabular-nums text-[#475569]">
                    {formatPenceAsGbp(card.data.inside.employerNiPence)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 py-2">
                  <dt className="min-w-0 text-[#475569]">Outside IR35 net take-home</dt>
                  <dd className="shrink-0 text-right font-mono font-semibold tabular-nums text-[#006B4E]">
                    {formatPenceAsGbp(card.data.outside.netTakeHomeAnnualPence)} (
                    {formatPercent(card.data.outside.effectiveKeepPercent)})
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 py-2 font-bold text-[#005EB8]">
                  <dt className="min-w-0">Outside IR35 gain</dt>
                  <dd className="shrink-0 text-right font-mono tabular-nums">
                    +{formatPenceAsGbp(card.data.outsideAdvantageAnnualPence)}/yr
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 py-2 font-bold text-[#172033]">
                  <dt className="min-w-0">Equivalent Inside rate</dt>
                  <dd className="shrink-0 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(card.data.equivalentInsideDayRatePence)}/day (+
                    {formatPercent(card.data.requiredDayRateUpliftPercent)})
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: 2026/27 Day-Rate Comparison Matrix */}
      <section aria-labelledby="day-rate-matrix-heading" className="mt-12">
        <h2 id="day-rate-matrix-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 Inside vs Outside IR35 Day-Rate Comparison Table
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Annual take-home pay comparison across UK contractor day rates from £300 to £900/day
          (based on 46 working weeks / 230 billable days, £25/week umbrella margin, £2,500 Ltd
          expenses, £12,570 director salary, England/Wales/NI):
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">Day Rate</th>
                <th scope="col" className="px-4 py-2.5 text-right">Annual Contract</th>
                <th scope="col" className="px-4 py-2.5 text-right">Inside IR35 Net</th>
                <th scope="col" className="px-4 py-2.5 text-right">Outside IR35 Net</th>
                <th scope="col" className="px-4 py-2.5 text-right">Outside Advantage</th>
                <th scope="col" className="px-4 py-2.5 text-right">Equivalent Inside Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums text-[#172033]">
              {DAY_RATE_MATRIX.map(({ dayRatePounds, result }) => (
                <tr key={dayRatePounds} className={dayRatePounds === 500 ? 'bg-[#ECFDF5]/40' : ''}>
                  <td className="px-4 py-2.5 font-semibold">£{dayRatePounds}/day</td>
                  <td className="px-4 py-2.5 text-right font-mono text-[#475569]">
                    {formatPenceAsGbp(result.grossContractIncomePence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    {formatPenceAsGbp(result.inside.netTakeHomeAnnualPence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#006B4E]">
                    {formatPenceAsGbp(result.outside.netTakeHomeAnnualPence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-[#005EB8]">
                    +{formatPenceAsGbp(result.outsideAdvantageAnnualPence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">
                    {formatPenceAsGbp(result.equivalentInsideDayRatePence)}/day
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5: 2026/27 Rates Governing IR35 */}
      <section aria-labelledby="ir35-rates-heading" className="mt-12">
        <h2 id="ir35-rates-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 UK Tax, National Insurance &amp; Dividend Rates Affecting IR35
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Both sides of the IR35 calculation use the statutory 2026/27 UK thresholds for Income
          Tax, Class 1 National Insurance, Corporation Tax, and dividend taxation:
        </p>

        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-left text-sm">
              <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold text-[#475569]">
                Inside IR35 PAYE &amp; Employer Cost Rates (2026/27)
              </caption>
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">Deduction / Band</th>
                  <th scope="col" className="px-4 py-2.5">Threshold / Range</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                <tr>
                  <td className="px-4 py-2.5 font-semibold">Employer Class 1 NI</td>
                  <td className="px-4 py-2.5 text-[#475569]">Above £5,000/yr (Secondary Threshold)</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">15%</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold">Apprenticeship Levy (optional)</td>
                  <td className="px-4 py-2.5 text-[#475569]">Large umbrella payrolls &gt; £3m</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">0.5%</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold">Employee Class 1 NI (Main / Upper)</td>
                  <td className="px-4 py-2.5 text-[#475569]">£12,570–£50,270 / Above £50,270</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">8% / 2%</td>
                </tr>
                {rules.incomeTaxRukBands.map((row) => (
                  <tr key={row.name}>
                    <td className="px-4 py-2.5 font-semibold">rUK {row.name}</td>
                    <td className="px-4 py-2.5 text-[#475569]">{row.totalRangeLabel}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold">
                      {Math.round(row.rate * 100)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="min-w-0 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-left text-sm">
              <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold text-[#475569]">
                Outside IR35 Corporation Tax &amp; Dividend Rates (2026/27)
              </caption>
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">Tax / Allowance</th>
                  <th scope="col" className="px-4 py-2.5">Profit / Income Band</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                <tr>
                  <td className="px-4 py-2.5 font-semibold">Corporation Tax (Small Profits)</td>
                  <td className="px-4 py-2.5 text-[#475569]">Company profit up to £50,000</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">19%</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold">Corporation Tax (Marginal Relief)</td>
                  <td className="px-4 py-2.5 text-[#475569]">£50,001 – £250,000 (effective slice)</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">26.5%</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold">Corporation Tax (Main Rate)</td>
                  <td className="px-4 py-2.5 text-[#475569]">Company profit above £250,000</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">25%</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold">Tax-Free Dividend Allowance</td>
                  <td className="px-4 py-2.5 text-[#475569]">First £500 of dividends per tax year</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">0%</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold">Dividend Basic / Higher / Additional</td>
                  <td className="px-4 py-2.5 text-[#475569]">Up to £50,270 / £125,140 / Above</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">
                    10.75% / 35.75% / 39.35%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 6: Key IR35 Status Criteria */}
      <section aria-labelledby="ir35-status-heading" className="mt-12">
        <h2 id="ir35-status-heading" className="text-2xl font-bold text-[#172033]">
          How HMRC Assesses Inside vs Outside IR35 Status
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Under Chapter 10 Off-Payroll rules, medium and large private clients and public-sector
          engagers must issue a Status Determination Statement (SDS). Small private companies
          (meeting two of: turnover &le; £15m, balance sheet &le; £7.5m, &le; 50 employees) remain
          under Chapter 8 where the contractor determines status. HMRC focuses on actual working
          practices alongside the written contract:
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">Status Pillar</th>
                <th scope="col" className="px-4 py-2.5">Points Towards Inside IR35</th>
                <th scope="col" className="px-4 py-2.5">Points Towards Outside IR35</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {IR35_CRITERIA_ROWS.map((row) => (
                <tr key={row.factor}>
                  <td className="px-4 py-3 font-semibold">{row.factor}</td>
                  <td className="px-4 py-3 text-xs text-[#475569]">{row.inside}</td>
                  <td className="px-4 py-3 text-xs text-[#006B4E]">{row.outside}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 7: Visible FAQs (strictly matching FAQPage schema) */}
      <div className="mt-10">
        <FaqSection
          title="Frequently Asked Questions"
          subtitle="Direct 2026/27 UK answers covering Inside IR35 umbrella deductions, Outside IR35 Ltd extraction, and day-rate uplifts."
          faqs={IR35_FAQS}
          includeSchema={false}
        />
      </div>

      {/* Section 8: Related Calculators & Official GOV.UK Sources */}
      <div className="mt-10 grid gap-8 border-t border-[#E2E8F0] pt-10 lg:grid-cols-12">
        <RelatedCalculatorsSection
          items={RELATED_TOOLS.map((tool) => ({
            href: tool.href,
            title: tool.name,
            summary: tool.summary,
          }))}
          heading="Related UK Calculators"
          subtitle="Use these complementary 2026/27 UK calculators alongside our IR35 take-home pay tool:"
          columns={2}
          className="min-w-0 lg:col-span-7"
        />

        <section aria-labelledby="sources-heading" className="min-w-0 lg:col-span-5">
          <h2 id="sources-heading" className="text-xl font-bold text-[#172033]">
            Official UK Government Sources ({rules.taxYearLabel})
          </h2>
          <ul className="mt-4 grid gap-2 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:grid-cols-2 sm:p-5 lg:grid-cols-1">
            {OFFICIAL_IR35_SOURCES.map((src) => (
              <li key={src.url}>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-start gap-1.5 text-xs font-medium text-[#005EB8] underline-offset-4 hover:underline"
                >
                  <span>{src.label}</span>
                  <ExternalLink aria-hidden="true" className="mt-0.5 h-3 w-3 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Prominent Not Tax Advice Disclaimer */}
      <aside
        aria-label="Calculator estimate disclaimer"
        className="mt-8 rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-xs leading-relaxed text-[#475569] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm sm:p-5"
      >
        <p>
          <strong className="text-[#172033]">Not Tax Advice — Planning Estimates Only:</strong> These
          figures are illustrative estimates for general planning based on verified{' '}
          {rules.taxYearLabel} GOV.UK and Scottish Government tax rates. Actual take-home pay and
          tax liabilities depend on your IR35 Status Determination Statement, umbrella holiday-pay
          structure, company profit retention, allowable expenses, and personal tax code, and do not
          constitute financial, tax, or legal advice.
        </p>
      </aside>
    </main>
  );
}
