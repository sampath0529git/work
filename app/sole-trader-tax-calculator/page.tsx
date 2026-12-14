import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { SoleTraderTaxCalculator } from '@/components/calculators/SoleTraderTaxCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { calculateLtdComparison } from '@/lib/calculations/ltdComparison';
import {
  calculateSelfEmployedTax,
  type SelfEmployedResult,
} from '@/lib/calculations/selfEmployedEngine';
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

const spec = KEYWORD_MAP['sole-trader-tax'];
const rules = SELF_EMPLOYED_TAX_YEAR_2026_27;
const taxYearConfig = getTaxYearConfig('2026-27');

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

const WORKED_50K = calculateSelfEmployedTax({
  taxYearId: '2026-27',
  inputMode: 'turnover',
  annualTurnoverPence: 65_000_00,
  allowableExpensesPence: 15_000_00,
  expenseMode: 'auto',
  region: 'rUK',
  undergradPlan: 'none',
  hasPostgradLoan: false,
  studentLoanRoundToWholePounds: false,
});

const WORKED_60K_ST = calculateSelfEmployedTax({
  taxYearId: '2026-27',
  inputMode: 'profit',
  directProfitPence: 60_000_00,
  annualTurnoverPence: 60_000_00,
  allowableExpensesPence: 0,
  region: 'rUK',
  undergradPlan: 'none',
  hasPostgradLoan: false,
  studentLoanRoundToWholePounds: false,
});

const WORKED_60K_LTD = calculateLtdComparison({
  tradingProfitPence: 60_000_00,
  desiredDirectorSalaryPence: 12_570_00,
  region: 'rUK',
  applyEmploymentAllowance: false,
  undergradPlan: 'none',
  hasPostgradLoan: false,
});

const WORKED_100K_ST = calculateSelfEmployedTax({
  taxYearId: '2026-27',
  inputMode: 'profit',
  directProfitPence: 100_000_00,
  annualTurnoverPence: 100_000_00,
  allowableExpensesPence: 0,
  region: 'rUK',
  undergradPlan: 'none',
  hasPostgradLoan: false,
  studentLoanRoundToWholePounds: false,
});

const WORKED_100K_LTD = calculateLtdComparison({
  tradingProfitPence: 100_000_00,
  desiredDirectorSalaryPence: 12_570_00,
  region: 'rUK',
  applyEmploymentAllowance: false,
  undergradPlan: 'none',
  hasPostgradLoan: false,
});

const ALLOWABLE_EXPENSE_CATEGORIES = [
  {
    category: 'Office, software & equipment',
    examples: 'Laptops, stationery, accounting software, cloud tools, mobile & business broadband',
    notes: 'Claim wholly business costs; mixed-use bills (such as home Wi-Fi or phone) are apportioned fairly.',
  },
  {
    category: 'Home office & premises',
    examples: 'Workspace rent, heating, electricity, council tax share or HMRC flat-rate simplified expenses',
    notes: 'Choose actual proportion by rooms/time or simplified flat rates (£10–£26/month for 25+ hours).',
  },
  {
    category: 'Travel & business mileage',
    examples: 'Train fares, client-site parking, hotels on business trips, or 45p/mile (first 10,000 miles)',
    notes: 'Regular commuting between home and a permanent workplace is disallowed by HMRC.',
  },
  {
    category: 'Marketing, insurance & fees',
    examples: 'Website hosting, Google/Meta ads, public liability insurance, professional memberships, accountant fees',
    notes: 'Directly deductible from gross turnover when incurred wholly and exclusively for trade.',
  },
  {
    category: 'Stock, raw materials & subcontractors',
    examples: 'Goods bought for resale, packaging, freelance support, production consumables',
    notes: 'Keep invoices and digital records for at least 5 years after the 31 January filing deadline.',
  },
];

const SOLE_TRADER_FAQS: FaqItem[] = [
  {
    question: 'How much tax will I pay sole trader calculator?',
    answer: `In 2026/27, UK sole traders pay 0% up to the £12,570 Personal Allowance, then 20% Income Tax plus 6% Class 4 NI (26% combined in England, Wales and NI) up to £50,270, rising to 40% Income Tax plus 2% Class 4 NI (42% combined) up to £100,000. On £50,000 taxable profit, total tax and NI is ${formatPenceAsGbp(WORKED_50K.estimatedSelfAssessmentDuePence)}, leaving ${formatPenceAsGbp(WORKED_50K.netSelfEmployedProfitAfterTaxPence)} take-home profit.`,
  },
  {
    question: 'How to calculate sole trader tax?',
    answer:
      'Subtract allowable business expenses (or the £1,000 Trading Allowance if higher) from your annual turnover to reach taxable trading profit. Deduct your £12,570 Personal Allowance, apply UK or Scottish Income Tax bands, add 6% Class 4 National Insurance on profits between £12,570 and £50,270 (2% above £50,270), and include any Student Loan repayments due.',
  },
  {
    question: 'How to calculate tax as a sole trader?',
    answer:
      'Total your business revenue for the tax year (6 April 2026 to 5 April 2027), deduct wholly and exclusively business expenses, and combine taxable profit with any PAYE salary so your tax bands align correctly. Subtract PAYE Income Tax already paid, add Class 4 NI on business profit only, and check whether 50% Payments on Account apply when the Self Assessment bill exceeds £1,000.',
  },
  {
    question: 'What counts as allowable sole trader expenses in the UK?',
    answer:
      'Allowable expenses must be incurred wholly and exclusively for running your business, including software, stock, marketing, business travel, public liability insurance, accountancy fees, and a fair business share of home-office utilities. Capital equipment, personal drawings, and client entertaining follow separate rules or are non-deductible.',
  },
  {
    question: 'Should a sole trader use actual expenses or the £1,000 Trading Allowance?',
    answer:
      'Use whichever gives the larger deduction: you cannot claim both on the same trade. If annual turnover is £1,000 or less, the Trading Allowance exempts your income completely; above £1,000, the flat £1,000 Trading Allowance beats actual expenses whenever genuine business costs are below £1,000.',
  },
  {
    question: 'Is Class 2 National Insurance mandatory for sole traders in 2026/27?',
    answer:
      'No. Compulsory Class 2 NI has been abolished. If 2026/27 taxable profit is £7,105 or more (the Small Profits Threshold), Class 2 is treated as paid at £0 so you keep your State Pension qualifying year automatically; below £7,105, you can pay voluntary Class 2 NI at £3.65 per week (£189.80/year).',
  },
  {
    question: 'When is a Limited Company cheaper than a sole trader in 2026/27?',
    answer: `With 2026/27 Employer NI at 15% above £5,000 and dividend tax at 10.75% (basic) and 35.75% (higher) above the £500 allowance, extracting 100% of £60,000 profit via a single-director Limited Company without Employment Allowance actually incurs slightly more tax (${formatPenceAsGbp(WORKED_60K_LTD.totalLtdTaxAndNiPence)}) than operating as a sole trader (${formatPenceAsGbp(WORKED_60K_ST.estimatedSelfAssessmentDuePence)}). Incorporation generally offers tax advantages mainly at higher profits or when retaining surplus cash inside the company.`,
  },
  {
    question: 'What student loan thresholds apply to sole traders in 2026/27?',
    answer:
      'Self Assessment collects 9% above £26,900 (Plan 1), £29,385 (Plan 2), £33,795 (Plan 4 Scotland), and £25,000 (Plan 5), plus 6% above £21,000 for Postgraduate Loans. Repayments are assessed on combined PAYE and sole trader income and are excluded from the £1,000 Payments on Account trigger.',
  },
  {
    question: 'How do Payments on Account work for first-year sole traders?',
    answer:
      'If your 2026/27 Self Assessment Income Tax plus Class 4 NI exceeds £1,000 (and less than 80% was paid via PAYE), you pay your balancing bill on 31 January 2028 plus a 50% advance payment toward 2027/28 (150% cash outlay in total), followed by a second 50% instalment on 31 July 2028.',
  },
  {
    question: 'When must a sole trader register for Self Assessment, MTD, and UK VAT?',
    answer:
      'Register for Self Assessment with HMRC by 5 October 2027 if you started trading during 2026/27. Making Tax Digital for Income Tax applies from 6 April 2026 where qualifying gross self-employment and property income exceeded £50,000, while mandatory UK VAT registration triggers once rolling 12-month taxable turnover exceeds £90,000.',
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Tax & National Insurance Calculators', url: '/tax-calculators/' as const },
  { name: 'Sole Trader Tax Calculator', url: '/sole-trader-tax-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    name: 'Self-Employed Tax Calculator',
    href: '/self-employed-tax-calculator/' as const,
    summary: 'Estimate self-employed Income Tax, Class 4 NI, Student Loans and Payments on Account.',
  },
  {
    name: 'Take-Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Compare sole trader take-home income against an employed PAYE salary.',
  },
  {
    name: 'UK VAT Calculator',
    href: '/vat-calculator/' as const,
    summary: 'Add or strip 20% UK VAT once rolling turnover approaches the £90,000 threshold.',
  },
  {
    name: 'Pension Tax Relief Calculator',
    href: '/pension-tax-relief-calculator/' as const,
    summary: 'Check 20% Relief at Source and higher-rate pension tax savings on profits.',
  },
];

const OFFICIAL_SOLE_TRADER_SOURCES = [
  { label: 'GOV.UK: Set up as a sole trader', url: 'https://www.gov.uk/set-up-sole-trader' },
  {
    label: 'GOV.UK: Expenses if you’re self-employed',
    url: 'https://www.gov.uk/expenses-if-youre-self-employed',
  },
  {
    label: 'GOV.UK: Self-employed National Insurance rates',
    url: 'https://www.gov.uk/self-employed-national-insurance-rates',
  },
  {
    label: 'GOV.UK: Income Tax rates and Personal Allowances',
    url: 'https://www.gov.uk/income-tax-rates',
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
    label: 'GOV.UK: VAT registration threshold',
    url: 'https://www.gov.uk/register-for-vat',
  },
  {
    label: 'GOV.UK: Making Tax Digital for Income Tax',
    url: 'https://www.gov.uk/guidance/using-making-tax-digital-for-income-tax',
  },
];

function DefaultSoleTraderFallback({ result }: { result: SelfEmployedResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 sole trader estimate (£65,000 turnover, £15,000 expenses = £50,000 profit, rUK)
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Income Tax</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.saIncomeTaxDuePence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Class 4 NI</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.class4NiPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">Total tax &amp; NI</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatPenceAsGbp(result.estimatedSelfAssessmentDuePence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-3">
          <dt className="text-xs text-[#475569]">Take-home profit</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.netSelfEmployedProfitAfterTaxPence)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function SoleTraderTaxCalculatorPage() {
  const ltdDelta60k = WORKED_60K_ST.estimatedSelfAssessmentDuePence - WORKED_60K_LTD.totalLtdTaxAndNiPence;
  const ltdDelta100k = WORKED_100K_ST.estimatedSelfAssessmentDuePence - WORKED_100K_LTD.totalLtdTaxAndNiPence;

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
          buildFaqSchema(SOLE_TRADER_FAQS),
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
            Use this free <strong className="font-semibold text-[#172033]">sole trader tax calculator</strong>{' '}
            to <strong className="font-semibold text-[#172033]">calculate sole trader tax</strong>,
            Class 4 and voluntary Class 2 National Insurance, student loans, pension relief, and
            annual, quarterly or monthly take-home profit for the {rules.taxYearLabel} tax year. Compare
            actual allowable expenses against the £1,000 Trading Allowance, check £90,000 VAT and
            Making Tax Digital triggers, and weigh up sole trader vs Limited Company take-home pay.
          </p>
        </CollapsibleIntro>
      </header>

      {/* Interactive Calculator Above the Fold */}
      <section aria-label="Sole trader tax calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[540px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            <p className="font-semibold">
              JavaScript is required to edit inputs live. Default {rules.taxYearLabel} sole trader
              summary (£65,000 turnover, £15,000 expenses = £50,000 taxable profit):
            </p>
            <p className="mt-1 text-[#475569]">
              Income Tax: {formatPenceAsGbp(WORKED_50K.saIncomeTaxDuePence)} · Class 4 NI:{' '}
              {formatPenceAsGbp(WORKED_50K.class4NiPence)} · Total tax &amp; NI:{' '}
              {formatPenceAsGbp(WORKED_50K.estimatedSelfAssessmentDuePence)} · Net profit:{' '}
              {formatPenceAsGbp(WORKED_50K.netSelfEmployedProfitAfterTaxPence)}.
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultSoleTraderFallback result={WORKED_50K} />}>
          <SoleTraderTaxCalculator />
        </Suspense>
      </section>

      {/* Sections 1 & 2: Purpose, How It Works & Exclusions */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="what-it-covers-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="what-it-covers-heading" className="text-xl font-bold text-[#172033]">
            What this sole trader tax calculator UK tool covers
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              Built specifically as a{' '}
              <strong className="text-[#172033]">sole trader income tax calculator</strong> for{' '}
              {rules.taxYearLabel}, it supports both gross turnover minus allowable expenses and
              direct profit entry, applying England, Wales &amp; Northern Ireland or six-band
              Scottish Income Tax schedules.
            </p>
            <p>
              Whether you run a full-time trade or freelance alongside a PAYE job, this{' '}
              <strong className="text-[#172033]">tax calculator sole trader</strong> workspace stacks
              PAYE earnings accurately, calculates 6% / 2% Class 4 NI on business profits only, and
              projects your 50% Payments on Account schedule.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="how-it-works-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="how-it-works-heading" className="text-xl font-bold text-[#172033]">
            How to calculate sole trader profit and what is excluded
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            Enter turnover and allowable business costs (or toggle direct taxable profit), choose
            your UK tax region, and enable Student Loans, pension relief, or the side-by-side Limited
            Company model. Every figure runs in browser memory at full pence precision.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#172033]">
            Items outside this estimate
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#475569]">
            <li>Capital allowances, carried-forward trading losses, and partnership splits.</li>
            <li>Personal savings interest, non-company dividends, rental income, and capital gains.</li>
            <li>High Income Child Benefit Charge, Marriage Allowance, and non-standard tax codes (assumes 1257L / S1257L).</li>
            <li>Accountancy fees, software subscriptions, and company formation costs in the Limited Company comparison.</li>
          </ul>
        </section>
      </div>

      {/* Section 3: Live Worked Example (£50k Profit) */}
      <section aria-labelledby="worked-example-heading" className="mt-10">
        <h2 id="worked-example-heading" className="text-2xl font-bold text-[#172033]">
          Step-by-Step 2026/27 Sole Trader Worked Example (£50,000 Profit)
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Using our <strong className="text-[#172033]">sole trader tax uk calculator</strong> default
          scenario — £65,000 gross turnover minus £15,000 allowable business expenses in England,
          Wales or Northern Ireland — here is how HMRC works out your {rules.taxYearLabel} bill:
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs font-semibold text-[#006B4E]">Step 1 · Taxable profit</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_50K.taxableSelfEmployedProfitPence)}
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              £65,000 turnover minus £15,000 allowable expenses (exceeds £1,000 Trading Allowance).
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs font-semibold text-[#006B4E]">Step 2 · Income Tax</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_50K.saIncomeTaxDuePence)}
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              £0 on first £12,570 Personal Allowance + 20% basic rate on remaining £37,430.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs font-semibold text-[#006B4E]">Step 3 · Class 4 NI</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_50K.class4NiPence)}
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              6% on £37,430 profit above £12,570. Class 2 credit is automatic (£0).
            </p>
          </div>
          <div className="rounded-xl border border-[#007958] bg-[#007958] p-4 text-white">
            <p className="text-xs font-semibold text-white/90">Step 4 · Net take-home profit</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums">
              {formatPenceAsGbp(WORKED_50K.netSelfEmployedProfitAfterTaxPence)}
            </p>
            <p className="mt-1 text-xs text-white/90">
              Total tax &amp; NI {formatPenceAsGbp(WORKED_50K.estimatedSelfAssessmentDuePence)} (
              {formatPercent(WORKED_50K.effectiveRateOnProfit)} effective rate ·{' '}
              {formatPenceAsGbp(WORKED_50K.monthlySetAsidePence)}/mo set-aside).
            </p>
          </div>
        </div>
      </section>

      {/* Section 4: 2026/27 UK Income Tax & NI Tables */}
      <section aria-labelledby="tax-rates-heading" className="mt-12">
        <h2 id="tax-rates-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 UK Sole Trader Income Tax &amp; National Insurance Rates
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Sole traders receive the same £12,570 Personal Allowance as employees (reduced by £1 for
          every £2 of adjusted net income above £100,000, reaching £0 at £125,140), plus separate
          Class 4 and Class 2 National Insurance thresholds.
        </p>

        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-left text-sm">
              <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
                England, Wales &amp; Northern Ireland Income Tax (2026/27)
              </caption>
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">
                    Band
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Taxable Profit Range
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Rate
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                {rules.incomeTaxRukBands.map((row) => (
                  <tr key={row.name}>
                    <td className="px-4 py-2.5 font-semibold">{row.name}</td>
                    <td className="px-4 py-2.5 text-[#475569]">{row.totalRangeLabel}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                      {Math.round(row.rate * 100)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="min-w-0 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-left text-sm">
              <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Scottish Income Tax Bands (2026/27)
              </caption>
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">
                    Band
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Taxable Profit Range
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Rate
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                {rules.incomeTaxScotlandBands.map((row) => (
                  <tr key={row.name}>
                    <td className="px-4 py-2.5 font-semibold">{row.name}</td>
                    <td className="px-4 py-2.5 text-[#475569]">{row.totalRangeLabel}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                      {Math.round(row.rate * 100)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Sole Trader National Insurance (Class 4 &amp; Class 2 — 2026/27)
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  Contribution Type
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Profit Threshold (2026/27)
                </th>
                <th scope="col" className="px-4 py-2.5">
                  2026/27 Rule &amp; State Pension Impact
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              <tr>
                <td className="px-4 py-2.5 font-semibold">Class 4 Main Rate</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">£12,570 – £50,270</td>
                <td className="px-4 py-2.5 text-[#475569]">
                  <strong>6%</strong> on sole trader profits in this band (not charged on PAYE income).
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">Class 4 Upper Rate</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">Above £50,270</td>
                <td className="px-4 py-2.5 text-[#475569]">
                  <strong>2%</strong> on all taxable sole trader profits above the Upper Profits Limit.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">Class 2 NI (SPT Credit)</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">£7,105 or more</td>
                <td className="px-4 py-2.5 text-[#475569]">
                  <strong>£0 due</strong> — compulsory Class 2 is abolished and State Pension credit is automatic.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">Voluntary Class 2 NI</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">Under £7,105</td>
                <td className="px-4 py-2.5 text-[#475569]">
                  Optional <strong>£3.65/week (£189.80/year)</strong> to maintain a qualifying State Pension year.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5: Ltd Company vs Sole Trader Tax Comparison */}
      <section aria-labelledby="ltd-comparison-heading" className="mt-12">
        <h2 id="ltd-comparison-heading" className="text-2xl font-bold text-[#172033]">
          Compare structures with our ltd company vs sole trader tax calculator
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Many sole traders wonder when incorporating saves tax. Under 2026/27 rules — 19% Small
          Profits Corporation Tax (rising to 25% above £250,000 via Marginal Relief),{' '}
          {Math.round(taxYearConfig.employerNi.rate * 100)}% Employer Class 1 NI above £
          {(taxYearConfig.employerNi.secondaryThresholdAnnualPence / 100).toLocaleString('en-GB')},
          a £
          {(taxYearConfig.dividendAndSavings.dividendAllowancePence / 100).toLocaleString('en-GB')}{' '}
          Dividend Allowance, and 10.75% / 35.75% / 39.35% dividend tax rates — the traditional
          incorporation saving has narrowed sharply for single-director companies withdrawing all
          profits.
        </p>

        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-left text-sm">
              <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
                2026/27 Side-by-Side Comparison (100% Profits Extracted, Single Director)
              </caption>
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">
                    Profit Before Tax
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Sole Trader Tax &amp; NI
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Ltd Company Total Tax
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Net Difference
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                <tr>
                  <td className="px-4 py-2.5 font-semibold">£60,000 profit</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(WORKED_60K_ST.estimatedSelfAssessmentDuePence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(WORKED_60K_LTD.totalLtdTaxAndNiPence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-[#006B4E]">
                    {ltdDelta60k >= 0
                      ? `Ltd saves ${formatPenceAsGbp(ltdDelta60k)}`
                      : `Sole Trader saves ${formatPenceAsGbp(Math.abs(ltdDelta60k))}`}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold">£100,000 profit</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(WORKED_100K_ST.estimatedSelfAssessmentDuePence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(WORKED_100K_LTD.totalLtdTaxAndNiPence)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-[#006B4E]">
                    {ltdDelta100k >= 0
                      ? `Ltd saves ${formatPenceAsGbp(ltdDelta100k)}`
                      : `Sole Trader saves ${formatPenceAsGbp(Math.abs(ltdDelta100k))}`}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">
              2026/27 Limited Company Tax Rates Modelled
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#475569]">
              <li>
                <strong className="text-[#172033]">Corporation Tax:</strong> 19% up to £50,000,
                Marginal Relief (26.5% effective marginal rate) from £50,000 to £250,000, and 25%
                above £250,000.
              </li>
              <li>
                <strong className="text-[#172033]">Director Salary &amp; Employer NI:</strong> £12,570
                tax-free salary triggers{' '}
                {Math.round(taxYearConfig.employerNi.rate * 100)}% Employer NI above £
                {(taxYearConfig.employerNi.secondaryThresholdAnnualPence / 100).toLocaleString('en-GB')}{' '}
                (£1,135.50/year unless Employment Allowance applies with 2+ employees).
              </li>
              <li>
                <strong className="text-[#172033]">2026/27 Dividend Tax:</strong> £
                {(taxYearConfig.dividendAndSavings.dividendAllowancePence / 100).toLocaleString('en-GB')}{' '}
                tax-free Dividend Allowance, then{' '}
                <strong>{formatPercent(taxYearConfig.dividendAndSavings.dividendBasicRate)}</strong>{' '}
                basic rate,{' '}
                <strong>{formatPercent(taxYearConfig.dividendAndSavings.dividendHigherRate)}</strong>{' '}
                higher rate, and{' '}
                <strong>
                  {formatPercent(taxYearConfig.dividendAndSavings.dividendAdditionalRate)}
                </strong>{' '}
                additional rate.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Section 6: Allowable Expenses & Trading Allowance */}
      <section aria-labelledby="expenses-heading" className="mt-12">
        <h2 id="expenses-heading" className="text-2xl font-bold text-[#172033]">
          Common Allowable Sole Trader Expenses &amp; the £1,000 Trading Allowance
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Under HMRC&apos;s <strong className="text-[#172033]">wholly and exclusively</strong> rule,
          you only pay tax on net profit after genuine business costs. If your total costs are below
          £1,000 in 2026/27, toggle <strong className="text-[#172033]">Auto</strong> in the
          calculator above to claim the flat £1,000 Trading Allowance instead.
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  Expense Category
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Typical Allowable Costs
                </th>
                <th scope="col" className="px-4 py-2.5">
                  HMRC Rule Note
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {ALLOWABLE_EXPENSE_CATEGORIES.map((item) => (
                <tr key={item.category}>
                  <td className="px-4 py-3 font-semibold">{item.category}</td>
                  <td className="px-4 py-3 text-[#475569]">{item.examples}</td>
                  <td className="px-4 py-3 text-xs text-[#475569]">{item.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 7: Student Loans, Deadlines, Payments on Account, VAT & MTD */}
      <section aria-labelledby="deadlines-heading" className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 id="deadlines-heading" className="text-xl font-bold text-[#172033]">
            Key 2026/27 Sole Trader Dates &amp; Payments on Account
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Where your 2026/27 Self Assessment Income Tax plus Class 4 NI exceeds £1,000 (and under
            80% was collected via PAYE), HMRC requires two 50% advance Payments on Account toward
            2027/28. Student Loan repayments are excluded from the £1,000 trigger.
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-[#475569]">
            <li className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
              <p className="font-semibold text-[#172033]">
                Register for Self Assessment:{' '}
                <span className="text-[#006B4E]">
                  {rules.selfAssessment.registerByDateFor2026_27}
                </span>
              </p>
              <p className="mt-0.5 text-xs">
                Deadline to notify HMRC if you started trading as a sole trader in 2026/27.
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
              <p className="font-semibold text-[#172033]">
                Online Return, Balancing Bill &amp; 1st PoA:{' '}
                <span className="text-[#006B4E]">
                  {rules.selfAssessment.balancingPaymentDueFor2026_27}
                </span>
              </p>
              <p className="mt-0.5 text-xs">
                File your 2026/27 return, settle balancing tax/NI, and pay 50% 1st Payment on Account
                toward 2027/28 if required.
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
              <p className="font-semibold text-[#172033]">
                2nd Payment on Account:{' '}
                <span className="text-[#006B4E]">{rules.selfAssessment.nextCyclePoa2Date}</span>
              </p>
              <p className="mt-0.5 text-xs">
                Second 50% advance Payment on Account toward your 2027/28 Self Assessment liability.
              </p>
            </li>
          </ul>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Student Loans, £90,000 VAT &amp; Making Tax Digital (MTD)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            2026/27 Self Assessment Student Loan repayments apply at 9% above £26,900 (Plan 1),
            £29,385 (Plan 2), £33,795 (Plan 4 Scotland), and £25,000 (Plan 5), plus 6% above £21,000
            for Postgraduate Loans. Separate turnover thresholds trigger VAT and MTD obligations:
          </p>

          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">
                    Rule / Start Date
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Qualifying Turnover Threshold
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                <tr>
                  <td className="px-4 py-2.5 font-semibold">Mandatory UK VAT Registration</td>
                  <td className="px-4 py-2.5 text-[#475569]">
                    Rolling 12-month taxable turnover above <strong>£90,000</strong>
                  </td>
                </tr>
                {rules.makingTaxDigital.map((row) => (
                  <tr key={row.startDate}>
                    <td className="px-4 py-2.5 font-semibold">MTD: {row.startDate}</td>
                    <td className="px-4 py-2.5 text-[#475569]">{row.qualifyingGrossIncome}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 8: Visible FAQs (matching FAQPage schema 100%) */}
      <div className="mt-10">
        <FaqSection
          title="Frequently Asked Questions"
          subtitle="Clear 2026/27 answers covering how sole trader tax is calculated, allowable expenses, Class 2/Class 4 NI, and Ltd vs sole trader."
          faqs={SOLE_TRADER_FAQS}
          includeSchema={false}
        />
      </div>

      {/* Section 9 & 10: Related Calculators & Official GOV.UK Sources */}
      <div className="mt-10 grid gap-8 border-t border-[#E2E8F0] pt-10 lg:grid-cols-12">
        <RelatedCalculatorsSection
          items={RELATED_TOOLS.map((tool) => ({
            href: tool.href,
            title: tool.name,
            summary: tool.summary,
          }))}
          heading="Related UK Calculators"
          subtitle="Use these complementary 2026/27 UK calculators alongside our sole trader tool:"
          columns={2}
          className="min-w-0 lg:col-span-7"
        />

        <section aria-labelledby="sources-heading" className="min-w-0 lg:col-span-5">
          <h2 id="sources-heading" className="text-xl font-bold text-[#172033]">
            Official UK Government Sources ({rules.taxYearLabel})
          </h2>
          <ul className="mt-4 grid gap-2 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:grid-cols-2 sm:p-5 lg:grid-cols-1">
            {OFFICIAL_SOLE_TRADER_SOURCES.map((src) => (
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
          {rules.taxYearLabel} GOV.UK and Scottish Government rates. Actual HMRC Self Assessment and
          Corporation Tax liabilities depend on your full tax return, reliefs, capital allowances,
          and personal circumstances, and do not constitute tax, accounting, or legal advice. Consult
          a qualified UK accountant before making incorporation or tax-planning decisions.
        </p>
      </aside>
    </main>
  );
}
