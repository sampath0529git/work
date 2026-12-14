import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { PensionDrawdownCalculator } from '@/components/calculators/PensionDrawdownCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateCappedDrawdownBasis,
  calculatePensionDrawdown,
  type PensionDrawdownResult,
} from '@/lib/calculations/pensionDrawdown';
import { formatPenceAsGbp } from '@/lib/formatting/money';
import { buildPageMetadata } from '@/lib/seo/metadata';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  type FaqItem,
} from '@/lib/seo/schema';

const spec = KEYWORD_MAP['pension-drawdown'];

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

// Engine-computed 2026/27 worked examples for SSR content, tables, and fallback rendering
const WORKED_250K = calculatePensionDrawdown({
  startingPotPence: 250_000_00,
  takeTaxFreeLumpSum25Percent: true,
  withdrawalMode: 'inflation-adjusted',
  annualWithdrawalGrossPence: 15_000_00,
  annualGrowthPercent: 4.5,
  annualFeePercent: 0.5,
  annualInflationPercent: 2.0,
  startAge: 65,
  projectionYears: 25,
  region: 'rUK',
});

const WORKED_100K_4PCT = calculatePensionDrawdown({
  startingPotPence: 100_000_00,
  takeTaxFreeLumpSum25Percent: false,
  withdrawalMode: 'percentage',
  annualWithdrawalGrossPence: 0,
  withdrawalPercentOfPot: 4,
  annualGrowthPercent: 4.5,
  annualFeePercent: 0.5,
  annualInflationPercent: 2.0,
  startAge: 65,
  projectionYears: 30,
  region: 'rUK',
});

const WORKED_LSA_CAP_15M = calculatePensionDrawdown({
  startingPotPence: 1_500_000_00,
  takeTaxFreeLumpSum25Percent: true,
  withdrawalMode: 'inflation-adjusted',
  annualWithdrawalGrossPence: 45_000_00,
  annualGrowthPercent: 4.5,
  annualFeePercent: 0.5,
  annualInflationPercent: 2.0,
  startAge: 65,
  projectionYears: 25,
  region: 'rUK',
});

const WORKED_500K_STATE_PENSION = calculatePensionDrawdown({
  startingPotPence: 500_000_00,
  takeTaxFreeLumpSum25Percent: true,
  withdrawalMode: 'inflation-adjusted',
  annualWithdrawalGrossPence: 20_000_00,
  annualGrowthPercent: 4.5,
  annualFeePercent: 0.5,
  annualInflationPercent: 2.0,
  otherAnnualTaxableIncomePence: 12_547_60,
  startAge: 66,
  projectionYears: 25,
  region: 'rUK',
});

const WORKED_CAPPED_GAD = calculateCappedDrawdownBasis({
  totalFundPence: 100_000_00,
  takeTaxFreeLumpSum25Percent: true,
  gadRatePerThousandPounds: 55,
  drawdownPercentage: 150,
  otherAnnualTaxableIncomePence: 0,
  region: 'rUK',
});

// Strictly uses only the supplied question keyword from the specification
const DRAWDOWN_FAQS: FaqItem[] = [
  {
    question: 'Which pension drawdown calculator?',
    answer:
      'Choose a free UK pension drawdown calculator updated for 2026/27 HMRC rules that caps tax-free cash at the £268,275 Lump Sum Allowance, deducts annual platform charges, and compares both nominal and inflation-adjusted real-terms income. It should also calculate marginal Income Tax across England, Wales, Northern Ireland, or Scotland after including the 2026/27 New State Pension (£12,547.60/year), plus support GOV.UK 1 September 2025 GAD Basis Amount limits for existing capped drawdown plans.',
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Pension Calculators', url: '/pension-calculators/' as const },
  { name: 'Pension Drawdown Calculator', url: '/pension-drawdown-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    title: 'Pension Tax Relief Calculator',
    href: '/pension-tax-relief-calculator/' as const,
    summary: 'Compare Relief at Source, Net Pay, and Salary Sacrifice tax relief for 2026/27.',
  },
  {
    title: 'Workplace Pension Calculator',
    href: '/workplace-pension-calculator/' as const,
    summary: 'Work out auto-enrolment employee and employer contributions on qualifying pay.',
  },
  {
    title: 'Take Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Check 2026/27 Income Tax and PAYE take-home pay across rUK and Scottish bands.',
  },
  {
    title: 'Self Assessment Tax Calculator',
    href: '/self-assessment-tax-calculator/' as const,
    summary: 'Combine pension withdrawals with salary, dividends, or property income for HMRC.',
  },
];

const OFFICIAL_DRAWDOWN_SOURCES = [
  {
    label: 'GOV.UK: Personal pensions and flexible drawdown',
    url: 'https://www.gov.uk/personal-pensions-your-rights',
  },
  {
    label: 'GOV.UK: Drawdown pension tables (effective 1 September 2025)',
    url: 'https://www.gov.uk/government/publications/drawdown-pension-tables',
  },
  {
    label: 'GOV.UK: Extended yield drawdown tables instructions (1 September 2025)',
    url: 'https://www.gov.uk/government/publications/drawdown-tables-for-calculations-for-use-from-1-september-2025-instructions',
  },
  {
    label: 'GOV.UK: Tax on your private pension & State Pension rates',
    url: 'https://www.gov.uk/tax-on-pension',
  },
  {
    label: 'MoneyHelper: Flexi-access drawdown guidance',
    url: 'https://www.moneyhelper.org.uk/en/pensions-and-retirement/taking-your-pension/flexi-access-drawdown',
  },
];

const UK_DRAWDOWN_THRESHOLDS_2026_27 = [
  {
    rule: 'Standard Lump Sum Allowance (LSA)',
    figure: '£268,275 max',
    detail: '25% tax-free cash (PCLS) cap after Lifetime Allowance abolition (unless protected)',
  },
  {
    rule: 'Minimum Normal Pension Age',
    figure: '55 (57 in Apr 2028)',
    detail: 'Earliest normal drawdown age is 55 in 2026/27, rising to 57 from 6 April 2028',
  },
  {
    rule: '2026/27 Personal Allowance (Tax-Free)',
    figure: '£12,570 / yr',
    detail: 'Taxable pension withdrawals sit above £12,570 (tapers by £1 per £2 over £100,000)',
  },
  {
    rule: 'rUK Income Tax Bands (2026/27)',
    figure: '20% / 40% / 45%',
    detail: 'Basic 20% (£12,571–£50,270), Higher 40% (£50,271–£125,140), Additional 45% (>£125,140)',
  },
  {
    rule: 'Scottish Income Tax Bands (2026/27)',
    figure: '19% to 48%',
    detail: 'Starter 19%, Basic 20%, Intermediate 21%, Higher 42%, Advanced 45%, Top 48%',
  },
  {
    rule: '2026/27 Full New State Pension',
    figure: '£241.30/wk (£12,547.60/yr)',
    detail: 'Counts as taxable income alongside drawdown (Basic State Pension: £184.90/wk)',
  },
  {
    rule: 'Capped Drawdown Statutory Limit',
    figure: '150% of GAD Basis',
    detail: 'Assessed via GOV.UK drawdown tables effective 1 September 2025 using 15-year gilt yield',
  },
];

function DefaultDrawdownFallback({ result }: { result: PensionDrawdownResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 UK pension drawdown illustration (£250,000 pot, £15,000/yr inflation-linked
        withdrawal, 4.5% growth, 0.5% fee, 2% inflation)
      </p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">Closing pot (Year 25)</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatPenceAsGbp(result.finalRemainingBalancePence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">25% tax-free lump sum</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.taxFreeLumpSumPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Year 1 net income</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.yearOneNetWithdrawalPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-3">
          <dt className="text-xs text-[#475569]">4% rule benchmark</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.fourPercentRuleAnnualGrossPence)}/yr
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function PensionDrawdownCalculatorPage() {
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
          buildFaqSchema(DRAWDOWN_FAQS),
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

      {/* Header, H1 & >300 Words Pre-Calculator UK Pension Drawdown Guidance */}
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
              Use this{' '}
              <strong className="font-semibold text-[#172033]">
                free pension drawdown calculator
              </strong>{' '}
              to estimate retirement income, 25% tax-free lump sum limits, Income Tax, and pot
              longevity for the 2026/27 UK tax year. Built as an accurate{' '}
              <strong className="font-semibold text-[#172033]">pension drawdown calculator</strong>{' '}
              for both Flexi-Access projections and Capped Drawdown checks, it enforces the £268,275
              Lump Sum Allowance cap, accounts for fees and inflation, and models real-terms
              purchasing power year by year.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm leading-relaxed text-[#475569] backdrop-blur-md">
                <p className="font-semibold text-[#172033]">
                  What to enter in this pension income drawdown calculator
                </p>
                <p className="mt-1.5">
                  Start by entering your defined-contribution pot value and choosing whether to take
                  your 25% tax-free cash (PCLS) upfront. In our{' '}
                  <strong className="font-medium text-[#172033]">
                    pension drawdown calculator UK
                  </strong>{' '}
                  mode, pick inflation-linked withdrawals, fixed annual pounds, or a percentage of
                  remaining pot (such as the 4% rule), then set your expected annual growth, platform
                  fee, inflation rate, starting age (55+), and projection horizon.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm leading-relaxed text-[#475569] backdrop-blur-md">
                <p className="font-semibold text-[#172033]">
                  State Pension, Income Tax &amp; GOV.UK GAD Basis checks
                </p>
                <p className="mt-1.5">
                  This <strong className="font-medium text-[#172033]">UK pension drawdown calculator</strong>{' '}
                  lets you include the 2026/27 full New State Pension (£12,547.60/year) and choose
                  England, Wales &amp; NI or Scottish tax bands so net take-home estimates reflect your
                  real Personal Allowance. You can also switch to Capped Drawdown mode to calculate the
                  150% maximum limit from GOV.UK’s 1 September 2025 GAD tables. Planning contributions
                  before retirement? See our{' '}
                  <Link
                    href="/blog/salary-sacrifice-pension-vs-ev-2026-27/"
                    className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
                  >
                    2026/27 UK Pension &amp; Salary Sacrifice Guide
                  </Link>
                  .
                </p>
              </div>
            </div>
          </CollapsibleIntro>
        </div>
      </header>

      {/* Interactive Pension Drawdown Calculator Above the Fold */}
      <section aria-label="Pension drawdown calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[540px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md sm:p-5">
            <p className="font-semibold">
              JavaScript is required to edit inputs live. Default 2026/27 example (£250,000 pot,
              25% tax-free lump sum, £15,000/yr inflation-linked drawdown, 25 years):
            </p>
            <p className="mt-1 text-[#475569]">
              Tax-free cash: {formatPenceAsGbp(WORKED_250K.taxFreeLumpSumPence)} · Initial drawdown
              pot: {formatPenceAsGbp(WORKED_250K.initialDrawdownPotPence)} · Year 1 net income:{' '}
              {formatPenceAsGbp(WORKED_250K.yearOneNetWithdrawalPence)} · Year 25 closing pot:{' '}
              {formatPenceAsGbp(WORKED_250K.finalRemainingBalancePence)}.
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultDrawdownFallback result={WORKED_250K} />}>
          <PensionDrawdownCalculator />
        </Suspense>
      </section>

      {/* Overview Cards */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="drawdown-scope-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="drawdown-scope-heading" className="text-xl font-bold text-[#172033]">
            What This UK Pension Drawdown Calculator Covers
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              Designed for UK savers approaching retirement in 2026/27, this{' '}
              <strong className="text-[#172033]">pension drawdown calculator</strong> combines
              tax-free lump sum checks, annual charge compounding, real-terms inflation discounting,
              and rUK vs Scottish marginal Income Tax calculation inside one private browser tool.
            </p>
            <p>
              All arithmetic executes in integer pence via Decimal.js with nearest-penny half-up
              rounding at each annual step—covering everything from £0 baseline scenarios and negative
              market stress tests (−100% to +50%) up to multi-million-pound pots subject to HMRC’s
              £268,275 Lump Sum Allowance cap.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="drawdown-rules-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="drawdown-rules-heading" className="text-xl font-bold text-[#172033]">
            How 2026/27 Drawdown Tax &amp; Lump Sum Rules Work
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            You can usually take up to <strong className="text-[#172033]">25%</strong> of a defined
            contribution pension completely tax-free as a Pension Commencement Lump Sum (PCLS),
            capped at <strong className="text-[#172033]">£268,275</strong> across your lifetime under
            the standard Lump Sum Allowance (replacing the abolished Lifetime Allowance). Remaining
            drawdown withdrawals are taxed as earned income—with{' '}
            <strong className="text-[#172033]">zero National Insurance</strong> payable.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#172033]">
            Minimum pension age 55 rising to 57 in April 2028
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
            For 2026/27, the UK Normal Minimum Pension Age (NMPA) remains 55 (unless you qualify for
            ill-health retirement or have a protected pension age). From{' '}
            <strong className="text-[#172033]">6 April 2028</strong>, the minimum access age rises
            to <strong className="text-[#172033]">57</strong>.
          </p>
        </section>
      </div>

      {/* Section: 2026/27 Thresholds, Tax Bands & State Pension Table */}
      <section aria-labelledby="drawdown-thresholds-heading" className="mt-12">
        <h2 id="drawdown-thresholds-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 UK Pension Drawdown Thresholds, Tax Bands &amp; State Pension Table
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Verified HMRC and GOV.UK rules applied automatically inside our pension income drawdown
          calculator:
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Verified 2026/27 UK Pension Drawdown Allowances, Tax Bands &amp; Statutory Rules
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  Allowance / Statutory Rule
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-2.5 text-right">
                  2026/27 Figure
                </th>
                <th scope="col" className="px-4 py-2.5">
                  How It Affects Drawdown
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {UK_DRAWDOWN_THRESHOLDS_2026_27.map((row) => (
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

      {/* Section: Flexi-Access Sustainability, 4% Rule & Real-Terms Income */}
      <section aria-labelledby="drawdown-sustainability-heading" className="mt-12">
        <h2 id="drawdown-sustainability-heading" className="text-2xl font-bold text-[#172033]">
          Flexi-Access Sustainability, the 4% Rule &amp; Real-Terms Income
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Once you enter Flexi-Access Drawdown, there is no statutory upper limit on how much
          taxable income you can withdraw each year—making withdrawal rate discipline and fee control
          critical so your pot does not run out early.
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6">
            <h3 className="text-lg font-bold text-[#172033]">
              Nominal vs real-terms inflation adjustment
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              A £20,000 cash withdrawal in 20 years buys substantially less than £20,000 today if
              prices rise by 2%–3% annually. Our schedule prints both{' '}
              <strong className="text-[#172033]">nominal pounds</strong> (actual cash withdrawn and
              taxed in that future year) and{' '}
              <strong className="text-[#172033]">real-terms figures</strong> discounted back into
              today’s purchasing power.
            </p>
            <ul className="mt-3 space-y-2 text-xs text-[#172033]">
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Annual Growth = Opening Pot × Growth %
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Annual Fee = (Opening Pot + Growth) × Fee %
              </li>
              <li className="rounded-lg bg-[#FAFBFD] p-2.5 font-mono">
                Real Value Year t = Nominal Value ÷ (1 + Inflation)^t
              </li>
            </ul>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6">
            <h3 className="text-lg font-bold text-[#172033]">
              Inflation-linked, fixed &amp; percentage (4% rule) withdrawals
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Switch between three withdrawal modes to stress-test sequence-of-returns risk before
              locking in a retirement budget:
            </p>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#475569]">
              <li>
                <strong className="text-[#172033]">Inflation-linked drawdown:</strong> Escalates
                your Year 1 withdrawal by your chosen CPI/inflation rate each year to protect real
                living standards.
              </li>
              <li>
                <strong className="text-[#172033]">Fixed annual (£/yr):</strong> Keeps nominal gross
                withdrawals constant—useful when pairing drawdown with defined-benefit pensions.
              </li>
              <li>
                <strong className="text-[#172033]">Percentage of remaining pot (e.g. 4% rule):</strong>{' '}
                Adapts income dynamically to market performance so the fund naturally lasts much
                longer after down markets.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Section: Capped Drawdown & GAD Basis Amount */}
      <section aria-labelledby="drawdown-capped-heading" className="mt-12">
        <h2 id="drawdown-capped-heading" className="text-2xl font-bold text-[#172033]">
          GOV.UK Capped Drawdown Basis Amount &amp; 150% Maximum Limit
        </h2>
        <div className="mt-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md sm:p-6">
          <h3 className="text-lg font-bold text-[#172033]">
            How GAD tables effective 1 September 2025 &amp; 15-year gilt yields work
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Although new capped drawdown plans closed in April 2015, existing UK capped drawdown
            arrangements remain subject to statutory maximum taxable income reviews every three
            years (annually from age 75). Under HMRC rules, the{' '}
            <strong className="text-[#172033]">Basis Amount</strong> determines 100% of the
            reference annual pension, and your maximum permitted taxable drawdown is{' '}
            <strong className="text-[#172033]">150% of that Basis Amount</strong>. Taking your 25%
            tax-free lump sum upfront (capped at £268,275 LSA) leaves the remaining designated fund
            from which the Basis Amount is calculated.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-4 font-mono text-xs text-[#172033]">
              <p>Basis Amount = (Designated Fund ÷ £1,000) × GAD Rate</p>
              <p>Max Annual Drawdown = Basis Amount × 150%</p>
              <p>Max Monthly Drawdown = Max Annual Drawdown ÷ 12</p>
            </div>
            <p className="text-xs leading-relaxed text-[#475569]">
              To look up your exact unisex GAD rate per £1,000, take your completed age on the
              review date and the UK 15-year gilt yield rounded down to the nearest{' '}
              <strong className="text-[#172033]">0.25%</strong> in GOV.UK’s{' '}
              <em>Extended yield drawdown tables for use from 1 September 2025</em>, then enter that
              rate in Capped Drawdown mode above.
            </p>
          </div>
        </div>
      </section>

      {/* Section: Worked Examples */}
      <section aria-labelledby="drawdown-examples-heading" className="mt-12">
        <h2 id="drawdown-examples-heading" className="text-2xl font-bold text-[#172033]">
          Step-by-Step 2026/27 Worked Pension Drawdown Examples
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Live figures computed directly by our 2026/27 UK pension drawdown engine:
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">£250,000 Pot / £15,000/yr</h3>
            <p className="mt-1 text-xs text-[#475569]">
              25% lump sum, 4.5% growth, 0.5% fee, 2% inflation (25 yrs, rUK)
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">25% tax-free lump sum</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_250K.taxFreeLumpSumPence)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Year 1 net income</dt>
                <dd className="font-mono font-semibold text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_250K.yearOneNetWithdrawalPence)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Year 25 closing balance</dt>
                <dd className="font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_250K.finalRemainingBalancePence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">£100,000 Pot / 4% Rule</h3>
            <p className="mt-1 text-xs text-[#475569]">
              Full pot invested, 4% annual withdrawal, 4.5% growth, 0.5% fee (30 yrs)
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Year 1 gross / net</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_100K_4PCT.yearOneNetWithdrawalPence)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Total withdrawn (30 yrs)</dt>
                <dd className="font-mono font-semibold text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_100K_4PCT.totalGrossWithdrawnPence)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Year 30 closing balance</dt>
                <dd className="font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_100K_4PCT.finalRemainingBalancePence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">£1.5M Pot / £268,275 LSA Cap</h3>
            <p className="mt-1 text-xs text-[#475569]">
              Demonstrates statutory £268,275 cap vs uncapped £375,000 (25%)
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Tax-free cash (capped)</dt>
                <dd className="font-mono font-semibold text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_LSA_CAP_15M.taxFreeLumpSumPence)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Drawdown pot left</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_LSA_CAP_15M.initialDrawdownPotPence)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Year 1 net (£45k gross)</dt>
                <dd className="font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_LSA_CAP_15M.yearOneNetWithdrawalPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">£500k + 2026/27 State Pension</h3>
            <p className="mt-1 text-xs text-[#475569]">
              £20,000 drawdown on top of £12,547.60/yr New State Pension (rUK)
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">Year 1 drawdown gross</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_500K_STATE_PENSION.yearOneGrossWithdrawalPence)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Year 1 tax on drawdown</dt>
                <dd className="font-mono font-semibold text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_500K_STATE_PENSION.yearOneEstimatedTaxPence)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Year 1 net drawdown</dt>
                <dd className="font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_500K_STATE_PENSION.yearOneNetWithdrawalPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">Capped Drawdown £100k (150%)</h3>
            <p className="mt-1 text-xs text-[#475569]">
              £75,000 designated fund after 25% cash × £55/£1k GOV.UK GAD rate
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#475569]">100% GAD Basis Amount</dt>
                <dd className="font-mono font-semibold text-[#172033]">
                  {formatPenceAsGbp(WORKED_CAPPED_GAD.basisAmountAnnualPence)}/yr
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#475569]">Max annual limit (150%)</dt>
                <dd className="font-mono font-semibold text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_CAPPED_GAD.maximumAnnualDrawdownPence)}/yr
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                <dt className="text-[#172033]">Monthly maximum</dt>
                <dd className="font-mono text-[#172033]">
                  {formatPenceAsGbp(WORKED_CAPPED_GAD.maximumMonthlyDrawdownPence)}/mo
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* FAQs (Single FAQPage schema emitted in top JsonLd) */}
      <div className="mt-12">
        <FaqSection
          title="Frequently Asked Pension Drawdown Question (2026/27)"
          faqs={DRAWDOWN_FAQS}
          includeSchema={false}
        />
      </div>

      {/* Related Calculators */}
      <RelatedCalculatorsSection items={RELATED_TOOLS} columns={2} className="mt-12" />

      {/* Official GOV.UK Sources & Prominent Non-Advice Disclaimer */}
      <section
        aria-labelledby="drawdown-sources-heading"
        className="mt-12 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 sm:p-6"
      >
        <h2 id="drawdown-sources-heading" className="text-lg font-bold text-[#172033]">
          Official GOV.UK, HMRC &amp; MoneyHelper Sources (2026/27)
        </h2>
        <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {OFFICIAL_DRAWDOWN_SOURCES.map((source) => (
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
            Illustrative estimate only — not pension, tax, or regulated financial advice:
          </strong>{' '}
          All pension drawdown projections on this page rely on your chosen constant annual growth,
          charge, and inflation assumptions. Investment returns fluctuate and capital can go down as
          well as up. Before taking pension benefits, use free government guidance from MoneyHelper
          / Pension Wise or consult an FCA-regulated financial adviser.
        </p>
      </section>
    </main>
  );
}
