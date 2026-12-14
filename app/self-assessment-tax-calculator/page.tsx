import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { SelfAssessmentTaxCalculator } from '@/components/calculators/SelfAssessmentTaxCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateSelfAssessment,
  type SelfAssessmentResult,
} from '@/lib/calculations/selfAssessmentEngine';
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

const spec = KEYWORD_MAP['self-assessment-tax'];
const rules = SELF_EMPLOYED_TAX_YEAR_2026_27;
const taxYearConfig = getTaxYearConfig('2026-27');

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

const WORKED_PAYE_SE = calculateSelfAssessment({
  taxYearId: '2026-27',
  region: 'rUK',
  payeSalaryPence: 35_000_00,
  selfEmploymentTurnoverPence: 30_000_00,
  selfEmploymentExpensesPence: 5_000_00,
  tradingAllowanceMode: 'auto',
});

const WORKED_LANDLORD = calculateSelfAssessment({
  taxYearId: '2026-27',
  region: 'rUK',
  payeSalaryPence: 42_000_00,
  rentalGrossIncomePence: 18_000_00,
  rentalExpensesPence: 3_500_00,
  propertyAllowanceMode: 'auto',
  dividendIncomePence: 2_500_00,
  savingsInterestPence: 1_200_00,
});

const SELF_ASSESSMENT_FAQS: FaqItem[] = [
  {
    question: 'How to calculate self assessment tax?',
    answer: `Add together all taxable income for 2026/27 (PAYE salary, P11D benefits, self-employment profit, rental profit, pensions, dividends, and savings interest), deduct your £12,570 Personal Allowance, and apply UK or Scottish Income Tax bands. Add 6% / 2% Class 4 NI on self-employed trading profits plus any Student Loan repayments due, then subtract PAYE, CIS deductions, and prior Payments on Account. On £35,000 PAYE plus £25,000 self-employed profit, the 31 January Balancing Payment is ${formatPenceAsGbp(WORKED_PAYE_SE.balancingPaymentOrRefundPence)}.`,
  },
  {
    question: 'How is self assessment tax calculated?',
    answer:
      'HMRC follows a strict order: first aggregating non-savings income (employment, self-employment, rental, pension), then layering savings interest (above the £1,000 basic or £500 higher Personal Savings Allowance) and dividends (above the £500 Dividend Allowance) into upper bands. Gift Aid and Relief at Source pensions extend the basic-rate band and reduce Adjusted Net Income above £100,000, while Class 4 NI is assessed separately on trading profit only.',
  },
  {
    question: 'How to calculate self assessment tax return?',
    answer:
      'Gather your P60, business turnover and allowable expenses, property rental statements, dividend vouchers, and savings interest certificates for 6 April 2026 to 5 April 2027. Subtract PAYE tax, CIS tax suffered, and any Payments on Account already made toward 2026/27 from your combined tax, Class 4 NI, and Student Loan liability to calculate your final Balancing Payment or HMRC refund.',
  },
  {
    question: 'What are the key 2026/27 Self Assessment tax deadlines?',
    answer:
      'If you need to file for the first time, register with HMRC by 5 October 2027. Paper returns are due by 31 October 2027, while online Self Assessment returns and your 2026/27 Balancing Payment (plus any 1st Payment on Account) are due by 31 January 2028, followed by the 2nd Payment on Account on 31 July 2028.',
  },
  {
    question: 'What is the difference between a Balancing Payment and Payments on Account?',
    answer:
      'Your Balancing Payment settles the remainder of your 2026/27 tax return liability after deducting PAYE, CIS, and prior-year instalments already paid. Payments on Account are two 50% advance instalments toward 2027/28 (due 31 January and 31 July), triggered whenever your Self Assessment Income Tax plus Class 4 NI exceeds £1,000 and under 80% was collected at source.',
  },
  {
    question: 'What counts as allowable expenses, Trading Allowance, and Property Allowance?',
    answer:
      'Allowable expenses must be incurred wholly and exclusively for your trade or property business, such as software, equipment, marketing, business travel, insurance, and property repairs. Instead of itemising costs under £1,000, you can claim the £1,000 Trading Allowance for self-employment or the separate £1,000 Property Allowance for rental income.',
  },
  {
    question: 'How do Student Loans, pensions, and Gift Aid work on Self Assessment?',
    answer:
      'In 2026/27, Self Assessment collects 9% above £26,900 (Plan 1), £29,385 (Plan 2), £33,795 (Plan 4 Scotland), and £25,000 (Plan 5), plus 6% above £21,000 for Postgraduate Loans (including unearned income over £2,000, less PAYE deductions). Net personal pension contributions and Gift Aid donations gross up ÷ 0.8 to extend basic-rate bands and preserve your £12,570 Personal Allowance above £100,000.',
  },
  {
    question: 'Do I still pay Class 2 National Insurance on Self Assessment in 2026/27?',
    answer:
      'Compulsory Class 2 NI has been abolished. Self-employed profits of £7,105 or more (the Small Profits Threshold) earn an automatic £0 NI credit toward State Pension entitlement; if profits fall below £7,105, you can choose to pay voluntary Class 2 NI at £3.65 per week (£189.80 per year).',
  },
  {
    question: 'What penalties apply for filing or paying Self Assessment late?',
    answer:
      'Missing the 31 January filing deadline triggers an immediate £100 fixed penalty even if zero tax is owed, escalating to £10/day after 3 months (up to £900), plus £300 or 5% of tax due at 6 and 12 months. Late payments also incur percentage surcharges and daily HMRC interest.',
  },
  {
    question: 'When does Making Tax Digital (MTD) for Income Tax apply?',
    answer:
      'From 6 April 2026, sole traders and landlords with combined qualifying gross self-employment and property income over £50,000 must keep digital records and submit quarterly updates using MTD-compatible software, with the threshold lowering to £30,000 from April 2027 and £20,000 from April 2028.',
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Tax & National Insurance Calculators', url: '/tax-calculators/' as const },
  { name: 'Self Assessment Tax Calculator', url: '/self-assessment-tax-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    name: 'Sole Trader Tax Calculator',
    href: '/sole-trader-tax-calculator/' as const,
    summary: 'Calculate sole trader tax, Class 4 NI, and compare Limited Company take-home pay.',
  },
  {
    name: 'Take-Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Check PAYE Income Tax, Class 1 NI, pension methods, and Student Loan deductions.',
  },
  {
    name: 'Pension Tax Relief Calculator',
    href: '/pension-tax-relief-calculator/' as const,
    summary: 'Estimate 20% Relief at Source and higher-rate Self Assessment pension tax relief.',
  },
  {
    name: 'UK VAT Calculator',
    href: '/vat-calculator/' as const,
    summary: 'Add or remove 20% VAT when business turnover approaches the £90,000 threshold.',
  },
];

const OFFICIAL_SA_SOURCES = [
  { label: 'GOV.UK: Self Assessment tax returns', url: 'https://www.gov.uk/self-assessment-tax-returns' },
  { label: 'GOV.UK: Income Tax rates and Personal Allowances', url: 'https://www.gov.uk/income-tax-rates' },
  { label: 'GOV.UK: Scottish Income Tax rates and bands', url: 'https://www.gov.uk/scottish-income-tax' },
  {
    label: 'GOV.UK: Self-employed National Insurance rates',
    url: 'https://www.gov.uk/self-employed-national-insurance-rates',
  },
  { label: 'GOV.UK: Tax on dividends (£500 allowance)', url: 'https://www.gov.uk/tax-on-dividends' },
  {
    label: 'GOV.UK: Tax-free Trading and Property Allowances',
    url: 'https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income',
  },
  {
    label: 'GOV.UK: Understand Payments on Account',
    url: 'https://www.gov.uk/understand-self-assessment-bill/payments-on-account',
  },
  {
    label: 'GOV.UK: Making Tax Digital for Income Tax',
    url: 'https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/using-making-tax-digital-for-income-tax-for-the-first-time',
  },
  {
    label: 'LITRG: Self Assessment tax calculations guide',
    url: 'https://www.litrg.org.uk/tax-nic/how-tax-collected/self-assessment-tax-returns/self-assessment-tax-calculations',
  },
];

function DefaultSaFallback({ result }: { result: SelfAssessmentResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 Self Assessment estimate (£35,000 PAYE + £25,000 self-employed profit, rUK)
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Combined Income Tax</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.totalIncomeTaxPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">PAYE Tax Credited</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#006B4E]">
            -{formatPenceAsGbp(result.payeTaxCreditedPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">Balancing Payment</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatPenceAsGbp(result.balancingPaymentOrRefundPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-3">
          <dt className="text-xs text-[#475569]">1st Payment on Account</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.firstPaymentOnAccountPence)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function SelfAssessmentTaxCalculatorPage() {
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
          buildFaqSchema(SELF_ASSESSMENT_FAQS),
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
            Use this free <strong className="font-semibold text-[#172033]">self assessment tax calculator</strong>{' '}
            to <strong className="font-semibold text-[#172033]">calculate self assessment tax</strong>{' '}
            across all UK income sources for {rules.taxYearLabel}. Combine PAYE salary, P11D benefits,
            self-employment profits, rental property income, pensions, dividends, savings interest,
            Gift Aid, Student Loans, and CIS or prior Payments on Account to estimate your Balancing
            Payment due on 31 January 2028.
          </p>
        </CollapsibleIntro>
      </header>

      {/* Interactive Calculator Above the Fold */}
      <section aria-label="Self assessment tax calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[540px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            <p className="font-semibold">
              JavaScript is required to edit inputs live. Default {rules.taxYearLabel} Self
              Assessment summary (£35,000 PAYE + £25,000 self-employed profit):
            </p>
            <p className="mt-1 text-[#475569]">
              Combined Income Tax: {formatPenceAsGbp(WORKED_PAYE_SE.totalIncomeTaxPence)} · Class 4
              NI: {formatPenceAsGbp(WORKED_PAYE_SE.class4NiPence)} · PAYE credited: -
              {formatPenceAsGbp(WORKED_PAYE_SE.payeTaxCreditedPence)} · Balancing Payment:{' '}
              {formatPenceAsGbp(WORKED_PAYE_SE.balancingPaymentOrRefundPence)} · 1st PoA:{' '}
              {formatPenceAsGbp(WORKED_PAYE_SE.firstPaymentOnAccountPence)}.
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultSaFallback result={WORKED_PAYE_SE} />}>
          <SelfAssessmentTaxCalculator />
        </Suspense>
      </section>

      {/* Sections 1 & 2: Purpose, How It Works & Exclusions */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="sa-overview-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="sa-overview-heading" className="text-xl font-bold text-[#172033]">
            What this self assessment tax calculator UK tool covers
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              Designed as a complete{' '}
              <strong className="text-[#172033]">self assessment tax return calculator</strong> for{' '}
              {rules.taxYearLabel}, it aggregates employment (PAYE and P11D), self-employment, UK
              rental property, taxable pensions, dividends, and savings interest across both
              England, Wales &amp; NI and Scottish tax bands.
            </p>
            <p>
              Every <strong className="text-[#172033]">self assessment tax calculation</strong>{' '}
              automatically tests the £1,000 Trading Allowance and £1,000 Property Allowance against
              actual expenses, credits PAYE, CIS, and prior-year Payments on Account, and flags
              when 50% Payments on Account apply.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="sa-exclusions-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="sa-exclusions-heading" className="text-xl font-bold text-[#172033]">
            How this tax calculator self assessment flow works &amp; limits
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            Enter each income stream and any net Relief at Source pension or Gift Aid donations.
            Unless you enter an exact P60 PAYE figure, PAYE Income Tax is estimated automatically
            from your salary and tax code at full pence precision inside your browser.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#172033]">
            Items outside this return estimate
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#475569]">
            <li>Capital Gains Tax, inheritance tax, and foreign income tax credit claims.</li>
            <li>High Income Child Benefit Charge, Marriage Allowance, and Blind Person&apos;s Allowance.</li>
            <li>Carry-back trading losses, overlap relief, and residential finance cost (Section 24) tax credit.</li>
            <li>Annual NI maximum deferment adjustments across multiple employments.</li>
          </ul>
        </section>
      </div>

      {/* Section 3: Worked Multi-Source Examples */}
      <section aria-labelledby="sa-worked-heading" className="mt-10">
        <h2 id="sa-worked-heading" className="text-2xl font-bold text-[#172033]">
          Worked 2026/27 Self Assessment Tax Calculation UK Examples
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Compare two common multi-income{' '}
          <strong className="text-[#172033]">self assessment tax calculation uk</strong> scenarios
          computed using HMRC&apos;s statutory order of taxation for {rules.taxYearLabel}:
        </p>

        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">
              Scenario A · £35,000 PAYE + £25,000 Self-Employed Profit (rUK)
            </h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Combined taxable non-savings income</dt>
                <dd className="shrink-0 text-right font-mono font-semibold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(WORKED_PAYE_SE.totalNonSavingsIncomePence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Total Income Tax (20% + 40% above £50,270)</dt>
                <dd className="shrink-0 text-right font-mono tabular-nums text-[#172033]">
                  {formatPenceAsGbp(WORKED_PAYE_SE.totalIncomeTaxPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Class 4 NI on £25,000 trading profit (6%)</dt>
                <dd className="shrink-0 text-right font-mono tabular-nums text-[#172033]">
                  {formatPenceAsGbp(WORKED_PAYE_SE.class4NiPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Less PAYE Income Tax already paid</dt>
                <dd className="shrink-0 text-right font-mono tabular-nums text-[#006B4E]">
                  -{formatPenceAsGbp(WORKED_PAYE_SE.payeTaxCreditedPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-[#E2E8F0] pt-2 font-bold text-[#172033]">
                <dt className="min-w-0">Balancing Payment (plus {formatPenceAsGbp(WORKED_PAYE_SE.firstPaymentOnAccountPence)} 1st PoA)</dt>
                <dd className="shrink-0 text-right font-mono tabular-nums text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_PAYE_SE.balancingPaymentOrRefundPence)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">
              Scenario B · £42,000 PAYE + £14,500 Rental Profit + Investments
            </h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Total taxable sources (incl. £2.5k div &amp; £1.2k savings)</dt>
                <dd className="shrink-0 text-right font-mono font-semibold tabular-nums text-[#172033]">
                  {formatPenceAsGbp(WORKED_LANDLORD.totalTaxableSourcesBeforePaPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Non-savings + Savings Tax (PSA £500 applied)</dt>
                <dd className="shrink-0 text-right font-mono tabular-nums text-[#172033]">
                  {formatPenceAsGbp(
                    WORKED_LANDLORD.nonSavingsIncomeTaxPence + WORKED_LANDLORD.savingsTaxPence,
                  )}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Dividend Tax (35.75% above £500 allowance)</dt>
                <dd className="shrink-0 text-right font-mono tabular-nums text-[#172033]">
                  {formatPenceAsGbp(WORKED_LANDLORD.dividendTaxPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="min-w-0 text-[#475569]">Less PAYE Income Tax already paid (Class 4 NI £0)</dt>
                <dd className="shrink-0 text-right font-mono tabular-nums text-[#006B4E]">
                  -{formatPenceAsGbp(WORKED_LANDLORD.payeTaxCreditedPence)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-[#E2E8F0] pt-2 font-bold text-[#172033]">
                <dt className="min-w-0">Balancing Payment (plus {formatPenceAsGbp(WORKED_LANDLORD.firstPaymentOnAccountPence)} 1st PoA)</dt>
                <dd className="shrink-0 text-right font-mono tabular-nums text-[#006B4E]">
                  {formatPenceAsGbp(WORKED_LANDLORD.balancingPaymentOrRefundPence)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Section 4: Income Tax, Dividends, Savings & NI Reference Tables */}
      <section aria-labelledby="sa-rates-heading" className="mt-12">
        <h2 id="sa-rates-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 UK Self Assessment Tax Rates, Allowances &amp; Thresholds
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Your Personal Allowance of £12,570 applies across total income and tapers by £1 per £2 of
          Adjusted Net Income over £100,000 (reaching £0 at £125,140). Separate allowances apply to
          trading income (£1,000), property income (£1,000), savings interest, and dividends.
        </p>

        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full text-left text-sm">
              <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
                England, Wales &amp; NI Income Tax (2026/27)
              </caption>
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">
                    Band
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Total Taxable Income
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
                    Total Taxable Income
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
              2026/27 Self Assessment Allowances, Dividends, Savings &amp; National Insurance
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  Allowance / Tax Type
                </th>
                <th scope="col" className="px-4 py-2.5">
                  2026/27 Verified Figure
                </th>
                <th scope="col" className="px-4 py-2.5">
                  How HMRC Applies It
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              <tr>
                <td className="px-4 py-2.5 font-semibold">Trading &amp; Property Allowances</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">£1,000 each</td>
                <td className="px-4 py-2.5 text-[#475569]">
                  Tax-free deduction usable instead of actual expenses for trading or rental income.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">Dividend Allowance &amp; Rates</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">
                  £{(taxYearConfig.dividendAndSavings.dividendAllowancePence / 100).toLocaleString('en-GB')} ·{' '}
                  {formatPercent(taxYearConfig.dividendAndSavings.dividendBasicRate)} /{' '}
                  {formatPercent(taxYearConfig.dividendAndSavings.dividendHigherRate)} /{' '}
                  {formatPercent(taxYearConfig.dividendAndSavings.dividendAdditionalRate)}
                </td>
                <td className="px-4 py-2.5 text-[#475569]">
                  Dividends sit on top of non-savings &amp; savings income; taxed at basic, higher, or additional dividend rates.
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">Personal Savings Allowance</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">£1,000 / £500 / £0</td>
                <td className="px-4 py-2.5 text-[#475569]">
                  £1,000 basic rate, £500 higher rate, £0 additional rate (+ up to £5,000 Starting Rate if non-savings income is low).
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold">Class 4 &amp; Class 2 NI (Self-Employed)</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">6% / 2% · £7,105 SPT</td>
                <td className="px-4 py-2.5 text-[#475569]">
                  6% (£12,570–£50,270) + 2% (&gt;£50,270) on trading profit only; £0 automatic Class 2 credit at £7,105+ (£3.65/wk voluntary below).
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5: Deadlines, Payments on Account & Making Tax Digital */}
      <section aria-labelledby="sa-deadlines-heading" className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 id="sa-deadlines-heading" className="text-xl font-bold text-[#172033]">
            2026/27 Self Assessment Deadlines &amp; Payments on Account
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Payments on Account apply if your Income Tax plus Class 4 NI due through Self Assessment
            exceeds £1,000 and less than 80% of total Income Tax + Class 4 was collected at source
            via PAYE or CIS.
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-[#475569]">
            <li className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
              <p className="font-semibold text-[#172033]">
                Register for Self Assessment:{' '}
                <span className="text-[#006B4E]">{rules.selfAssessment.registerByDateFor2026_27}</span>
              </p>
              <p className="mt-0.5 text-xs">
                Notify HMRC to obtain a Unique Taxpayer Reference (UTR) if newly filing for 2026/27.
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
              <p className="font-semibold text-[#172033]">
                Paper Return Deadline:{' '}
                <span className="text-[#006B4E]">31 October 2027</span>
              </p>
              <p className="mt-0.5 text-xs">
                Deadline if submitting a paper SA100 form rather than filing online.
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
              <p className="font-semibold text-[#172033]">
                Online Return, Balancing Payment &amp; 1st PoA:{' '}
                <span className="text-[#006B4E]">{rules.selfAssessment.balancingPaymentDueFor2026_27}</span>
              </p>
              <p className="mt-0.5 text-xs">
                Submit online, pay your 2026/27 Balancing Payment, and pay 50% 1st Payment on Account toward 2027/28.
              </p>
            </li>
            <li className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
              <p className="font-semibold text-[#172033]">
                2nd Payment on Account:{' '}
                <span className="text-[#006B4E]">{rules.selfAssessment.nextCyclePoa2Date}</span>
              </p>
              <p className="mt-0.5 text-xs">
                Second 50% instalment toward your 2027/28 Self Assessment bill.
              </p>
            </li>
          </ul>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            Student Loans &amp; Making Tax Digital (MTD) Timeline
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Student Loan repayments apply at 9% above £26,900 (Plan 1), £29,385 (Plan 2), £33,795
            (Plan 4 Scotland), and £25,000 (Plan 5), plus 6% above £21,000 for Postgraduate Loans
            (including unearned income above £2,000). Making Tax Digital rollout dates:
          </p>

          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#FAFBFD] text-xs font-semibold text-[#475569]">
                  <th scope="col" className="px-4 py-2.5">
                    MTD Mandatory Start Date
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Combined Self-Employment + Property Gross Income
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
      </section>

      {/* Section 6: Visible FAQs (matching FAQPage schema 100%) */}
      <div className="mt-10">
        <FaqSection
          title="Frequently Asked Questions"
          subtitle="Verified 2026/27 answers for Self Assessment calculation order, Balancing Payments, Payments on Account, allowances, and deadlines."
          faqs={SELF_ASSESSMENT_FAQS}
          includeSchema={false}
        />
      </div>

      {/* Sections 7 & 8: Related Calculators & Official Sources */}
      <div className="mt-10 grid gap-8 border-t border-[#E2E8F0] pt-10 lg:grid-cols-12">
        <RelatedCalculatorsSection
          items={RELATED_TOOLS.map((tool) => ({
            href: tool.href,
            title: tool.name,
            summary: tool.summary,
          }))}
          heading="Related UK Calculators"
          subtitle="Use these complementary 2026/27 UK calculators alongside your Self Assessment estimate:"
          columns={2}
          className="min-w-0 lg:col-span-7"
        />

        <section aria-labelledby="sa-sources-heading" className="min-w-0 lg:col-span-5">
          <h2 id="sa-sources-heading" className="text-xl font-bold text-[#172033]">
            Official UK Sources ({rules.taxYearLabel})
          </h2>
          <ul className="mt-4 grid gap-2 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:grid-cols-2 sm:p-5 lg:grid-cols-1">
            {OFFICIAL_SA_SOURCES.map((src) => (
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
          figures are illustrative estimates for general planning based on published{' '}
          {rules.taxYearLabel} GOV.UK and Scottish Government tax rules. Actual HMRC Self Assessment
          liabilities depend on your complete return, reliefs, tax codes, and statutory rounding
          rules, and do not constitute tax, financial, or legal advice.
        </p>
      </aside>
    </main>
  );
}
