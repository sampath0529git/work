import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { NationalInsuranceCalculator } from '@/components/calculators/NationalInsuranceCalculator';
import { CollapsibleIntro } from '@/components/shared/CollapsibleIntro';
import { EditorialReviewCard } from '@/components/shared/EditorialReviewCard';
import { FaqSection } from '@/components/shared/FaqSection';
import { RelatedCalculatorsSection } from '@/components/shared/RelatedCalculatorsSection';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  calculateClass1EmployeeNi,
  calculateClass1EmployerNi,
  calculateSelfEmployedNi,
  calculateVoluntaryClass3Ni,
  NI_CATEGORY_METADATA,
  type Class1EmployeeNiResult,
  type NiCategoryLetter,
} from '@/lib/calculations/nationalInsurance';
import { formatPenceAsGbp, formatPercent } from '@/lib/formatting/money';
import { buildPageMetadata } from '@/lib/seo/metadata';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  type FaqItem,
} from '@/lib/seo/schema';
import { getTaxYearConfig } from '@/lib/tax/registry';

const spec = KEYWORD_MAP['national-insurance'];
const config = getTaxYearConfig('2026-27');

export const metadata: Metadata = buildPageMetadata({
  title: spec.seoTitle,
  description: spec.metaDescription,
  canonicalPath: spec.url,
});

// Engine-verified worked examples for SSR content, tables, and schema
const WORKED_EMP_35K = calculateClass1EmployeeNi(35_000_00, 'annual', config, 'A');
const WORKED_EMP_60270 = calculateClass1EmployeeNi(60_270_00, 'annual', config, 'A');
const WORKED_ER_35K = calculateClass1EmployerNi(35_000_00, 'annual', 'A', false, config);
const WORKED_SE_45K = calculateSelfEmployedNi(45_000_00, false, config);
const WORKED_SE_6K = calculateSelfEmployedNi(6_000_00, true, config);
const WORKED_CLASS3_52 = calculateVoluntaryClass3Ni(52, config);

const NI_FAQS: FaqItem[] = [
  {
    question: 'How is National Insurance calculated?',
    answer: `PAYE employees pay Class 1 National Insurance per pay period at 8% on earnings between £12,570 and £50,270 (£1,048–£4,189/month) and 2% above £50,270 under standard Category A. Self-employed sole traders pay Class 4 NI on annual taxable profits at 6% between £12,570 and £50,270 and 2% above.`,
  },
  {
    question: 'How do you calculate National Insurance contributions?',
    answer: `Select whether you are checking Employee Class 1, Employer Class 1, Self-Employed Class 4 and Class 2, or Voluntary Class 3 NI, then pick your pay frequency and NI category letter. The calculator deducts the relevant NI-free threshold from gross pay or taxable profit after any salary sacrifice and applies the official 2026/27 percentage bands.`,
  },
  {
    question: 'How to calculate National Insurance on UK salary and self-employed profits?',
    answer: `On a £35,000 PAYE salary under Category A, subtract the £12,570 Primary Threshold (£22,430) and multiply by 8% to get ${formatPenceAsGbp(WORKED_EMP_35K.periodNiPence)}/year (${formatPenceAsGbp(WORKED_EMP_35K.monthlyEquivalentNiPence)}/month). On £45,000 self-employed profit, subtract £12,570 (£32,430) and multiply by 6% Class 4 NI for ${formatPenceAsGbp(WORKED_SE_45K.class4NiPence)}/year.`,
  },
  {
    question: 'How to calculate employers National Insurance and use the £10,500 Employment Allowance?',
    answer: `In 2026/27, employers pay 15% Secondary Class 1 NI on gross employee pay above £5,000/year (£417/month, £96/week) for Category A employees—for example ${formatPenceAsGbp(WORKED_ER_35K.annualEmployerNiBeforeAllowancePence)}/year on a £35,000 salary. Eligible businesses can offset up to £10,500/year across total payroll, while Categories M (under 21), H (apprentice under 25), and V (veteran year 1) pay 0% up to £50,270.`,
  },
  {
    question: 'What are the 2026/27 National Insurance thresholds and category letters?',
    answer: `Key 2026/27 annual thresholds are £6,708 Lower Earnings Limit, £12,570 Primary Threshold / Class 4 LPL, £5,000 Employer Secondary Threshold, £7,105 Class 2 Small Profits Threshold, and £50,270 Upper Earnings Limit. Category letters adjust rates for over-State-Pension-age staff (C: 0%), deferment certificates (J/Z: 2%), reduced-rate elections (B: 1.85%), and employer reliefs (H, M, V).`,
  },
  {
    question: 'What is the difference between Class 1, Class 2, Class 3, and Class 4 National Insurance?',
    answer: `Class 1 is paid through PAYE payroll by employees and employers. Class 4 is profit-based NI for self-employed workers, compulsory Class 2 is abolished (profits of £7,105+ earn an automatic £0 State Pension credit, with optional £3.65/week voluntary below), and Class 3 (£18.40/week = ${formatPenceAsGbp(WORKED_CLASS3_52.totalAnnualPence)} for 52 weeks) lets you fill State Pension record gaps voluntarily.`,
  },
  {
    question: 'Can salary sacrifice reduce Employee and Employer National Insurance?',
    answer: `Yes. Contractual salary sacrifice lowers NI-able gross pay before payroll NI is assessed, saving employees 8% (or 2% above £50,270) and employers 15% Secondary Class 1 NI on every pound sacrificed. Employers must ensure post-sacrifice cash pay never falls below the April 2026 National Living Wage (£12.71/hour for age 21+).`,
  },
];

const BREADCRUMB_ITEMS = [
  { name: 'Home', url: '/' as const },
  { name: 'Calculators', url: '/calculators/' as const },
  { name: 'Tax & National Insurance Calculators', url: '/tax-calculators/' as const },
  { name: 'National Insurance Calculator', url: '/national-insurance-calculator/' as const },
];

const RELATED_TOOLS = [
  {
    name: 'Take-Home Pay Calculator',
    href: '/take-home-pay-calculator/' as const,
    summary: 'Combine 2026/27 Income Tax, Class 1 NI, pensions, and student loans in one net pay view.',
  },
  {
    name: 'Employer NI Calculator',
    href: '/employer-ni-calculator/' as const,
    summary: 'Focus purely on 15% Employer Secondary Class 1 NI, under-21 reliefs, and Employment Allowance.',
  },
  {
    name: 'Self-Employed Tax Calculator',
    href: '/self-employed-tax-calculator/' as const,
    summary: 'Add UK or Scottish Income Tax to your 6%/2% Class 4 NI self-assessment estimate.',
  },
  {
    name: 'Salary Sacrifice Calculator',
    href: '/salary-sacrifice-calculator/' as const,
    summary: 'Model pension and 4% BIK electric vehicle salary sacrifice savings in detail.',
  },
  {
    name: 'Employment Cost Calculator',
    href: '/employment-cost-calculator/' as const,
    summary: 'Combine gross salary, 15% Employer NI, and workplace pension into true hiring cost.',
  },
];

const OFFICIAL_NI_SOURCES = [
  {
    label: 'GOV.UK: Work out an employee’s National Insurance contributions',
    url: 'https://www.gov.uk/guidance/work-out-an-employees-national-insurance-contributions',
  },
  {
    label: 'GOV.UK: National Insurance rates and letters',
    url: 'https://www.gov.uk/national-insurance-rates-letters',
  },
  {
    label: 'GOV.UK: Rates and thresholds for employers 2026 to 2027',
    url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
  },
  {
    label: 'GOV.UK: Self-employed National Insurance rates',
    url: 'https://www.gov.uk/self-employed-national-insurance-rates',
  },
  {
    label: 'GOV.UK: Voluntary National Insurance contributions',
    url: 'https://www.gov.uk/voluntary-national-insurance-contributions',
  },
];

const THRESHOLD_ROWS = [
  {
    name: 'Lower Earnings Limit (LEL — State Pension credit floor)',
    weekly: '£129',
    fortnightly: '£258',
    monthly: '£559',
    annual: '£6,708',
    rate: '0% (qualifying record)',
  },
  {
    name: 'Employee Primary Threshold (PT) & Class 4 LPL',
    weekly: '£242',
    fortnightly: '£484',
    monthly: '£1,048',
    annual: '£12,570',
    rate: '8% employee / 6% Class 4 above',
  },
  {
    name: 'Employer Secondary Threshold (ST)',
    weekly: '£96',
    fortnightly: '£192',
    monthly: '£417',
    annual: '£5,000',
    rate: '15% Employer NI above (Cat A/B/C/J)',
  },
  {
    name: 'Upper Earnings Limit (UEL) & Upper Secondary Threshold (UST)',
    weekly: '£967',
    fortnightly: '£1,934',
    monthly: '£4,189',
    annual: '£50,270',
    rate: '2% employee / 2% Class 4 / 15% ER (H/M/V/Z)',
  },
  {
    name: 'Class 2 Small Profits Threshold (Self-Employed)',
    weekly: '—',
    fortnightly: '—',
    monthly: '—',
    annual: '£7,105',
    rate: '£0 credit ≥ £7,105; £3.65/wk voluntary below',
  },
  {
    name: 'Voluntary Class 3 NI (State Pension top-up)',
    weekly: '£18.40',
    fortnightly: '£36.80',
    monthly: '£79.73 eq.',
    annual: '£956.80 (52 wks)',
    rate: 'Fixed weekly voluntary rate (2026/27)',
  },
  {
    name: 'Employment Allowance (Eligible Employers)',
    weekly: '—',
    fortnightly: '—',
    monthly: '—',
    annual: '£10,500',
    rate: 'Annual payroll offset (Employer NI)',
  },
];

const CATEGORY_LETTERS_ORDER: NiCategoryLetter[] = ['A', 'B', 'C', 'H', 'J', 'M', 'V', 'Z'];

function DefaultNiFallback({ result }: { result: Class1EmployeeNiResult }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
      <p className="text-sm font-semibold text-[#172033]">
        Default 2026/27 Class 1 Employee NI illustration (£35,000 salary, Category A)
      </p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Annual gross pay</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.periodEarningsPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#FAFBFD] p-3">
          <dt className="text-xs text-[#475569]">Chargeable (8% band)</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.mainBandPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#007958] bg-[#007958] p-3 text-white">
          <dt className="text-xs text-white/90">Annual Employee NI</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatPenceAsGbp(result.periodNiPence)}
          </dd>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F4F7FA] p-3">
          <dt className="text-xs text-[#475569]">Monthly Employee NI</dt>
          <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[#172033]">
            {formatPenceAsGbp(result.monthlyEquivalentNiPence)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function NationalInsuranceCalculatorPage() {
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
          buildFaqSchema(NI_FAQS),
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

      {/* Header & Single H1 */}
      <header className="mb-4 sm:mb-6">
        <p className="text-xs font-semibold text-[#006B4E] sm:text-sm">
          Last reviewed: 6 April 2026 · UK Tax Year 2026/27 (6 April 2026 – 5 April 2027)
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172033] sm:mt-2 sm:text-4xl">
          {spec.h1}
        </h1>
        <CollapsibleIntro className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#475569] sm:mt-3 sm:text-base">
          <p>
            Use this free{' '}
            <strong className="font-semibold text-[#172033]">
              tax and national insurance contributions calculator
            </strong>{' '}
            to <strong className="font-semibold text-[#172033]">calculate National Insurance</strong>{' '}
            contributions across the entire 2026/27 UK tax year. Estimate Class 1 Employee NI across
            category letters A–Z, work out 15% Employer Class 1 NI with the £10,500 Employment
            Allowance, check Self-Employed Class 4 (6% / 2%) and Class 2 (£7,105 Small Profits
            Threshold), model Voluntary Class 3 (£18.40/week), and see instant Employee and Employer
            NI savings from salary sacrifice.
          </p>
          <p>
            Need full PAYE Income Tax and Student Loans too? Open our{' '}
            <Link
              href="/take-home-pay-calculator/"
              className="font-semibold text-[#005EB8] underline underline-offset-4 hover:text-[#004A94]"
            >
              UK Take-Home Pay Calculator
            </Link>
            .
          </p>
        </CollapsibleIntro>
      </header>

      {/* Interactive Calculator Above the Fold */}
      <section aria-label="National Insurance calculator" className="mb-10 min-h-[420px] sm:mb-12 sm:min-h-[540px]">
        <noscript>
          <div className="mb-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 text-sm text-[#172033] backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            <p className="font-semibold">
              JavaScript is required to edit inputs live. Default 2026/27 Employee Class 1 NI
              summary (£35,000 annual salary, Category A):
            </p>
            <p className="mt-1 text-[#475569]">
              8% band earnings: {formatPenceAsGbp(WORKED_EMP_35K.mainBandPence)} · Annual Employee
              NI: {formatPenceAsGbp(WORKED_EMP_35K.periodNiPence)} · Monthly Employee NI:{' '}
              {formatPenceAsGbp(WORKED_EMP_35K.monthlyEquivalentNiPence)} · Employer Class 1 NI:{' '}
              {formatPenceAsGbp(WORKED_ER_35K.annualEmployerNiBeforeAllowancePence)}.
            </p>
          </div>
        </noscript>

        <Suspense fallback={<DefaultNiFallback result={WORKED_EMP_35K} />}>
          <NationalInsuranceCalculator />
        </Suspense>
      </section>

      {/* Overview Cards */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="ni-scope-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="ni-scope-heading" className="text-xl font-bold text-[#172033]">
            Employee National Insurance Calculator &amp; Employer Mode
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#475569]">
            <p>
              Built as both an{' '}
              <strong className="text-[#172033]">employee National Insurance calculator</strong> and
              an{' '}
              <strong className="text-[#172033]">employer National Insurance calculator</strong> for
              6 April 2026 to 5 April 2027, this tool separates PAYE Class 1 deductions cleanly from
              self-employed Class 4 and voluntary Class 3 contributions.
            </p>
            <p>
              Whether you pay weekly, every 2 weeks, monthly, or annually, HMRC assesses Class 1 NI
              per pay period rather than cumulatively across the year—so switching pay frequencies
              above reflects genuine weekly (£242), 2-weekly (£484), and monthly (£1,048) thresholds.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="ni-methodology-heading"
          className="min-w-0 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6 lg:col-span-6"
        >
          <h2 id="ni-methodology-heading" className="text-xl font-bold text-[#172033]">
            Calculating National Insurance Accurately &amp; Scope Limits
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            When{' '}
            <strong className="text-[#172033]">calculating National Insurance</strong>, all figures
            compute locally in your browser in integer pence with half-up Decimal.js rounding.
            National Insurance rules apply identically across England, Wales, Scotland, and Northern
            Ireland.
          </p>
          <h3 className="mt-4 text-sm font-semibold text-[#172033]">
            Items outside this NI-only estimate
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#475569]">
            <li>
              PAYE Income Tax, Scottish Income Tax, and Student Loan repayments (use our{' '}
              <Link href="/take-home-pay-calculator/" className="text-[#005EB8] underline">
                Take-Home Pay Calculator
              </Link>
              ).
            </li>
            <li>Company director annualised cumulative NI aggregation rules and Class 1A/1B P11D filings.</li>
            <li>Max-NI annual multi-job refund claims where combined employments exceed the UEL.</li>
            <li>Historical Class 3 gap rates prior to 2026/27 (check HMRC Check your State Pension).</li>
          </ul>
        </section>
      </div>

      {/* Section: 2026/27 Thresholds Table */}
      <section aria-labelledby="thresholds-heading" className="mt-12">
        <h2 id="thresholds-heading" className="text-2xl font-bold text-[#172033]">
          2026/27 UK National Insurance Thresholds &amp; Rates Table
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Verified HMRC 2026/27 statutory thresholds for Class 1 Employee, Class 1 Employer, Class 4
          &amp; Class 2 Self-Employed, and Voluntary Class 3 National Insurance contributions:
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Official 2026/27 UK NI Thresholds (6 April 2026 – 5 April 2027)
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  Threshold / Contribution
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Weekly
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  2-Weekly
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Monthly
                </th>
                <th scope="col" className="px-4 py-2.5 text-right">
                  Annual
                </th>
                <th scope="col" className="px-4 py-2.5">
                  2026/27 Rate Rule
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {THRESHOLD_ROWS.map((row) => (
                <tr key={row.name}>
                  <td className="px-4 py-2.5 font-semibold">{row.name}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums">
                    {row.weekly}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums">
                    {row.fortnightly}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums">
                    {row.monthly}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono font-semibold tabular-nums">
                    {row.annual}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[#475569]">{row.rate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section: Employee NI & Category Letters A-Z */}
      <section aria-labelledby="categories-heading" className="mt-12">
        <h2 id="categories-heading" className="text-2xl font-bold text-[#172033]">
          Employee National Insurance: Class 1 Rates &amp; Category Letters (A–Z)
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Your payslip shows a single NI category letter confirming both the rate you pay and the
          rate your employer pays. Most employees sit on <strong className="text-[#172033]">Category A</strong>,
          paying <strong className="text-[#172033]">8%</strong> between £12,570 and £50,270 and{' '}
          <strong className="text-[#172033]">2%</strong> above £50,270.
        </p>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#475569]">
              2026/27 Class 1 National Insurance Category Letters
            </caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th scope="col" className="px-4 py-2.5">
                  Letter
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Eligibility Group
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Employee Rate
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Employer Rate
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#172033]">
              {CATEGORY_LETTERS_ORDER.map((letter) => {
                const meta = NI_CATEGORY_METADATA[letter];
                return (
                  <tr key={letter}>
                    <td className="px-4 py-2.5 font-mono font-bold text-[#006B4E]">{letter}</td>
                    <td className="px-4 py-2.5 text-xs text-[#475569]">{meta.description}</td>
                    <td className="px-4 py-2.5 font-medium">{meta.employeeSummary}</td>
                    <td className="px-4 py-2.5 font-medium">{meta.employerSummary}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">
              State Pension Age (Category C) &amp; Deferred NI (J &amp; Z)
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Once you reach State Pension age, Class 1 Employee NI drops to 0% immediately under{' '}
              <strong className="text-[#172033]">Category C</strong> (though your employer continues
              paying 15% above £5,000). Employees holding two jobs who expect to pay full 8% NI on
              their primary salary can apply for deferment under{' '}
              <strong className="text-[#172033]">Category J</strong> or{' '}
              <strong className="text-[#172033]">Z</strong>, paying just 2% above £12,570 on their
              second job.
            </p>
          </div>
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#172033]">
              Lower Earnings Limit (£6,708) &amp; State Pension Record
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Earning between the <strong className="text-[#172033]">£6,708 Lower Earnings Limit</strong>{' '}
              (£129/week) and the £12,570 Primary Threshold means you pay £0 Class 1 NI while still
              receiving National Insurance credits toward your UK State Pension and statutory
              entitlements.
            </p>
          </div>
        </div>
      </section>

      {/* Section: Employer NI & Salary Sacrifice */}
      <section aria-labelledby="employer-sacrifice-heading" className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 id="employer-sacrifice-heading" className="text-xl font-bold text-[#172033]">
            Employer National Insurance &amp; the £10,500 Employment Allowance
          </h2>
          <h3 className="mt-3 text-sm font-semibold text-[#006B4E]">
            15% Secondary Rate Above £5,000 Secondary Threshold
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            To <strong className="text-[#172033]">calculate employers National Insurance</strong> in
            2026/27, multiply employee earnings above the £5,000 annual Secondary Threshold
            (£417/month, £96/week) by 15%. Eligible UK businesses claim up to{' '}
            <strong className="text-[#172033]">£10,500</strong> of Employment Allowance per tax year
            across total payroll (single-director limited companies with no other employees earning
            above £5,000 are excluded).
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Hiring staff under 21 (Category M), qualifying apprentices under 25 (Category H), or
            qualifying veterans in year 1 (Category V) reduces Employer NI to{' '}
            <strong className="text-[#172033]">0%</strong> on pay up to £50,270/year.
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 lg:col-span-6">
          <h2 className="text-xl font-bold text-[#172033]">
            How Salary Sacrifice Reduces Employee &amp; Employer NI
          </h2>
          <h3 className="mt-3 text-sm font-semibold text-[#006B4E]">
            Combined 23% or 17% NI Saving on Sacrificed Pay
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Under contractual salary sacrifice (for pensions, cycle-to-work, or low-BIK EV schemes),
            gross pay is reduced before Class 1 NI is calculated. On pay between £12,570 and
            £50,270, sacrificing £2,000 saves an employee{' '}
            <strong className="text-[#172033]">£160.00/year</strong> (8%) and saves the employer{' '}
            <strong className="text-[#172033]">£300.00/year</strong> (15%)—a combined{' '}
            <strong className="text-[#172033]">£460.00</strong> NI saving.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Salary sacrifice must never bring an employee’s remaining cash pay below the statutory
            National Living Wage (£12.71/hour for age 21+ from April 2026). Use our dedicated{' '}
            <Link href="/salary-sacrifice-calculator/" className="text-[#005EB8] underline">
              Salary Sacrifice Calculator
            </Link>{' '}
            to include Income Tax relief.
          </p>
        </div>
      </section>

      {/* Section: Self-Employed & Class 3 */}
      <section aria-labelledby="self-employed-ni-heading" className="mt-12 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6">
        <h2 id="self-employed-ni-heading" className="text-xl font-bold text-[#172033]">
          Self-Employed Class 4 &amp; Class 2 NI and Voluntary Class 3 Contributions
        </h2>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-[#006B4E]">
              Class 4 Profits, £1,000 Trading Allowance &amp; Class 2 SPT (£7,105)
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
              Self-employed sole traders and freelancers pay{' '}
              <strong className="text-[#172033]">Class 4 NI</strong> at 6% on annual taxable profits
              between £12,570 and £50,270 and 2% above £50,270—collected alongside Income Tax via
              Self Assessment. Compulsory Class 2 NI is abolished: profits of{' '}
              <strong className="text-[#172033]">£7,105 or more</strong> earn an automatic £0 State
              Pension qualifying year, while profits below £7,105 can opt into voluntary Class 2 at
              £3.65/week (£189.80/year).
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#006B4E]">
              Voluntary Class 3 State Pension Top-Ups (£18.40/week)
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
              Where you are not working or have gaps in your National Insurance record,{' '}
              <strong className="text-[#172033]">Voluntary Class 3 NI</strong> for the 2026/27 tax
              year costs <strong className="text-[#172033]">£18.40/week</strong> (
              {formatPenceAsGbp(WORKED_CLASS3_52.totalAnnualPence)} for a full 52-week year). Always
              check your GOV.UK State Pension forecast before paying Class 3, as voluntary Class 2 is
              substantially cheaper if you have eligible self-employment below £7,105.
            </p>
          </div>
        </div>
      </section>

      {/* Section: Engine-Calculated Worked Examples */}
      <section aria-labelledby="worked-examples-heading" className="mt-12">
        <h2 id="worked-examples-heading" className="text-2xl font-bold text-[#172033]">
          Step-by-Step 2026/27 National Insurance Worked Examples
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Every example below is computed directly by our 2026/27 UK National Insurance engine:
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">Example 1 · Employee £35,000 (Cat A)</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_EMP_35K.periodNiPence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              (£35,000 − £12,570) × 8% = {formatPenceAsGbp(WORKED_EMP_35K.periodNiPence)} (
              {formatPenceAsGbp(WORKED_EMP_35K.monthlyEquivalentNiPence)}/month ·{' '}
              {formatPercent(WORKED_EMP_35K.effectiveRate)} effective rate).
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">Example 2 · Employee £60,270 (Cat A)</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_EMP_60270.periodNiPence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              £37,700 × 8% (£3,016.00) + £10,000 × 2% (£200.00) ={' '}
              {formatPenceAsGbp(WORKED_EMP_60270.periodNiPence)} (
              {formatPenceAsGbp(WORKED_EMP_60270.monthlyEquivalentNiPence)}/month).
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">Example 3 · Employer £35,000 (Cat A)</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_ER_35K.annualEmployerNiDuePence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              (£35,000 − £5,000 Secondary Threshold) × 15% ={' '}
              {formatPenceAsGbp(WORKED_ER_35K.annualEmployerNiBeforeAllowancePence)} before
              Employment Allowance.
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">Example 4 · Self-Employed £45,000 Profit</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_SE_45K.totalSelfEmployedNiPence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              (£45,000 − £12,570) × 6% Class 4 = {formatPenceAsGbp(WORKED_SE_45K.class4NiPence)}.
              Class 2 State Pension credit is automatic (£0).
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">Example 5 · £6,000 Profit + Voluntary Class 2</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_SE_6K.totalSelfEmployedNiPence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              £0 Class 4 NI (below £12,570), plus optional 52 weeks × £3.65 ={' '}
              {formatPenceAsGbp(WORKED_SE_6K.class2VoluntaryAnnualPence)} to protect State Pension.
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#006B4E]">Example 6 · Voluntary Class 3 (52 Weeks)</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#172033]">
              {formatPenceAsGbp(WORKED_CLASS3_52.totalAnnualPence)}/yr
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              52 weeks × £18.40 verified 2026/27 weekly rate ={' '}
              {formatPenceAsGbp(WORKED_CLASS3_52.totalAnnualPence)} ({formatPenceAsGbp(WORKED_CLASS3_52.monthlyEquivalentPence)}/month eq.).
            </p>
          </div>
        </div>
      </section>

      {/* Section: FAQs (Question keywords placed exclusively here, 100% synced with FAQPage schema) */}
      <div className="mt-12">
        <FaqSection
          title="National Insurance Calculator Frequently Asked Questions"
          subtitle="Plain-English 2026/27 answers on calculating Employee, Employer, Class 4, Class 2, and Class 3 National Insurance."
          faqs={NI_FAQS}
          includeSchema={false}
        />
      </div>

      {/* Section: Related Calculators & Official GOV.UK Sources */}
      <div className="mt-10 grid gap-8 border-t border-[#E2E8F0] pt-10 lg:grid-cols-12">
        <RelatedCalculatorsSection
          items={RELATED_TOOLS.map((tool) => ({
            href: tool.href,
            title: tool.name,
            summary: tool.summary,
          }))}
          heading="Related UK Tax & Pay Calculators"
          subtitle="Use these complementary 2026/27 calculators alongside our National Insurance tool:"
          columns={2}
          className="min-w-0 lg:col-span-7"
        />

        <section aria-labelledby="ni-sources-heading" className="min-w-0 lg:col-span-5">
          <h2 id="ni-sources-heading" className="text-xl font-bold text-[#172033]">
            Official UK Government Sources (2026/27)
          </h2>
          <ul className="mt-4 grid gap-2 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-5">
            {OFFICIAL_NI_SOURCES.map((src) => (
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
        subjectLabel="2026/27 Class 1, Class 2, Class 3, and Class 4 National Insurance thresholds"
        className="mt-8"
      />

      {/* Prominent Estimate Disclaimer */}
      <aside
        aria-label="Calculator estimate disclaimer"
        className="mt-6 rounded-xl border border-white/80 bg-[#F4F7FA]/75 p-4 text-xs leading-relaxed text-[#475569] ring-1 ring-[#E2E8F0]/80 backdrop-blur-sm sm:p-5"
      >
        <p>
          <strong className="text-[#172033]">Estimate Only — Not Tax or NI Advice:</strong> Results
          from this tax and National Insurance contributions calculator are illustrative payroll and
          self-assessment estimates based on verified 2026/27 GOV.UK and HMRC thresholds. Actual
          payroll deductions, director cumulative NI assessments, multiple-employment deferments, and
          Employment Allowance eligibility depend on HMRC records and your personal circumstances.
          Check your payslip or consult a qualified payroll adviser or accountant before making
          financial decisions.
        </p>
      </aside>
    </main>
  );
}
