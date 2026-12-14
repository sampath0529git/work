import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { FreelanceTaxCalculator } from '@/components/calculators/FreelanceTaxCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateFreelanceTax,
  type FreelanceTaxResult,
} from '@/lib/calculations/freelanceEngine';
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

const spec = KEYWORD_MAP['freelance-tax'];
const rules = SELF_EMPLOYED_TAX_YEAR_2026_27;
const taxYearConfig = getTaxYearConfig('2026-27');

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

const WORKED_45K = calculateFreelanceTax({
  taxYearId: '2026-27',
  incomeMode: 'turnover',
  annualTurnoverPence: 50_000_00,
  allowableExpensesPence: 5_000_00,
  expenseMode: 'auto',
  region: 'rUK',
});

const WORKED_30K = calculateFreelanceTax({
  taxYearId: '2026-27',
  incomeMode: 'turnover',
  annualTurnoverPence: 30_000_00,
  allowableExpensesPence: 0,
  expenseMode: 'auto',
  region: 'rUK',
});

const WORKED_70K = calculateFreelanceTax({
  taxYearId: '2026-27',
  incomeMode: 'profit',
  directProfitPence: 70_000_00,
  region: 'rUK',
  compareLtd: true,
  compareInsideIr35: true,
});

const WORKED_100K = calculateFreelanceTax({
  taxYearId: '2026-27',
  incomeMode: 'profit',
  directProfitPence: 100_000_00,
  region: 'rUK',
  compareLtd: true,
  compareInsideIr35: true,
});

const FREELANCE_EXPENSE_CATEGORIES = [
  {
    category: 'Software, cloud & subscriptions',
    examples: 'Design tools, code editors, AI/cloud hosting, accounting software, domain renewals',
    notes: '100% deductible when used wholly and exclusively for freelance client work.',
  },
  {
    category: 'Hardware, mobile & home broadband',
    examples: 'Laptops, monitors, cameras, microphones, phone contracts, internet connection',
    notes: 'Mixed personal/business bills must be apportioned fairly to the business percentage.',
  },
  {
    category: 'Home office & coworking space',
    examples: 'Coworking desk passes, heating, lighting, or HMRC flat-rate working-from-home sums',
    notes: 'Use actual room-and-time proportion or HMRC simplified flat rates (£10–£26/month).',
  },
  {
    category: 'Client travel & subsistence',
    examples: 'Train tickets, mileage at 45p/mile (first 10,000 miles), overnight client hotels',
    notes: 'Travel to a regular workplace counts as commuting and is excluded by HMRC.',
  },
  {
    category: 'Insurance, marketing & professional fees',
    examples: 'Professional indemnity cover, portfolio hosting, client ads, accountant fees',
    notes: 'Keep digital receipts and invoices for at least 5 years after 31 January filing.',
  },
];

// Question keywords MUST live exclusively inside the FAQ section
const FREELANCE_FAQS: FaqItem[] = [
  {
    question: 'How to calculate tax as a freelancer?',
    answer: `Subtract allowable business expenses (or the £1,000 Trading Allowance if higher) from your gross freelance income to find taxable profit, then deduct your £12,570 Personal Allowance. Apply 2026/27 Income Tax bands (20% basic, 40% higher above £50,270, 45% additional above £125,140 in England, Wales and NI, or six Scottish bands), add Class 4 National Insurance at 6% on profits from £12,570 to £50,270 (2% above), and include any Student Loan repayments due above your plan threshold. On £45,000 freelance profit in England for 2026/27, total Income Tax and Class 4 NI equals ${formatPenceAsGbp(WORKED_45K.tax.estimatedSelfAssessmentDuePence)}, leaving ${formatPenceAsGbp(WORKED_45K.tax.netSelfEmployedProfitAfterTaxPence)} take-home profit.`,
  },
  {
    question: 'How to calculate tax for freelancers?',
    answer: `Calculating tax for UK freelancers follows three steps: first establish your taxable trading profit from day rates, hourly fees, or annual invoices minus allowable expenses (or the £1,000 Trading Allowance); second stack that profit on top of any PAYE employment salary so Income Tax bands and Relief at Source pension relief apply accurately; and third add 6%/2% Class 4 NI plus optional £3.65/week voluntary Class 2 NI if profits are below £7,105. Finally, check Student Loan repayments (9% on Plans 1, 2, 4, 5 or 6% Postgraduate above 2026/27 thresholds) and budget for two 50% Payments on Account on 31 January and 31 July if your Self Assessment Income Tax and Class 4 NI bill exceeds £1,000.`,
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Freelance Tax Calculator', url: '/freelance-tax-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    name: 'Sole Trader Tax Calculator',
    href: '/sole-trader-tax-calculator/' as const,
    summary: 'Model sole trader trading profit, Class 4 NI and Limited Company tax side by side.',
  },
  {
    name: 'Take-Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Compare freelance take-home income against a permanent UK PAYE salary.',
  },
  {
    name: 'UK VAT Calculator',
    href: '/vat-calculator/' as const,
    summary: 'Add or remove 20% UK VAT when client turnover crosses the £90,000 threshold.',
  },
  {
    name: 'Pension Tax Relief Calculator',
    href: '/pension-tax-relief-calculator/' as const,
    summary: 'Check 20% Relief at Source and higher-rate pension tax relief on freelance income.',
  },
];

const OFFICIAL_FREELANCE_SOURCES = [
  {
    label: 'GOV.UK: Income Tax rates and Personal Allowances',
    url: 'https://www.gov.uk/income-tax-rates',
  },
  {
    label: 'GOV.UK: Self-employed National Insurance rates',
    url: 'https://www.gov.uk/self-employed-national-insurance-rates',
  },
  {
    label: 'GOV.UK: Register for Self Assessment',
    url: 'https://www.gov.uk/register-for-self-assessment',
  },
  {
    label: 'GOV.UK: Tax-free allowances on trading income',
    url: 'https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income',
  },
  {
    label: 'GOV.UK: Repaying your student loan thresholds',
    url: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay',
  },
  {
    label: 'GOV.UK: Understand Payments on Account',
    url: 'https://www.gov.uk/understand-self-assessment-bill/payments-on-account',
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

function DefaultFreelanceFallback({ result }: { result: FreelanceTaxResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 freelance tax estimate (£50,000 turnover, £5,000 expenses = £45,000 profit, rUK)
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Income Tax</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.tax.saIncomeTaxDuePence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Class 4 NI</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.tax.class4NiPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">Total tax &amp; NI</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatPenceAsGbp(result.tax.estimatedSelfAssessmentDuePence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-3">
          <dt className="text-xs text-[#475569]">Take-home profit</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.tax.netSelfEmployedProfitAfterTaxPence)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function FreelanceTaxCalculatorPage() {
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
          buildFaqSchema(FREELANCE_FAQS),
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
            Use this free <strong className="font-semibold text-[#172033]">freelance tax calculator</strong>{' '}
            to <strong className="font-semibold text-[#172033]">calculate freelance tax</strong>, Class
            4 and voluntary Class 2 National Insurance, Student Loan repayments, pension tax relief,
            and quarterly or monthly take-home profit for the {rules.taxYearLabel} UK tax year. Switch
            seamlessly between day rates, hourly billing, annual turnover, or net profit, test the
            £1,000 Trading Allowance, stack a PAYE side job, and compare Limited Company vs Inside
            IR35 take-home pay.
          </p>
        </CollapsibleIntro>
      </header>

      {/* Interactive Calculator Above the Fold */}
      <section aria-label="Freelance tax calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[540px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            <p className="font-semibold">
              JavaScript is required for interactive updates. Default {rules.taxYearLabel} UK
              freelance summary (£50,000 turnover − £5,000 expenses = £45,000 profit):
            </p>
            <p className="mt-1 text-[#475569]">
              Income Tax: {formatPenceAsGbp(WORKED_45K.tax.saIncomeTaxDuePence)} · Class 4 NI:{' '}
              {formatPenceAsGbp(WORKED_45K.tax.class4NiPence)} · Total tax &amp; NI:{' '}
              {formatPenceAsGbp(WORKED_45K.tax.estimatedSelfAssessmentDuePence)} · Net profit:{' '}
              {formatPenceAsGbp(WORKED_45K.tax.netSelfEmployedProfitAfterTaxPence)}.
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultFreelanceFallback result={WORKED_45K} />}>
          <FreelanceTaxCalculator />
        </Suspense>
      </section>

      {/* Sections 1 & 2: Overview, How to Calculate & Exclusions */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="freelance-overview-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="freelance-overview-heading" className="text-xl font-bold text-[#172033]">
            What our freelance tax calculator UK models for 2026/27
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              Built specifically as a{' '}
              <strong className="text-[#172033]">freelance tax calculator UK</strong> tool for{' '}
              {rules.taxYearLabel}, it converts day rates, hourly rates, or annual freelance invoices
              into taxable trading profit after allowable expenses or the £1,000 Trading Allowance.
            </p>
            <p>
              Whether you freelance full-time or run a side business alongside a PAYE day job, this{' '}
              <strong className="text-[#172033]">tax calculator freelance UK</strong> workspace
              stacks PAYE earnings first under 1257L / S1257L, calculates 6% / 2% Class 4 NI on
              freelance profit alone, and displays your quarterly and monthly tax reserve.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="freelance-inputs-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="freelance-inputs-heading" className="text-xl font-bold text-[#172033]">
            How to calculate freelance tax &amp; key assumptions
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            Select Turnover, Day rate, Hourly rate, or Net profit, pick England/Wales/NI or Scotland,
            and enable Student Loans (Plans 1, 2, 4, 5 &amp; Postgraduate), personal pensions,
            voluntary Class 2 NI, or Limited Company / Inside IR35 comparisons. All maths runs in
            your browser at exact pence precision.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#172033]">
            Assumptions &amp; items outside this estimate
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#475569]">
            <li>Assumes standard 1257L / S1257L Personal Allowance (£12,570, tapered above £100k).</li>
            <li>Excludes capital allowances, carried-forward losses, savings interest, and rental profit.</li>
            <li>Excludes High Income Child Benefit Charge and Marriage Allowance transfers.</li>
            <li>Ltd comparison assumes 100% profit extraction and excludes accountancy fees.</li>
          </ul>
        </section>
      </div>

      {/* Section 3: Worked Freelance Scenarios (£30k, £45k, £70k) */}
      <section aria-labelledby="worked-examples-heading" className="mt-10">
        <h2 id="worked-examples-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 Freelance Tax Worked Examples (£30k, £45k &amp; £70k)
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Compare how UK Income Tax, Class 4 National Insurance, effective tax rates, and quarterly
          set-asides scale across three common freelance income levels in England, Wales and Northern
          Ireland (no Student Loan, no PAYE income):
        </p>

        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          {[
            {
              title: '£30,000 turnover (Trading Allowance)',
              subtitle: '£0 actual expenses · £1,000 Trading Allowance applied = £29,000 profit',
              data: WORKED_30K,
              featured: false,
            },
            {
              title: '£45,000 taxable profit (Default)',
              subtitle: '£50,000 turnover minus £5,000 allowable expenses',
              data: WORKED_45K,
              featured: true,
            },
            {
              title: '£70,000 taxable profit (Higher rate)',
              subtitle: 'Crosses £50,270 threshold into 40% Income Tax & 2% Class 4 NI',
              data: WORKED_70K,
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
                  <dt className="min-w-0 text-[#475569]">Taxable profit</dt>
                  <dd className="shrink-0 text-right font-mono font-semibold tabular-nums text-[#172033]">
                    {formatPenceAsGbp(card.data.tax.taxableSelfEmployedProfitPence)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 py-2">
                  <dt className="min-w-0 text-[#475569]">Income Tax</dt>
                  <dd className="shrink-0 text-right font-mono font-semibold tabular-nums text-[#172033]">
                    {formatPenceAsGbp(card.data.tax.saIncomeTaxDuePence)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 py-2">
                  <dt className="min-w-0 text-[#475569]">Class 4 NI (6% / 2%)</dt>
                  <dd className="shrink-0 text-right font-mono font-semibold tabular-nums text-[#172033]">
                    {formatPenceAsGbp(card.data.tax.class4NiPence)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 py-2 font-bold text-[#006B4E]">
                  <dt className="min-w-0">Total tax &amp; NI (Effective {formatPercent(card.data.tax.effectiveRateOnProfit)})</dt>
                  <dd className="shrink-0 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(card.data.tax.estimatedSelfAssessmentDuePence)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 py-2 font-bold text-[#172033]">
                  <dt className="min-w-0">Take-home ({formatPenceAsGbp(card.data.tax.quarterlySetAsidePence)}/qtr tax reserve)</dt>
                  <dd className="shrink-0 text-right font-mono tabular-nums">
                    {formatPenceAsGbp(card.data.tax.netSelfEmployedProfitAfterTaxPence)}
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: 2026/27 Income Tax & NI Tables */}
      <section aria-labelledby="income-tax-ni-heading" className="mt-12">
        <h2 id="income-tax-ni-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 Income Tax Bands &amp; National Insurance for Freelancers
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Freelancers receive the same £12,570 tax-free Personal Allowance as employees (tapered by £1
          for every £2 above £100,000 to £0 at £125,140), plus Class 4 and voluntary Class 2
          National Insurance rules on self-employed profit.
        </p>

        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-left text-sm">
              <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold text-[#475569]">
                England, Wales &amp; Northern Ireland Income Tax (2026/27)
              </caption>
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">Band</th>
                  <th scope="col" className="px-4 py-2.5">Taxable Income Range</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Rate</th>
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
              <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold text-[#475569]">
                Scottish Income Tax Bands (2026/27)
              </caption>
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">Band</th>
                  <th scope="col" className="px-4 py-2.5">Taxable Income Range</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Rate</th>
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
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold text-[#475569]">
              Freelancer National Insurance: Class 4 &amp; Voluntary Class 2 (2026/27)
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">Contribution Class</th>
                <th scope="col" className="px-4 py-2.5">Profit Threshold (2026/27)</th>
                <th scope="col" className="px-4 py-2.5">Rate &amp; State Pension Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              <tr>
                <td className="px-4 py-2.5 font-semibold">Class 4 Main Band</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">£12,570 – £50,270</td>
                <td className="px-4 py-2.5 text-[#475569]">
                  <strong>6%</strong> on freelance taxable profit (never charged on PAYE salary).
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">Class 4 Upper Band</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">Above £50,270</td>
                <td className="px-4 py-2.5 text-[#475569]">
                  <strong>2%</strong> on all taxable profit above the Upper Profits Limit.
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
                  Optional <strong>£3.65/week (£189.80/year)</strong> to protect your State Pension qualifying year.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5: Trading Allowance, Expenses & Pension Tax Relief */}
      <section aria-labelledby="trading-allowance-heading" className="mt-12">
        <h2 id="trading-allowance-heading" className="text-2xl font-bold text-[#172033]">
          £1,000 Trading Allowance, Allowable Expenses &amp; Pension Relief
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          You can deduct either actual allowable business costs incurred wholly and exclusively for
          freelance work or the flat £1,000 Trading Allowance—never both. Personal Relief at Source
          pension contributions (grossed up ÷ 0.8 up to the £60,000 Annual Allowance) reduce
          Income Tax and Personal Allowance tapering above £100,000, though they do not reduce Class
          4 NI.
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">Expense Category</th>
                <th scope="col" className="px-4 py-2.5">Typical Freelancer Costs</th>
                <th scope="col" className="px-4 py-2.5">HMRC Allowability Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {FREELANCE_EXPENSE_CATEGORIES.map((item) => (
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

      {/* Section 6: Freelance Sole Trader vs Ltd Company vs Inside IR35 */}
      <section aria-labelledby="ltd-ir35-heading" className="mt-12">
        <h2 id="ltd-ir35-heading" className="text-2xl font-bold text-[#172033]">
          Freelance Sole Trader vs Limited Company vs Inside IR35 (2026/27)
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          With {Math.round(taxYearConfig.employerNi.rate * 100)}% Employer Class 1 NI above £
          {(taxYearConfig.employerNi.secondaryThresholdAnnualPence / 100).toLocaleString('en-GB')},
          a £
          {(taxYearConfig.dividendAndSavings.dividendAllowancePence / 100).toLocaleString('en-GB')}{' '}
          Dividend Allowance, and 10.75% / 35.75% / 39.35% dividend tax rates in 2026/27, operating
          as a freelance sole trader frequently retains slightly more take-home cash than a
          single-director Limited Company extracting 100% of profit, and significantly more than an
          Inside IR35 PAYE assignment on the same contract pot:
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">Annual Profit / Contract Pot</th>
                <th scope="col" className="px-4 py-2.5 text-right">Sole Trader Net</th>
                <th scope="col" className="px-4 py-2.5 text-right">Ltd Co. (Outside IR35) Net</th>
                <th scope="col" className="px-4 py-2.5 text-right">Inside IR35 (PAYE) Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums text-[#172033]">
              <tr>
                <td className="px-4 py-2.5 font-semibold">£70,000 profit</td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_70K.tax.netSelfEmployedProfitAfterTaxPence)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono">
                  {formatPenceAsGbp(WORKED_70K.ltdComparison?.netLtdTakeHomePence ?? 0)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-[#475569]">
                  {formatPenceAsGbp(WORKED_70K.insideIr35Estimate?.netTakeHomePence ?? 0)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">£100,000 profit</td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_100K.tax.netSelfEmployedProfitAfterTaxPence)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono">
                  {formatPenceAsGbp(WORKED_100K.ltdComparison?.netLtdTakeHomePence ?? 0)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-[#475569]">
                  {formatPenceAsGbp(WORKED_100K.insideIr35Estimate?.netTakeHomePence ?? 0)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 7: Student Loans, Deadlines, PoA, VAT & MTD */}
      <section aria-labelledby="deadlines-mtd-heading" className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 id="deadlines-mtd-heading" className="text-xl font-bold text-[#172033]">
            Payments on Account &amp; Key Self Assessment Deadlines
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Where your 2026/27 Self Assessment Income Tax plus Class 4 NI exceeds £1,000 (and under
            80% was collected via PAYE), HMRC requires two 50% advance Payments on Account toward
            2027/28. Missing the 31 January filing deadline triggers an automatic £100 HMRC penalty
            even if no tax is owed, followed by daily £10 penalties after 3 months.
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
                Notify HMRC via GOV.UK if you started freelancing during the 2026/27 tax year.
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
                File your 2026/27 return, pay balancing tax/NI, and make your 50% 1st Payment on
                Account toward 2027/28 if required.
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
              <p className="font-semibold text-[#172033]">
                2nd Payment on Account:{' '}
                <span className="text-[#006B4E]">{rules.selfAssessment.nextCyclePoa2Date}</span>
              </p>
              <p className="mt-0.5 text-xs">
                Second 50% advance instalment toward 2027/28 Self Assessment liability.
              </p>
            </li>
          </ul>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Student Loans, £90,000 VAT &amp; Making Tax Digital (MTD)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Verified 2026/27 Student Loan thresholds via Self Assessment are 9% above £26,900 (Plan
            1), £29,385 (Plan 2), £33,795 (Plan 4 Scotland), and £25,000 (Plan 5), plus 6% above
            £21,000 for Postgraduate Loans. Separate turnover thresholds govern VAT and Making Tax
            Digital:
          </p>

          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">Rule / Effective Date</th>
                  <th scope="col" className="px-4 py-2.5">Qualifying Turnover Threshold</th>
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

      {/* Section 8: Visible FAQs (strictly supplied question keywords, matching FAQPage schema 100%) */}
      <div className="mt-10">
        <FaqSection
          title="Frequently Asked Questions"
          subtitle="Direct 2026/27 UK answers covering freelance taxable profit, Income Tax, Class 4 NI, Student Loans and Payments on Account."
          faqs={FREELANCE_FAQS}
          includeSchema={false}
        />
      </div>

      {/* Section 9: Related Calculators & Official GOV.UK Sources */}
      <div className="mt-10 grid gap-8 border-t border-[#E2E8F0] pt-10 lg:grid-cols-12">
        <RelatedCalculatorsSection
          items={RELATED_TOOLS.map((tool) => ({
            href: tool.href,
            title: tool.name,
            summary: tool.summary,
          }))}
          heading="Related UK Calculators"
          subtitle="Use these complementary 2026/27 UK calculators alongside our freelance tax tool:"
          columns={2}
          className="min-w-0 lg:col-span-7"
        />

        <section aria-labelledby="sources-heading" className="min-w-0 lg:col-span-5">
          <h2 id="sources-heading" className="text-xl font-bold text-[#172033]">
            Official UK Government Sources ({rules.taxYearLabel})
          </h2>
          <ul className="mt-4 grid gap-2 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:grid-cols-2 sm:p-5 lg:grid-cols-1">
            {OFFICIAL_FREELANCE_SOURCES.map((src) => (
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
          {rules.taxYearLabel} GOV.UK and Scottish Government rates. Actual HMRC Self Assessment
          liabilities depend on your complete tax return, allowable expenses, reliefs, IR35 contract
          status, and personal circumstances, and do not constitute financial, tax, or legal advice.
        </p>
      </aside>
    </main>
  );
}
