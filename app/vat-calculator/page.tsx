import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { VatCalculator } from '@/components/calculators/VatCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { EditorialReviewCard } from '@/components/shared/EditorialReviewCard';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateFlatRateVat,
  calculateVat,
  calculateVatMarginScheme,
  VAT_FLAT_RATE_SECTORS,
  type VatCalculationResult,
} from '@/lib/calculations/vat';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';
import { buildPageMetadata } from '@/lib/seo/metadata';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  type FaqItem,
} from '@/lib/seo/schema';

const spec = KEYWORD_MAP['vat'];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

// Engine-computed worked examples for SSR content, tables, and fallback rendering
const WORKED_ADD_1000 = calculateVat({ amountPence: 1_000_00, operation: 'add', vatRatePercent: 20 });
const WORKED_REM_1200 = calculateVat({
  amountPence: 1_200_00,
  operation: 'remove',
  vatRatePercent: 20,
});
const WORKED_ADD_500_5 = calculateVat({ amountPence: 500_00, operation: 'add', vatRatePercent: 5 });
const WORKED_REM_1050_5 = calculateVat({
  amountPence: 1_050_00,
  operation: 'remove',
  vatRatePercent: 5,
});
const WORKED_FRS_60K = calculateFlatRateVat({
  turnoverPence: 60_000_00,
  turnoverIsInclusive: false,
  customerVatRatePercent: 20,
  flatRatePercent: 14.5,
  applyFirstYearDiscount: false,
});
const WORKED_MARGIN_400 = calculateVatMarginScheme({
  sellingPricePence: 1_000_00,
  purchasePricePence: 600_00,
  vatRatePercent: 20,
});

// Exact 5 supplied question keywords (no invented extra questions)
const VAT_FAQS: FaqItem[] = [
  {
    question: 'How to calculate VAT?',
    answer:
      'Multiply your net (ex-VAT) price by the decimal rate—0.20 for the 20% standard rate or 0.05 for the 5% reduced rate—and add that VAT figure to the net price. Zero-rated supplies add 0% VAT, so net and gross totals remain equal. Every UK invoice figure rounds half-up to the nearest penny (£0.01) under 2026/27 HMRC rules.',
  },
  {
    question: 'How to calculate VAT from gross?',
    answer:
      'Divide the VAT-inclusive gross total by 1 plus the decimal rate—1.20 for 20% VAT or 1.05 for 5% VAT—to find the net price, then subtract net from gross to isolate the VAT. Equivalently, HMRC’s gross VAT fraction gives the VAT element directly: Gross ÷ 6 for 20% VAT and Gross ÷ 21 for 5% VAT.',
  },
  {
    question: 'How do I calculate VAT?',
    answer:
      'Select whether you need to add VAT to a net quote or remove VAT from a gross receipt, pick 20%, 5%, 0%, or a custom percentage, and type in your pound amount. If you use the Flat Rate Scheme (eligible up to £150,000 turnover excl. VAT), switch to Flat Rate mode to apply your HMRC sector percentage such as 14.5% for IT consultancy or 16.5% for limited cost traders.',
  },
  {
    question: 'How do I calculate VAT from gross?',
    answer:
      'Switch our remove VAT calculator direction to Gross → Net to split any VAT-inclusive bill without undercharging net revenue. On a £1,200.00 gross invoice at 20%, dividing by 1.20 yields £1,000.00 net and £200.00 VAT—never multiply gross by 0.80, which erroneously leaves £960.00.',
  },
  {
    question: 'How to calculate VAT on gross amount?',
    answer:
      'Apply the exact gross VAT fraction rate ÷ (100 + rate) directly to the VAT-inclusive total—that is 1/6 of gross at 20% and 1/21 of gross at 5% (so £1,050.00 ÷ 21 = £50.00 VAT and £1,000.00 net). When selling eligible second-hand goods under a VAT Margin Scheme, apply 1/6 strictly to your positive profit margin rather than the full selling price.',
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Tax & National Insurance Calculators', url: '/tax-calculators/' as const },
  { name: 'VAT Calculator', url: '/vat-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    title: 'Sole Trader Tax Calculator',
    href: '/sole-trader-tax-calculator/' as const,
    summary: 'Estimate Income Tax and Class 4 NI on your ex-VAT sole trader profits for 2026/27.',
  },
  {
    title: 'Self-Employed Tax Calculator',
    href: '/self-employed-tax-calculator/' as const,
    summary: 'Model self-assessment bills with allowable expenses or the £1,000 Trading Allowance.',
  },
  {
    title: 'Self-Assessment Tax Calculator',
    href: '/self-assessment-tax-calculator/' as const,
    summary: 'Combine PAYE salary and business turnover to forecast Payments on Account.',
  },
  {
    title: 'National Insurance Calculator',
    href: '/national-insurance-calculator/' as const,
    summary: 'Check Class 1 Employee, 15% Employer NI, and Class 4 self-employed contributions.',
  },
];

const OFFICIAL_VAT_SOURCES = [
  { label: 'GOV.UK: VAT rates', url: 'https://www.gov.uk/vat-rates' },
  {
    label: 'GOV.UK: Rates of VAT on different goods and services',
    url: 'https://www.gov.uk/guidance/rates-of-vat-on-different-goods-and-services',
  },
  { label: 'GOV.UK: Register for VAT (£90,000 threshold)', url: 'https://www.gov.uk/register-for-vat' },
  {
    label: 'GOV.UK: VAT Flat Rate Scheme (£150,000 limit)',
    url: 'https://www.gov.uk/vat-flat-rate-scheme',
  },
  { label: 'GOV.UK: VAT Margin Schemes', url: 'https://www.gov.uk/vat-margin-schemes' },
];

const VAT_RATE_AND_THRESHOLD_ROWS = [
  {
    item: 'Standard Rate VAT',
    figure: '20%',
    fraction: '1/6 of gross (1/5 of net)',
    scope: 'Most UK goods, digital services, consulting & retail supplies',
  },
  {
    item: 'Reduced Rate VAT',
    figure: '5%',
    fraction: '1/21 of gross (1/20 of net)',
    scope: 'Domestic fuel/power, children’s car seats, mobility aids & qualifying energy installs',
  },
  {
    item: 'Zero Rate VAT',
    figure: '0%',
    fraction: '0 (Net = Gross)',
    scope: 'Most supermarket food, books, newspapers, children’s clothing & public transport',
  },
  {
    item: 'VAT Exempt Supplies',
    figure: 'No VAT charged',
    fraction: 'N/A (Outside taxable turnover)',
    scope: 'Insurance, financial services, postage stamps, healthcare & qualifying education',
  },
  {
    item: 'Mandatory VAT Registration Threshold',
    figure: '£90,000',
    fraction: 'Rolling 12 months / 30 days',
    scope: 'Must register if rolling 12-month taxable turnover exceeds £90,000 (or next 30 days)',
  },
  {
    item: 'VAT Deregistration Threshold',
    figure: '£88,000',
    fraction: 'Expected next 12 months',
    scope: 'Eligible to cancel registration once taxable turnover falls below £88,000',
  },
  {
    item: 'Flat Rate Scheme Joining / Leaving Limit',
    figure: '£150,000 / £230,000',
    fraction: 'Excl. VAT join / Incl. VAT leave',
    scope: 'Join if ex-VAT turnover ≤ £150k; must leave if VAT-inclusive turnover > £230k',
  },
];

function DefaultVatFallback({ result }: { result: VatCalculationResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 UK VAT calculation illustration (£1,000.00 net + 20% standard VAT)
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Net amount (ex. VAT)</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.netAmountPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">VAT amount (20%)</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatPenceAsGbp(result.vatAmountPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Gross total (inc. VAT)</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.grossAmountPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-3">
          <dt className="text-xs text-[#475569]">Gross VAT fraction</dt>
          <dd className="mt-1 font-mono text-sm font-bold tabular-nums text-[#172033]">
            {result.vatFractionGrossLabel}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function VatCalculatorPage() {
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
          buildFaqSchema(VAT_FAQS),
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

      {/* Header, H1 & >300 Words Pre-Calculator UK VAT Guidance */}
      <header className="mb-4 sm:mb-6">
        <div>
          <p className="text-xs font-semibold text-[#006B4E] sm:text-sm">
            Last reviewed: 6 April 2026 · UK Tax Year 2026/27 (6 April 2026 – 5 April 2027)
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172033] sm:mt-2 sm:text-4xl">
            {spec.h1}
          </h1>
          <CollapsibleIntro className="mt-2.5 max-w-4xl text-sm leading-relaxed text-[#475569] sm:mt-3 sm:text-base">
            <p>
              Use this free{' '}
              <strong className="font-semibold text-[#172033]">online VAT calculator</strong> to add
              Value Added Tax to net quotes or{' '}
              <strong className="font-semibold text-[#172033]">calculate VAT from gross</strong>{' '}
              receipts for the 2026/27 UK tax year. Built as both a forward pricing tool and an
              accurate <strong className="font-semibold text-[#172033]">remove VAT calculator</strong>
              , it supports HMRC’s standard 20%, reduced 5%, zero 0%, and custom percentage rates with
              exact nearest-penny half-up rounding and instant VAT fraction breakdowns.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm leading-relaxed text-[#475569] backdrop-blur-md">
                <p className="font-semibold text-[#172033]">
                  What to enter in this VAT calculator 2026
                </p>
                <p className="mt-1.5">
                  Pick your calculation mode below: choose{' '}
                  <strong className="font-medium text-[#172033]">Add / Remove VAT</strong> for single
                  invoices, switch to{' '}
                  <strong className="font-medium text-[#172033]">Flat Rate Scheme</strong> for
                  sector-based HMRC returns (up to the £150,000 excl. VAT joining limit), model
                  second-hand profit margins under the{' '}
                  <strong className="font-medium text-[#172033]">Margin Scheme</strong>, or total
                  mixed-rate invoices in{' '}
                  <strong className="font-medium text-[#172033]">Bulk / Multi-Item</strong> mode.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm leading-relaxed text-[#475569] backdrop-blur-md">
                <p className="font-semibold text-[#172033]">
                  Instant VAT fractions, thresholds &amp; registration checks
                </p>
                <p className="mt-1.5">
                  Whenever you use the{' '}
                  <strong className="font-medium text-[#172033]">VAT calculator remove VAT</strong>{' '}
                  toggle, results show the exact HMRC gross fraction—1/6 of gross at 20% and 1/21 of
                  gross at 5%—alongside net amount, VAT element, gross total, quarterly equivalent, and
                  automatic alerts when turnover reaches the 2026/27 £90,000 registration threshold. For
                  a full walkthrough of registration deadlines, read our{' '}
                  <Link
                    href="/blog/uk-vat-registration-and-pricing-guide-2026-27/"
                    className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
                  >
                    2026/27 UK VAT Registration &amp; Pricing Guide
                  </Link>
                  .
                </p>
              </div>
            </div>
          </CollapsibleIntro>
        </div>
      </header>

      {/* Interactive VAT Calculator Above the Fold */}
      <section aria-label="Online VAT calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[500px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md sm:p-5">
            <p className="font-semibold">
              JavaScript is required to edit inputs live. Default 2026/27 VAT example (£1,000.00 net
              + 20% VAT):
            </p>
            <p className="mt-1 text-[#475569]">
              Net: {formatPenceAsGbp(WORKED_ADD_1000.netAmountPence)} · VAT (20%):{' '}
              {formatPenceAsGbp(WORKED_ADD_1000.vatAmountPence)} · Gross:{' '}
              {formatPenceAsGbp(WORKED_ADD_1000.grossAmountPence)} · Removing 20% VAT from £1,200.00
              gives {formatPenceAsGbp(WORKED_REM_1200.netAmountPence)} net.
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultVatFallback result={WORKED_ADD_1000} />}>
          <VatCalculator />
        </Suspense>
      </section>

      {/* Overview Cards */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="vat-scope-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="vat-scope-heading" className="text-xl font-bold text-[#172033]">
            What This UK Online VAT Calculator 2026 Covers
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              Designed for UK sole traders, limited companies, freelancers, and bookkeepers for the
              2026/27 tax year, this{' '}
              <strong className="text-[#172033]">online VAT calculator</strong> separates standard,
              reduced, zero-rated, Flat Rate Scheme, and Margin Scheme arithmetic cleanly in one
              local browser workflow.
            </p>
            <p>
              All calculations run in integer pence via Decimal.js using HMRC-consistent half-up
              rounding to £0.01, preventing JavaScript floating-point drift on odd sums such as
              £9.99 or £199.95.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="vat-rules-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="vat-rules-heading" className="text-xl font-bold text-[#172033]">
            £90,000 VAT Registration &amp; Zero-Rated vs Exempt Rules
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            You must register for UK VAT if your taxable turnover exceeds{' '}
            <strong className="text-[#172033]">£90,000</strong> over any rolling 12-month period,
            or if you expect it to exceed £90,000 in the next 30 days alone. Once registered, you
            can deregister only if expected taxable turnover falls below £88,000.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#172033]">
            Zero-rated (0%) vs VAT-exempt supplies
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
            Zero-rated items (0% VAT, such as most groceries and books) still count as taxable
            turnover toward the £90,000 limit and allow input VAT recovery. Exempt supplies
            (insurance, finance, qualifying health or training) do not count toward £90,000 and
            generally restrict input VAT recovery.
          </p>
        </section>
      </div>

      {/* Section: 2026/27 Rates & Thresholds Table */}
      <section aria-labelledby="vat-rates-heading" className="mt-12">
        <h2 id="vat-rates-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 UK VAT Rates, Fractions &amp; Thresholds Table
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Verified HMRC 2026/27 Value Added Tax rates, gross-to-net fractions, and statutory
          turnover limits:
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Official 2026/27 UK VAT Rates &amp; Registration Thresholds
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  VAT Category / Threshold
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-2.5 text-right">
                  Rate / Limit
                </th>
                <th scope="col" className="px-4 py-2.5">
                  VAT Fraction / Test Window
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Typical UK Scope
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {VAT_RATE_AND_THRESHOLD_ROWS.map((row) => (
                <tr key={row.item}>
                  <td className="px-4 py-2.5 font-semibold">{row.item}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                    {row.figure}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-[#006B4E]">{row.fraction}</td>
                  <td className="px-4 py-2.5 text-xs text-[#475569]">{row.scope}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section: VAT Fraction Formulas */}
      <section aria-labelledby="vat-fractions-heading" className="mt-12">
        <h2 id="vat-fractions-heading" className="text-2xl font-bold text-[#172033]">
          VAT Fraction Calculations: Add or Remove VAT Step by Step
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Understanding the difference between adding VAT to a net quote and extracting VAT from a
          VAT-inclusive total prevents common invoice under-billing errors.
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6">
            <h3 className="text-lg font-bold text-[#172033]">
              Net to gross pricing (adding 20% or 5% VAT)
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              To add VAT to a VAT-exclusive price, multiply net by the percentage rate and add the
              result to net:
            </p>
            <ul className="mt-3 space-y-2 text-xs text-[#172033]">
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                20% Standard: VAT = Net × 0.20 · Gross = Net × 1.20
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                5% Reduced: VAT = Net × 0.05 · Gross = Net × 1.05
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Custom Rate (r%): VAT = Net × (r ÷ 100) · Gross = Net + VAT
              </li>
            </ul>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6">
            <h3 className="text-lg font-bold text-[#172033]">
              Gross to net extraction (using the remove VAT calculator formula)
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              When removing VAT from a gross receipt, apply HMRC’s gross VAT fraction{' '}
              <code className="rounded bg-[#F4F7FA] px-1.5 py-0.5 font-mono text-xs">
                rate ÷ (100 + rate)
              </code>{' '}
              rather than multiplying gross by 20% or 5%:
            </p>
            <ul className="mt-3 space-y-2 text-xs text-[#172033]">
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                20% Gross Fraction: VAT = Gross ÷ 6 · Net = Gross ÷ 1.20 (Gross × 5/6)
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                5% Gross Fraction: VAT = Gross ÷ 21 · Net = Gross ÷ 1.05 (Gross × 20/21)
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Custom Rate (r%): Net = Gross ÷ (1 + r/100) · VAT = Gross − Net
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Section: Flat Rate Scheme & Margin Scheme */}
      <section aria-labelledby="vat-schemes-heading" className="mt-12">
        <h2 id="vat-schemes-heading" className="text-2xl font-bold text-[#172033]">
          Flat Rate Scheme and VAT Margin Schemes Explained
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Small UK businesses and second-hand dealers often account for VAT differently from the
          standard input-minus-output calculation.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6 lg:col-span-7">
            <h3 className="text-lg font-bold text-[#172033]">
              2026/27 Flat Rate Scheme sector rates &amp; 16.5% limited cost rule
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Businesses expecting taxable turnover (excluding VAT) of{' '}
              <strong className="text-[#172033]">£150,000 or less</strong> can join HMRC’s Flat Rate
              Scheme and remain until VAT-inclusive turnover exceeds £230,000. You still charge
              customers standard 20% VAT, then pay a fixed percentage of VAT-inclusive gross
              turnover to HMRC—keeping the difference instead of reclaiming VAT on routine costs.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              If your business spends less than 2% of its VAT-inclusive turnover on goods (or under
              £1,000 a year), HMRC classifies you as a{' '}
              <strong className="text-[#172033]">limited cost trader</strong> and mandates a 16.5%
              flat rate regardless of sector. Newly VAT-registered traders receive a 1% discount in
              their first 12 months.
            </p>

            <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] font-semibold text-[#475569]">
                    <th scope="col" className="px-3 py-2">
                      HMRC Sector
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      FRS Rate
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Year-1 (-1%)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
                  {VAT_FLAT_RATE_SECTORS.slice(0, 6).map((sector) => (
                    <tr key={sector.id}>
                      <td className="px-3 py-2 font-medium">{sector.label.split(' — ')[1]}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right font-mono font-semibold tabular-nums">
                        {formatPercent(sector.ratePercent)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right font-mono tabular-nums text-[#006B4E]">
                        {formatPercent(Math.max(0, sector.ratePercent - 1))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6 lg:col-span-5">
            <h3 className="text-lg font-bold text-[#172033]">
              VAT Margin Scheme for second-hand goods, art &amp; antiques
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              When you buy eligible second-hand goods, works of art, antiques, or collectors’ items
              from non-VAT-registered sellers (without reclaiming input VAT on the purchase), HMRC’s
              VAT Margin Scheme taxes only your positive profit margin:
            </p>
            <div className="mt-4 space-y-2 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4 font-mono text-xs text-[#172033]">
              <p>Gross Margin = Selling Price − Purchase Price</p>
              <p>Margin VAT Due (20%) = Gross Margin ÷ 6</p>
              <p>If Selling Price ≤ Purchase Price → VAT Due = £0.00</p>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#475569]">
              For example, buying a vintage item for £600.00 and reselling it for £1,000.00 creates
              a {formatPenceAsGbp(WORKED_MARGIN_400.grossMarginPence)} gross margin and{' '}
              <strong className="text-[#172033]">
                {formatPenceAsGbp(WORKED_MARGIN_400.vatDuePence)}
              </strong>{' '}
              in Margin Scheme VAT (1/6 of £400), leaving{' '}
              {formatPenceAsGbp(WORKED_MARGIN_400.netMarginExVatPence)} net profit margin after VAT.
            </p>
          </div>
        </div>
      </section>

      {/* Section: Worked 2026/27 VAT Examples */}
      <section aria-labelledby="worked-examples-heading" className="mt-12">
        <h2 id="worked-examples-heading" className="text-2xl font-bold text-[#172033]">
          Step-by-Step 2026/27 Worked VAT Examples
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Live figures generated directly by our 2026/27 calculation engine using nearest-penny
          half-up rounding:
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">£1,000 Net + 20% Standard VAT</h3>
            <p className="mt-1 text-xs text-[#475569]">Forward invoice quote calculation</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Net price</dt>
                <dd className="shrink-0 text-right font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_ADD_1000.netAmountPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">VAT (20%)</dt>
                <dd className="shrink-0 text-right font-mono font-semibold text-[#006B4E]">
                  +{formatPenceAsGbp(WORKED_ADD_1000.vatAmountPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="min-w-0 text-[#172033]">Gross total</dt>
                <dd className="shrink-0 text-right font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_ADD_1000.grossAmountPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">£1,200 Gross − 20% VAT (1/6)</h3>
            <p className="mt-1 text-xs text-[#475569]">Removing 20% VAT from gross total</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Gross receipt</dt>
                <dd className="shrink-0 text-right font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_REM_1200.grossAmountPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Extracted VAT (÷ 6)</dt>
                <dd className="shrink-0 text-right font-mono font-semibold text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_REM_1200.vatAmountPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="min-w-0 text-[#172033]">Net ex. VAT (÷ 1.20)</dt>
                <dd className="shrink-0 text-right font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_REM_1200.netAmountPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">£500 Net + 5% Reduced VAT</h3>
            <p className="mt-1 text-xs text-[#475569]">Reduced-rate energy / qualifying goods</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Net price</dt>
                <dd className="shrink-0 text-right font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_ADD_500_5.netAmountPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">VAT (5%)</dt>
                <dd className="shrink-0 text-right font-mono font-semibold text-[#006B4E]">
                  +{formatPenceAsGbp(WORKED_ADD_500_5.vatAmountPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="min-w-0 text-[#172033]">Gross total</dt>
                <dd className="shrink-0 text-right font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_ADD_500_5.grossAmountPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">£1,050 Gross − 5% VAT (1/21)</h3>
            <p className="mt-1 text-xs text-[#475569]">Exact 1/21 reduced-rate gross fraction</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Gross receipt</dt>
                <dd className="shrink-0 text-right font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_REM_1050_5.grossAmountPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Extracted VAT (÷ 21)</dt>
                <dd className="shrink-0 text-right font-mono font-semibold text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_REM_1050_5.vatAmountPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="min-w-0 text-[#172033]">Net ex. VAT (÷ 1.05)</dt>
                <dd className="shrink-0 text-right font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_REM_1050_5.netAmountPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Flat Rate Scheme: £60k IT (14.5%)</h3>
            <p className="mt-1 text-xs text-[#475569]">£72,000 gross turnover incl. 20% VAT</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">VAT charged customers</dt>
                <dd className="shrink-0 text-right font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_FRS_60K.customerVatChargedPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">HMRC payable (14.5% gross)</dt>
                <dd className="shrink-0 text-right font-mono font-semibold text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_FRS_60K.hmrcFlatRateVatPayablePence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="min-w-0 text-[#172033]">Retained VAT margin</dt>
                <dd className="shrink-0 text-right font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_FRS_60K.vatMarginRetainedPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Margin Scheme: £1,000 / £600</h3>
            <p className="mt-1 text-xs text-[#475569]">20% VAT applied to £400 gross margin</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Gross margin</dt>
                <dd className="shrink-0 text-right font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_MARGIN_400.grossMarginPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Margin VAT due (1/6)</dt>
                <dd className="shrink-0 text-right font-mono font-semibold text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_MARGIN_400.vatDuePence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="min-w-0 text-[#172033]">Net margin after VAT</dt>
                <dd className="shrink-0 text-right font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_MARGIN_400.netMarginExVatPence)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* FAQs (Single FAQPage schema emitted in top JsonLd) */}
      <div className="mt-12">
        <FaqSection
          title="Frequently Asked VAT Questions (2026/27)"
          faqs={VAT_FAQS}
          includeSchema={false}
        />
      </div>

      {/* Related Calculators (4 curated internal links) */}
      <RelatedCalculatorsSection items={RELATED_TOOLS} columns={2} className="mt-12" />

      {/* Official GOV.UK Sources & Prominent Disclaimer */}
      <section
        aria-labelledby="sources-heading"
        className="mt-12 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 sm:p-6"
      >
        <h2 id="sources-heading" className="text-lg font-bold text-[#172033]">
          Official GOV.UK &amp; HMRC Sources (2026/27)
        </h2>
        <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {OFFICIAL_VAT_SOURCES.map((source) => (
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
            Estimate only — not tax or VAT advice:
          </strong>{' '}
          This 2026/27 online VAT calculator is provided for informational estimating and invoice
          checking only. Verify zero-rated, reduced-rate, and exempt VAT treatment for specific goods
          or services with HMRC or a qualified UK accountant before filing statutory VAT returns.
        </p>
      </section>

      <EditorialReviewCard
        subjectLabel="2026/27 UK VAT rates, Flat Rate Scheme, and Margin Scheme rules"
        className="mt-8"
      />
    </main>
  );
}
