import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { SelfEmployedTaxCalculator } from '@/components/calculators/SelfEmployedTaxCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { EditorialReviewCard } from '@/components/shared/EditorialReviewCard';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { calculateSelfEmployedTax, type SelfEmployedResult } from '@/lib/calculations/selfEmployedEngine';
import { SELF_EMPLOYED_TAX_YEAR_2026_27 } from '@/lib/calculations/selfEmployedRates2026_27';
import { formatPenceAsGbp } from '@/lib/formatting/money';
import { buildPageMetadata } from '@/lib/seo/metadata';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  type FaqItem,
} from '@/lib/seo/schema';

const spec = KEYWORD_MAP['self-employed-tax'];
const rules = SELF_EMPLOYED_TAX_YEAR_2026_27;

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

const WORKED_30K = calculateSelfEmployedTax({
  taxYearId: '2026-27',
  inputMode: 'profit',
  directProfitPence: 30_000_00,
  annualTurnoverPence: 30_000_00,
  allowableExpensesPence: 0,
  region: 'rUK',
  undergradPlan: 'none',
  hasPostgradLoan: false,
  studentLoanRoundToWholePounds: false,
});

const WORKED_COMBINED = calculateSelfEmployedTax({
  taxYearId: '2026-27',
  inputMode: 'profit',
  directProfitPence: 20_000_00,
  annualTurnoverPence: 20_000_00,
  allowableExpensesPence: 0,
  payeSalaryPence: 30_000_00,
  region: 'rUK',
  undergradPlan: 'none',
  hasPostgradLoan: false,
  studentLoanRoundToWholePounds: false,
});

const SELF_EMPLOYED_FAQS: FaqItem[] = [
  {
    question: 'How to calculate self employment tax?',
    answer:
      'Start with taxable trading profit (annual turnover minus wholly and exclusively business expenses, or the £1,000 Trading Allowance if higher). Deduct your £12,570 Personal Allowance, apply 2026/27 Income Tax bands (20%/40%/45% in England, Wales and NI, or six Scottish bands), and add Class 4 National Insurance at 6% on profits between £12,570 and £50,270 (2% above). Include any Student Loan repayments due on combined income and optional voluntary Class 2 NI if profit is below £7,105.',
  },
  {
    question: 'How do I calculate self employment tax?',
    answer: `Work through a live 2026/27 example on ${formatPenceAsGbp(WORKED_30K.taxableSelfEmployedProfitPence)} taxable profit in England, Wales or NI: the £12,570 tax-free Personal Allowance leaves £17,430 taxable. Income Tax at 20% equals ${formatPenceAsGbp(WORKED_30K.saIncomeTaxDuePence)} and Class 4 NI at 6% equals ${formatPenceAsGbp(WORKED_30K.class4NiPence)}, making a total Self Assessment bill of ${formatPenceAsGbp(WORKED_30K.estimatedSelfAssessmentDuePence)} (${formatPenceAsGbp(WORKED_30K.monthlySetAsidePence)}/month) and take-home profit of ${formatPenceAsGbp(WORKED_30K.netSelfEmployedProfitAfterTaxPence)}.`,
  },
  {
    question: 'How do you calculate self employment tax?',
    answer:
      'If you also hold a PAYE job, add your salary and self-employed profit together for Income Tax and Student Loans, then subtract PAYE tax already paid under your 1257L / S1257L code. Class 4 NI (6% and 2%) is calculated separately on self-employed profit only, and 50% Payments on Account apply when your Income Tax and Class 4 bill exceeds £1,000 with under 80% collected at source.',
  },
  {
    question: 'What counts as allowable business expenses for self-employed workers?',
    answer:
      'Allowable expenses must be incurred wholly and exclusively for your business, such as office supplies, software subscriptions, equipment, business travel, marketing, business insurance, accountancy fees, and a fair business proportion of home-office or phone bills. Keep digital or paper receipts and records for at least 5 years after the 31 January submission deadline.',
  },
  {
    question: 'Should I claim the £1,000 Trading Allowance or actual expenses?',
    answer:
      'You can deduct either actual allowable expenses or the £1,000 Trading Allowance, never both on the same trade. If gross turnover is £1,000 or less, full exemption applies; above £1,000, claiming the £1,000 Trading Allowance saves more tax whenever actual expenses are under £1,000.',
  },
  {
    question: 'Do I still have to pay Class 2 National Insurance in 2026/27?',
    answer:
      'Compulsory Class 2 National Insurance is abolished. If 2026/27 profits are £7,105 or more (the Small Profits Threshold), Class 2 is treated as paid at £0 so your State Pension record is protected automatically; below £7,105, you can pay voluntary Class 2 at £3.65 per week (£189.80 for 52 weeks).',
  },
  {
    question: 'How much is Class 4 National Insurance on £50,000 profit?',
    answer:
      'On £50,000 of taxable self-employed profit in 2026/27, the first £12,570 is exempt (0%) and the remaining £37,430 falls inside the 6% main band (£12,570 to £50,270). That gives £2,245.80 in Class 4 NI, with 2% applying only to profits exceeding £50,270.',
  },
  {
    question: 'What student loan thresholds apply to self-employed taxpayers in 2026/27?',
    answer:
      'In 2026/27, Self Assessment charges 9% above £26,900 (Plan 1), £29,385 (Plan 2), £33,795 (Plan 4 Scotland), and £25,000 (Plan 5), plus 6% above £21,000 for Postgraduate Loans. Repayments are based on combined PAYE and self-employed income and are excluded from the £1,000 Payments on Account trigger.',
  },
  {
    question: 'Does a personal pension contribution reduce Class 4 National Insurance?',
    answer:
      'No. Relief at Source personal pension contributions (grossed up ÷ 0.8) reduce adjusted net income for Personal Allowance tapering above £100,000 and extend your basic-rate Income Tax band up to the £60,000 Annual Allowance, but they never reduce taxable profit for Class 4 NI.',
  },
  {
    question: 'When are 2026/27 Self Assessment deadlines, MTD, and VAT rules triggered?',
    answer:
      'Register by 5 October 2027 if newly self-employed, and file and pay your 2026/27 balancing bill by 31 January 2028 (with 50% Payments on Account on 31 January and 31 July if applicable). Making Tax Digital for Income Tax applies from 6 April 2026 where qualifying gross turnover exceeded £50,000, while mandatory UK VAT registration triggers above £90,000 rolling taxable turnover.',
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Tax & National Insurance Calculators', url: '/tax-calculators/' as const },
  { name: 'Self-Employed Tax Calculator', url: '/self-employed-tax-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    name: 'Take-Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Estimate net pay for an employed salary under PAYE for 2026/27.',
  },
  {
    name: 'National Insurance Calculator',
    href: '/national-insurance-calculator/' as const,
    summary: 'Compare Class 1 employee and Class 4 self-employed National Insurance.',
  },
  {
    name: 'Student Loan Repayment Calculator',
    href: '/student-loan-repayment-calculator/' as const,
    summary: 'Model Plan 1, 2, 4, 5 and Postgraduate deductions across income levels.',
  },
  {
    name: 'Pension Tax Relief Calculator',
    href: '/pension-tax-relief-calculator/' as const,
    summary: 'Check basic-rate relief at source and higher-rate pension savings.',
  },
  {
    name: 'UK VAT Calculator',
    href: '/vat-calculator/' as const,
    summary: 'Add or remove 20% UK VAT on invoices and trading turnover.',
  },
];

function DefaultCalculatorFallback({ result }: { result: SelfEmployedResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 estimate (£30,000 taxable profit, England/Wales/NI)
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

export default function SelfEmployedTaxCalculatorPage() {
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
          buildFaqSchema(SELF_EMPLOYED_FAQS),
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
            Use this free <strong className="font-semibold text-[#172033]">self employed tax calculator</strong>{' '}
            to estimate your UK Income Tax, Class 4 and voluntary Class 2 National Insurance, student
            loan repayments, pension relief, weekly/monthly set-aside and Payments on Account for the{' '}
            {rules.taxYearLabel} tax year. Enter your turnover and allowable expenses (or direct
            profit), optional PAYE salary and tax region to check take-home profit plus £90,000 VAT
            and Making Tax Digital thresholds.
          </p>
        </CollapsibleIntro>
      </header>

      {/* Interactive Calculator Above the Fold */}
      <section aria-label="Self employed tax calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[540px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            <p className="font-semibold">
              JavaScript is required to edit inputs live. Default {rules.taxYearLabel} UK summary for £30,000 taxable profit:
            </p>
            <p className="mt-1 text-[#475569]">
              Income Tax: {formatPenceAsGbp(WORKED_30K.saIncomeTaxDuePence)} · Class 4 NI:{' '}
              {formatPenceAsGbp(WORKED_30K.class4NiPence)} · Total bill:{' '}
              {formatPenceAsGbp(WORKED_30K.estimatedSelfAssessmentDuePence)} · Take-home profit:{' '}
              {formatPenceAsGbp(WORKED_30K.netSelfEmployedProfitAfterTaxPence)}.
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultCalculatorFallback result={WORKED_30K} />}>
          <SelfEmployedTaxCalculator />
        </Suspense>
      </section>

      {/* Sections 1 & 2: Purpose, How It Works & What Is Excluded */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="what-it-does-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="what-it-does-heading" className="text-xl font-bold text-[#172033]">
            What this self employed tax calculator UK tool covers
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              This <strong className="text-[#172033]">tax calculator for self employed</strong> UK
              taxpayers models both England, Wales &amp; Northern Ireland rates and the six-band
              Scottish Income Tax schedule for {rules.taxYearLabel}.
            </p>
            <p>
              Whether you work solely for yourself or need an{' '}
              <strong className="text-[#172033]">employed and self employed tax calculator</strong>{' '}
              because you also earn a PAYE salary, it stacks your earnings accurately, compares your
              actual allowable expenses against the £1,000 Trading Allowance, and estimates both your
              monthly savings target and first-January Payments on Account bill.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="how-it-works-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="how-it-works-heading" className="text-xl font-bold text-[#172033]">
            How the calculator works and what is excluded
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            Enter turnover and expenses (or toggle straight to profit), select your UK tax region,
            and add any optional PAYE salary, student loan plan or net Relief at Source pension
            payments. All calculations run at full pence precision in your browser using verified{' '}
            {rules.taxYearLabel} rates.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#172033]">
            What is not included in this estimate
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#475569]">
            <li>Savings interest, dividend income and capital gains.</li>
            <li>High Income Child Benefit Charge, Marriage Allowance and Blind Person&apos;s Allowance.</li>
            <li>Capital allowances, trading loss relief, partnerships and VAT.</li>
            <li>Voluntary Class 2 NI payments inside totals, annual NI maximum refunds and non-standard PAYE tax codes (assumes 1257L / S1257L).</li>
          </ul>
        </section>
      </div>

      {/* Section 3: How to calculate self employment tax + Worked £30,000 Example */}
      <section
        aria-labelledby="how-to-calculate-heading"
        className="mt-8 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
      >
        <h2 id="how-to-calculate-heading" className="text-xl font-bold text-[#172033] sm:text-2xl">
          How to calculate self-employed tax in the UK (step by step)
        </h2>
        <p className="mt-2 max-w-4xl text-sm leading-relaxed text-[#475569]">
          When using a <strong className="text-[#172033]">self employment tax calculator</strong>,
          many sole traders expect a single flat percentage. In practice, HMRC calculates UK Income
          Tax and Class 4 National Insurance in five clear stages:
        </p>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <ol className="min-w-0 space-y-3 text-sm leading-relaxed text-[#475569] lg:col-span-6">
            <li>
              <strong className="text-[#172033]">1. Find taxable profit:</strong> Subtract actual
              allowable business expenses (or the £1,000 Trading Allowance, if higher) from your
              annual turnover. Tax cannot be calculated on negative profit (loss relief is separate).
            </li>
            <li>
              <strong className="text-[#172033]">2. Add any PAYE salary:</strong> Combine profit with
              any employed salary to identify your total non-savings income and adjusted net income.
            </li>
            <li>
              <strong className="text-[#172033]">3. Deduct Personal Allowance:</strong> The standard{' '}
              {formatPenceAsGbp(rules.personalAllowance.standardPence, { showZeroDecimals: false })} allowance applies up to
              £100,000 of adjusted net income, then reduces by £1 for every £2 above £100,000
              (reaching £0 at £125,140). Apply Income Tax bands to the remaining taxable income.
            </li>
            <li>
              <strong className="text-[#172033]">4. Add Class 4 National Insurance:</strong> Charged
              on self-employed profit only at 6% between £12,570 and £50,270, and 2% above £50,270.
            </li>
            <li>
              <strong className="text-[#172033]">5. Add Student Loan &amp; Payments on Account:</strong>{' '}
              Plans 1, 2, 4 and 5 charge 9% above their threshold; Postgraduate Loans charge 6%
              above £21,000. Student loans are excluded when testing the £1,000 Payments on Account
              threshold.
            </li>
          </ol>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 sm:p-5 lg:col-span-6">
            <p className="text-xs font-semibold text-[#006B4E]">
              Worked Example ({rules.taxYearLabel} · England, Wales &amp; NI)
            </p>
            <h3 className="mt-1 text-base font-bold text-[#172033]">
              £30,000 self-employed taxable profit (no student loan)
            </h3>
            <dl className="mt-4 divide-y divide-[#E2E8F0] text-sm">
              <div className="flex items-start justify-between gap-3 py-2">
                <dt className="min-w-0 text-[#475569]">Taxable profit</dt>
                <dd className="shrink-0 text-right font-mono font-semibold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(WORKED_30K.taxableSelfEmployedProfitPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 py-2">
                <dt className="min-w-0 text-[#475569]">Personal Allowance (0%)</dt>
                <dd className="shrink-0 text-right font-mono tabular-nums text-[#172033]">
                  {formatPenceAsGbp(WORKED_30K.personalAllowancePence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 py-2">
                <dt className="min-w-0 text-[#475569]">Income Tax (20% on £17,430)</dt>
                <dd className="shrink-0 text-right font-mono font-semibold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(WORKED_30K.saIncomeTaxDuePence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 py-2">
                <dt className="min-w-0 text-[#475569]">Class 4 NI (6% on £17,430)</dt>
                <dd className="shrink-0 text-right font-mono font-semibold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(WORKED_30K.class4NiPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 py-2 font-bold text-[#006B4E]">
                <dt className="min-w-0">Total Income Tax &amp; Class 4 NI</dt>
                <dd className="shrink-0 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(WORKED_30K.estimatedSelfAssessmentDuePence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 py-2 font-semibold text-[#172033]">
                <dt className="min-w-0">Take-home profit (set aside {formatPenceAsGbp(WORKED_30K.monthlySetAsidePence)}/mo)</dt>
                <dd className="shrink-0 text-right font-mono tabular-nums">
                  {formatPenceAsGbp(WORKED_30K.netSelfEmployedProfitAfterTaxPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 py-2 text-xs text-[#475569]">
                <dt className="min-w-0">Each Payment on Account (50%) / 1st Jan bill (150%)</dt>
                <dd className="shrink-0 text-right font-mono font-semibold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(WORKED_30K.suggestedFirstPaymentOnAccountPence)} /{' '}
                  {formatPenceAsGbp(WORKED_30K.firstJanuaryCashDemandPence)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Section 4: Income Tax Bands Tables (rUK & Scotland) */}
      <section
        aria-labelledby="income-tax-bands-heading"
        className="mt-8 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
      >
        <h2 id="income-tax-bands-heading" className="text-xl font-bold text-[#172033] sm:text-2xl">
          2026/27 UK Income Tax rates and bands
        </h2>
        <p className="mt-2 text-sm text-[#475569]">
          Thresholds below assume the standard £12,570 Personal Allowance. If adjusted net income
          exceeds £100,000, the allowance tapers down by £1 for every £2 over £100,000 until it is
          nil at £125,140.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-[#172033]">
              England, Wales &amp; Northern Ireland (2026/27)
            </h3>
            <div className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0]">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                    <th scope="col" className="px-4 py-2.5">
                      Band
                    </th>
                    <th scope="col" className="px-4 py-2.5">
                      Total income range (with full PA)
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right">
                      Tax rate
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                  <tr>
                    <td className="px-4 py-2.5">Personal Allowance</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums">Up to £12,570</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">0%</td>
                  </tr>
                  {rules.incomeTaxRukBands.map((band) => (
                    <tr key={band.name}>
                      <td className="px-4 py-2.5">{band.name}</td>
                      <td className="px-4 py-2.5 font-mono text-xs tabular-nums">
                        {band.totalRangeLabel}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                        {Math.round(band.rate * 100)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="min-w-0">
            <h3 className="text-base font-bold text-[#172033]">
              Scotland Income Tax bands (2026/27)
            </h3>
            <div className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0]">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                    <th scope="col" className="px-4 py-2.5">
                      Scottish band
                    </th>
                    <th scope="col" className="px-4 py-2.5">
                      Total income range (with full PA)
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right">
                      Tax rate
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                  <tr>
                    <td className="px-4 py-2.5">Personal Allowance</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums">Up to £12,570</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">0%</td>
                  </tr>
                  {rules.incomeTaxScotlandBands.map((band) => (
                    <tr key={band.name}>
                      <td className="px-4 py-2.5">{band.name}</td>
                      <td className="px-4 py-2.5 font-mono text-xs tabular-nums">
                        {band.totalRangeLabel}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                        {Math.round(band.rate * 100)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5 & 7: Class 4 / Class 2 NI & Trading Allowance */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="ni-rates-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="ni-rates-heading" className="text-xl font-bold text-[#172033]">
            Class 4 &amp; Class 2 National Insurance ({rules.taxYearLabel})
          </h2>
          <p className="mt-2 text-sm text-[#475569]">
            Class 4 National Insurance applies UK-wide (including Scotland) strictly on taxable
            self-employed profit.
          </p>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">
                    Class 4 band
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Annual profit
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Rate
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                <tr>
                  <td className="px-4 py-2.5">Exempt</td>
                  <td className="px-4 py-2.5 font-mono text-xs">£0 to £12,570</td>
                  <td className="px-4 py-2.5 text-right font-mono">0%</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5">Main band</td>
                  <td className="px-4 py-2.5 font-mono text-xs">£12,570.01 to £50,270</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">6%</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5">Upper band</td>
                  <td className="px-4 py-2.5 font-mono text-xs">Over £50,270</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">2%</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#475569]">
            <strong className="text-[#172033]">Class 2 status:</strong> Compulsory Class 2 NI is
            abolished. When profits reach £7,105 or more, Class 2 is treated as paid at £0 so your
            State Pension record stays protected; below £7,105 you can pay voluntary Class 2 at
            £3.65/week.
          </p>
        </section>

        <section
          aria-labelledby="trading-allowance-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="trading-allowance-heading" className="text-xl font-bold text-[#172033]">
            The £1,000 Trading Allowance vs allowable business expenses
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              Under HMRC rules, you receive a £1,000 tax-free Trading Allowance per tax year. If your
              gross self-employed turnover is £1,000 or less, full relief applies and you normally do
              not owe Income Tax or Class 4 NI on it.
            </p>
            <p>
              When turnover exceeds £1,000, this{' '}
              <strong className="text-[#172033]">self-employed tax calculator</strong> compares
              actual allowable costs against the £1,000 Trading Allowance. You cannot claim both on
              the same trade.
            </p>
            <h3 className="pt-1 text-sm font-semibold text-[#172033]">
              Common allowable business expense categories
            </h3>
            <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#475569]">
              <li>
                <strong className="text-[#172033]">Office, stationery &amp; software:</strong>{' '}
                Subscriptions, postage, printing, and cloud tools used for work.
              </li>
              <li>
                <strong className="text-[#172033]">Travel &amp; vehicle costs:</strong> Business
                mileage, fuel, train fares, and parking (excluding normal commuting).
              </li>
              <li>
                <strong className="text-[#172033]">Home office &amp; utilities:</strong> HMRC flat
                rate or business proportion of heating, electricity, and broadband.
              </li>
              <li>
                <strong className="text-[#172033]">Equipment, marketing &amp; fees:</strong>{' '}
                Work laptops, tools, website hosting, advertising, accountancy, and business insurance.
              </li>
            </ul>
          </div>
        </section>
      </div>

      {/* Section 6 & 8: Employed + Self-Employed & Student Loans */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="employed-se-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="employed-se-heading" className="text-xl font-bold text-[#172033]">
            Employed and self employed tax calculator guide
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              If you have both a PAYE job and self-employed income, use the{' '}
              <strong className="text-[#172033]">Optional PAYE employed salary</strong> field above.
              Because your employer applies your £12,570 Personal Allowance first (assuming standard
              tax code 1257L / S1257L), your self-employed profits sit on top of your salary in
              Income Tax bands.
            </p>
            <p>
              For instance, with a £30,000 salary and £20,000 self-employed profit in England, total
              Income Tax is £7,486.00 minus £3,486.00 already paid via PAYE ={' '}
              <strong className="font-mono text-[#172033]">
                {formatPenceAsGbp(WORKED_COMBINED.saIncomeTaxDuePence)}
              </strong>{' '}
              due via Self Assessment, plus{' '}
              <strong className="font-mono text-[#172033]">
                {formatPenceAsGbp(WORKED_COMBINED.class4NiPence)}
              </strong>{' '}
              Class 4 NI on the £20,000 profit alone.
            </p>
            <p className="text-xs">
              <strong className="text-[#172033]">Annual NI maximum note:</strong> Employees pay Class
              1 NI per pay period (8% from £12,570 to £50,270; 2% above) while Class 4 applies to
              profit. If total Class 1, Class 2 and Class 4 NI exceeds HMRC&apos;s statutory annual
              maximum, HMRC calculates any refund or you can apply to defer Class 1 NI (Class 4
              cannot be deferred).
            </p>
          </div>
        </section>

        <section
          aria-labelledby="student-loan-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="student-loan-heading" className="text-xl font-bold text-[#172033]">
            2026/27 Student Loan thresholds via Self Assessment
          </h2>
          <p className="mt-2 text-sm text-[#475569]">
            Self Assessment assesses student loans on combined PAYE and self-employed income. They
            are excluded from the £1,000 Payments on Account test.
          </p>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">
                    Loan plan
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Annual threshold
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Rate above
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                {rules.studentLoans.map((plan) => (
                  <tr key={plan.id}>
                    <td className="px-4 py-2.5">{plan.label}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      £{plan.thresholdPounds.toLocaleString('en-GB')}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                      {Math.round(plan.rate * 100)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Section 9: Payments on Account, Deadlines & MTD */}
      <section
        aria-labelledby="deadlines-mtd-heading"
        className="mt-8 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-8"
      >
        <h2 id="deadlines-mtd-heading" className="text-xl font-bold text-[#172033] sm:text-2xl">
          Self Assessment deadlines, Payments on Account &amp; Making Tax Digital
        </h2>
        <div className="mt-4 grid gap-8 lg:grid-cols-12">
          <div className="min-w-0 space-y-3 text-sm leading-relaxed text-[#475569] lg:col-span-6">
            <p>
              <strong className="text-[#172033]">Key 2026/27 dates:</strong> Newly self-employed
              taxpayers must register by{' '}
              <strong className="text-[#172033]">{rules.selfAssessment.registerByDateFor2026_27}</strong>.
              Your 2026/27 online return and balancing payment are due by{' '}
              <strong className="text-[#172033]">
                {rules.selfAssessment.balancingPaymentDueFor2026_27}
              </strong>{' '}
              (while 2025/26 returns and any ongoing Payments on Account toward 2026/27 fall on{' '}
              <strong className="text-[#172033]">{rules.selfAssessment.ongoingCyclePoa1Date}</strong>{' '}
              and <strong className="text-[#172033]">{rules.selfAssessment.ongoingCyclePoa2Date}</strong>).
            </p>
            <p>
              <strong className="text-[#172033]">Payments on Account:</strong> Required unless your
              previous year&apos;s Income Tax + Class 4 NI bill was £1,000 or less, or at least 80%
              of total tax was deducted at source (e.g. via PAYE). Each advance instalment equals 50%
              of the bill, meaning a first profitable year demands ~150% on the first 31 January.
            </p>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <h3 className="text-base font-bold text-[#172033]">
              Making Tax Digital (MTD) for Income Tax timeline
            </h3>
            <p className="mt-1 text-xs text-[#475569]">
              Qualifying income is gross turnover (self-employment plus property income), not profit.
            </p>
            <div className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0]">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                    <th scope="col" className="px-4 py-2.5">
                      Mandatory start date
                    </th>
                    <th scope="col" className="px-4 py-2.5">
                      Qualifying gross income test
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                  {rules.makingTaxDigital.map((row) => (
                    <tr key={row.startDate}>
                      <td className="px-4 py-2.5 font-semibold">{row.startDate}</td>
                      <td className="px-4 py-2.5 text-[#475569]">{row.qualifyingGrossIncome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Section 11: Visible FAQs (matching FAQPage schema 100%) */}
      <div className="mt-10">
        <FaqSection
          title="Frequently Asked Questions"
          subtitle="Clear UK answers for self employed tax calculation, Class 4 NI, combined PAYE earnings and deadlines."
          faqs={SELF_EMPLOYED_FAQS}
          includeSchema={false}
        />
      </div>

      {/* Sections 10 & 12: Internal Links & Official UK Sources */}
      <div className="mt-10 grid gap-8 border-t border-[#E2E8F0] pt-10 lg:grid-cols-12">
        <RelatedCalculatorsSection
          items={RELATED_TOOLS.map((tool) => ({
            href: tool.href,
            title: tool.name,
            summary: tool.summary,
          }))}
          heading="Related UK Calculators"
          subtitle="Use our tax calculator self employed hub alongside these complementary 2026/27 UK calculators:"
          columns={2}
          className="min-w-0 lg:col-span-7"
        />

        <section aria-labelledby="sources-heading" className="min-w-0 lg:col-span-5">
          <h2 id="sources-heading" className="text-xl font-bold text-[#172033]">
            Official UK Government Sources ({rules.taxYearLabel})
          </h2>
          <ul className="mt-4 grid gap-2 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:grid-cols-2 sm:p-5 lg:grid-cols-1">
            {rules.officialSources.map((src) => (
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

      <EditorialReviewCard
        subjectLabel="UK self-employed Income Tax, Class 4/2 NI, and Self Assessment rules"
        className="mt-8"
      />

      {/* Honest Disclaimer */}
      <aside
        aria-label="Calculator estimate disclaimer"
        className="mt-6 rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-xs leading-relaxed text-[#475569] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm sm:p-5"
      >
        <p>
          <strong className="text-[#172033]">Honest Estimate Disclaimer (Not Tax Advice):</strong>{' '}
          These figures are illustrative estimates for general information only, based on published{' '}
          {rules.taxYearLabel} GOV.UK and Scottish Government rates. Actual HMRC Self Assessment
          liabilities depend on your full tax return, reliefs, tax codes, VAT registration status,
          and statutory rounding rules, and do not constitute financial, tax, or legal advice.
        </p>
      </aside>
    </main>
  );
}
